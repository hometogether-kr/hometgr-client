import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";

import { placeQueryKeys, type PlaceSearchResult } from "@/domains/place";

import { cachedPlaces, cachePlaces } from "./place-cache";

const result: PlaceSearchResult = {
  items: [
    {
      type: "subway",
      name: "노원역",
      lines: ["4호선", "7호선"],
      placeId: "1",
      regionName: "서울",
      latitude: 37.65,
      longitude: 127.06,
    },
  ],
  partial: false,
  providerLimited: false,
  unavailableSources: [],
};

void test("정규화한 동일 검색어만 1분간 재사용하고 무효화한 결과는 제외한다", async () => {
  const client = new QueryClient();
  cachePlaces(client, " 노원역 ", result);
  assert.deepEqual(cachedPlaces(client, "노원역".normalize("NFD")), result);
  assert.equal(cachedPlaces(client, "노원"), undefined);
  const queryKey = placeQueryKeys.search("노원역");
  await client.invalidateQueries({ queryKey });
  assert.equal(cachedPlaces(client, "노원역"), undefined);
  client.setQueryData(queryKey, result, { updatedAt: Date.now() - 60_000 });
  assert.equal(cachedPlaces(client, "노원역"), undefined);
});

void test("부분 장애와 빈 목록은 재검색 시 다시 요청한다", () => {
  const client = new QueryClient();
  cachePlaces(client, "노원역", { ...result, partial: true });
  cachePlaces(client, "노원역", { ...result, unavailableSources: ["region"] });
  cachePlaces(client, "노원역", { ...result, items: [] });
  assert.equal(cachedPlaces(client, "노원역"), undefined);
});
