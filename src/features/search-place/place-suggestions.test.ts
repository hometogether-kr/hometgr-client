import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";

import {
  fetchPlaceSuggestions,
  placeQueryKeys,
  type PlaceSearchResult,
  type PlaceSuggestion,
} from "@/domains/place";

import { groupsFor, hasCompleteMatch, label } from "./candidates";
import { currentSuggestions, refreshExpiredSuggestions } from "./use-place-suggestions";

const point = { latitude: 37.62, longitude: 127.07 };
const university = {
  type: "university",
  placeId: "campus",
  name: "서울과학기술대학교",
  aliases: ["서울과기대"],
  regionName: "서울 노원구",
  ...point,
} satisfies PlaceSuggestion;
const station = {
  type: "subway",
  placeId: "station",
  name: "노원역",
  aliases: [],
  regionName: "서울 노원구",
  lines: ["4호선", "7호선"],
  ...point,
} satisfies PlaceSuggestion;
const region = {
  type: "region",
  regionCode: "11350",
  fullName: "서울특별시 노원구",
  name: "노원구",
  aliases: ["서울 노원구"],
  center: point,
  bounds: { north: 38, south: 37, west: 126, east: 128 },
} satisfies PlaceSuggestion;
const dto = {
  schemaVersion: 1,
  catalogVersion: "fixture",
  validForMs: 60_000,
  complete: true,
  items: [university, station, region],
};
const empty: PlaceSearchResult = {
  items: [],
  partial: false,
  unavailableSources: [],
  providerLimited: false,
};

void test("공백 입력은 목록을 노출하지 않고 한 글자·승인 별칭·환승 노선을 찾는다", () => {
  const names = (value: string) =>
    groupsFor(value, null, [], dto.items).flatMap((group) => group.items.map(label));
  assert.deepEqual(names("   "), []);
  assert.deepEqual(names("노"), ["노원역", "서울특별시 노원구"]);
  assert.deepEqual(names(" 서울 과기대 ".normalize("NFD")), [university.name]);
  assert.deepEqual(names("노원역 7호선"), [station.name]);
  const catalog = { ...dto, expiresAt: 123 };
  assert.ok(hasCompleteMatch("노원", catalog));
  assert.ok(!hasCompleteMatch("노원", { ...catalog, complete: false }));
  assert.ok(!hasCompleteMatch("미등록", catalog));
  assert.ok(!hasCompleteMatch("노원", undefined));
});

void test("보완 결과와 지역 정확 일치, 서로 다른 캠퍼스, 동일 위치의 환승 노선을 보존한다", () => {
  const town = { ...station, name: "노원구청역", placeId: "another" };
  const sameRegion = { ...region, fullName: "서울 노원구" };
  const regions = groupsFor("노원구", { ...empty, items: [town, sameRegion] }, [], dto.items);
  assert.deepEqual(regions, [{ title: "지역", items: [region] }]);
  const campus = { ...university, placeId: "other", latitude: 37.8 };
  const transfer = { ...station, placeId: "platform", lines: ["7호선", "9호선"] };
  const mixed = { ...empty, items: [campus, transfer] };
  assert.deepEqual(groupsFor("서울과학", mixed, [], dto.items)[0].items, [university, campus]);
  assert.deepEqual(groupsFor("노원역", mixed, [], dto.items)[0].items, [
    { ...station, lines: ["4호선", "7호선", "9호선"] },
  ]);
  assert.deepEqual(station.lines, ["4호선", "7호선"]);
});

void test("BFF에서 키워드 없이 준비하고 응답 대기 시간을 차감한다. 만료 시에만 갱신한다", async (t) => {
  const client = new QueryClient();
  let now = 100000;
  t.mock.method(Date, "now", () => now);
  const request = t.mock.method(globalThis, "fetch", (path: string) => {
    assert.equal(path, "/api/bff/places/suggestions");
    now += 500;
    return Promise.resolve(Response.json(dto));
  });
  const catalog = await fetchPlaceSuggestions();
  assert.equal(catalog.expiresAt, 160000);
  client.setQueryData(placeQueryKeys.suggestions(), catalog);
  now = 159999;
  assert.deepEqual(currentSuggestions(client), catalog);
  refreshExpiredSuggestions(client);
  assert.equal(request.mock.callCount(), 1);
  now++;
  assert.equal(currentSuggestions(client), undefined);
  refreshExpiredSuggestions(client);
  refreshExpiredSuggestions(client);
  assert.equal(request.mock.callCount(), 2);
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(currentSuggestions(client)?.expiresAt, 220000);
  client.clear();
});

void test("지원하지 않는 버전·잘못된 만료·별칭·좌표·경계는 추천으로 쓰지 않는다", async (t) => {
  let payload: unknown;
  t.mock.method(globalThis, "fetch", () => Promise.resolve(Response.json(payload)));
  for (const change of [
    { schemaVersion: 2 },
    { validForMs: 60001 },
    { validForMs: 0 },
    { items: [{ ...university, aliases: null }] },
    { items: [{ ...station, longitude: 195 }] },
    { items: [{ ...region, bounds: { ...region.bounds, north: 35 } }] },
  ]) {
    payload = { ...dto, ...change };
    await assert.rejects(fetchPlaceSuggestions(), { kind: "contract" });
  }
});

void test("동일 지역의 인근 역은 노선 꼬리를 검증해 합치고 동명이역은 보존한다", () => {
  const local = { ...station, name: "공릉역", lines: ["7호선"] };
  const remote = {
    ...station,
    placeId: "kakao-1",
    name: "공릉역 7호선",
    regionName: "서울특별시 노원구",
    latitude: 37.6217,
    lines: ["7호선", "8호선"],
  };
  const different = { ...remote, placeId: "other", regionName: "서울 강북구" };
  const far = { ...remote, placeId: "far", latitude: 37.622 };
  const unknown = { ...remote, placeId: "unknown", name: "공릉역 1호선" };
  const items = [remote, different, far, unknown];
  const merged = groupsFor("공릉", { ...empty, items }, [], [local])[0].items;
  assert.deepEqual(merged, [{ ...local, lines: ["7호선", "8호선"] }, different, far, unknown]);
  assert.deepEqual(local.lines, ["7호선"]);
  const distant = { ...remote, latitude: 37.65, placeId: "distant" };
  assert.deepEqual(groupsFor("공릉", { ...empty, items: [remote, distant] }, [])[0].items, [
    remote,
    distant,
  ]);
});

void test("서울 마포구 홍대입구역의 알려진 환승 노선에만 350m를 허용한다", () => {
  const local = { ...station, name: "홍대입구역", regionName: "서울 마포구", lines: ["2호선"] };
  const rail = {
    ...local,
    name: "홍대입구역  공항철도",
    lines: ["공항철도"],
    latitude: 37.623,
    placeId: "rail",
  };
  const far = { ...rail, placeId: "far", latitude: 37.6232 };
  const unrelated = {
    ...rail,
    latitude: 37.617,
    placeId: "other",
    name: "홍대입구역",
    lines: ["5호선"],
  };
  const mixed = groupsFor("홍대", { ...empty, items: [rail, far, unrelated] }, [], [local]);
  assert.deepEqual(mixed[0].items, [{ ...local, lines: ["2호선", "공항철도"] }, far, unrelated]);
});

void test("대학은 100m 이내 정식 명칭이 같을 때만 묶고 캠퍼스명과 원거리 후보를 보존한다", () => {
  const near = {
    ...university,
    regionName: "서울특별시 노원구",
    placeId: "other",
    longitude: 127.071,
  };
  const campus = { ...near, name: university.name + " 제2캠퍼스", placeId: "campus2" };
  const far = { ...near, longitude: 127.0712, placeId: "far" };
  const mixed = groupsFor("서울과학", { ...empty, items: [near, campus, far] }, [], [university]);
  assert.deepEqual(mixed[0].items, [university, campus, far]);
});
