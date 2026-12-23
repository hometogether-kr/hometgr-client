import assert from "node:assert/strict";
import { test } from "node:test";

import { buildRoomFilterUrl } from "./room-filter";
import { parseRoomFilter } from "./room-filter.schema";
import { parseRoomListReturnHref } from "./room-list-navigation";

void test("기존 목록 링크와 상세 복귀는 지도에서 지원하는 조건만 유지한다", () => {
  const params = {
    q: "마포구",
    moveIn: "2027-02-01",
    gender: "female",
    type: "apartment",
    term: "months3",
    page: "4",
  };
  const target = "/rooms/map?sido=11&sigungu=11440&moveIn=2027-02-01&type=apartment&gender=female";
  assert.equal(buildRoomFilterUrl(parseRoomFilter(params)), target);
  assert.equal(parseRoomListReturnHref("/rooms?" + new URLSearchParams(params).toString()), target);
  assert.equal(
    parseRoomListReturnHref("/rooms?sido=11&type=other&type=other&gender=male"),
    "/rooms/map?gender=male",
  );
  assert.equal(parseRoomListReturnHref("/rooms?moveIn=2027-02-30&gender=invalid"), "/rooms/map");
});

void test("지도 복귀 식별자는 보존하고 잘못된 복귀 주소는 지도로 제한한다", () => {
  const map = "/rooms/map?view=b8f9088b-8021-4ed2-bd3f-5045a5387e65";
  assert.equal(parseRoomListReturnHref(map), map);
  for (const invalid of [
    undefined,
    [map],
    "/rooms",
    "//other.example",
    "/rooms/../login",
    "/rooms/1",
    "/rooms/map#x",
    "/rooms?next=//other.example",
  ]) {
    assert.equal(parseRoomListReturnHref(invalid), "/rooms/map");
  }
});

void test("개발용 모의 목록은 페이지와 미리보기 플래그를 유지한다", () => {
  assert.equal(
    buildRoomFilterUrl(parseRoomFilter({ page: "3" }), { preview: true }),
    "/rooms?page=3&preview=rooms",
  );
});
