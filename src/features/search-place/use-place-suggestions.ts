import { type QueryClient, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { fetchPlaceSuggestions, placeQueryKeys, type PlaceSuggestions } from "@/domains/place";

const options = queryOptions({
  queryKey: placeQueryKeys.suggestions(),
  // 단어별 요청과 달리 화면을 전환해도 홈·지도가 같은 작업을 이어받는다.
  queryFn: fetchPlaceSuggestions,
  retry: false,
  gcTime: 60_000,
  staleTime: ({ state }) =>
    state.data ? Math.max(0, state.data.expiresAt - state.dataUpdatedAt) : 0,
  refetchOnWindowFocus: true,
});

export function currentSuggestions(client: QueryClient) {
  const state = client.getQueryState<PlaceSuggestions>(options.queryKey);
  if (
    state?.status !== "success" ||
    !state.data ||
    state.isInvalidated ||
    state.data.expiresAt <= Date.now()
  )
    return;
  return state.data;
}

export function refreshExpiredSuggestions(client: QueryClient) {
  const state = client.getQueryState<PlaceSuggestions>(options.queryKey);
  if (state?.status === "success" && state.fetchStatus === "idle" && !currentSuggestions(client))
    void client.prefetchQuery(options);
}

export function usePlaceSuggestions() {
  const client = useQueryClient();
  const query = useQuery(options);
  useEffect(() => {
    function resume(event: PageTransitionEvent) {
      if (event.persisted) refreshExpiredSuggestions(client);
    }
    window.addEventListener("pageshow", resume);
    return () => window.removeEventListener("pageshow", resume);
  }, [client]);
  return query.isStale || query.isError ? undefined : query.data;
}
