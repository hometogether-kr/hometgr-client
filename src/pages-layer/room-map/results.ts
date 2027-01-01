import { useEffect, useLayoutEffect, useRef, useState } from "react";

import {
  type Bounds,
  fetchRoomMap,
  type MapViewport,
  type Point,
  type RoomMapFilters,
  type RoomMapResponse,
  roomQueryKeys,
} from "@/domains/room";
import { ApiError } from "@/shared/api";
import { groupRoomPins, type Selection } from "@/widgets/room-map-canvas";

import { roomsInBounds } from "./pending-rooms";
import { useMapRefresh } from "./refresh";
import type { openMap } from "./session";

type Result = {
  response: RoomMapResponse | null;
  pendingBounds?: Bounds;
  loading: boolean;
  error: boolean;
  unsupported: boolean;
};
const empty: Result = { response: null, loading: false, error: false, unsupported: false };

export function useResults(
  saved: ReturnType<typeof openMap>["saved"],
  initialFilters: RoomMapFilters,
) {
  const [result, setResult] = useState(empty);
  const [filters, setFilters] = useState<RoomMapFilters>(saved?.filters ?? initialFilters);
  const [selection, select] = useState<Selection>(saved?.selection ?? null);
  const [expanded, expand] = useState(saved?.expanded ?? false);
  const [scrollRequest, requestScroll] = useState(saved?.scrollRequest ?? 0);
  const pendingScroll = useRef(saved?.scrollRequest ?? 0);
  const container = useRef<HTMLDivElement>(null);
  const scroll = useRef<number | null>(saved?.scroll ?? null);
  const viewport = useRef<MapViewport | null>(null);
  const active = useRef<AbortController | null>(null);
  const last = useRef("");
  // 연속 이동 시 직전 임시 목록을 다시 자르면 돌아온 매물이 사라진다.
  // 마지막 성공 응답 한 건에서만 이번 화면에 남는 핀과 카드를 함께 계산한다.
  const pendingItems =
    result.pendingBounds && result.response
      ? roomsInBounds(result.response.items, result.pendingBounds)
      : [];
  const response = result.loading ? null : result.response;
  const pins = groupRoomPins(response?.items ?? pendingItems);

  function invalidate() {
    active.current?.abort();
    viewport.current = null;
    last.current = "";
    scroll.current = 0;
    setResult({ ...empty, loading: true });
  }
  useEffect(() => () => active.current?.abort(), []);
  async function load(
    view: MapViewport,
    next: RoomMapFilters,
    origin?: Point,
    reason: "move" | "filter" | "refresh" = "move",
  ) {
    viewport.current = view;
    const query = { center: view.center, bounds: view.bounds, filters: next };
    // origin은 이 이동의 최초 요청에서만 사용하고 중복 판정은 실제 경계와 필터로 한다.
    const key = JSON.stringify(roomQueryKeys.map(query));
    if (reason !== "refresh" && last.current === key) return;
    last.current = key;
    active.current?.abort();
    const token = new AbortController();
    active.current = token;
    if (reason === "filter") scroll.current = 0;
    setResult((previous) => ({
      ...empty,
      loading: true,
      pendingBounds: view.bounds,
      response: reason === "filter" ? null : previous.response,
    }));
    try {
      const response = await fetchRoomMap({ ...query, origin }, token.signal);
      if (token.signal.aborted) return;
      const groups = groupRoomPins(response.items);
      select((previous) => {
        const group = groups.find((pin) => pin.key === previous?.pinKey);
        if (!previous || !group || !group.roomIds.some((id) => previous.roomIds.includes(id)))
          return null;
        const focused = previous.focusedRoomId;
        return {
          pinKey: group.key,
          roomIds: group.roomIds,
          focusedRoomId: focused && group.roomIds.includes(focused) ? focused : null,
        };
      });
      // 갱신 중 선택한 핀은 최신 정렬이 확정된 뒤 해당 카드로 이동한다.
      requestScroll(pendingScroll.current);
      setResult({ ...empty, response });
    } catch (error) {
      if (!token.signal.aborted)
        setResult({
          ...empty,
          error: true,
          unsupported:
            error instanceof ApiError && (error.kind === "contract" || error.status === 400),
        });
    } finally {
      if (active.current === token) active.current = null;
    }
  }
  function retry() {
    if (viewport.current && !active.current)
      void load(viewport.current, filters, undefined, "refresh");
  }
  useMapRefresh(retry);
  useLayoutEffect(() => {
    if (!result.loading && result.response && container.current && scroll.current !== null) {
      container.current.scrollTop = scroll.current;
      scroll.current = null;
    }
  }, [result.loading, result.response]);
  function apply(next: RoomMapFilters) {
    select(null);
    setFilters(next);
    if (viewport.current) void load(viewport.current, next, undefined, "filter");
  }
  function pinSelect(key: string) {
    const pin = pins.find((item) => item.key === key);
    if (!pin || selection?.pinKey === key) return select(null);
    select({ pinKey: key, roomIds: pin.roomIds, focusedRoomId: null });
    expand(true);
    pendingScroll.current += 1;
    if (!active.current) requestScroll(pendingScroll.current);
  }
  return {
    result: { ...result, response, pendingItems },
    filters,
    selection,
    clear: () => select(null),
    expanded,
    expand,
    scrollRequest,
    container,
    getView: () => viewport.current,
    pins,
    load,
    retry,
    apply,
    pinSelect,
    invalidate,
  };
}
