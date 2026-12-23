import { type QueryClient, QueryObserver } from "@tanstack/react-query";

import { fetchPlaces, placeQueryKeys } from "@/domains/place";
import { fetchMapDistricts, roomQueryKeys } from "@/domains/room";

import { cachePlaces } from "./place-cache";

async function load(client: QueryClient, keyword: string, retry: boolean, signal: AbortSignal) {
  const result = await fetchPlaces(keyword, signal);
  signal.throwIfAborted();
  cachePlaces(client, keyword, result);
  if (!result.unavailableSources.includes("region")) return { result, backup: undefined };

  // 다른 검색어도 같은 구 목록을 기다릴 수 있다. 마지막 구독 해제 시에만 취소한다.
  const queryKey = roomQueryKeys.mapDistricts();
  const observer = new QueryObserver(client, { queryKey, enabled: false });
  const unsubscribe = observer.subscribe(() => {});
  signal.addEventListener("abort", unsubscribe, { once: true });
  try {
    const backup = await client.fetchQuery({
      queryKey,
      staleTime: retry ? 0 : 300000,
      retry: false,
      // 실패도 잠시 캐시해 장애 중 키 입력마다 전국 목록을 다시 요청하지 않는다.
      queryFn: ({ signal }) => fetchMapDistricts(signal).catch(() => null),
    });
    return { result, backup };
  } finally {
    signal.removeEventListener("abort", unsubscribe);
    unsubscribe();
  }
}

interface Pending {
  controller: AbortController;
  promise: ReturnType<typeof load>;
  consumers: number;
}

// 완료 결과는 기존 place-cache 정책만 따른다. 여기서는 같은 클라이언트의 진행 작업만 공유한다.
const pending = new WeakMap<QueryClient, Map<string, Pending>>();

export function subscribePlaceSearch(client: QueryClient, keyword: string, retry: boolean) {
  const key = placeQueryKeys.search(keyword)[2];
  const requests = pending.get(client) ?? new Map<string, Pending>();
  pending.set(client, requests);
  let entry = requests.get(key);
  if (!entry) {
    const controller = new AbortController();
    const promise = load(client, keyword, retry, controller.signal).finally(() => {
      if (requests.get(key)?.controller === controller) requests.delete(key);
    });
    entry = { controller, promise, consumers: 0 };
    requests.set(key, entry);
  }
  const current = entry;
  current.consumers++;
  let released = false;
  return {
    key,
    promise: current.promise,
    release() {
      if (released) return;
      released = true;
      if (--current.consumers === 0 && requests.get(key) === current) {
        requests.delete(key);
        current.controller.abort();
      }
    },
  };
}
