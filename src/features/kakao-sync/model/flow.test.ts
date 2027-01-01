import assert from "node:assert/strict";
import { test } from "node:test";

import { parseAuthReturnPath } from "@/shared/lib/auth-return";

import {
  autoCallbackSchema,
  legacyCallbackSchema,
  syncCallbackSchema,
} from "../api/attempt.schema";
import { attemptTarget, completedPath } from "./return-target";

const id = "00000000-0000-4000-8000-000000000001";
const pending = { attemptId: id, status: "PENDING", missing: ["EMAIL_UNVERIFIED"] };
const owner = {
  accessToken: "test-access",
  refreshToken: "test-refresh",
  onboardingRequired: false,
  user: {
    id,
    name: null,
    phone: null,
    email: null,
    role: "student",
    introduction: null,
    onboardingCompletedAt: null,
  },
};

void test("자동 로그인은 가입과 동의를 마친 일반 회원의 전용 완료 응답만 허용한다", () => {
  const complete = { ...owner, autoLoginStatus: "COMPLETED" };
  assert.equal(autoCallbackSchema.safeParse(complete).success, true);
  assert.equal(legacyCallbackSchema.safeParse(complete).success, false);
  for (const value of [
    owner,
    { ...complete, onboardingRequired: true },
    { ...complete, user: { ...owner.user, role: "admin" } },
    { ...complete, flowStatus: "CONSENT_REQUIRED" },
    { ...complete, accessToken: "" },
  ])
    assert.equal(autoCallbackSchema.safeParse(value).success, false);
});

void test("직접 로그인 전환 응답은 세션을 발급하지 않는다", () => {
  for (const reason of ["NOT_REGISTERED", "CONSENT_REQUIRED", "AUTHENTICATION_FAILED"]) {
    const result = autoCallbackSchema.parse({
      ...owner,
      autoLoginStatus: "MANUAL_LOGIN_REQUIRED",
      reason,
    });
    assert.equal("accessToken" in result, false);
    assert.equal("refreshToken" in result, false);
  }
});

void test("가입 보류와 취소 결과는 세션으로 해석하지 않는다", () => {
  const signup = syncCallbackSchema.parse({ ...pending, ...owner, flowStatus: "SIGNUP_PENDING" });
  assert.equal("accessToken" in signup, false);
  const cancelled = syncCallbackSchema.parse({ attemptId: id, ...owner, flowStatus: "CANCELED" });
  assert.equal("refreshToken" in cancelled, false);
  assert.equal(
    legacyCallbackSchema.safeParse({ ...owner, flowStatus: "SIGNUP_PENDING" }).success,
    false,
  );
  assert.equal(legacyCallbackSchema.safeParse(owner).success, true);
});

void test("기존 회원의 필수 동의 보류에는 본인 세션이 있어야 한다", () => {
  const result = { ...pending, flowStatus: "CONSENT_REQUIRED" };
  assert.equal(syncCallbackSchema.safeParse(result).success, false);
  assert.equal(syncCallbackSchema.safeParse({ ...result, ...owner }).success, true);
  assert.equal(
    syncCallbackSchema.safeParse({ ...result, ...owner, flowStatus: "COMPLETED" }).success,
    false,
  );
});

void test("완료 응답의 신규 회원 여부만 가입 안내에 사용한다", () => {
  const complete = { ...owner, attemptId: id, status: "COMPLETED", flowStatus: "COMPLETED" };
  for (const isNewMember of [true, false, undefined]) {
    const result = syncCallbackSchema.parse({ ...complete, isNewMember });
    assert.equal(result.flowStatus, "COMPLETED");
    assert.equal(result.isNewMember, isNewMember === true);
  }
  assert.equal(syncCallbackSchema.safeParse({ ...complete, isNewMember: "false" }).success, false);
  for (const flowStatus of ["SIGNUP_PENDING", "CANCELED", "CONSENT_REQUIRED"]) {
    const result = syncCallbackSchema.parse({
      ...owner,
      ...pending,
      flowStatus,
      isNewMember: true,
    });
    assert.equal("isNewMember" in result, false);
  }
});

void test("가입을 마치면 예약 신청을 재실행하지 않고 매물로 돌아간다", () => {
  const path = `/rooms/${id}/reservations/new`;
  const attempt = attemptTarget(path, false);
  assert.deepEqual(attempt, { kind: "listing", id });
  assert.equal(completedPath(path, attempt), `/rooms/${id}`);
  assert.equal(completedPath("/mypage", null), "/mypage");
});

void test("기존 회원의 직접 로그인 전환은 서버에서 확인한 같은 매물의 신청 화면만 복원한다", () => {
  const other = "00000000-0000-4000-8000-000000000002";
  for (const kind of ["reservations", "contracts"]) {
    const path = `/rooms/${id}/${kind}/new`;
    const options = { resumeApplication: true };
    assert.equal(completedPath(path + "?submit=true", { kind: "listing", id }, options), path);
    assert.equal(completedPath(path, { kind: "listing", id: other }, options), "/rooms/" + other);
    assert.equal(completedPath(path, null, options), "/rooms/" + id);
  }
});

void test("로그인한 소유자의 초안을 서버에서 확인해야 작성 단계로 돌아간다", () => {
  const path = `/listing/new/steps/4?draftId=${id}`;
  assert.equal(attemptTarget(path, false), undefined);
  const target = attemptTarget(path, true);
  assert.deepEqual(target, { kind: "hostDraft", id });
  assert.equal(completedPath(path, target), path);
  assert.equal(completedPath(path, null), "/listing/new");
});

void test("외부 주소, 인증 순환, API 요청을 복귀 경로로 쓰지 않는다", () => {
  for (const value of [
    "//example.com",
    "/rooms/..//example.com",
    "/\\example.com",
    "/rooms/../login",
    "/auth/kakao",
    "/auth/kakao/continue",
    "/api/auth/logout",
    "/onboarding/terms",
  ]) {
    assert.equal(parseAuthReturnPath(value), null);
  }
});
