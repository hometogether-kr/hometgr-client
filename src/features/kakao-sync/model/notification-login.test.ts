import assert from "node:assert/strict";
import { test } from "node:test";

import { isKakaoTalk, isNotificationEntry, notificationTarget } from "./notification-login";

const id = "00000000-0000-4000-8000-000000000001";

void test("게스트·집주인의 방문예약과 계약 상세만 복원하고 조회용 문서 보기만 유지한다", () => {
  for (const mode of ["guest", "host"]) {
    const prefix = mode === "host" ? "/host" : "";
    const reservation = prefix + "/reservations/" + id;
    const contract = prefix + "/contracts/" + id;
    assert.deepEqual(notificationTarget(reservation + "?action=change&view=submitted"), {
      mode,
      returnTo: reservation,
    });
    assert.deepEqual(notificationTarget(contract + "?view=edit"), { mode, returnTo: contract });
    assert.deepEqual(notificationTarget(contract + "?view=document&returnTo=//other.example"), {
      mode,
      returnTo: contract + "?view=document",
    });
  }
});

void test("목록, 후기, 초대, 인증, 외부 주소는 자동 로그인 경로로 허용하지 않는다", () => {
  for (const path of [
    "/reservations",
    "/host/contracts",
    "/contracts/not-an-id",
    `/reservations/${id}/review`,
    `/host-contracts/open/${id}`,
    `/login?returnTo=/contracts/${id}`,
    `//other.example/contracts/${id}`,
    `/rooms/../contracts/${id}`,
    `/contracts/${id}%2Fedit`,
  ])
    assert.equal(notificationTarget(path), null);
});

void test("카카오톡 인앱만 구별하고 일반 브라우저는 제외한다", () => {
  assert.equal(isKakaoTalk("Mobile Safari KAKAOTALK 25.1.0"), true);
  assert.equal(isKakaoTalk("Android; wv) kakaotalk/25.1.0"), true);
  assert.equal(isKakaoTalk("Chrome/130 Mobile Safari"), false);
  assert.equal(isKakaoTalk(null), false);
});

void test("외부 링크의 첫 진입만 허용하고 새로고침·뒤로가기·사이트 내부 이동은 제외한다", () => {
  const url = new URL(`https://dev.hometogether.kr/contracts/${id}`);
  const entry = { name: url.href, type: "navigate" } as const;
  assert.equal(isNotificationEntry(entry, url, ""), true);
  assert.equal(isNotificationEntry(entry, url, "https://talk.kakao.com/"), true);
  assert.equal(isNotificationEntry(entry, url, url.origin + "/mypage"), false);
  assert.equal(isNotificationEntry({ ...entry, name: url.origin + "/" }, url, ""), false);
  assert.equal(isNotificationEntry({ ...entry, type: "back_forward" }, url, ""), false);
  assert.equal(isNotificationEntry({ ...entry, type: "reload" }, url, ""), false);
  assert.equal(isNotificationEntry(undefined, url, ""), false);
});
