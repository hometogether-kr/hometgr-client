import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { QueryClient } from "@tanstack/react-query";

import { roomQueryKeys } from "@/domains/room";

import { cachedPlaces } from "./place-cache";
import { subscribePlaceSearch } from "./place-request";

const result = {
  items: [
    {
      type: "subway",
      name: "공릉역",
      lines: ["7호선"],
      regionName: "서울",
      placeId: "test",
      latitude: 37,
      longitude: 127,
    },
  ],
  partial: false,
  providerLimited: false,
  unavailableSources: [],
};

function mockRequests(t: TestContext) {
  const calls: { signal: AbortSignal; respond: (r: Response) => void }[] = [];
  t.mock.method(globalThis, "fetch", (_url: string, { signal }: RequestInit) => {
    assert.ok(signal);
    // 취소 뒤에도 응답을 보낼 수 있어야 순서가 뒤바뀌는 상황을 검증할 수 있다.
    return new Promise<Response>((respond) => calls.push({ signal, respond }));
  });
  return calls;
}

void test("동일 검색어를 공유하고 남은 소비자가 있으면 중단하지 않는다", async (t) => {
  const calls = mockRequests(t);
  const client = new QueryClient();
  const first = subscribePlaceSearch(client, " 공릉역 ", false);
  const second = subscribePlaceSearch(client, "공릉역".normalize("NFD"), false);
  assert.equal(first.promise, second.promise);
  assert.equal(calls.length, 1);
  first.release();
  first.release();
  assert.equal(calls[0].signal.aborted, false);
  calls[0].respond(Response.json(result));
  assert.deepEqual((await second.promise).result, result);
  assert.deepEqual(cachedPlaces(client, "공릉역"), result);
  second.release();
});

void test("마지막 소비자 종료 후 늦은 응답이 새 요청을 제거하거나 캐시를 덮지 않는다", async (t) => {
  const calls = mockRequests(t);
  const client = new QueryClient();
  const first = subscribePlaceSearch(client, "공릉역", false);
  first.release();
  assert.ok(calls[0].signal.aborted);
  const reopened = subscribePlaceSearch(client, "공릉역", false);
  calls[0].respond(Response.json(result));
  await assert.rejects(first.promise, { name: "AbortError" });
  assert.equal(cachedPlaces(client, "공릉역"), undefined);
  const other = subscribePlaceSearch(client, "공릉역", false);
  assert.equal(other.promise, reopened.promise);
  assert.equal(calls.length, 2);
  calls[1].respond(Response.json(result));
  await reopened.promise;
  reopened.release();
  other.release();
});

void test("실패한 요청은 재시도 가능하며 다른 클라이언트와 공유하지 않는다", async (t) => {
  const calls = mockRequests(t);
  const client = new QueryClient();
  const first = subscribePlaceSearch(client, "공", false);
  const independent = subscribePlaceSearch(new QueryClient(), "공", false);
  calls[0].respond(Response.json({}, { status: 503 }));
  await assert.rejects(first.promise, { status: 503 });
  first.release();
  const retry = subscribePlaceSearch(client, "공", true);
  assert.equal(calls.length, 3);
  calls[1].respond(Response.json(result));
  calls[2].respond(Response.json(result));
  await Promise.all([retry.promise, independent.promise]);
  independent.release();
  retry.release();
});

void test("검색어가 달라도 지역 보완을 공유하며 마지막 취소는 실패로 저장하지 않는다", async (t) => {
  const calls = mockRequests(t);
  const client = new QueryClient();
  const first = subscribePlaceSearch(client, "공", false);
  const second = subscribePlaceSearch(client, "공릉", false);
  const partial = { ...result, partial: true, unavailableSources: ["region"] };
  calls[0].respond(Response.json(partial));
  calls[1].respond(Response.json(partial));
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(calls.length, 3);
  first.release();
  assert.equal(calls[2].signal.aborted, false);
  second.release();
  assert.equal(calls[2].signal.aborted, true);
  calls[2].respond(Response.json({ items: [] }));
  await Promise.allSettled([first.promise, second.promise]);
  assert.equal(client.getQueryData(roomQueryKeys.mapDistricts()), undefined);
  assert.equal(cachedPlaces(client, "공릉"), undefined);
});
