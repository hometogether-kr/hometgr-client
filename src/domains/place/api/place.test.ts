import assert from "node:assert/strict";
import { test } from "node:test";

import { fetchPlaces, placeQueryKeys } from "./place.api";

void test("장소 검색은 한글 정규화 후 요청하고 노선과 공급처 상태를 보존한다", async (t) => {
  const station = {
    type: "subway",
    placeId: "s",
    name: "홍대입구역",
    regionName: "서울 마포구",
    latitude: 37.56,
    longitude: 126.92,
  };
  const lines = ["2호선", "공항철도", "경의중앙선"];
  const data = {
    items: [
      { ...station, lines },
      { ...station, placeId: "unknown", lines: [] },
      { ...station, placeId: "legacy" },
    ],
    partial: true,
    providerLimited: true,
    unavailableSources: ["region"],
  };
  const request = t.mock.method(globalThis, "fetch", (url: string) => {
    assert.equal(new URL(url, "https://local.invalid").searchParams.get("keyword"), "홍대입구역");
    return Promise.resolve(Response.json(data));
  });
  assert.deepEqual((await fetchPlaces("  ")).items, []);
  assert.equal(request.mock.callCount(), 0);
  const term = " 홍대입구역 ".normalize("NFD");
  assert.deepEqual(placeQueryKeys.search(term), placeQueryKeys.search("홍대입구역"));
  const result = await fetchPlaces(term);
  assert.deepEqual(result, {
    ...data,
    items: [data.items[0], data.items[1], { ...data.items[2], lines: [], linesUnavailable: true }],
  });
});

void test("검색 취소는 AbortError를 전달하고 HTTP 503을 무결과로 바꾸지 않는다", async (t) => {
  const controller = new AbortController();
  t.mock.method(globalThis, "fetch", (_url: string, init: RequestInit) => {
    init.signal?.throwIfAborted();
    return Promise.resolve(Response.json({}, { status: 503 }));
  });
  controller.abort();
  await assert.rejects(fetchPlaces("공릉", controller.signal), { name: "AbortError" });
  await assert.rejects(fetchPlaces("광운대"), { status: 503, kind: "server" });
});

void test("100자 초과는 서버로 보내지 않고 같은 노선은 원문 순서로 한 번만 표시한다", async (t) => {
  const station = {
    type: "subway",
    placeId: "test",
    name: "홍대입구역",
    regionName: "서울 마포구",
    latitude: 37.55,
    longitude: 126.92,
    lines: ["공항철도", "2호선", "공항철도"],
  };
  const request = t.mock.method(globalThis, "fetch", () =>
    Promise.resolve(
      Response.json({
        items: [station],
        partial: false,
        providerLimited: false,
        unavailableSources: [],
      }),
    ),
  );
  await assert.rejects(fetchPlaces("가".repeat(101)), { kind: "validation" });
  assert.equal(request.mock.callCount(), 0);
  const { items } = await fetchPlaces("홍대");
  assert.deepEqual(items, [{ ...station, lines: ["공항철도", "2호선"] }]);
});

void test("행정 경계가 없는 지역은 name: 식별자와 단일 매물의 분포 출처를 보존한다", async (t) => {
  const region = {
    type: "region",
    regionCode: "name:경기도 고양시 덕양구",
    name: "고양시 덕양구",
    fullName: "경기도 고양시 덕양구",
    boundsSource: "rooms",
    bounds: { north: 37.65, south: 37.65, east: 126.82, west: 126.82 },
    center: { latitude: 37.65, longitude: 126.82 },
  };
  const padded = {
    ...region,
    regionCode: "41281",
    bounds: { north: 37.655, south: 37.645, east: 126.825, west: 126.815 },
  };
  const data = {
    items: [region, padded],
    partial: false,
    providerLimited: false,
    unavailableSources: [],
  };
  t.mock.method(globalThis, "fetch", () => Promise.resolve(Response.json(data)));
  assert.deepEqual(await fetchPlaces("덕양구"), data);
  region.bounds.north = 37.6;
  await assert.rejects(fetchPlaces("덕양구"), { kind: "contract" });
});

void test("역명에서 일치하는 호선만 분리하고 서로 다른 승강장 좌표와 ID를 유지한다", async (t) => {
  const station = { type: "subway", regionName: "서울 노원구", latitude: 37.62, longitude: 127.07 };
  const items = [
    { ...station, placeId: "a", name: "공릉역 7호선", lines: ["7호선"] },
    { ...station, placeId: "b", name: "노원역 4호선", lines: ["4호선"] },
    { ...station, placeId: "c", name: "노원역 7호선", latitude: 37.65, lines: ["7호선"] },
    { ...station, placeId: "d", name: "서울역 공항철도", lines: ["공항철도", "4호선"] },
    { ...station, placeId: "e", name: "서울역 1호선", lines: [] },
  ];
  t.mock.method(globalThis, "fetch", () =>
    Promise.resolve(
      Response.json({ items, partial: false, providerLimited: false, unavailableSources: [] }),
    ),
  );
  const result = await fetchPlaces("역");
  const names = ["공릉역", "노원역", "노원역", "서울역", "서울역 1호선"];
  assert.deepEqual(
    result.items,
    items.map((item, i) => ({ ...item, name: names[i] })),
  );
});
