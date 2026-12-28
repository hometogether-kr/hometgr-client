import assert from "node:assert/strict";
import { test } from "node:test";

import { roomsInBounds } from "./pending-rooms";

const bounds = { south: 37.5, north: 37.6, west: 127, east: 127.1 };
const southWest = { id: "a", latitude: 37.5, longitude: 127 };
const northEast = { id: "b", latitude: 37.6, longitude: 127.1 };
const stacked = { ...northEast, id: "c" };
const items = [southWest, northEast, stacked];

void test("네 경계와 동일 위치의 매물을 기존 카드 순서로 유지한다", () => {
  assert.deepEqual(roomsInBounds(items, bounds), items);
  assert.deepEqual(roomsInBounds(items, { ...bounds, south: 37.51 }), [northEast, stacked]);
  assert.deepEqual(roomsInBounds(items, { ...bounds, north: 37.59 }), [southWest]);
  assert.deepEqual(roomsInBounds(items, { ...bounds, west: 127.01 }), [northEast, stacked]);
  assert.deepEqual(roomsInBounds(items, { ...bounds, east: 127.09 }), [southWest]);
});

void test("멀리 이동했다 돌아와도 마지막 성공 응답에서 다시 계산한다", () => {
  assert.deepEqual(roomsInBounds(items, { ...bounds, west: 128, east: 129 }), []);
  assert.deepEqual(roomsInBounds(items, bounds), [southWest, northEast, stacked]);
});
