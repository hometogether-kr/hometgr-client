import {
  AREA_RANGE_LABEL,
  BATHROOM_USAGE_TYPE_LABEL,
  BUILDING_TYPE_LABEL,
  KITCHEN_USAGE_POLICY_LABEL,
  LIVING_ROOM_USAGE_POLICY_LABEL,
  PARKING_TYPE_OPTIONS,
  PRIVATE_ROOM_OPTION_LABEL,
  RESIDENT_GENDER_COMPOSITION_LABEL,
  RESIDENT_TYPE_LABEL,
  ROOM_CAPACITY_LABEL,
  WASHING_MACHINE_USAGE_POLICY_LABEL,
} from "@/domains/listing-draft";

import {
  GUEST_LOCATION_DISCLOSURE,
  MEMBER_LOCATION_DISCLOSURE,
} from "../model/location-disclosure";
import type { RoomDetail, RoomHost, RoomPhoto } from "../model/room";
import type {
  LegacyFullDetailDto,
  LegacyPreviewDetailDto,
  PublicHostDto,
  PublicMediaDto,
  PublicRoomDetailDto,
  RegistrationFullDetailDto,
  RegistrationPreviewDetailDto,
} from "./room.dto";

const SQUARE_METERS_PER_PYEONG = 3.3058;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDate(isoDate: string): string | null {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;
}

function toHost(host: PublicHostDto): RoomHost {
  if (host === null) return { id: null, name: null, joinedLabel: "" };

  const joined = new Date(host.createdAt);
  const joinedLabel = Number.isNaN(joined.getTime())
    ? ""
    : `${joined.getFullYear()}년 ${joined.getMonth() + 1}월`;

  return { id: null, name: host.name, joinedLabel };
}

function toPhotos(media: readonly PublicMediaDto[], alt: string): RoomPhoto[] {
  return [...media]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((item) => ({ id: item.id, url: item.readUrl, alt }));
}

/** 오늘 이전/당일이면 "즉시 입주 가능", 아니면 날짜를 그대로 안내한다 */
function toMoveInLabel(moveInAvailableAt: string): string {
  const date = new Date(moveInAvailableAt);
  if (Number.isNaN(date.getTime())) return "입주 가능일 확인 필요";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date.getTime() <= today.getTime()) return "즉시 입주 가능";

  return `${formatDate(moveInAvailableAt)}부터 입주 가능`;
}

function toLegacyMoveInLabel(
  availableFrom: string | null | undefined,
  availabilityStatus: "immediate" | "occupied" | "scheduled" | null | undefined,
): string {
  if (availabilityStatus === "immediate") return "즉시 입주 가능";
  if (availableFrom) {
    const formatted = formatDate(availableFrom);
    if (formatted) return `${formatted}부터 입주 가능`;
  }
  return "입주 가능일 확인 필요";
}

/* 비회원 미리보기 — 서버의 제목·부제목을 보존하고 지역·가격·대표사진을 매핑한다. */

function toLegacyPreviewDetail(dto: LegacyPreviewDetailDto): RoomDetail {
  const { preview } = dto;
  const locationSummary = preview.addressRegion ?? "";

  return {
    id: preview.roomId,
    viewerAccess: "guest",
    title: preview.title?.trim() || locationSummary || "매물 정보",
    subtitle: preview.subtitle?.trim() || null,
    addressRegion: preview.addressRegion,
    buildingAddress: null,
    addressDisclosureNote: GUEST_LOCATION_DISCLOSURE,
    locationSummary,
    price: {
      depositKrw: preview.pricing.depositKrw,
      monthlyRentKrw: preview.pricing.monthlyRentKrw,
      maintenanceFeeKrw: preview.pricing.maintenanceFeeKrw,
    },
    buildingTypeLabel: "",
    roomSizeLabel: "",
    moveInLabel: "",
    parkingLabel: "",
    petPolicyLabel: "",
    description: "",
    amenities: [],
    photos: preview.representativeMedia ? toPhotos([preview.representativeMedia], "매물 사진") : [],
    photoCount: dto.mediaCount,
    locationNote: GUEST_LOCATION_DISCLOSURE,
    host: toHost(dto.host),
    latestReservation: dto.latestReservation,
    canRequestVisit: dto.canRequestVisit,
  };
}

function toRegistrationPreviewDetail(dto: RegistrationPreviewDetailDto): RoomDetail {
  const { preview } = dto;
  const locationSummary = preview.approximateLocation ?? preview.addressRegion ?? "";

  return {
    id: preview.roomId,
    viewerAccess: "guest",
    title: preview.title?.trim() || locationSummary || "매물 정보",
    subtitle: preview.subtitle?.trim() || null,
    addressRegion: preview.addressRegion,
    buildingAddress: null,
    addressDisclosureNote: GUEST_LOCATION_DISCLOSURE,
    locationSummary,
    price: {
      depositKrw: preview.pricing.depositKrw,
      monthlyRentKrw: preview.pricing.monthlyRentKrw,
      maintenanceFeeKrw: preview.pricing.maintenanceFeeKrw,
    },
    buildingTypeLabel: "",
    roomSizeLabel: "",
    moveInLabel: "",
    parkingLabel: "",
    petPolicyLabel: "",
    description: "",
    amenities: [],
    photos: preview.representativeMedia ? toPhotos([preview.representativeMedia], "매물 사진") : [],
    photoCount: dto.mediaCount,
    locationNote: GUEST_LOCATION_DISCLOSURE,
    host: toHost(dto.host),
    latestReservation: dto.latestReservation,
    canRequestVisit: dto.canRequestVisit,
  };
}

/* 회원 전체 상세 */

function toLegacyFullDetail(dto: LegacyFullDetailDto): RoomDetail {
  const locationSummary = dto.addressRegion ?? "";
  const title = dto.title?.trim() || locationSummary || "매물 정보";
  const areaPyeong =
    dto.areaSquareMeters != null
      ? Math.round(dto.areaSquareMeters / SQUARE_METERS_PER_PYEONG)
      : null;

  return {
    id: dto.id,
    viewerAccess: "member",
    title,
    subtitle: dto.subtitle?.trim() || null,
    addressRegion: dto.addressRegion ?? null,
    buildingAddress: dto.buildingAddress || null,
    addressDisclosureNote: MEMBER_LOCATION_DISCLOSURE,
    locationSummary,
    price: {
      depositKrw: dto.depositKrw,
      monthlyRentKrw: dto.monthlyRentKrw,
      maintenanceFeeKrw: dto.maintenanceFeeKrw ?? null,
    },
    // 레거시 매물의 건물 유형(PropertyType)은 아직 화면 라벨로 매핑하지 않았다.
    buildingTypeLabel: "확인 필요",
    roomSizeLabel: areaPyeong != null ? `${areaPyeong}평` : "확인 필요",
    floor: dto.floor ?? undefined,
    moveInLabel: toLegacyMoveInLabel(dto.availableFrom, dto.availabilityStatus),
    parkingLabel: "확인 필요",
    petPolicyLabel: "확인 필요",
    description: dto.description ?? "",
    amenities: dto.amenities,
    photos: toPhotos(dto.media, title),
    photoCount: dto.mediaCount,
    locationNote: MEMBER_LOCATION_DISCLOSURE,
    host: toHost(dto.host),
    latestReservation: dto.latestReservation,
    canRequestVisit: dto.canRequestVisit,
  };
}

function toRegistrationFullDetail(dto: RegistrationFullDetailDto): RoomDetail {
  const {
    commonFacilities,
    location,
    household,
    privateSpace,
    preferences,
    pricing,
    descriptions,
  } = dto.data;

  const buildingTypeLabel =
    location.buildingType === "other"
      ? (location.buildingTypeOther ?? "기타")
      : BUILDING_TYPE_LABEL[location.buildingType];
  const locationSummary = location.approximateLocation ?? location.addressRegion ?? "";
  const title = dto.title?.trim() || locationSummary || "매물 정보";

  const amenities = privateSpace.privateRoomOptions
    .filter((option) => option !== "none")
    .map((option) => PRIVATE_ROOM_OPTION_LABEL[option]);
  if (household.elevatorAvailable) amenities.push("엘리베이터");
  if (household.parkingAvailable) amenities.push("주차 가능");

  const parkingLabel = household.parkingAvailable
    ? [
        PARKING_TYPE_OPTIONS.find((option) => option.value === household.parkingType)?.label,
        household.parkingDescription,
      ]
        .filter(Boolean)
        .join(" · ") || "주차 가능"
    : "주차 불가";

  return {
    id: dto.roomId,
    viewerAccess: "member",
    title,
    subtitle: dto.subtitle?.trim() || null,
    addressRegion: location.addressRegion ?? null,
    buildingAddress: location.buildingAddress || null,
    addressDisclosureNote: MEMBER_LOCATION_DISCLOSURE,
    locationSummary,
    price: {
      depositKrw: pricing.depositKrw,
      monthlyRentKrw: pricing.monthlyRentKrw,
      maintenanceFeeKrw: pricing.maintenanceFeeKrw,
    },
    buildingTypeLabel,
    roomSizeLabel:
      household.areaRange === "unknown" ? "면적 확인 필요" : AREA_RANGE_LABEL[household.areaRange],
    capacityLabel: ROOM_CAPACITY_LABEL[preferences.roomCapacity],
    minStayMonths: pricing.minStayMonths,
    facilities: commonFacilities
      ? {
          kitchen: KITCHEN_USAGE_POLICY_LABEL[commonFacilities.kitchenUsagePolicy],
          bath: BATHROOM_USAGE_TYPE_LABEL[commonFacilities.bathroomUsageType],
          living: LIVING_ROOM_USAGE_POLICY_LABEL[commonFacilities.livingRoomUsagePolicy],
          laundry: WASHING_MACHINE_USAGE_POLICY_LABEL[commonFacilities.washingMachineUsagePolicy],
        }
      : undefined,
    // v2 등록 플로우는 층수를 입력받지 않는다 — floor는 항상 비어 있다.
    floor: undefined,
    moveInLabel: toMoveInLabel(pricing.moveInAvailableAt),
    parkingLabel,
    petPolicyLabel: preferences.petAllowed ? "가능" : "불가",
    description: descriptions.roomDescription ?? "",
    currentResidentsDescription: descriptions.currentResidentsDescription ?? "",
    precautions: descriptions.precautions ?? "",
    amenities,
    photos: toPhotos(dto.media, title),
    photoCount: dto.mediaCount,
    locationNote: MEMBER_LOCATION_DISCLOSURE,
    household: {
      residentCount: household.residentCount,
      residentTypeLabel:
        household.residentCount === 0
          ? "현재 거주자 없음"
          : household.residentType
            ? RESIDENT_TYPE_LABEL[household.residentType]
            : "확인 필요",
      genderCompositionLabel:
        household.residentCount === 0
          ? "해당 없음"
          : household.residentGenderComposition
            ? RESIDENT_GENDER_COMPOSITION_LABEL[household.residentGenderComposition]
            : "확인 필요",
    },
    host: toHost(dto.host),
    latestReservation: dto.latestReservation,
    canRequestVisit: dto.canRequestVisit,
  };
}

export function toRoomDetail(dto: PublicRoomDetailDto): RoomDetail {
  if ("preview" in dto) {
    return dto.registrationContractVersion === 2
      ? toRegistrationPreviewDetail(dto)
      : toLegacyPreviewDetail(dto);
  }

  return dto.registrationContractVersion === 2
    ? toRegistrationFullDetail(dto)
    : toLegacyFullDetail(dto);
}
