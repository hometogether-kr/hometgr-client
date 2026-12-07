import { z } from "zod";

import { visitStatuses } from "../model/visit-reservation";

export const visitDateTimeSchema = z.iso.datetime({ offset: true });
export const visitVersionSchema = z.number().int().min(1).max(2_147_483_647);
export const visitCandidateSlotSchema = z.number().int().min(1).max(3);
const nullableDateTimeSchema = visitDateTimeSchema.nullable();

const visitRoomSchema = z.object({
  id: z.uuid(),
  availability: z.enum(["available", "unavailable"]),
  title: z.string(),
  subtitle: z.string().nullable(),
  depositKrw: z.number().int().nonnegative().nullable(),
  monthlyRentKrw: z.number().int().nonnegative().nullable(),
  thumbnail: z.object({
    state: z.enum(["available", "absent", "restricted", "failed"]),
    readUrl: z.url({ protocol: /^https?$/ }).nullable(),
  }),
  access: z.object({ region: z.object({ displayName: z.string() }) }),
});

const visitRequestPolicySchema = z
  .object({
    timeZone: z.literal("Asia/Seoul"),
    firstDate: z.iso.date(),
    lastDate: z.iso.date(),
    maxCandidates: z.literal(3),
    allowedLocalTimes: z
      .array(z.iso.time({ precision: -1 }))
      .min(1)
      .max(24),
    slotDurationMinutes: z.literal(60),
  })
  .refine(({ firstDate, lastDate }) => {
    const daySpan = (Date.parse(lastDate) - Date.parse(firstDate)) / 86_400_000;
    return daySpan >= 0 && daySpan < 31;
  });

export const visitRequestContextSchema = z.object({
  serverNow: visitDateTimeSchema,
  room: visitRoomSchema,
  canRequestVisit: z.boolean(),
  blockedReason: z.string().nullable(),
  blockingReservationId: z.uuid().nullable(),
  policy: visitRequestPolicySchema,
  blockedSlots: z.array(
    z
      .object({
        startsAt: visitDateTimeSchema,
        endsAt: visitDateTimeSchema,
      })
      .refine(({ startsAt, endsAt }) => Date.parse(startsAt) < Date.parse(endsAt)),
  ),
});

const visitActionSchema = z.object({
  allowed: z.boolean(),
  reasonCode: z.string().nullable(),
  untilExclusive: nullableDateTimeSchema,
});

const visitReservationCardSchema = z.object({
  id: z.uuid(),
  reservationNumber: z.string(),
  version: visitVersionSchema,
  visitStatus: z.enum(visitStatuses),
  createdAt: visitDateTimeSchema,
  responseDeadlineAt: visitDateTimeSchema,
  candidates: z
    .array(
      z.object({
        slot: visitCandidateSlotSchema,
        startsAt: visitDateTimeSchema,
        selectable: z.boolean(),
        availability: z.enum(["available", "elapsed", "blocked", "closed"]),
      }),
    )
    .max(3),
  currentVisit: z.object({ scheduledAt: visitDateTimeSchema }).nullable(),
  room: visitRoomSchema,
  review: z.object({ visitId: z.uuid().nullable(), submitted: z.boolean() }),
  termination: z.object({ reasonCode: z.string(), message: z.string().nullable() }).nullable(),
  actions: z.object({
    accept: visitActionSchema,
    reject: visitActionSchema,
    cancel: visitActionSchema,
    cancelAndReapply: visitActionSchema,
    writeReview: visitActionSchema,
  }),
});

const hostSummarySchema = z.object({
  displayName: z.string(),
  introduction: z.string().nullable(),
  preferredContactTime: z.enum(["morning", "afternoon", "lateAfternoon", "evening"]).optional(),
});

const studentSummarySchema = z.object({
  displayName: z.string(),
  introductionSnapshot: z.string().nullable(),
});

const buildingAddressSchema = z.object({
  addressRoad: z.string().nullable(),
  addressJibun: z.string().nullable(),
});

const visitReservationDetailSchema = visitReservationCardSchema.extend({
  address: z.object({
    visibility: z.enum(["region", "building", "full", "restricted", "unavailable"]),
    approximateLocation: z.string().nullable(),
    buildingLocation: buildingAddressSchema.nullable(),
    detail: buildingAddressSchema
      .extend({
        addressDetail: z.string().nullable(),
        buildingDong: z.string().nullable(),
        unitNumber: z.string().nullable(),
        floor: z.number().int().nullable(),
      })
      .nullable(),
    fullAccessUntilExclusive: nullableDateTimeSchema,
  }),
  reapplication: z.object({ recommended: z.boolean() }),
});

const studentCardSchema = visitReservationCardSchema.extend({ host: hostSummarySchema });
const hostCardSchema = visitReservationCardSchema.extend({ student: studentSummarySchema });
const pageFields = {
  serverNow: visitDateTimeSchema,
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
};

export const studentVisitPageSchema = z.object({
  ...pageFields,
  items: z.array(studentCardSchema),
});
export const hostVisitPageSchema = z.object({ ...pageFields, items: z.array(hostCardSchema) });
export const studentVisitDetailSchema = z.object({
  serverNow: visitDateTimeSchema,
  reservation: visitReservationDetailSchema.extend({ host: hostSummarySchema }),
});
export const hostVisitDetailSchema = z.object({
  serverNow: visitDateTimeSchema,
  reservation: visitReservationDetailSchema.extend({ student: studentSummarySchema }),
});

const visitRatingSchema = z.number().int().min(1).max(5);
export const visitReviewResponseSchema = z.object({
  serverNow: visitDateTimeSchema,
  review: z.object({
    visitId: z.uuid(),
    hostRating: visitRatingSchema,
    roomMatchRating: visitRatingSchema,
    content: z.string(),
    createdAt: visitDateTimeSchema,
  }),
});

export type VisitRoomDto = z.infer<typeof visitRoomSchema>;
export type VisitRequestContextDto = z.infer<typeof visitRequestContextSchema>;
export type VisitCardDto = z.infer<typeof studentCardSchema> | z.infer<typeof hostCardSchema>;
export type VisitDetailResultDto =
  z.infer<typeof studentVisitDetailSchema> | z.infer<typeof hostVisitDetailSchema>;
