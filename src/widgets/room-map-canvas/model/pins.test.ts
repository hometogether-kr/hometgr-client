import assert from "node:assert/strict";
import { test } from "node:test";

import { groupRoomPins } from "./pins";

const first = {
  id: "A",
  latitude: 37.63,
  longitude: 127.08,
  deposit: 30000000,
  monthlyRent: 800000,
  matchesFilter: false,
};

void test("정확히 같은 좌표만 묶고 조건 밖 첫 가격과 ID 순서를 유지한다", () => {
  const pins = groupRoomPins([
    first,
    { ...first, id: "B", latitude: 37.630000001 },
    { ...first, id: "C", matchesFilter: true, deposit: 0 },
  ]);
  assert.equal(pins.length, 2);
  assert.deepEqual(pins[0], {
    key: "37.63,127.08",
    point: { latitude: 37.63, longitude: 127.08 },
    roomIds: ["A", "C"],
    priceLabel: "월세 3000/80",
    count: 2,
    matched: true,
  });
  assert.equal(pins[1].matched, false);
});

void test("잘린 위치는 전체 요약을 표시하고 실제 반환 ID만 선택한다", () => {
  const summary = {
    count: 201,
    firstId: "missing",
    depositKrw: null,
    monthlyRentKrw: 700000,
    hasMatch: true,
  };
  const [pin] = groupRoomPins([{ ...first, locationSummary: summary }]);
  assert.deepEqual(pin.roomIds, ["A"]);
  assert.equal(pin.count, 201);
  assert.equal(pin.priceLabel, "가격 문의");
  assert.equal(pin.matched, true);
  assert.equal(
    groupRoomPins([{ ...first, locationSummary: { ...summary, depositKrw: 0 } }])[0].priceLabel,
    "월세 0/70",
  );
});

void test("원 단위를 반올림하지 않고 만원과 누락을 구분한다", () => {
  const label = (deposit: number | null, monthlyRent: number | null) =>
    groupRoomPins([{ ...first, deposit, monthlyRent }])[0].priceLabel;
  assert.equal(label(0, 0), "월세 0/0");
  assert.equal(label(100000000, 9999), "월세 10000/0.9999");
  assert.equal(label(Number.MAX_SAFE_INTEGER, 1), "월세 900719925474.0991/0.0001");
  assert.equal(label(0, null), "가격 문의");
});

void test("빈 결과와 표시 한도까지 ID를 유실하지 않는다", () => {
  for (const size of [0, 1, 21, 199, 200]) {
    const pins = groupRoomPins(
      Array.from({ length: size }, (_, id) => ({ ...first, id: String(id) })),
    );
    assert.equal(pins.length, size ? 1 : 0);
    assert.equal(pins[0]?.roomIds.length ?? 0, size);
  }
});
