import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { placeQueryKeys, type PlaceSearchResult } from "@/domains/place";
import type { DistrictFallback } from "@/domains/room";
import { ApiError } from "@/shared/api";

import { districtKey } from "./candidates";
import { cachedPlaces } from "./place-cache";
import { subscribePlaceSearch } from "./place-request";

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
  const request = useRef<ReturnType<typeof subscribePlaceSearch> | null>(null);
  function cancel() {
    request.current?.release();
    request.current = null;
  }
  useEffect(() => cancel, []);
  function dismiss() {
    cancel();
    setState(empty);
  }
  function change(value: string) {
    setKeyword(value);
    if (request.current?.key !== placeQueryKeys.search(value)[2]) dismiss();
  }
  async function search(value: string, retry = false) {
    const queryKey = placeQueryKeys.search(value);
    if (!queryKey[2]) return change(value);
    if (request.current?.key === queryKey[2]) return;
    cancel();
    if (retry) client.removeQueries({ queryKey, exact: true });
    const cached = cachedPlaces(client, value);
    if (cached) return setState({ ...empty, ...mergeDistricts(cached, []) });
    const active = subscribePlaceSearch(client, value, retry);
    request.current = active;
    setState({ ...empty, loading: true });
    try {
      const { result, backup } = await active.promise;
      if (request.current !== active) return;
      let notice = "";
      if (backup !== undefined) {
        notice = backup
          ? "구 목록으로 보완했어요. 목록은 5분간 유지돼요. 일부 지역이 누락되거나 매물이 없을 수 있어요."
          : "구 목록도 불러오지 못했어요. 일부 지역이 누락될 수 있어요.";
      }
      setState({ ...empty, ...mergeDistricts(result, backup ?? []), notice });
    } catch (error) {
      if (request.current !== active) return;
      setState({
        ...empty,
        error: true,
        notice:
          error instanceof ApiError && error.status === 503
            ? "검색 서비스를 일시적으로 사용할 수 없어요."
            : "",
      });
    } finally {
      if (request.current === active) cancel();
    }
  }
  return { keyword, change, search, dismiss, state };
}
