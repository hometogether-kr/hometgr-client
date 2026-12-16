import { z } from "zod";

import {
  AREA_RANGES,
  BATHROOM_USAGE_TYPES,
  KITCHEN_USAGE_POLICIES,
  LIVING_ROOM_USAGE_POLICIES,
  PARKING_TYPES,
  PRIVATE_ROOM_OPTIONS_VALUES,
  READABLE_BUILDING_TYPES,
  RESIDENT_GENDER_COMPOSITIONS,
  RESIDENT_TYPES,
  ROOM_CAPACITIES,
  WASHING_MACHINE_USAGE_POLICIES,
} from "@/domains/listing-draft";

/**
 * `GET /rooms/:id` 응답 (OpenAPI: PublicRoomDetailResponse)
 *
 * 백엔드는 등록 계약 버전(레거시/v2)과 조회자 접근 수준(preview/full)에 따라
 * 4갈래로 서로 다른 모양을 내려준다. 화면이 실제로 쓰는 필드만 검증하면 되므로
 * (zod object는 초과 키를 무시한다) 백엔드 DTO 전체를 복제하지 않는다.
 */

const publicHostDtoSchema = z
  .object({
    name: z.string().nullable(),
    createdAt: z.string(),
  })
  .nullable();

export type PublicHostDto = z.infer<typeof publicHostDtoSchema>;

const publicMediaDtoSchema = z.object({
  id: z.string(),
  displayOrder: z.number().int(),
  isRepresentative: z.boolean(),
  readUrl: z.string(),
});

export type PublicMediaDto = z.infer<typeof publicMediaDtoSchema>;

const roomReservationStatusDtoSchema = z.enum([
  "requested",
  "hostViewed",
  "accepted",
  "rejected",
  "visitScheduled",
  "visitCompleted",
  "contractPending",
  "contractSent",
  "contractSigned",
  "paymentPending",
  "paymentCompleted",
  "cancelledByStudent",
  "cancelledByHost",
  "expired",
  "completed",
  "checkoutPending",
  "checkoutCompleted",
]);

const latestReservationDtoSchema = z
  .object({
    id: z.uuid(),
    status: roomReservationStatusDtoSchema,
  })
  .nullable();

const commonDtoSchema = z.object({
  host: publicHostDtoSchema,
  mediaCount: z.number().int().nonnegative(),
  latestReservation: latestReservationDtoSchema,
  canRequestVisit: z.boolean(),
});

/* 비회원 미리보기 — 제목·선택 부제목·지역·가격·대표사진. 건물 주소는 포함하지 않는다. */

const legacyPreviewPricingSchema = z.object({
  monthlyRentKrw: z.number().nullable(),
  depositKrw: z.number().nullable(),
  maintenanceFeeKrw: z.number().nullable(),
});

const registrationPreviewPricingSchema = z.object({
  monthlyRentKrw: z.number(),
  depositKrw: z.number(),
  maintenanceFeeKrw: z.number(),
});

const legacyPreviewPayloadSchema = z.object({
  roomId: z.string(),
  title: z.string().nullish(),
  subtitle: z.string().nullish(),
  addressRegion: z.string().nullable(),
  pricing: legacyPreviewPricingSchema,
  representativeMedia: publicMediaDtoSchema.nullable(),
});

const registrationPreviewPayloadSchema = z.object({
  roomId: z.string(),
  title: z.string().nullish(),
  subtitle: z.string().nullish(),
  addressRegion: z.string().nullable(),
  approximateLocation: z.string().nullable(),
  pricing: registrationPreviewPricingSchema,
  /**
   * 백엔드 타입은 필수로 선언돼 있지만 실제 dev 데이터에서 mediaCount > 0인데도
   * null인 경우가 관측돼(대표 사진 미지정 등) 방어적으로 nullable 처리한다.
   */
  representativeMedia: publicMediaDtoSchema.nullable(),
});

export const legacyPreviewDetailSchema = commonDtoSchema.extend({
  registrationContractVersion: z.null(),
  viewerAccess: z.literal("preview"),
  preview: legacyPreviewPayloadSchema,
});

export const registrationPreviewDetailSchema = commonDtoSchema.extend({
  registrationContractVersion: z.literal(2),
  viewerAccess: z.literal("preview"),
  preview: registrationPreviewPayloadSchema,
});

/* 회원 전체 상세 — 레거시는 평탄한 구조, v2는 단계별 data 하위 객체로 나뉜다 */

const legacyFullDetailSchema = commonDtoSchema.extend({
  registrationContractVersion: z.null(),
  viewerAccess: z.literal("full"),
  id: z.string(),
  title: z.string().nullish(),
  subtitle: z.string().nullish(),
  addressRegion: z.string().nullish(),
  buildingAddress: z.string().trim().nullish(),
  depositKrw: z.number().nullable(),
  monthlyRentKrw: z.number().nullable(),
  maintenanceFeeKrw: z.number().nullable(),
  floor: z.number().int().nullish(),
  totalFloors: z.number().int().nullish(),
  areaSquareMeters: z.number().nullish(),
  availableFrom: z.string().nullish(),
  availabilityStatus: z.enum(["immediate", "occupied", "scheduled"]).nullish(),
  description: z.string().nullish(),
  amenities: z.array(z.string()),
  // 배포된 레거시 명세에는 media가 없으므로 누락 시 사진 없는 상태로 표시합니다.
  media: z.array(publicMediaDtoSchema).default([]),
});

const registrationLocationDataSchema = z.object({
  buildingAddress: z.string().trim().nullish(),
  addressRegion: z.string().nullish(),
  buildingType: z.enum(READABLE_BUILDING_TYPES),
  buildingTypeOther: z.string().nullable(),
  approximateLocation: z.string().nullable(),
});

const registrationHouseholdDataSchema = z.object({
  areaRange: z.enum(AREA_RANGES),
  residentCount: z.number().int(),
  residentType: z.enum(RESIDENT_TYPES).nullable(),
  residentGenderComposition: z.enum(RESIDENT_GENDER_COMPOSITIONS).nullable(),
  elevatorAvailable: z.boolean(),
  parkingAvailable: z.boolean(),
  parkingType: z.enum(PARKING_TYPES).nullish(),
  parkingDescription: z.string().nullish(),
});

const registrationPrivateSpaceDataSchema = z.object({
  privateRoomOptions: z.array(z.enum(PRIVATE_ROOM_OPTIONS_VALUES)),
});

const registrationPreferencesDataSchema = z.object({
  roomCapacity: z.enum(ROOM_CAPACITIES),
  petAllowed: z.boolean(),
});

const registrationPricingDataSchema = z.object({
  monthlyRentKrw: z.number(),
  depositKrw: z.number(),
  maintenanceFeeKrw: z.number(),
  moveInAvailableAt: z.string(),
  minStayMonths: z.number().int(),
});

const registrationDescriptionsDataSchema = z.object({
  roomDescription: z.string().nullish(),
  currentResidentsDescription: z.string().nullish(),
  precautions: z.string().nullish(),
});

export const registrationFullDetailSchema = commonDtoSchema.extend({
  title: z.string().nullish(),
  subtitle: z.string().nullish(),
  registrationContractVersion: z.literal(2),
  viewerAccess: z.literal("full"),
  roomId: z.string(),
  data: z.object({
    location: registrationLocationDataSchema,
    household: registrationHouseholdDataSchema,
    privateSpace: registrationPrivateSpaceDataSchema,
    commonFacilities: z
      .object({
        kitchenUsagePolicy: z.enum(KITCHEN_USAGE_POLICIES),
        bathroomUsageType: z.enum(BATHROOM_USAGE_TYPES),
        livingRoomUsagePolicy: z.enum(LIVING_ROOM_USAGE_POLICIES),
        washingMachineUsagePolicy: z.enum(WASHING_MACHINE_USAGE_POLICIES),
      })
      .nullish()
      .catch(null),
    preferences: registrationPreferencesDataSchema,
    pricing: registrationPricingDataSchema,
    descriptions: registrationDescriptionsDataSchema,
  }),
  media: z.array(publicMediaDtoSchema),
});

export const publicRoomDetailSchema = z.union([
  legacyPreviewDetailSchema,
  registrationPreviewDetailSchema,
  legacyFullDetailSchema,
  registrationFullDetailSchema,
]);

export type PublicRoomDetailDto = z.infer<typeof publicRoomDetailSchema>;
export type LegacyFullDetailDto = z.infer<typeof legacyFullDetailSchema>;
export type RegistrationFullDetailDto = z.infer<typeof registrationFullDetailSchema>;
export type LegacyPreviewDetailDto = z.infer<typeof legacyPreviewDetailSchema>;
export type RegistrationPreviewDetailDto = z.infer<typeof registrationPreviewDetailSchema>;
