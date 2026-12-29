"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

import type { MapViewport } from "@/domains/room";
import { type KakaoMapInstance, type KakaoMapsSdk, loadCanvasMaps } from "@/shared/lib/kakao-map";
import { BtnCta } from "@/shared/ui/btn-cta";

import type { PinGroup } from "../model/pins";
import { type MoveRequest, observeViewport } from "../model/viewport";
import { Pin } from "./pin";

export type Selection = {
  pinKey: string;
  roomIds: readonly string[];
  focusedRoomId: string | null;
} | null;

export interface RoomMapCanvasProps {
  javaScriptKey: string;
  pins: readonly PinGroup[];
  selection: Selection;
  moveRequest: MoveRequest | null;
  onViewportChange: (viewport: MapViewport, requestId: number | null) => void;
  onPinSelect: (key: string) => void;
  onClearSelection: () => void;
  onError: (message: string) => void;
}

interface ReadyMap {
  map: KakaoMapInstance;
  maps: KakaoMapsSdk;
  viewport: ReturnType<typeof observeViewport>;
}

function Canvas({
  javaScriptKey,
  pins,
  selection,
  moveRequest,
  onViewportChange,
  onError,
  onPinSelect,
  onClearSelection,
  retry,
}: RoomMapCanvasProps & { retry: () => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<ReadyMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);
  const locationAttempt = useRef<AbortController | null>(null);
  const applied = useRef(new Set<number>());
  const notify = useEffectEvent(onViewportChange);
  const reportError = useEffectEvent(onError);
  const initial = useEffectEvent(() => moveRequest);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let viewport: ReadyMap["viewport"] | undefined;
    void loadCanvasMaps(javaScriptKey)
      .then((maps) => {
        if (disposed) return;
        const request = initial();
        const center = request?.center ?? { latitude: 37.5665, longitude: 126.978 };
        const map = new maps.Map(element, {
          center: new maps.LatLng(center.latitude, center.longitude),
          level: request?.level ?? 7,
          keyboardShortcuts: true,
        });
        viewport = observeViewport(element, maps, map, request?.requestId ?? null, (value, id) =>
          notify(value, id),
        );
        if (request) {
          if (request.bounds) viewport.fit(request.bounds, request.requestId);
          applied.current.add(request.requestId);
        }
        setReady({ maps, map, viewport });
      })
      .catch(() => {
        if (disposed) return;
        setFailed(true);
        reportError("지도를 불러오지 못했어요. 다시 시도해 주세요.");
      });
    return () => {
      disposed = true;
      locationAttempt.current?.abort();
      viewport?.dispose();
      element.replaceChildren();
    };
  }, [javaScriptKey]);
  useLayoutEffect(() => {
    if (!ready || !moveRequest || applied.current.has(moveRequest.requestId)) return;
    applied.current.add(moveRequest.requestId);
    locationAttempt.current?.abort();
    if (moveRequest.bounds) ready.viewport.fit(moveRequest.bounds, moveRequest.requestId);
    else ready.viewport.move(moveRequest.center, moveRequest.level, moveRequest.requestId);
  }, [ready, moveRequest]);

  function locate() {
    if (!ready) return;
    locationAttempt.current?.abort();
    const token = new AbortController();
    locationAttempt.current = token;
    token.signal.onabort = () => {
      setLocating(false);
      setLocationError(false);
    };
    setLocationError(false);
    setLocating(true);
    function fail() {
      if (token.signal.aborted) return;
      setLocating(false);
      setLocationError(true);
    }
    if (!navigator.geolocation) return fail();
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords: { latitude, longitude } }) => {
          if (token.signal.aborted) return;
          setLocating(false);
          ready.viewport.move({ latitude, longitude }, ready.map.getLevel(), null);
        },
        fail,
        { timeout: 10000 },
      );
    } catch {
      fail();
    }
  }

  return (
    <div className="[container-type:inline-size] relative size-full overflow-hidden bg-grayscale-70">
      <div
        ref={container}
        className="size-full"
        role="region"
        aria-label="매물 지도"
        tabIndex={0}
        aria-busy={!ready && !failed}
      />
      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
          <p role="alert">지도를 불러오지 못했어요.</p>
          <BtnCta size="s" onClick={retry}>
            지도 다시 시도
          </BtnCta>
        </div>
      ) : ready ? (
        <>
          {pins.map((pin) => (
            <Pin
              key={pin.key}
              pin={pin}
              selected={selection?.pinKey === pin.key}
              maps={ready.maps}
              map={ready.map}
              onPinSelect={onPinSelect}
              onClearSelection={onClearSelection}
            />
          ))}
          <div className="absolute right-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-10 flex max-w-[90%] flex-col items-end gap-2">
            {locationError && (
              <p role="status" className="rounded-lg bg-white p-2 text-sm">
                현재 위치를 확인할 수 없어요. 위치 권한을 확인해 주세요.
              </p>
            )}
            <button
              type="button"
              onClick={locate}
              className="min-h-11 rounded-full bg-white px-4 text-sm font-semibold shadow-md"
            >
              {locating ? "위치 확인 중" : "내 위치"}
            </button>
          </div>
        </>
      ) : (
        <p className="absolute inset-0 grid place-items-center" role="status">
          지도를 불러오는 중이에요.
        </p>
      )}
    </div>
  );
}

export function RoomMapCanvas(props: RoomMapCanvasProps) {
  const [attempt, setAttempt] = useState(0);
  return (
    <Canvas
      key={props.javaScriptKey + ":" + attempt}
      {...props}
      retry={() => setAttempt((value) => value + 1)}
    />
  );
}
