import assert from "node:assert/strict";
import { test } from "node:test";

import { missingGuidance, resultCopy } from "./guidance";

void test("제공 동의와 값 누락이 함께 오면 해당 동의부터 한 번만 안내한다", () => {
  const lines = missingGuidance([
    "KAKAO_SYNC_REQUIRED",
    "PHONE_MISSING",
    "CONSENT:phone_number",
    "EMAIL_UNVERIFIED",
  ]);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /전화번호 제공/);
  assert.match(lines[1], /이메일 인증/);
});

void test("기존 회원은 동의 취소, 비로그인 회원은 로그인 취소로 안내한다", () => {
  assert.match(resultCopy("cancelled", true)[0], /동의/);
  assert.match(resultCopy("cancelled", false)[0], /로그인/);
  assert.deepEqual(missingGuidance(["KAKAO_SYNC_REQUIRED"]), []);
});

void test("연령, 불일치, 동의 누락은 구분하고 알 수 없는 코드를 그대로 노출하지 않는다", () => {
  const details = missingGuidance([
    "UNDER_19",
    "BIRTH_REVIEW_REQUIRED",
    "TERMS:privacyCollection",
    "UNKNOWN",
  ]);
  assert.match(details[0], /19세/);
  assert.match(details[1], /본인 확인/);
  assert.match(details[2], /수집·이용/);
  assert.doesNotMatch(details[3], /UNKNOWN/);
});
