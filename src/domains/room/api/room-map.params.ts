import type { RoomMapQuery } from "../model/room-map";

// HTTP 요청과 쿼리 키는 같은 직렬화를 사용한다. level과 일반 목록 조건은 제외한다.
export function roomMapParams({ bounds, center, origin, filters }: RoomMapQuery) {
  const buildingType = [...new Set(filters.buildingTypes)].sort();
  return {
    north: bounds.north,
    south: bounds.south,
    east: bounds.east,
    west: bounds.west,
    centerLat: center.latitude,
    centerLng: center.longitude,
    originLat: origin?.latitude,
    originLng: origin?.longitude,
    immediateOnly: filters.immediateOnly,
    preferredGender: filters.preferredGender,
    buildingType: buildingType.length ? buildingType : undefined,
    availableFrom: filters.availableFrom,
    includeNonMatching: true,
  };
}
