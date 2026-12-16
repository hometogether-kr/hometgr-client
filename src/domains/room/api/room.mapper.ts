import type { Room, RoomAvailability, RoomListResult } from "../model/room";
import { livingRoomCover } from "../model/verified-photos";
import type { RoomDto, RoomListResponseDto } from "./room.dto";

/**
 * 대표 사진 URL을 고릅니다.
 *
 * `isRepresentative` 우선, 없으면 `displayOrder`가 가장 낮은 사진, 사진이 아예 없으면
 * null(카드가 회색 박스로 대체). readUrl은 만료되는 서명 URL이라 오래 캐시하지 않습니다
 * — 클라이언트 조회 + QueryProvider `staleTime: 60s`로 만료 전에 갱신됩니다.
 */
function pickThumbnail(media: RoomDto["media"]): string | null {
  if (media.length === 0) return null;
  const representative = media.find((m) => m.isRepresentative);
  if (representative) return representative.readUrl;
  return [...media].sort((a, b) => a.displayOrder - b.displayOrder)[0].readUrl;
}

function toAvailability(status: RoomDto["availabilityStatus"]): RoomAvailability {
  if (status === "immediate" || status === "scheduled" || status === "occupied") return status;
  return "unknown";
}

export function facilities(
  dto: Pick<RoomDto, "kitchenUsagePolicy" | "bathroomUsageType">,
): Pick<Room, "privateBath" | "cooking"> {
  return {
    privateBath: dto.bathroomUsageType ? dto.bathroomUsageType === "tenantPrivate" : null,
    cooking:
      dto.kitchenUsagePolicy === "freeUse"
        ? "free"
        : dto.kitchenUsagePolicy === "lightCookingOnly"
          ? "light"
          : dto.kitchenUsagePolicy === "notAllowed" ||
              dto.kitchenUsagePolicy === "microwaveWaterPurifierOnly"
            ? "none"
            : null,
  };
}
export function toRoom(dto: RoomDto): Room {
  return {
    id: dto.id,
    buildingName: dto.title?.trim() || dto.addressRegion || "등록된 매물",
    subtitle: dto.subtitle?.trim() || null,
    deposit: dto.depositKrw,
    // API와 화면 모델 모두 원 단위를 유지합니다.
    monthlyRent: dto.monthlyRentKrw,
    neighborhood: dto.addressRegion ?? "",
    // 교통 요약에 대응하는 API 필드가 없습니다. approximateLocation이 있으면 쓰되 대개 null입니다.
    transitSummary: dto.approximateLocation ?? null,
    thumbnailUrl: pickThumbnail(dto.media),
    livingRoomUrl: livingRoomCover(dto.id, dto.media),
    apartment: (dto.buildingType ?? dto.propertyType) === "apartment",
    privateRoom: dto.rentalSpaceType
      ? dto.rentalSpaceType === "onePrivateRoom"
      : dto.roomType === "private",
    maintenance: dto.maintenanceFeeKrw ?? null,
    minStay: dto.minStayMonths ?? null,
    ...facilities(dto),
    availability: toAvailability(dto.availabilityStatus),
    availableFrom: dto.availableFrom ?? null,
  };
}

export function toRoomListResult(dto: RoomListResponseDto): RoomListResult {
  return {
    rooms: dto.items.map(toRoom),
    totalCount: dto.total,
    // page는 런타임이 소수로 줄 수 있어 정수로 고정 — getNextPageParam의 page+1이 어긋나지 않도록.
    page: Math.round(dto.page),
    hasNext: dto.page < dto.totalPages,
  };
}
