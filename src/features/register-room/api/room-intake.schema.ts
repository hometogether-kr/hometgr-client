import { z } from "zod";

import { formatKoreanPhone } from "@/shared/lib/korean-phone";

import { ROOM_INTAKE_FORM_VERSION, ROOM_INTAKE_PRIVACY_VERSION } from "../config/privacy-policy";

function intakeTextSchema(maxLength: number) {
  return z
    .string()
    .transform((value) => value.normalize("NFC").trim())
    .pipe(
      z
        .string()
        .min(1)
        .max(maxLength)
        .refine(
          (value) => !value.includes(String.fromCharCode(0)) && !/\p{Surrogate}/u.test(value),
        ),
    );
}

const rentSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("amount"), amountKrw: z.number().int().min(1).max(100_000_000) })
    .strict(),
  z.object({ kind: z.literal("undecided") }).strict(),
]);
const chargeSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("amount"), amountKrw: z.number().int().min(1).max(1_000_000_000) })
    .strict(),
  z.object({ kind: z.literal("none") }).strict(),
  z.object({ kind: z.literal("undecided") }).strict(),
]);
const facilityUsageSchema = z.enum(["available", "negotiable", "unavailable"]);

export const roomIntakeRequestSchema = z
  .object({
    requestId: z.uuid(),
    formVersion: z.literal(ROOM_INTAKE_FORM_VERSION),
    registrantRelationship: z.enum(["owner", "familyProxy"]),
    location: z
      .object({ areaName: intakeTextSchema(160), apartmentName: intakeTextSchema(160) })
      .strict(),
    household: z
      .object({
        totalRoomCount: z.number().int().min(1).max(100),
        residentCount: z.number().int().min(0).max(100),
      })
      .strict(),
    guestSpace: z
      .object({
        offeredRoomCount: z.number().int().min(1).max(100),
        options: z
          .array(
            z.enum([
              "bed",
              "desk",
              "chair",
              "airConditioner",
              "wifi",
              "wardrobe",
              "doorLock",
              "none",
            ]),
          )
          .min(1)
          .max(8)
          .refine((options) => new Set(options).size === options.length)
          .refine((options) => !options.includes("none") || options.length === 1),
      })
      .strict(),
    facilities: z
      .object({
        kitchenUsage: facilityUsageSchema,
        washingMachineUsage: facilityUsageSchema,
        bathroomUsage: z.enum(["private", "shared"]),
      })
      .strict(),
    pricing: z
      .object({ monthlyRent: rentSchema, deposit: chargeSchema, maintenanceFee: chargeSchema })
      .strict(),
    contact: z
      .object({
        name: intakeTextSchema(100),
        phone: z
          .string()
          .max(40)
          .refine((value) => formatKoreanPhone(value) !== null),
      })
      .strict(),
    privacyConsent: z
      .object({ agreed: z.literal(true), version: z.literal(ROOM_INTAKE_PRIVACY_VERSION) })
      .strict(),
  })
  .strict()
  .refine((value) => value.guestSpace.offeredRoomCount <= value.household.totalRoomCount, {
    path: ["guestSpace", "offeredRoomCount"],
  });

export const roomIntakeReceiptSchema = z.object({
  id: z.uuid(),
  status: z.literal("received"),
  createdAt: z.iso.datetime(),
});

export type RoomIntakeRequest = z.infer<typeof roomIntakeRequestSchema>;
export type RoomIntakeReceipt = z.infer<typeof roomIntakeReceiptSchema>;
