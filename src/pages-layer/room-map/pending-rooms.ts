import type { Bounds, Point } from "@/domains/room";

// 지도 API와 동일하게 경계선 위의 매물도 포함한다.
export function roomsInBounds<T extends Point>(items: readonly T[], bounds: Bounds): T[] {
  return items.filter(
    ({ latitude, longitude }) =>
      latitude >= bounds.south &&
      latitude <= bounds.north &&
      longitude >= bounds.west &&
      longitude <= bounds.east,
  );
}
