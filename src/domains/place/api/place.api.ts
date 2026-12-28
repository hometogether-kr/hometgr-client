import { apiRequest } from "@/shared/api";

import { type PlaceSuggestionsDto, placeSuggestionsSchema } from "./place.schema";

export type Place = PlaceSuggestionsDto["items"][number];
export type PlaceSuggestions = Pick<PlaceSuggestionsDto, "catalogVersion" | "items">;

export const placeQueryKeys = { suggestions: () => ["place", "suggestions", 1] as const };

export async function fetchPlaceSuggestions(): Promise<PlaceSuggestions> {
  const { catalogVersion, items } = await apiRequest({
    path: "/places/suggestions",
    schema: placeSuggestionsSchema,
  });
  return {
    catalogVersion,
    items: items.map((item) =>
      item.type === "subway" ? { ...item, lines: [...new Set(item.lines)] } : item,
    ),
  };
}
