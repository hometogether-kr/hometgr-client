import type { Room } from "./room";
import type { RoomDistrict } from "./room-district";
import type { GenderPreference, RoomType } from "./room-options";

export interface Point {
  latitude: number;
  longitude: number;
}

export interface Bounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface MapViewport {
  center: Point;
  bounds: Bounds;
  level: number;
}

export interface RoomMapFilters {
  immediateOnly?: boolean;
  preferredGender?: GenderPreference;
  buildingTypes?: readonly RoomType[];
  availableFrom?: string;
}

export interface RoomMapQuery {
  bounds: Bounds;
  center: Point;
  origin?: Point;
  filters: RoomMapFilters;
}

export interface DistrictFallback extends RoomDistrict {
  type: "districtFallback";
}

export interface LocationSummary {
  count: number;
  firstId: string;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
  hasMatch: boolean;
}

export interface RoomMapItem extends Room, Point {
  distanceMeters: number;
  matchesFilter: boolean;
  /** 표시 제한 시 첫 매물이 items에서 빠질 수 있어 전체 위치의 요약을 쓴다. */
  locationSummary?: LocationSummary;
}

export interface RoomMapResponse {
  status: "OK" | "ZOOM_REQUIRED";
  areaTotal: number;
  /** 조건 일치 건수. 표시되는 카드 수와 다를 수 있다. */
  total: number;
  truncated: boolean;
  items: RoomMapItem[];
}
