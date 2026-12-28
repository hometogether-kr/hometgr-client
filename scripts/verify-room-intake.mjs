import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Offline verification: every upstream request is replaced before loading sources.
// The hook harness checks event/state logic; it does not render React or a browser.
const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(resolve(root, "package.json"));
const ts = require("typescript");
const originalFetch = globalThis.fetch;
let checks = 0;
const check = (actual, expected, message) => {
  assert.deepEqual(actual, expected, message);
  checks++;
};

function createLoader(overrides = {}) {
  const modules = new Map();
  function load(filename) {
    const target = [filename, filename + ".ts", resolve(filename, "index.ts")].find(
      (candidate) => candidate.endsWith(".ts") && existsSync(candidate),
    );
    assert.ok(target, "Missing source: " + filename);
    if (modules.has(target)) return modules.get(target).exports;
    const loadedModule = { exports: {} };
    modules.set(target, loadedModule);
    const result = ts.transpileModule(readFileSync(target, "utf8"), {
      fileName: target,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
      reportDiagnostics: true,
    });
    assert.deepEqual(result.diagnostics ?? [], [], "Syntax: " + target);
    const localRequire = (name) => {
      if (name in overrides) return overrides[name];
      if (name === "server-only") return {};
      if (name.startsWith("@/")) return load(resolve(root, "src", name.slice(2)));
      if (name.startsWith(".")) return load(resolve(dirname(target), name));
      return require(name);
    };
    new Function("require", "module", "exports", result.outputText)(
      localRequire,
      loadedModule,
      loadedModule.exports,
    );
    return loadedModule.exports;
  }
  return (path) => load(resolve(root, path));
}

globalThis.fetch = () => {
  throw new Error("Unexpected network request");
};
const load = createLoader();
const sharedApi = load("src/shared/api");
const { ApiError, toApiError } = sharedApi;
const { roomIntakeRequestSchema } = load("src/features/register-room/api/room-intake.schema.ts");
const { toRoomIntakeRequest } = load("src/features/register-room/api/room-intake.mapper.ts");
const { createRoomIntake } = load("src/features/register-room/api/create-room-intake.api.ts");
const { getRoomIntakeErrorMessage } = load("src/features/register-room/model/room-intake-error.ts");
const { initialRegistrationValues } = load("src/features/register-room/model/room-intake.types.ts");
const form = {
  ...initialRegistrationValues,
  registrantRelationship: "familyProxy",
  areaName: " 공릉동 ",
  apartmentName: " 예시아파트 ",
  totalRoomCount: 3,
  residentCount: 0,
  options: ["wifi", "bed"],
  kitchenUsage: "available",
  washingMachineUsage: "negotiable",
  bathroomUsage: "shared",
  monthlyRent: "45.5",
  noDeposit: true,
  decideLater: true,
  contactName: " 대리인 ",
  contactPhone: "010-1234-5678",
};
const submission = {
  values: form,
  requestId: "00000000-0000-4000-8000-000000000001",
  consentAgreed: true,
};
const payload = toRoomIntakeRequest(submission);
const receipt = {
  id: "00000000-0000-4000-8000-000000000002",
  status: "received",
  createdAt: "2026-12-02T00:00:00.000Z",
};
const errorBody = (status, code) => ({
  statusCode: status,
  message: "Synthetic failure",
  error: "Conflict",
  ...(code ? { code } : {}),
  path: "/room-intakes",
  timestamp: receipt.createdAt,
});
const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers });
const origin = "http://localhost:3025";
function request(body = payload, headers = {}, url = origin + "/api/room-intakes") {
  return new Request(url, {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...headers },
    body:
      typeof body === "string" || body instanceof ReadableStream || body instanceof Uint8Array
        ? body
        : JSON.stringify(body),
    ...(body instanceof ReadableStream ? { duplex: "half" } : {}),
  });
}

let upstreamCalls = [];
let upstream = () => json(receipt, 201);
function loadRelay(appBaseUrl) {
  return createLoader({
    "@/shared/config/env.server": { getServerEnv: () => ({ APP_BASE_URL: appBaseUrl }) },
    "@/shared/api/server": {
      backendFetch: async (path, init) => {
        upstreamCalls.push({ path, init });
        return upstream(path, init);
      },
    },
  })("src/app/api/room-intakes/route.ts");
}
const { POST } = loadRelay(origin);

function hookHarness(submitRegistration) {
  const slots = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [
        slots[index],
        (value) => {
          slots[index] = typeof value === "function" ? value(slots[index]) : value;
        },
      ];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = { current: initial };
      return slots[index];
    },
  };
  const { useRoomRegistration: runRegistrationHook } = createLoader({
    react,
    "@/shared/api": sharedApi,
  })("src/features/register-room/model/use-room-registration.ts");
  const render = () => {
    cursor = 0;
    return runRegistrationHook(submitRegistration ? { submitRegistration } : undefined);
  };
  function fill() {
    for (const [key, value] of Object.entries(form)) render().updateValue(key, value);
    for (let i = 0; i < 7; i++) render().advance();
    check(render().step, 6, "seven steps");
    check(render().consentOpen, true, "valid form opens consent");
  }
  return { render, fill };
}

try {
  check(payload.location, { areaName: "공릉동", apartmentName: "예시아파트" }, "trim location");
  check(payload.contact, { name: "대리인", phone: "+821012345678" }, "proxy contact normalization");
  check(
    payload.pricing,
    {
      monthlyRent: { kind: "amount", amountKrw: 455000 },
      deposit: { kind: "none" },
      maintenanceFee: { kind: "undecided" },
    },
    "all three price states",
  );
  check(payload.household.residentCount, 0, "zero residents retained");
  check(
    payload.privacyConsent,
    { agreed: true, version: "room_intake_privacy_v1" },
    "actual consent and API version",
  );
  check(
    toRoomIntakeRequest({
      ...submission,
      values: { ...form, apartmentName: "가".normalize("NFD") },
    }).location.apartmentName,
    "가",
    "NFC normalization",
  );
  assert.throws(() =>
    toRoomIntakeRequest({ ...submission, values: { ...form, decideLater: false } }),
  );
  checks++;
  const invalid = [
    { requestId: "invalid" },
    { formVersion: "old" },
    { source: "browser" },
    { privacyConsent: { agreed: false, version: "room_intake_privacy_v1" } },
    { privacyConsent: { agreed: true, version: "old" } },
    { location: { ...payload.location, apartmentName: " " } },
    { location: { ...payload.location, apartmentName: "x".repeat(161) } },
    { location: { ...payload.location, apartmentName: "a" + String.fromCharCode(0) } },
    { household: { totalRoomCount: "3", residentCount: 0 } },
    { household: { totalRoomCount: 3, residentCount: -1 } },
    { household: { totalRoomCount: 3, residentCount: null } },
    { guestSpace: { offeredRoomCount: 4, options: ["none"] } },
    { guestSpace: { offeredRoomCount: 1.5, options: ["none"] } },
    { guestSpace: { offeredRoomCount: 1, options: ["none", "bed"] } },
    { guestSpace: { offeredRoomCount: 1, options: ["bed", "bed"] } },
    { guestSpace: { offeredRoomCount: 1, options: [] } },
    { pricing: { ...payload.pricing, monthlyRent: { kind: "none" } } },
    { pricing: { ...payload.pricing, monthlyRent: { kind: "amount", amountKrw: 0 } } },
    { pricing: { ...payload.pricing, monthlyRent: { kind: "amount", amountKrw: "45" } } },
    { pricing: { ...payload.pricing, monthlyRent: { kind: "amount", amountKrw: 100000001 } } },
    { pricing: { ...payload.pricing, deposit: { kind: "none", amountKrw: 0 } } },
    { pricing: { ...payload.pricing, maintenanceFee: { kind: "undecided", amountKrw: null } } },
    { contact: { name: "", phone: "01012345678" } },
    { contact: { name: "example", phone: "02-123-4567" } },
  ];
  for (const patch of invalid)
    check(
      roomIntakeRequestSchema.safeParse({ ...payload, ...patch }).success,
      false,
      "invalid request: " + JSON.stringify(patch),
    );
  check(
    toApiError(409, errorBody(409, "ROOM_INTAKE_REQUEST_ID_REUSED")).code,
    "ROOM_INTAKE_REQUEST_ID_REUSED",
    "application error code retained",
  );
  check(toApiError(409, errorBody(409)).code, "Conflict", "legacy error fallback retained");

  for (const status of [201, 200]) {
    upstream = () =>
      json({ ...receipt, contactPhone: "must-not-leak" }, status, {
        "Set-Cookie": "must-not-leak",
      });
    const response = await POST(
      request(payload, {
        authorization: "Bearer browser",
        cookie: "session=browser",
        "x-forwarded-for": "spoofed",
      }),
    );
    check(response.status, status, "preserve create/replay status");
    check(await response.json(), receipt, "public receipt excludes personal data");
    check(response.headers.get("cache-control"), "no-store", "receipt never cached");
    check(response.headers.get("set-cookie"), null, "upstream cookie not forwarded");
    const sent = upstreamCalls.at(-1);
    check(sent.path, "/room-intakes", "fixed backend path");
    check(
      sent.init.headers,
      { "Content-Type": "application/json" },
      "no token, cookie or IP forwarding",
    );
    check(sent.init.redirect, "error", "no upstream redirect");
    check(JSON.parse(sent.init.body), payload, "request identity preserved");
  }
  upstream = () => json(receipt, 201);
  check(
    (await POST(request(payload, {}, "http://127.0.0.1:3025/api/room-intakes"))).status,
    201,
    "configured web origin is independent of Next.js internal hostname normalization",
  );
  const unavailable = createLoader({
    "@/shared/config/env.server": {
      getServerEnv: () => {
        throw new Error("Synthetic missing configuration");
      },
    },
    "@/shared/api/server": {
      backendFetch: () => {
        throw new Error("Unexpected upstream request");
      },
    },
  })("src/app/api/room-intakes/route.ts");
  check(
    (await unavailable.POST(request())).status,
    503,
    "missing configuration does not pretend to accept a submission",
  );
  const apex = "https://hometogether.kr";
  const www = "https://www.hometogether.kr";
  const dev = "https://dev.hometogether.kr";
  const production = loadRelay(apex);
  const development = loadRelay(dev);
  for (const [relay, browserOrigin] of [
    [production, www],
    [production, apex],
    [loadRelay(www), apex],
    [development, dev],
  ]) {
    const response = await relay.POST(
      request(payload, { origin: browserOrigin }, browserOrigin + "/api/room-intakes"),
    );
    check(response.status, 201, "allow room intake from " + browserOrigin);
  }
  const beforeInvalid = upstreamCalls.length;
  for (const disallowed of [
    dev,
    "http://www.hometogether.kr",
    www + ":8080",
    www + ".example",
    "null",
  ]) {
    const response = await production.POST(request(payload, { origin: disallowed }));
    check(response.status, 403, "reject untrusted room intake origin " + disallowed);
  }
  check((await development.POST(request(payload, { origin: www }))).status, 403, "isolate dev");
  check((await POST(request(payload, { origin: apex }))).status, 403, "isolate localhost");
  check(
    (await POST(request(payload, { origin: "https://other.example" }))).status,
    403,
    "cross origin rejected",
  );
  const missingOrigin = request();
  missingOrigin.headers.delete("origin");
  check((await POST(missingOrigin)).status, 403, "missing origin rejected");
  check(
    (await POST(request(payload, { "content-type": "text/plain" }))).status,
    400,
    "JSON content type required",
  );
  check(
    (await POST(request(payload, {}, origin + "/api/room-intakes?status=pending"))).status,
    400,
    "query rejected",
  );
  check((await POST(request("{"))).status, 400, "malformed JSON rejected");
  check((await POST(request(new Uint8Array([0xff])))).status, 400, "invalid UTF-8 rejected");
  check(
    (await POST(request({ ...payload, unknown: true }))).status,
    400,
    "unknown fields rejected",
  );
  check(
    (await POST(request("x", { "content-length": "20000" }))).status,
    413,
    "declared size rejected",
  );
  check(
    (await POST(request("가".repeat(6000), { "content-length": "1" }))).status,
    413,
    "actual UTF-8 byte limit enforced",
  );
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(10000));
      controller.enqueue(new Uint8Array(7000));
      controller.close();
    },
  });
  check((await POST(request(stream))).status, 413, "chunked body limit enforced");
  check(upstreamCalls.length, beforeInvalid, "invalid requests never reach backend");

  for (const status of [400, 401, 403, 404, 409, 429, 500, 503]) {
    upstream = () =>
      json(
        errorBody(status, status === 409 ? "ROOM_INTAKE_REQUEST_ID_REUSED" : undefined),
        status,
        { "Retry-After": "45" },
      );
    const response = await POST(request());
    check(response.status, status, "preserve backend error status");
    check(response.headers.get("cache-control"), "no-store", "errors never cached");
    if (status === 429)
      check(response.headers.get("retry-after"), "45", "rate limit wait header retained");
    if (status === 409)
      check(
        (await response.json()).code,
        "ROOM_INTAKE_REQUEST_ID_REUSED",
        "relay preserves conflict code",
      );
  }
  upstream = () => new Response("gateway error", { status: 429, headers: { "Retry-After": "30" } });
  const nonJsonError = await POST(request());
  check(nonJsonError.status, 429, "non-JSON errors normalized");
  check(nonJsonError.headers.get("retry-after"), "30", "non-JSON rate limit header retained");
  upstream = () => {
    throw new TypeError("Synthetic offline");
  };
  check((await POST(request())).status, 502, "upstream failure normalized");
  upstream = () => json({ id: receipt.id, status: "pending" }, 201);
  check((await POST(request())).status, 502, "invalid receipt rejected");
  upstream = () => new Response(null, { status: 204 });
  check((await POST(request())).status, 502, "unexpected success rejected");

  globalThis.fetch = async (url, init) => {
    check(url, "/api/room-intakes", "client uses public relay");
    check(init.credentials, "omit", "client does not depend on session cookies");
    return json(receipt, 200);
  };
  check(await createRoomIntake(submission), receipt, "client validates replay receipt");
  globalThis.fetch = async () => json(errorBody(409, "ROOM_INTAKE_REQUEST_ID_REUSED"), 409);
  await assert.rejects(
    createRoomIntake(submission),
    (error) => error instanceof ApiError && error.code === "ROOM_INTAKE_REQUEST_ID_REUSED",
  );
  checks++;
  globalThis.fetch = async () => json({ status: "pending" }, 201);
  await assert.rejects(
    createRoomIntake(submission),
    (error) => error instanceof ApiError && error.kind === "contract",
  );
  checks++;
  check(
    getRoomIntakeErrorMessage(new ApiError("limited", { status: 429, kind: "unknown" })),
    "요청이 많아요. 잠시 후 다시 전송해 주세요.",
    "friendly rate limit guidance",
  );

  let resolvePending, rejectPending;
  const attempts = [];
  const harness = hookHarness((input) => {
    attempts.push(structuredClone(input));
    return new Promise((resolve, reject) => {
      resolvePending = resolve;
      rejectPending = reject;
    });
  });
  harness.fill();
  await harness.render().confirmRegistration();
  check(attempts.length, 0, "no submission before consent");
  harness.render().setConsentAgreed(true);
  const original = harness.render();
  const pending = original.confirmRegistration();
  await original.confirmRegistration();
  check(attempts.length, 1, "rapid duplicate prevented");
  check(harness.render().isSubmitting, true, "pending until receipt");
  const snapshot = structuredClone(harness.render().values);
  harness.render().goBack();
  harness.render().closeConsent();
  harness.render().setConsentAgreed(false);
  harness.render().updateValue("contactName", "changed");
  check(harness.render().values, snapshot, "pending edits blocked");
  check(harness.render().consentOpen, true, "pending popup cannot close");
  rejectPending(new ApiError("offline", { status: 0, kind: "network" }));
  await pending;
  check(harness.render().values, snapshot, "failure retains every input");
  check(harness.render().consentAgreed, true, "failure retains consent");
  check(harness.render().completed, false, "failure does not show completion");
  harness.render().closeConsent();
  harness.render().advance();
  const retry = harness.render().confirmRegistration();
  check(attempts[1], attempts[0], "popup reopen and retry retain request ID and input");
  const beforeSuccess = harness.render();
  resolvePending(receipt);
  await retry;
  await beforeSuccess.confirmRegistration();
  check(attempts.length, 2, "stale success handler cannot resubmit");
  check(harness.render().completed, true, "validated receipt completes flow");

  const changedAttempts = [];
  const changed = hookHarness(async (input) => {
    changedAttempts.push(structuredClone(input));
    throw new ApiError("server", { status: 502, kind: "server" });
  });
  changed.fill();
  changed.render().setConsentAgreed(true);
  await changed.render().confirmRegistration();
  changed.render().closeConsent();
  changed.render().updateValue("contactName", "새 대리인");
  check(changed.render().consentAgreed, false, "editing requires renewed consent");
  changed.render().advance();
  changed.render().setConsentAgreed(true);
  await changed.render().confirmRegistration();
  check(
    changedAttempts[0].requestId !== changedAttempts[1].requestId,
    true,
    "edited input receives a new request ID",
  );

  // Simulate a committed backend row whose first response is lost on the network.
  const rows = new Map();
  upstream = (_path, init) => {
    const body = JSON.parse(init.body);
    const existed = rows.has(body.requestId);
    rows.set(body.requestId, receipt);
    return json(receipt, existed ? 200 : 201);
  };
  let lost = true;
  globalThis.fetch = async (url, init) => {
    const response = await POST(
      new Request(origin + url, { ...init, headers: { ...init.headers, origin } }),
    );
    if (lost) {
      lost = false;
      throw new TypeError("Synthetic response loss after save");
    }
    return response;
  };
  const connected = hookHarness();
  connected.fill();
  connected.render().setConsentAgreed(true);
  await connected.render().confirmRegistration();
  check(connected.render().submissionFailed, true, "lost response remains retryable");
  await connected.render().confirmRegistration();
  check(connected.render().completed, true, "default hook uses real client and relay");
  check(rows.size, 1, "lost-response retry creates one synthetic backend record");
  console.log(`PASS: ${checks} offline room intake contract, relay, client and hook checks.`);
} finally {
  globalThis.fetch = originalFetch;
}
