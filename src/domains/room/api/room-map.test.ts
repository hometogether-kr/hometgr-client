import assert from "node:assert/strict";
import { test } from "node:test";

import type { RoomMapQuery } from "../model/room-map";
import { fetchRoomDistricts } from "./room-districts.api";
import { fetchMapDistricts, fetchRoomMap } from "./room-map.api";
import { roomMapParams } from "./room-map.params";
import { roomMapResponseSchema } from "./room-map.schema";
import { roomQueryKeys } from "./room-query-keys";

const query: RoomMapQuery = {
  bounds: { north: 38, south: 37, east: 128, west: 126 },
  center: { latitude: 37.5, longitude: 127 },
  filters: {},
};
const room = {
  latitude: 37.5,
  longitude: 127,
  distanceMeters: 0,
  depositKrw: null,
  monthlyRentKrw: 800000,
  roomStatus: "open",
  createdAt: "2026-01-01",
  media: [],
};

function fixture(areaTotal: number, total: number) {
  const zoom = total > 200;
  const truncated = areaTotal > 200;
  const items = Array.from({ length: zoom ? 0 : Math.min(200, areaTotal) }, (_, i) => ({
    ...room,
    id: String(i),
    matchesFilter: i < total,
    locationSummary: truncated
      ? {
          count: areaTotal,
          firstId: "0",
          depositKrw: null,
          monthlyRentKrw: 800000,
          hasMatch: total > 0,
        }
      : undefined,
  }));
  return { status: zoom ? "ZOOM_REQUIRED" : "OK", areaTotal, total, truncated, items };
}

void test("경계 건수, 조건 불일치 및 잘림을 구분하고 계약 위반은 거부한다", () => {
  for (const count of [0, 1, 21, 199, 200, 201]) roomMapResponseSchema.parse(fixture(count, count));
  for (const count of [0, 20, 200, 201]) roomMapResponseSchema.parse(fixture(300, count));
  const old = { status: "OK", total: 0, items: [] };
  const same = fixture(2, 1);
  const cut = fixture(300, 0);
  for (const invalid of [
    old,
    { ...same, total: 2 },
    { ...same, items: [same.items[0], same.items[0]] },
    { ...cut, items: cut.items.map((item) => ({ ...item, locationSummary: undefined })) },
  ]) {
    assert.equal(roomMapResponseSchema.safeParse(invalid).success, false);
  }
});

void test("네 필터 조합과 origin이 키에 반영되며 유형의 순서와 중복은 무시한다", () => {
  const keys = new Set<string>();
  for (let mask = 0; mask < 16; mask++) {
    const q: RoomMapQuery = {
      ...query,
      filters: {
        immediateOnly: mask & 1 ? true : undefined,
        preferredGender: mask & 2 ? "any" : undefined,
        availableFrom: mask & 4 ? "2027-03-15" : undefined,
        buildingTypes: mask & 8 ? ["apartment", "officetel"] : undefined,
      },
    };
    keys.add(JSON.stringify(roomQueryKeys.map(q)));
  }
  assert.equal(keys.size, 16);
  assert.notDeepEqual(
    roomQueryKeys.map(query),
    roomQueryKeys.map({ ...query, origin: query.center }),
  );
  assert.deepEqual(
    roomQueryKeys.map({ ...query, filters: { buildingTypes: ["apartment", "officetel"] } }),
    roomQueryKeys.map({
      ...query,
      filters: { buildingTypes: ["officetel", "apartment", "apartment"] },
    }),
  );
  assert.equal(roomMapParams(query).originLat, undefined);
});

void test("반복 키와 signal을 전달하고 동일 좌표의 서버 순서와 가격을 유지한다", async (t) => {
  const controller = new AbortController();
  const data = fixture(3, 1);
  data.items.reverse();
  t.mock.method(globalThis, "fetch", (url: string, init: RequestInit) => {
    const target = new URL(url, "https://local.invalid");
    assert.equal(target.pathname, "/api/bff/rooms/map");
    assert.deepEqual(target.searchParams.getAll("buildingType"), ["apartment", "officetel"]);
    assert.equal(target.searchParams.get("includeNonMatching"), "true");
    assert.equal(target.searchParams.has("level"), false);
    assert.equal(init.signal, controller.signal);
    return Promise.resolve(Response.json(data));
  });
  const result = await fetchRoomMap(
    { ...query, filters: { buildingTypes: ["officetel", "apartment"] } },
    controller.signal,
  );
  assert.deepEqual(
    result.items.map((x) => [x.id, x.matchesFilter, x.monthlyRent, x.distanceMeters]),
    [
      ["2", false, 800000, 0],
      ["1", false, 800000, 0],
      ["0", true, 800000, 0],
    ],
  );
});

void test("지도 보조 후보만 시도 기본값을 생략한다", async (t) => {
  const district = { sido: "경기도", sigungu: "고양시 덕양구", label: "덕양구" };
  const urls: string[] = [];
  t.mock.method(globalThis, "fetch", (url: string) => {
    urls.push(decodeURIComponent(url));
    return Promise.resolve(Response.json({ items: [district] }));
  });
  assert.deepEqual(await fetchMapDistricts(), [{ ...district, type: "districtFallback" }]);
  await fetchRoomDistricts();
  assert.deepEqual(urls, ["/api/bff/rooms/districts", "/api/bff/rooms/districts?sido=서울특별시"]);
});

void test("구서버의 400과 미지원 응답은 성공으로 처리하지 않는다", async (t) => {
  let status = 400;
  t.mock.method(globalThis, "fetch", () =>
    Promise.resolve(Response.json({ status: "OK", total: 0, items: [] }, { status })),
  );
  await assert.rejects(fetchRoomMap(query), { status: 400, kind: "validation" });
  status = 200;
  await assert.rejects(fetchRoomMap(query), { status: 200, kind: "contract" });
});

void test("좌표별 대표 가격·매물 수·일치 여부가 서로 모순되는 응답을 거부한다", () => {
  for (const change of [
    { count: 199 },
    { count: 301 },
    { hasMatch: false },
    { firstId: "1" },
    { monthlyRentKrw: 0 },
    { depositKrw: 0 },
  ]) {
    const data = fixture(300, 20);
    for (const item of data.items) Object.assign(item.locationSummary ?? {}, change);
    assert.equal(roomMapResponseSchema.safeParse(data).success, false);
  }
  const mixed = fixture(300, 20);
  Object.assign(mixed.items[1].locationSummary ?? {}, { count: 270 });
  assert.equal(roomMapResponseSchema.safeParse(mixed).success, false);
});

void test("경계 역전과 중심 이탈은 네트워크 요청 전 거부한다", async (t) => {
  const request = t.mock.method(globalThis, "fetch", () => Promise.resolve(Response.json({})));
  for (const changes of [
    { bounds: { ...query.bounds, north: 36 } },
    { center: { ...query.center, longitude: 130 } },
  ]) {
    await assert.rejects(fetchRoomMap({ ...query, ...changes }), { kind: "validation" });
  }
  assert.equal(request.mock.callCount(), 0);
});
