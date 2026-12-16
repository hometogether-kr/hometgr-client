// node --test scripts/verify-guest-search.mjs  (Node 22.18+)
import assert from "node:assert/strict";
import test from "node:test";

import {
  assess,
  hrefFor,
  interpret,
  keyword,
  labels,
  lifestyle,
  readSearch,
} from "../src/features/discover-rooms/model/search.ts";

const now = new Date("2026-12-16T00:00:00Z");
const place = {
  id: "test",
  kind: "직장",
  name: "테스트",
  address: "서울 중랑구",
  district: "중랑구",
};
const point = { latitude: 37.6, longitude: 127.03 };
const base = {
  place,
  months: 4,
  moveIn: "2027-03-01",
  bath: "1",
  cook: "free",
  walk: "1",
  late: "1",
  rent: 430000,
};
const room = {
  neighborhood: "서울특별시 중랑구 신내동",
  monthlyRent: 430000,
  maintenance: 30000,
  cooking: "light",
  privateBath: true,
};
test("빈 검색 및 생활조건만 입력할 때 장소를 추가하지 않는다", () => {
  assert.deepEqual(interpret("", now), {});
  assert.equal(keyword("전용 욕실이 있는 방"), "");
  assert.deepEqual(interpret("주방을 쓸 수 있는 방", now), { cook: "any" });
});
test("학교와 직장명은 후보 선택 전에는 키워드다", () => {
  assert.equal(keyword("서울과기대까지 걸어갈 수 있고 주방을 쓸 수 있는 방"), "서울과기대");
  assert.equal(keyword("서울의료원 근처, 늦은 귀가"), "서울의료원");
  assert.equal(interpret("서울의료원 근처").place, undefined);
});
test("일정과 생활조건은 독립적이다", () => {
  assert.deepEqual(interpret("다음 학기 4개월 전용 욕실, 자유 조리 도보 늦은 귀가", now), {
    moveIn: "2027-03-01",
    months: 4,
    cook: "free",
    bath: "1",
    walk: "1",
    late: "1",
  });
  assert.deepEqual(interpret("2027년 3월 3일 입주 2027년 8월 7일 퇴실", now), {
    moveIn: "2027-03-03",
    moveOut: "2027-08-07",
  });
});
test("월세와 월세+관리비의 상한은 서로 다르다", () => {
  assert.deepEqual(interpret("월세 43만원 이하", now), { rent: 430000 });
  assert.deepEqual(interpret("관리비 포함 46만원 이하", now), { total: 460000 });
  assert.deepEqual(interpret("보증금 500만원, 월세 40만원 미만", now), { rent: 399999 });
  assert.equal(assess(room, { total: 460000 }).different.length, 0);
  assert.equal(assess(room, { total: 459999 }).different.length, 1);
  assert.equal(assess({ ...room, maintenance: null }, { total: 460000 }).unknown.length, 1);
});
test("자유 조리와 간단 조리를 구분하고 누락은 미확인으로 분리한다", () => {
  assert.deepEqual(assess(room, { cook: "free", bath: "1" }).different, ["간단 조리만 가능"]);
  assert.equal(assess(room, { cook: "any" }).different.length, 0);
  assert.equal(assess({}, { cook: "free", bath: "1", late: "1", walk: "1" }).unknown.length, 4);
});
test("생활조건 초기화는 희망 일정과 장소·예산을 유지한다", () => {
  assert.deepEqual(readSearch(hrefFor({ ...base, ...lifestyle })), {
    place,
    months: 4,
    moveIn: base.moveIn,
    rent: 430000,
  });
});
test("지도와 목록, 상세 복귀 후 삭제한 칩이 복구되지 않는다", () => {
  const q = readSearch(
    hrefFor({
      ...base,
      bath: undefined,
      view: "list",
      selected: "00000000-0000-4000-8000-000000000001",
    }),
  );
  assert.equal(q.bath, undefined);
  assert.equal(q.place.kind, "직장");
  assert.equal(q.cook, "free");
  assert.deepEqual(labels({ ...q, view: "map" }), labels(q));
  assert.equal(hrefFor(readSearch(hrefFor(q))), hrefFor(q));
});
test("명시적 지도 범위 적용은 원래 장소를 지우지 않는다", () => {
  const q = { ...base, area: [37.4, 126.9, 37.7, 127.4] };
  assert.deepEqual(readSearch(hrefFor(q)), q);
  assert.equal(assess(room, { area: q.area }, point).different.length, 0);
  assert.equal(assess(room, { area: q.area }, { ...point, longitude: 127.5 }).different.length, 1);
  assert.equal(assess(room, { area: q.area }).unknown.length, 1);
});
test("입주 상태와 일치 여부는 서로 독립적이다", () => {
  for (const availability of ["immediate", "scheduled", "occupied"])
    for (const cooking of ["free", "light"]) {
      const r = assess({ ...room, cooking, availability }, { cook: "free" });
      assert.equal(r.room.availability, availability);
      assert.equal(r.different.length, cooking === "free" ? 0 : 1);
    }
});
test("손상된 좌표·날짜·장소 입력을 거부한다", () => {
  for (const search of [
    "?area=garbage",
    "?area=[2,3,1,2]",
    "?moveIn=2027-02-30",
    "?moveIn=2027-03-01&moveOut=2027-01-01",
    "?place={}",
    "?rent=-1",
  ])
    assert.equal(readSearch("/rooms" + search), undefined);
});
