import { ApiError, apiRequest } from "@/shared/api";

import type { DistrictFallback, RoomMapQuery, RoomMapResponse } from "../model/room-map";
import { toRoom } from "./room.mapper";
import { roomDistrictsResponseSchema } from "./room-districts.schema";
import { roomMapParams } from "./room-map.params";
import { mapCoordinatesSchema, roomMapResponseSchema } from "./room-map.schema";

export async function fetchRoomMap(
  query: RoomMapQuery,
  signal?: AbortSignal,
): Promise<RoomMapResponse> {
  if (!mapCoordinatesSchema.safeParse(query).success) {
    throw new ApiError("지도 경계와 중심 좌표를 확인해 주세요.", {
      status: 400,
      kind: "validation",
      code: "INVALID_ROOM_MAP_QUERY",
    });
  }
  const dto = await apiRequest({
    path: "/rooms/map",
    searchParams: roomMapParams(query),
    schema: roomMapResponseSchema,
    signal,
  });
  return {
    ...dto,
    items: dto.items.map((item) => ({
      ...toRoom(item),
      latitude: item.latitude,
      longitude: item.longitude,
      distanceMeters: item.distanceMeters,
      matchesFilter: item.matchesFilter,
      locationSummary: item.locationSummary,
    })),
  };
}

/** 지역 검색 부분 장애용. 홈의 시도 기본값을 적용하지 않는다. */
export async function fetchMapDistricts(signal?: AbortSignal): Promise<DistrictFallback[]> {
  const dto = await apiRequest({
    path: "/rooms/districts",
    schema: roomDistrictsResponseSchema,
    signal,
  });
  return dto.items.map((item) => ({ ...item, type: "districtFallback" }));
}
