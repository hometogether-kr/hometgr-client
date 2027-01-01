import type { Bounds, Point } from "@/domains/room";

// 서버의 추천 반경과 같은 2km 원을 포함하는 최소 위경도 범위.
// 우리 서비스 지역 밖의 공유 링크가 극점이나 날짜 변경선에 걸리면 기본 배율을 쓴다.
export function landmarkBounds({ latitude, longitude }: Point): Bounds | undefined {
  const angle = 2000 / 6371008.8;
  const radians = Math.PI / 180;
  const latDelta = angle / radians;
  if (Math.abs(latitude) + latDelta >= 90) return;
  const lngDelta = Math.asin(Math.sin(angle) / Math.cos(latitude * radians)) / radians;
  if (Math.abs(longitude) + lngDelta >= 180) return;
  return {
    north: latitude + latDelta,
    south: latitude - latDelta,
    east: longitude + lngDelta,
    west: longitude - lngDelta,
  };
}
