import type { Bounds, MapViewport, Point } from "@/domains/room";
import type { KakaoMapInstance, KakaoMapsSdk } from "@/shared/lib/kakao-map";

export interface MoveRequest {
  requestId: number;
  center: Point;
  level: number;
  bounds?: Bounds;
}

function readViewport(map: KakaoMapInstance): MapViewport | null {
  const bounds = map.getBounds();
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  const north = ne.getLat(),
    south = sw.getLat(),
    east = ne.getLng(),
    west = sw.getLng();
  const center = map.getCenter();
  const latitude = center.getLat(),
    longitude = center.getLng();
  const level = map.getLevel();
  if (!(
    north > south &&
    east > west &&
    north <= 90 &&
    south >= -90 &&
    east <= 180 &&
    west >= -180 &&
    latitude >= south &&
    latitude <= north &&
    longitude >= west &&
    longitude <= east &&
    Number.isInteger(level)
  ))
    return null;
  return { center: { latitude, longitude }, bounds: { north, south, east, west }, level };
}

export function observeViewport(
  container: HTMLElement,
  maps: KakaoMapsSdk,
  map: KakaoMapInstance,
  initialRequestId: number | null,
  notify: (viewport: MapViewport, id: number | null) => void,
) {
  let pending = initialRequestId;
  let frame = 0;
  let previous = "";
  let width = container.clientWidth,
    height = container.clientHeight;
  const report = () => {
    frame = 0;
    if (!container.clientWidth || !container.clientHeight) return;
    const viewport = readViewport(map);
    if (!viewport) return;
    const signature = JSON.stringify(viewport);
    if (signature === previous && pending === null) return;
    previous = signature;
    const id = pending;
    pending = null;
    notify(viewport, id);
  };
  // setLevel과 setCenter의 동기 idle을 합친다. 동일 좌표에는 idle이 생략될 수 있다.
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(report);
  };
  const observer = new ResizeObserver(() => {
    if (width === container.clientWidth && height === container.clientHeight) return;
    width = container.clientWidth;
    height = container.clientHeight;
    if (!width || !height) return;
    const center = map.getCenter();
    map.relayout();
    map.setCenter(center);
    schedule();
  });
  maps.event.addListener(map, "idle", schedule);
  observer.observe(container);
  schedule();
  return {
    fit(bounds: Bounds, id: number) {
      pending = id;
      const sw = new maps.LatLng(bounds.south, bounds.west);
      const ne = new maps.LatLng(bounds.north, bounds.east);
      // SDK가 실제 캔버스 크기에 맞춰 중심과 레벨을 함께 정한다.
      map.setBounds(new maps.LatLngBounds(sw, ne), 32, 32, 32, 32);
      schedule();
    },
    move(center: Point, level: number, id: number | null) {
      // 이전 이동이나 초기화가 예약한 프레임으로 새 요청을 완료하지 않는다.
      cancelAnimationFrame(frame);
      frame = 0;
      pending = id;
      if (map.getLevel() !== level) map.setLevel(level, { animate: false });
      const before = map.getCenter();
      const target = new maps.LatLng(center.latitude, center.longitude);
      map.setCenter(target);
      const after = map.getCenter();
      // 레벨만 적용된 중간 상태라면 실제 중심 이동의 idle을 기다린다.
      const unchanged = before.getLat() === after.getLat() && before.getLng() === after.getLng();
      // SDK 투영 왕복 오차만 허용한다. 핀 그룹화에는 반올림을 적용하지 않는다.
      const sameTarget =
        Math.abs(before.getLat() - target.getLat()) < 1e-7 &&
        Math.abs(before.getLng() - target.getLng()) < 1e-7;
      if ((unchanged && !sameTarget) || map.getLevel() !== level) {
        cancelAnimationFrame(frame);
        frame = 0;
        return;
      }
      schedule();
    },
    dispose() {
      observer.disconnect();
      maps.event.removeListener(map, "idle", schedule);
      cancelAnimationFrame(frame);
    },
  };
}
