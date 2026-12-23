import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { fetchPlaces, placeQueryKeys, type PlaceSearchResult } from "@/domains/place";
import { type DistrictFallback, fetchMapDistricts, roomQueryKeys } from "@/domains/room";
import { ApiError } from "@/shared/api";

import { cachedPlaces, cachePlaces } from "./place-cache";

function districtKey(value: string) {
  const [province, ...rest] = value.normalize("NFC").trim().split(/\s+/u);
  const short = province
    .replace(/^서울시$/, "서울")
    .replace(/(특별자치도|특별자치시|특별시|광역시|도)$/u, "")
    .replace(/^([충전경])([청라상])([남북])$/u, "$1$3");
  return short + " " + rest.join("");
}
export function mergeDistricts(result: PlaceSearchResult, backup: DistrictFallback[]) {
  const seen = new Set<string>();
  const unique = (value: string) => {
    const key = districtKey(value);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
  const items = result.items.filter((item) => item.type !== "region" || unique(item.fullName));
  return {
    result: { ...result, items },
    districts: backup.filter((item) => unique(item.sido + " " + item.sigungu)),
  };
}

const empty = { result: null, districts: [], loading: false, error: false, notice: "" };
type SearchState = {
  result: PlaceSearchResult | null;
  districts: DistrictFallback[];
  loading: boolean;
  error: boolean;
  notice: string;
};
export function usePlaceResults(initial: string) {
  const client = useQueryClient();
  const [keyword, setKeyword] = useState(initial);
  const [state, setState] = useState<SearchState>(empty);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  function change(value: string) {
    request.current?.abort();
    setKeyword(value);
    setState(empty);
  }
  async function search(value: string, retry = false) {
    request.current?.abort();
    if (!value.trim()) return change(value);
    if (retry) client.removeQueries({ queryKey: placeQueryKeys.search(value), exact: true });
    const cached = cachedPlaces(client, value);
    if (cached) return setState({ ...empty, ...mergeDistricts(cached, []) });
    const { signal } = (request.current = new AbortController());
    setState({ ...empty, loading: true });
    try {
      const result = await fetchPlaces(value, signal);
      if (signal.aborted) return;
      cachePlaces(client, value, result);
      let districts: DistrictFallback[] = [];
      let notice = "";
      if (result.unavailableSources.includes("region")) {
        // 실패도 잠시 캐시해 장애 중 키 입력마다 전국 목록을 다시 요청하지 않는다.
        const backup = await client.fetchQuery({
          queryKey: roomQueryKeys.mapDistricts(),
          staleTime: retry ? 0 : 300000,
          retry: false,
          queryFn: ({ signal }) => fetchMapDistricts(signal).catch(() => null),
        });
        districts = backup ?? [];
        notice = backup
          ? "구 목록으로 보완했어요. 목록은 5분간 유지돼요. 일부 지역이 누락되거나 매물이 없을 수 있어요."
          : "구 목록도 불러오지 못했어요. 일부 지역이 누락될 수 있어요.";
      }
      if (!signal.aborted) setState({ ...empty, ...mergeDistricts(result, districts), notice });
    } catch (error) {
      if (!signal.aborted)
        setState({
          ...empty,
          error: true,
          notice:
            error instanceof ApiError && error.status === 503
              ? "검색 서비스를 일시적으로 사용할 수 없어요."
              : "",
        });
    }
  }
  return { keyword, change, search, state };
}
