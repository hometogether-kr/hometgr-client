import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

// The input mapper is pure TypeScript. Run it with the project's compiler and synthetic drafts.
const source = readFileSync(
  new URL("../src/features/online-lease/model/form.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { formFrom, stageInput, FormIssue } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);
const room = {
  rentedRoomCount: 1,
  rentedRoomDescription: "시험 방",
  sharedSpaces: ["entrance"],
  facilities: ["washer"],
};
const newValue = { ...formFrom(room), other: true, otherText: "베란다, 건조기" };
assert.deepEqual(stageInput("rooms", newValue, room), {
  ...room,
  sharedSpaces: ["entrance", "other"],
  otherSharedSpace: "베란다, 건조기",
});
assert.throws(() => stageInput("rooms", { ...newValue, otherText: "  " }, room), FormIssue);
assert.throws(
  () => stageInput("rooms", { ...newValue, otherText: "가".repeat(101) }, room),
  FormIssue,
);

const existing = {
  ...room,
  sharedSpaces: ["entrance", "other"],
  otherSharedSpace: "베란다",
  facilities: ["washer", "other"],
  otherFacility: "건조기",
};
const restored = formFrom(existing);
assert.equal(restored.otherText, "베란다, 건조기");
assert.deepEqual(stageInput("rooms", restored, existing), existing);
assert.deepEqual(stageInput("rooms", { ...restored, otherText: "테라스" }, existing), {
  ...room,
  sharedSpaces: ["entrance", "other"],
  otherSharedSpace: "테라스",
});
assert.deepEqual(stageInput("rooms", { ...restored, other: false }, existing), room);
const bank = stageInput(
  "bank",
  { ...restored, bank: "시험 은행", account: "001-002-003", holder: "시험인" },
  {},
);
assert.equal(bank.accountNumber, "001002003");
const host = stageInput(
  "host",
  {
    ...restored,
    hostName: "시험인",
    hostAddress: "별도 주소",
    birth: "20000229",
    phone: "010-0000-0000",
  },
  {},
);
assert.equal(host.contactPhone, "01000000000");
assert.equal(host.hostBirthDate, "2000-02-29");
assert.equal(Object.hasOwn(host, "registeredPhone"), false);
console.log("온라인 임대차 입력 저장·복원 검증 통과");
