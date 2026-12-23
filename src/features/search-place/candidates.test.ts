import assert from "node:assert/strict";
import { test } from "node:test";

import type { Place, PlaceSearchResult } from "@/domains/place";
import type { DistrictFallback } from "@/domains/room";

import { groupsFor, highlightedParts, label } from "./candidates";

const point = { latitude: 37, longitude: 127 };
const landmark = { ...point, placeId: "a", regionName: "공릉" };
function station(name: string, placeId = name): Place {
  return { ...landmark, type: "subway", name, placeId, lines: [] };
}
function region(name: string, fullName: string): Place {
  return {
    type: "region",
    regionCode: fullName,
    center: point,
    bounds: { north: 38, south: 36, east: 128, west: 126 },
    name,
    fullName,
  };
}
const result: PlaceSearchResult = {
  partial: false,
  providerLimited: false,
  unavailableSources: [],
  items: [
    station("광운대역"),
    station("공릉역"),
    station("화랑대역"),
    station("태릉입구역"),
    station("노원역"),
    station("노원구청역"),
    station("홍대입구역"),
    { ...landmark, type: "university", name: "광운대학교" },
    { ...landmark, type: "university", name: "서울과학기술대학교" },
    region("노원구", "서울 노원구"),
    region("중구", "서울 중구"),
    region("중구", "부산 중구"),
  ],
};
function names(term: string, data = result, districts: DistrictFallback[] = []) {
  return groupsFor(term, data, districts).flatMap((group) => group.items.map(label));
}
void test("직접 일치만 유지하며 검색어의 공백과 한글 조합을 정규화한다", () => {
  assert.deepEqual(names(" 공 릉 ".normalize("NFD")), ["공릉역"]);
  assert.deepEqual(names("광운대"), ["광운대학교", "광운대역"]);
  assert.deepEqual(names("광운대역"), ["광운대역"]);
  assert.deepEqual(names("서울과기대"), []);
  assert.deepEqual(names("홍대"), ["홍대입구역"]);
  assert.deepEqual(names("   "), []);
  assert.deepEqual(highlightedParts("A bc 대학교", "AB C"), ["", "A bc", " 대학교"]);
});
void test("지역 전체 일치는 동명 구를 상위 지역으로 구분하고 구청역을 제외한다", () => {
  assert.deepEqual(names("노원구"), ["서울 노원구"]);
  assert.deepEqual(names("중구"), ["서울 중구", "부산 중구"]);
  assert.deepEqual(names("부산중구"), ["부산 중구"]);
  const partial: PlaceSearchResult = {
    ...result,
    partial: true,
    unavailableSources: ["region"],
    items: [station("노원구청역")],
  };
  assert.deepEqual(names("노원구", partial), []);
  assert.deepEqual(
    names("덕양구", partial, [
      {
        type: "districtFallback",
        sido: "경기",
        sigungu: "고양시 덕양구",
        label: "경기 고양시 덕양구",
      },
    ]),
    ["경기 고양시 덕양구"],
  );
});
void test("노선 미확인 동명 후보는 입력 순서와 개수를 유지한다", () => {
  const items = Array.from({ length: 201 }, (_, i) => station("같은역", String(i)));
  assert.deepEqual(groupsFor("같은", { ...result, items }, [])[0].items, items);
});

void test("노원역 4·7호선을 한 행으로 묶고 첫 좌표, 다른 지역과 공릉역을 보존한다", () => {
  const first = {
    ...landmark,
    type: "subway" as const,
    regionName: "서울 노원구",
    name: "노원역",
    lines: ["4호선"],
  };
  const other = { ...first, regionName: "다른 지역" };
  const gongneung = { ...first, name: "공릉역", lines: ["7호선"] };
  const stations = {
    ...result,
    items: [
      first,
      gongneung,
      { ...first, latitude: 37.001, placeId: "b", lines: ["7호선", "4호선"] },
      other,
    ],
  };
  const merged = { ...first, lines: ["4호선", "7호선"] };
  assert.deepEqual(groupsFor("역", stations, [])[0].items, [merged, gongneung, other]);
  assert.deepEqual(groupsFor("노원역 7호선", stations, [])[0].items, [merged]);
  assert.deepEqual(first.lines, ["4호선"]);
});
