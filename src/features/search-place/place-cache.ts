import type { QueryClient } from "@tanstack/react-query";

import { placeQueryKeys, type PlaceSearchResult } from "@/domains/place";

const freshnessMs = 60_000;

export function cachedPlaces(client: QueryClient, keyword: string) {
  const entry = client.getQueryState<PlaceSearchResult>(placeQueryKeys.search(keyword));
  if (!entry || entry.isInvalidated || Date.now() - entry.dataUpdatedAt >= freshnessMs) return;
  return entry.data;
}

export function cachePlaces(client: QueryClient, keyword: string, result: PlaceSearchResult) {
  if (result.partial || result.unavailableSources.length || !result.items.length) return;
  client.setQueryData(placeQueryKeys.search(keyword), result);
}
