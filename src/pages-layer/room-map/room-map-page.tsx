"use client";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

import type { Place } from "@/domains/place";
import type { DistrictFallback, MapViewport, Point } from "@/domains/room";
import { RoomMapFilters } from "@/features/filter-room-map";
import { PlaceSearch, usePlaceResults } from "@/features/search-place";
import { getKakaoMapJavaScriptKey, ROUTES } from "@/shared/config";
import { type MoveRequest, resolveRegionCenter, RoomMapCanvas } from "@/widgets/room-map-canvas";
import { RoomMapResults } from "@/widgets/room-map-results";

import { useResults } from "./results";
import { openMap, saveMap } from "./session";

import styles from "./map.module.css";

type Session = ReturnType<typeof openMap>;
type Region = { type: "region"; fullName: string } | DistrictFallback;
const javaScriptKey = getKakaoMapJavaScriptKey() ?? "";

export function RoomMapPage() {
  const [session, setSession] = useState<Session | null>(null);
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => setSession(openMap()));
    return () => cancelAnimationFrame(frame);
  }, []);
  return session ? <Explorer key={session.id} session={session} /> : null;
}
function Explorer({
  session: { region, landmark, initialFilters, saved, id, href },
}: {
  session: Session;
}) {
  const { container, ...map } = useResults(saved, initialFilters);
  const search = usePlaceResults(saved?.keyword ?? region?.fullName ?? landmark?.label ?? "");
  const [place, setPlace] = useState(saved?.place ?? landmark?.label ?? "");
  const [failed, setFailed] = useState<Region | null>(null);
  const [sdkError, setSdkError] = useState(false);
  const [move, setMove] = useState<MoveRequest | null>(
    saved
      ? { requestId: 0, center: saved.center, level: saved.level }
      : landmark
        ? { requestId: 0, center: landmark.center, level: 5 }
        : null,
  );
  const [ready, setReady] = useState(!region);
  const serial = useRef(0);
  const origin = useRef<Point | undefined>(landmark?.center);
  const geo = useRef<AbortController | null>(null);
  function moveTo(center: Point, level: number, label: string) {
    map.invalidate();
    origin.current = level === 5 ? center : undefined;
    setPlace(label);
    setMove({ center, level, requestId: ++serial.current });
    setReady(true);
  }
  async function resolve(region: Region) {
    geo.current?.abort();
    const token = new AbortController();
    geo.current = token;
    setFailed(null);
    const label = region.type === "region" ? region.fullName : region.label;
    try {
      const center = await resolveRegionCenter({ region, javaScriptKey, signal: token.signal });
      if (!token.signal.aborted) moveTo(center, 7, label);
    } catch {
      if (token.signal.aborted) return;
      // #124의 rooms 중심은 분포 중점이며 행정 대표점으로 보증되지 않는다.
      setReady(true);
      setFailed(region);
    }
  }
  const openHome = useEffectEvent(resolve);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (region) void openHome(region);
    });
    return () => {
      cancelAnimationFrame(frame);
      geo.current?.abort();
    };
  }, [region]);
  function choose(candidate: Place | DistrictFallback) {
    map.clear();
    geo.current?.abort();
    setFailed(null);
    if (candidate.type === "region" || candidate.type === "districtFallback") {
      search.change(candidate.type === "region" ? candidate.fullName : candidate.label);
      void resolve(candidate);
    } else {
      search.change(candidate.name);
      moveTo({ latitude: candidate.latitude, longitude: candidate.longitude }, 5, candidate.name);
    }
  }
  function viewport(view: MapViewport, request: number | null) {
    if (request !== null && request !== serial.current) return;
    setSdkError(false);
    const point = request === null ? undefined : origin.current;
    origin.current = undefined;
    if (request === null && map.getView()) geo.current?.abort();
    void map.load(view, map.filters, point);
  }
  function navigate(roomId: string) {
    const pin = map.pins.find((item) => item.roomIds.includes(roomId));
    const view = map.getView();
    if (!pin || !view) return;
    const selection = { pinKey: pin.key, roomIds: pin.roomIds, focusedRoomId: roomId };
    saveMap(id, {
      center: view.center,
      level: view.level,
      keyword: search.keyword,
      place,
      filters: map.filters,
      selection,
      scroll: container.current?.scrollTop ?? 0,
      expanded: map.expanded,
      scrollRequest: map.scrollRequest,
    });
  }
  const clear = map.clear;
  const reset = () => map.apply({});
  return (
    <div className={styles.layout} data-expanded={map.expanded}>
      <div className={styles.controls}>
        <PlaceSearch
          {...search.state}
          keyword={search.keyword}
          onKeywordChange={(value) => {
            search.change(value);
            geo.current?.abort();
            setReady(true);
            setFailed(null);
          }}
          onSearch={(value) => {
            clear();
            void search.search(value);
          }}
          onRetry={() => void search.search(search.keyword, true)}
          onSelect={choose}
        />
        <RoomMapFilters value={map.filters} onApply={map.apply} onReset={reset} />
        {search.state.notice && (
          <p role="status" className="text-sm">
            {search.state.notice}
          </p>
        )}
        {failed && (
          <p role="alert" className="text-sm">
            지역 위치를 확인하지 못했어요.{" "}
            <button
              type="button"
              className="underline"
              onClick={() => {
                clear();
                void resolve(failed);
              }}
            >
              위치 다시 시도
            </button>
          </p>
        )}
      </div>
      <div className={styles.canvas}>
        {ready ? (
          <RoomMapCanvas
            javaScriptKey={javaScriptKey}
            pins={map.pins}
            selection={map.selection}
            moveRequest={move}
            onViewportChange={viewport}
            onPinSelect={map.pinSelect}
            onClearSelection={clear}
            onError={() => setSdkError(true)}
          />
        ) : (
          <p role="status">지역 위치를 확인하고 있어요.</p>
        )}
      </div>
      <div className={styles.sheet}>
        <button
          className={styles.toggle}
          type="button"
          aria-controls="room-results"
          aria-expanded={map.expanded}
          onClick={() => map.expand(!map.expanded)}
        >
          {map.expanded ? "목록 접기" : "목록 보기"}
          {map.result.loading && !sdkError && " · 갱신 중"}
          {map.result.response && " · " + map.result.response.total + "개"}
        </button>
        <div id="room-results" ref={container} className={styles.list}>
          {map.result.unsupported && <p role="alert">지도 확장 응답을 확인할 수 없어요.</p>}
          <RoomMapResults
            response={map.result.response}
            pendingItems={map.result.pendingItems}
            loading={!sdkError && map.result.loading}
            error={map.result.error}
            selection={map.selection}
            selectionScrollRequestId={map.scrollRequest}
            hasFilters={Object.keys(map.filters).length > 0}
            onNavigate={navigate}
            getHref={(roomId) =>
              ROUTES.roomDetail(encodeURIComponent(roomId)) +
              "?returnTo=" +
              encodeURIComponent(href)
            }
            onClearSelection={clear}
            onRetry={map.retry}
            onResetFilters={reset}
          />
        </div>
      </div>
    </div>
  );
}
