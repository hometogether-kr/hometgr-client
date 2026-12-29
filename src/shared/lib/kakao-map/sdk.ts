import { z } from "zod";

interface KakaoLatLng {
  getLat(): number;
  getLng(): number;
}

interface KakaoBounds {
  getSouthWest(): KakaoLatLng;
  getNorthEast(): KakaoLatLng;
}

export interface KakaoMapInstance {
  getCenter(): KakaoLatLng;
  getBounds(): KakaoBounds;
  setBounds(bounds: KakaoBounds, top: number, right: number, bottom: number, left: number): void;
  getLevel(): number;
  setLevel(level: number, options: { animate: boolean }): void;
  relayout(): void;
  setCenter(position: KakaoLatLng): void;
}

interface KakaoMarkerInstance {
  setMap(map: KakaoMapInstance | null): void;
}

type IdleListener = (map: KakaoMapInstance, name: "idle", handler: () => void) => void;

export interface KakaoMapsSdk extends BaseSdk {
  LatLngBounds: new (southWest: KakaoLatLng, northEast: KakaoLatLng) => KakaoBounds;
  CustomOverlay: new (options: {
    position: KakaoLatLng;
    content: HTMLElement;
    clickable: boolean;
    xAnchor: number;
    yAnchor: number;
  }) => KakaoMarkerInstance & { setZIndex(index: number): void };
  event: { addListener: IdleListener; removeListener: IdleListener };
}
interface BaseSdk {
  LatLng: new (latitude: number, longitude: number) => KakaoLatLng;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number; keyboardShortcuts: boolean },
  ) => KakaoMapInstance;
  Marker: new (options: { map: KakaoMapInstance; position: KakaoLatLng }) => KakaoMarkerInstance;
  services: {
    Geocoder: new () => {
      addressSearch(address: string, callback: (result: unknown, status: unknown) => void): void;
    };
    Status: { OK: string };
  };
}

const isFunction = (value: unknown) => typeof value === "function";
const mapsLoaderSchema = z.object({
  load: z.custom<(callback: () => void) => void>(isFunction),
});
const canvasSchema = z.object({
  LatLngBounds: z.custom<KakaoMapsSdk["LatLngBounds"]>(isFunction),
  CustomOverlay: z.custom<KakaoMapsSdk["CustomOverlay"]>(isFunction),
  event: z.object({
    addListener: z.custom<IdleListener>(isFunction),
    removeListener: z.custom<IdleListener>(isFunction),
  }),
});
const mapsSdkSchema = z.object({
  LatLng: z.custom<KakaoMapsSdk["LatLng"]>(isFunction),
  Map: z.custom<KakaoMapsSdk["Map"]>(isFunction),
  Marker: z.custom<KakaoMapsSdk["Marker"]>(isFunction),
  services: z.object({
    Geocoder: z.custom<KakaoMapsSdk["services"]["Geocoder"]>(isFunction),
    Status: z.object({ OK: z.string() }),
  }),
});

let sdkPromise: Promise<BaseSdk> | undefined;

function readMaps(): unknown {
  const kakao: unknown = Reflect.get(window, "kakao");
  return typeof kakao === "object" && kakao !== null ? Reflect.get(kakao, "maps") : undefined;
}

/** 지도 컴포넌트가 마운트될 때만 지도와 주소 검색 SDK를 요청합니다. */
export function loadKakaoMaps(javaScriptKey: string): Promise<BaseSdk> {
  if (sdkPromise) return sdkPromise;
  const request = new Promise<BaseSdk>((resolve, reject) => {
    const script = document.createElement("script");
    let settled = false;
    const finish = (sdk?: BaseSdk) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      if (sdk) resolve(sdk);
      else {
        script.remove();
        reject(new Error("카카오맵 SDK를 불러오지 못했습니다."));
      }
    };
    const timeout = window.setTimeout(() => finish(), 15000);
    const initialize = () => {
      const maps = readMaps();
      const loader = mapsLoaderSchema.safeParse(maps);
      if (!loader.success) {
        finish();
        return;
      }
      try {
        loader.data.load.call(maps, () => {
          const parsed = mapsSdkSchema.safeParse(readMaps());
          finish(parsed.success ? parsed.data : undefined);
        });
      } catch {
        finish();
      }
    };
    if (mapsLoaderSchema.safeParse(readMaps()).success) {
      initialize();
      return;
    }
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?${new URLSearchParams({ appkey: javaScriptKey, autoload: "false", libraries: "services" }).toString()}`;
    script.onload = initialize;
    script.onerror = () => finish();
    document.head.appendChild(script);
  });
  sdkPromise = request.catch((error: unknown) => {
    sdkPromise = undefined;
    throw error;
  });
  return sdkPromise;
}

// 주소 변환과 단일 마커 지도는 오버레이 API 없이도 사용할 수 있다.
export async function loadCanvasMaps(javaScriptKey: string): Promise<KakaoMapsSdk> {
  const base = await loadKakaoMaps(javaScriptKey);
  return { ...base, ...canvasSchema.parse(readMaps()) };
}
