import { ApiError, apiRequest } from "@/shared/api";

import { type PlaceSearchDto, placeSearchSchema, placeSuggestionsSchema } from "./place.schema";

type Candidate = PlaceSearchDto["items"][number];
export type Place =
  | Exclude<Candidate, { type: "subway" }>
  | (Extract<Candidate, { type: "subway" }> & {
      lines: string[];
      /** true이면 노선 필드를 지원하지 않는 이전 서버 응답이다. */
      linesUnavailable?: true;
    });
export interface PlaceSearchResult extends Omit<PlaceSearchDto, "items"> {
  items: Place[];
}

// 후보 이름 매칭은 검색 UI가 담당한다. 제공처에 전달할 단어 경계는 보존한다.
function normalizeKeyword(keyword: string) {
  return keyword.normalize("NFC").trim().replace(/\s+/gu, " ");
}

export const placeQueryKeys = {
  suggestions: () => ["place", "suggestions", 1] as const,
  search: (keyword: string) => ["place", "search", normalizeKeyword(keyword)] as const,
};

// 공급처가 단일 노선 역명 뒤에 붙인 호선만 제거한다. 동명 역의 ID와 좌표는 유지한다.
export function stationName(name: string, lines: readonly string[]) {
  const suffix = lines.find(
    (line) => name.endsWith(line) && /역\s+$/u.test(name.slice(0, -line.length)),
  );
  return suffix ? name.slice(0, -suffix.length).trimEnd() : name;
}

export async function fetchPlaces(
  keyword: string,
  signal?: AbortSignal,
): Promise<PlaceSearchResult> {
  const normalized = normalizeKeyword(keyword);
  if (!normalized)
    return { items: [], partial: false, providerLimited: false, unavailableSources: [] };
  if (normalized.length > 100) {
    throw new ApiError("검색어는 100자 이하로 입력해 주세요.", {
      status: 400,
      kind: "validation",
      code: "INVALID_PLACE_SEARCH_QUERY",
    });
  }
  const response = await apiRequest({
    path: "/places/search",
    searchParams: { keyword: normalized },
    schema: placeSearchSchema,
    signal,
  });
  return {
    ...response,
    items: response.items.map(toPlace),
  };
}

function toPlace(item: Candidate): Place {
  if (item.type !== "subway") return item;
  if (item.lines === undefined) return { ...item, lines: [], linesUnavailable: true };
  const lines = [...new Set(item.lines)];
  return { ...item, name: stationName(item.name, lines), lines };
}

export type PlaceSuggestion = Place & { aliases: string[] };
export interface PlaceSuggestions {
  catalogVersion: string;
  complete: boolean;
  items: PlaceSuggestion[];
  expiresAt: number;
}

export async function fetchPlaceSuggestions(): Promise<PlaceSuggestions> {
  // 응답을 기다린 시간도 유효기간에서 뺀다. 서버와 브라우저의 시계 차이에 의존하지 않는다.
  const started = Date.now();
  const response = await apiRequest({
    path: "/places/suggestions",
    schema: placeSuggestionsSchema,
  });
  return {
    catalogVersion: response.catalogVersion,
    complete: response.complete,
    expiresAt: started + response.validForMs,
    items: response.items.map((item) => ({ ...toPlace(item), aliases: item.aliases })),
  };
}
