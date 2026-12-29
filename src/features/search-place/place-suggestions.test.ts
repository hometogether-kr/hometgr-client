import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";

import { fetchPlaceSuggestions, type Place, placeQueryKeys } from "@/domains/place";

import { groupsFor, label } from "./candidates";
import { currentSuggestions, refreshSuggestions } from "./use-place-suggestions";

const point = { latitude: 37.62, longitude: 127.07 };
const university = {
  type: "university",
  placeId: "campus",
  name: "서울과학기술대학교",
  regionName: "서울 노원구",
  ...point,
} satisfies Place;
const station = {
  type: "subway",
  placeId: "station",
  name: "노원역",
  regionName: "서울 노원구",
  lines: ["4호선", "7호선"],
  ...point,
} satisfies Place;
const region = {
  type: "region",
  regionCode: "11350",
  fullName: "서울특별시 노원구",
  name: "노원구",
  center: point,
  bounds: { north: 38, south: 37, west: 126, east: 128 },
} satisfies Place;
const dto = {
  schemaVersion: 1,
  catalogVersion: "fixture",
  items: [university, station, region],
};
void test("공백 입력은 목록을 노출하지 않고 한 글자·정식 명칭만 검색한다", () => {
  const names = (value: string) =>
    groupsFor(value, dto.items).flatMap((group) => group.items.map(label));
  assert.deepEqual(names("   "), []);
  assert.deepEqual(names("노"), ["노원역", "서울특별시 노원구"]);
  assert.deepEqual(names(" 서울 과기대 ".normalize("NFD")), []);
  assert.deepEqual(names("노원역 7호선"), []);
  assert.deepEqual(names("7호선"), []);
  assert.deepEqual(names("서울과학"), [university.name]);
});

void test("서버가 구분한 인접 캠퍼스와 동명이역을 유지하고 노선을 검색어로 쓰지 않는다", () => {
  const campus = { ...university, placeId: "other", latitude: 37.6201 };
  const other = { ...station, placeId: "otherStation", lines: ["9호선"] };
  const mixed = [...dto.items, campus, other];
  assert.deepEqual(groupsFor("서울과학", mixed)[0].items, [university, campus]);
  assert.deepEqual(groupsFor("노원역", mixed)[0].items, [station, other]);
  assert.deepEqual(groupsFor("9호선", mixed), []);
});

void test("검색창 재진입 시 요청을 공유하고 갱신 중 이전 목록, 완료 후 새 목록을 쓴다", async (t) => {
  const client = new QueryClient();
  const previous = { catalogVersion: dto.catalogVersion, items: [station] };
  client.setQueryData(placeQueryKeys.suggestions(), previous);
  const request = t.mock.method(globalThis, "fetch", (path: string) => {
    assert.equal(path, "/api/bff/places/suggestions");
    return Promise.resolve(Response.json(dto));
  });
  const first = refreshSuggestions(client);
  const second = refreshSuggestions(client);
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(currentSuggestions(client), previous);
  await Promise.all([first, second]);
  assert.deepEqual(currentSuggestions(client)?.items, dto.items);
  client.clear();
});

void test("지원하지 않는 버전·잘못된 노선·좌표·경계는 추천으로 쓰지 않는다", async (t) => {
  let payload: unknown;
  t.mock.method(globalThis, "fetch", () => Promise.resolve(Response.json(payload)));
  for (const change of [
    { schemaVersion: 2 },
    { items: [{ ...station, lines: undefined }] },
    { items: [{ ...region, center: { latitude: 36, longitude: 127 } }] },
    { items: [{ ...station, longitude: 195 }] },
    { items: [{ ...region, bounds: { ...region.bounds, north: 35 } }] },
  ]) {
    payload = { ...dto, ...change };
    await assert.rejects(fetchPlaceSuggestions(), { kind: "contract" });
  }
});

void test("시범 목록의 매물 기반 범위 및 빈 목록을 처리한다", async (t) => {
  const item = { ...region, boundsSource: "rooms" };
  let items = [item];
  t.mock.method(globalThis, "fetch", () => Promise.resolve(Response.json({ ...dto, items })));
  assert.deepEqual((await fetchPlaceSuggestions()).items, [item]);
  items = [];
  assert.deepEqual((await fetchPlaceSuggestions()).items, []);
});

void test("받침 입력 중인 음절은 조합 중에만 부분 일치로 유지한다", () => {
  const item = { ...university, name: "광운대학교" };
  for (const query of ["과", "광ㅇ", "광우", "광운ㄷ"]) {
    assert.deepEqual(groupsFor(query, [item], true)[0].items, [item]);
    assert.deepEqual(groupsFor(query, [item]), []);
  }
});
