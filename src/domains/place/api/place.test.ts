import assert from "node:assert/strict";
import { test } from "node:test";

import { fetchPlaceSuggestions } from "./place.api";

void test("이전 서버의 별칭은 버리고 정식 역명과 중복 없는 노선을 반환한다", async (t) => {
  const station = {
    type: "subway",
    name: "공릉역 7호선",
    lines: ["7호선", "7호선"],
    regionName: "서울 노원구",
    placeId: "s",
    latitude: 37.62,
    longitude: 127.07,
  };
  t.mock.method(globalThis, "fetch", () =>
    Promise.resolve(
      Response.json({
        schemaVersion: 1,
        catalogVersion: "old",
        validForMs: 60000,
        complete: false,
        items: [{ ...station, aliases: ["다른역"] }],
      }),
    ),
  );
  assert.deepEqual((await fetchPlaceSuggestions()).items, [
    { ...station, name: "공릉역", lines: ["7호선"] },
  ]);
});
