import { type QueryClient, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { fetchPlaceSuggestions, placeQueryKeys, type PlaceSuggestions } from "@/domains/place";

const options = queryOptions({
  queryKey: placeQueryKeys.suggestions(),
  queryFn: fetchPlaceSuggestions,
  retry: false,
  gcTime: 60_000,
  staleTime: 0,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
});

export function currentSuggestions(client: QueryClient) {
  const state = client.getQueryState<PlaceSuggestions>(options.queryKey);
  return state?.status === "success" ? state.data : undefined;
}

export function refreshSuggestions(client: QueryClient) {
  return client.prefetchQuery(options);
}

export function usePlaceSuggestions() {
  const client = useQueryClient();
  const query = useQuery(options);
  useEffect(() => {
    function resume(event: PageTransitionEvent) {
      if (event.persisted) void refreshSuggestions(client);
    }
    window.addEventListener("pageshow", resume);
    return () => window.removeEventListener("pageshow", resume);
  }, [client]);
  return {
    suggestions: query.isError ? undefined : query.data,
    error: query.isError,
    fetching: query.isFetching,
  };
}
