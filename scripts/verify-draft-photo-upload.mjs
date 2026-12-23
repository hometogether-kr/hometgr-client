import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { compileFunction } from "node:vm";
import ts from "typescript";
import { z } from "zod";

// Run the actual queue and transport with in-memory API and S3 stand-ins.
function load(path, imports) {
  const source = readFileSync(
    new URL("../src/features/save-listing-draft/" + path, import.meta.url),
    "utf8",
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  compileFunction(outputText, ["exports", "require", "XMLHttpRequest"])(
    exports,
    (key) => imports[key],
    StorageRequest,
  );
  return exports;
}
let active = 0,
  peak = 0,
  version = 3,
  prepares = 0,
  sends = 0;
const photos = [],
  names = [],
  tokens = [];
const url = "https://test.s3.ap-northeast-2.amazonaws.com/";
class StorageRequest {
  upload = {};
  open(method, target) {
    assert.equal(method, "POST");
    assert.equal(target, url);
  }
  send(form) {
    assert.deepEqual([...form.keys()], ["key", "policy", "file"]);
    assert.ok(form.get("file") instanceof File);
    sends++;
    peak = Math.max(peak, ++active);
    const fail = sends === 2;
    this.upload.onprogress({ lengthComputable: true, loaded: 1, total: 2 });
    setTimeout(
      () => {
        active--;
        this.status = 204;
        if (fail) this.onerror();
        else this.onload();
        this.onloadend();
      },
      fail ? 1 : 5,
    );
  }
}
const shared = {
  ApiError: Error,
  async apiRequest({ path, method, body, schema }) {
    assert.equal(method, "POST");
    assert.equal(body.expectedVersion, version);
    if (path === "/host/rooms/drafts/test/media/direct") {
      assert.deepEqual(Object.keys(body).sort(), [
        "byteSize",
        "expectedVersion",
        "filename",
        "mimeType",
      ]);
      names.push(body.filename);
      prepares++;
      const uploadId = randomUUID();
      return schema.parse({
        uploadId,
        token: uploadId,
        url,
        fields: { key: uploadId, policy: "test" },
        expiresAt: new Date(Date.now() + 300000).toISOString(),
      });
    }
    assert.equal(path, "/host/rooms/drafts/test/media/direct/complete");
    tokens.push(body.token);
    if (tokens.length === 3) throw new Error("offline before commit");
    photos.push({ id: body.token });
    version++;
    if (tokens.length === 4) throw new Error("response lost after commit");
    return { version, media: [...photos] };
  },
};
const transport = load("api/direct-photo.api.ts", {
  zod: { z },
  "@/shared/api": shared,
  "@/domains/listing-draft": {},
});
const { uploadBatch, countError, photoError } = load("model/photo-upload.ts", {
  "@/shared/api": shared,
  "../api/direct-photo.api": transport,
  "./step-command.schema": { MAX_LISTING_PHOTOS: 20 },
});
const mib = 1024 * 1024;
const jpeg = (name, size) => new File([new Uint8Array(size)], name, { type: "image/jpeg" });
assert.equal(countError(0, 20), undefined);
assert.equal(countError(20, 1), "최대 20장까지 등록할 수 있어요. (현재 20장)");
assert.match(countError(4, 17), /현재 4장/);
assert.equal(photoError(jpeg("방.jpg", 10 * mib)), undefined);
assert.match(photoError(jpeg("방.jpg", 10 * mib + 1)), /10MiB/);
assert.match(photoError(new File(["x"], "방.HEIC")), /높은 호환성/);
assert.match(photoError(new File(["x"], "gif.gif", { type: "image/gif" })), /JPEG/);
for (const type of ["image/webp", "image/png"])
  assert.equal(photoError(new File(["x"], "방", { type })), undefined);
const rows = [];
const jobs = Array.from({ length: 20 }, (_, i) => {
  const file = jpeg(
    ["거실.jpg", "사진.jpg", "침실.jpg".normalize("NFD")][i] ?? i + ".jpg",
    5 * mib,
  );
  assert.equal(photoError(file), undefined);
  return {
    file,
    update: (state) => {
      rows[i] = state;
    },
  };
});
const run = (jobs) =>
  uploadBatch({
    draftId: "test",
    version,
    jobs,
    signal: new AbortController().signal,
    refresh: async () => ({ version, photos }),
    apply: () => {},
  });
await run(jobs);
assert.deepEqual(names.slice(0, 3), ["거실.jpg", "사진.jpg", "침실.jpg"]);
assert.equal(peak, 3);
assert.equal(photos.length, 18);
assert.equal(rows[1].status, "실패");
assert.equal(rows[3].status, "실패");
assert.equal(rows[4].status, "완료");
await run([jobs[1]]);
await run([jobs[3]]);
assert.equal(tokens.at(-1), tokens[2]);
assert.equal(prepares, 20);
assert.equal(sends, 21);
assert.equal(photos.length, 20);
assert.equal(new Set(photos.map((p) => p.id)).size, 20);
assert.ok(rows.every((row) => row.status === "완료"));
console.log("Draft photo upload checks passed");
