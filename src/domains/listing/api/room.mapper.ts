import {
  AREA_RANGE_LABEL,
  BUILDING_TYPE_LABEL,
  PARKING_TYPE_OPTIONS,
  PRIVATE_ROOM_OPTION_LABEL,
  RESIDENT_GENDER_COMPOSITION_LABEL,
  RESIDENT_TYPE_LABEL,
  ROOM_CAPACITY_LABEL,
} from "@/domains/listing-draft";

import { MEMBER_LOCATION_DISCLOSURE } from "../model/location-disclosure";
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

const seoulDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toPublicLocation(
  location: LegacyFullDetailDto | RegistrationFullDetailDto["data"]["location"],
) {
  const { latitude, longitude, buildingAddress } = location;
  return {
    coordinates: latitude != null && longitude != null ? { latitude, longitude } : null,
    buildingAddress: buildingAddress || null,
  };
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

// null은 계약 일정이 미정인 상태이며, 구버전 응답의 키 누락과 구별한다.
function toMoveInLabel(dto: LegacyFullDetailDto | RegistrationFullDetailDto): string {
  let value = dto.effectiveAvailableFrom;
  if (value === undefined) {
    if (dto.registrationContractVersion === 2) {
      value = dto.data.pricing.moveInAvailableAt;
    } else {
      if (dto.availabilityStatus === "immediate") return "즉시 입주 가능";
      if (dto.availabilityStatus === "occupied") return "현재 입주 불가";
      value = dto.availableFrom;
    }
  }
  if (!value) return "일정 확인 중";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "일정 확인 중";
  const day = seoulDay.format(date);
  return day <= seoulDay.format(new Date())
    ? "즉시 입주 가능"
    : day.replaceAll("-", ".") + "부터 입주 가능";
}

/* 비회원 미리보기 — 서버의 제목·부제목을 보존하고 지역·가격·대표사진을 매핑한다. */

function toLegacyPreviewDetail(dto: LegacyPreviewDetailDto): RoomDetail {
  const { preview } = dto;
  const locationSummary = preview.addressRegion ?? "";

  return {
    id: preview.roomId,
    viewerAccess: dto.viewerAccess,
    title: preview.title?.trim() || locationSummary || "매물 정보",
    subtitle: preview.subtitle?.trim() || null,
    addressRegion: preview.addressRegion,
    buildingAddress: null,
    addressDisclosureNote: "상세 위치 정보가 제공되지 않았어요",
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
    locationNote: "상세 위치 정보가 제공되지 않았어요",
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
    viewerAccess: dto.viewerAccess,
    title: preview.title?.trim() || locationSummary || "매물 정보",
    subtitle: preview.subtitle?.trim() || null,
    addressRegion: preview.addressRegion,
    buildingAddress: null,
    addressDisclosureNote: "상세 위치 정보가 제공되지 않았어요",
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
    locationNote: "상세 위치 정보가 제공되지 않았어요",
    host: toHost(dto.host),
    latestReservation: dto.latestReservation,
    canRequestVisit: dto.canRequestVisit,
  };
}

/* 공개 전체 상세 */

function toLegacyFullDetail(dto: LegacyFullDetailDto): RoomDetail {
  const locationSummary = dto.addressRegion ?? "";
  const title = dto.title?.trim() || locationSummary || "매물 정보";
  const areaPyeong =
    dto.areaSquareMeters != null
      ? Math.round(dto.areaSquareMeters / SQUARE_METERS_PER_PYEONG)
      : null;

  return {
    id: dto.id,
    viewerAccess: dto.viewerAccess,
    title,
    subtitle: dto.subtitle?.trim() || null,
    addressRegion: dto.addressRegion ?? null,
    ...toPublicLocation(dto),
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
    minStayMonths: dto.minStayMonths ?? undefined,
    moveInLabel: toMoveInLabel(dto),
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
  const { location, household, privateSpace, preferences, pricing, descriptions } = dto.data;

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
    viewerAccess: dto.viewerAccess,
    title,
    subtitle: dto.subtitle?.trim() || null,
    addressRegion: location.addressRegion ?? null,
    ...toPublicLocation(location),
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
    // v2 등록 플로우는 층수를 입력받지 않는다 — floor는 항상 비어 있다.
    floor: undefined,
    moveInLabel: toMoveInLabel(dto),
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
