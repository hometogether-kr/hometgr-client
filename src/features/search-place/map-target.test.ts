import assert from "node:assert/strict";
import { test } from "node:test";

import { placeMapHref, readMapTarget } from "./map-target";

void test("역과 대학의 한글 이름 및 좌표를 지도에 손실 없이 전달한다", () => {
  for (const type of ["university", "subway"] as const) {
    const place = {
      type,
      name: "가 & 나",
      placeId: "1",
      regionName: "서울",
      lines: [],
      latitude: 37.6255427648558,
      longitude: 127.073033585328,
    };
    const url = new URL(placeMapHref(place), "https://example.invalid");
    assert.equal(url.pathname, "/rooms/map");
    assert.deepEqual(readMapTarget(url.searchParams), {
      type: "landmark",
      label: place.name,
      center: { latitude: place.latitude, longitude: place.longitude },
    });
  }
});

void test("구 목록 보완 결과는 주소로 넘기고 잘못된 좌표는 무시한다", () => {
  const url = new URL(
    placeMapHref({ type: "districtFallback", sido: "서울", sigungu: "중구", label: "중구" }),
    "https://example.invalid",
  );
  assert.deepEqual(readMapTarget(url.searchParams), { type: "region", fullName: "서울 중구" });
  for (const query of [
    "lat=&lng=127",
    "lat=37",
    "lat=91&lng=127",
    "lat=37&lng=-181",
    "lat=NaN&lng=126",
  ]) {
    assert.equal(readMapTarget(new URLSearchParams("place=test&" + query)), null);
  }
});
