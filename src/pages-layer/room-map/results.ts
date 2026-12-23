import { useEffect, useLayoutEffect, useRef, useState } from "react";

import {
  fetchRoomMap,
  type MapViewport,
  type Point,
  type RoomMapFilters,
  type RoomMapResponse,
  roomQueryKeys,
} from "@/domains/room";
import { ApiError } from "@/shared/api";
import { groupRoomPins, type Selection } from "@/widgets/room-map-canvas";

import { useMapRefresh } from "./refresh";
import type { openMap } from "./session";

type Result = {
  response: RoomMapResponse | null;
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
  const pins = groupRoomPins(result.response?.items ?? []);

  function invalidate() {
    active.current?.abort();
    viewport.current = null;
    last.current = "";
    setResult({ ...empty, loading: true });
  }
  useEffect(() => () => active.current?.abort(), []);
  async function load(view: MapViewport, next: RoomMapFilters, origin?: Point, force = false) {
    viewport.current = view;
    const query = { center: view.center, bounds: view.bounds, filters: next };
    // origin은 이 이동의 최초 요청에서만 사용하고 중복 판정은 실제 경계와 필터로 한다.
    const key = JSON.stringify(roomQueryKeys.map(query));
    if (!force && last.current === key) return;
    last.current = key;
    active.current?.abort();
    const token = new AbortController();
    active.current = token;
    scroll.current ??= force ? (container.current?.scrollTop ?? 0) : 0;
    setResult((previous) => ({
      ...empty,
      loading: true,
      response: force ? previous.response : null,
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
      // E는 DOM이 없는 로딩 중에도 새 번호를 소비한다. 카드와 같은 렌더에서만 전달한다.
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
    if (viewport.current && !active.current) void load(viewport.current, filters, undefined, true);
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
    if (viewport.current) void load(viewport.current, next);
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
    result,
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
