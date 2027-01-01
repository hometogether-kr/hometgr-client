import assert from "node:assert/strict";
import { test } from "node:test";

import { isKakaoTalk, memberLoginTarget } from "./member-login";

const id = "00000000-0000-4000-8000-000000000001";

void test("게스트·집주인의 방문예약과 계약 상세에서 조회용 문서 보기만 유지한다", () => {
  for (const mode of ["guest", "host"]) {
    const prefix = mode === "host" ? "/host" : "";
    const reservation = prefix + "/reservations/" + id;
    const contract = prefix + "/contracts/" + id;
    assert.deepEqual(memberLoginTarget(reservation + "?action=change&view=submitted"), {
      mode,
      returnTo: reservation,
    });
    assert.deepEqual(memberLoginTarget(contract + "?view=edit"), { mode, returnTo: contract });
    assert.deepEqual(memberLoginTarget(contract + "?view=document&returnTo=//other.example"), {
      mode,
      returnTo: contract + "?view=document",
    });
  }
});

void test("공개 화면, 별도 초대, 인증, 외부 주소는 자동 로그인 경로로 허용하지 않는다", () => {
  for (const path of [
    "/",
    "/rooms",
    `/rooms/${id}`,
    "/rooms/map",
    "/intro/host",
    "/room-register",
    "/terms",
    "/auth/kakao/continue",
    "/onboarding/profile",
    "/dev/kakao-sync",
    "/admin",
    "/api/auth/logout",
    "/host-contracts/access?token=secret",
    "/listing/new/steps/11",
    "/listing/manage/not-an-id",
    "/contracts/not-an-id",
    `/host/reservations/${id}/review`,
    `/contracts/${id}/review`,
    `/host-contracts/open/${id}`,
    `/login?returnTo=/contracts/${id}`,
    `//other.example/contracts/${id}`,
    `/rooms/../contracts/${id}`,
    `/contracts/${id}%2Fedit`,
  ])
    assert.equal(memberLoginTarget(path), null);
});

void test("카카오톡 인앱만 구별하고 일반 브라우저는 제외한다", () => {
  assert.equal(isKakaoTalk("Mobile Safari KAKAOTALK 25.1.0"), true);
  assert.equal(isKakaoTalk("Android; wv) kakaotalk/25.1.0"), true);
  assert.equal(isKakaoTalk("Chrome/130 Mobile Safari"), false);
  assert.equal(isKakaoTalk(null), false);
});

void test("회원 전용 화면과 매물에서 시작하는 신청은 외부·내부 진입에 같은 경로를 사용한다", () => {
  assert.deepEqual(memberLoginTarget("/mypage?mode=host"), { returnTo: "/mypage" });
  for (const path of [
    "/reservations",
    "/contracts",
    "/settlements",
    `/reservations/${id}/review`,
    `/rooms/${id}/contracts/new`,
    `/rooms/${id}/reservations/new`,
  ])
    assert.deepEqual(memberLoginTarget(path + "?action=submit"), { mode: "guest", returnTo: path });
  for (const path of [
    "/host/reservations",
    "/host/contracts",
    "/host/settlements",
    "/mypage/settlement-account",
    "/listing/new",
    "/listing/new/checklist",
    "/listing/new/complete",
    "/listing/manage",
    `/listing/manage/${id}`,
  ])
    assert.deepEqual(memberLoginTarget(path + "?token=secret"), { mode: "host", returnTo: path });
});

void test("목록 필터와 유효한 정산 조회 조건만 복귀 주소에 남긴다", () => {
  const to = (path: string) => memberLoginTarget(path)?.returnTo;
  assert.equal(
    to("/host/reservations?tab=visited&page=3&returnTo=//other"),
    "/host/reservations?status=completed&page=3",
  );
  assert.equal(to("/reservations?page=-3&status=invalid"), "/reservations");
  assert.equal(to("/host/reservations?id=" + id), "/host/reservations/" + id);
  assert.equal(to("/settlements?roundId=" + id), "/settlements");
  for (const [path, key] of [
    ["/settlements", "roundId"],
    ["/host/settlements", "payoutId"],
  ]) {
    const url = path + "?contractId=" + id + "&" + key + "=" + id;
    assert.equal(to(url + "&token=secret"), url);
  }
  assert.equal(
    to("/listing/manage?filter=" + encodeURIComponent("심사 중")),
    "/listing/manage?" + new URLSearchParams({ filter: "심사 중" }).toString(),
  );
  assert.equal(
    to("/listing/manage/" + id + "?menu=pricing&save=true"),
    "/listing/manage/" + id + "?menu=pricing",
  );
});

void test("방 등록 단계에는 유효한 초안 식별자만 허용한다", () => {
  for (let step = 1; step <= 10; step++) {
    const path = "/listing/new/steps/" + step;
    const url = path + "?draftId=" + id;
    assert.deepEqual(memberLoginTarget(url + "&submit=1"), { mode: "host", returnTo: url });
    assert.equal(memberLoginTarget(path + "?draftId=wrong")?.returnTo, "/listing/new");
  }
});
