import { z } from "zod";

import { formatKoreanPhone } from "@/shared/lib/korean-phone";

import type { RegistrationErrors, RoomRegistrationValues } from "./room-intake.types";

const locationSchema = z.object({
  areaName: z
    .string()
    .trim()
    .min(1, "구 또는 동 이름을 입력해주세요.")
    .max(160, "160자 이내로 입력해주세요."),
  apartmentName: z
    .string()
    .trim()
    .min(1, "아파트 이름을 입력해주세요.")
    .max(160, "160자 이내로 입력해주세요."),
});
const householdSchema = z.object({
  totalRoomCount: z.number().int().min(1).max(100),
  residentCount: z.number().int().min(0).max(100),
});
const guestSpaceSchema = z.object({
  offeredRoomCount: z.number().int().min(1).max(100),
  options: z
    .array(
      z.enum(["bed", "desk", "chair", "airConditioner", "wifi", "wardrobe", "doorLock", "none"]),
    )
    .min(1, "방에 있는 것을 골라주세요. 없으면 ‘없음’을 선택해주세요."),
});
const facilitiesSchema = z.object({
  kitchenUsage: z.enum(["available", "negotiable", "unavailable"], {
    error: "주방 사용 여부를 골라주세요.",
  }),
  washingMachineUsage: z.enum(["available", "negotiable", "unavailable"], {
    error: "세탁기 사용 여부를 골라주세요.",
  }),
  bathroomUsage: z.enum(["private", "shared"], { error: "화장실 사용 방식을 골라주세요." }),
});
const contactSchema = z.object({
  contactName: z
    .string()
    .trim()
    .min(1, "이름을 입력해주세요.")
    .max(100, "이름은 100자 이내로 입력해주세요."),
  contactPhone: z
    .string()
    .refine(
      (phone) => formatKoreanPhone(phone) !== null,
      "010으로 시작하는 휴대전화 번호를 입력해주세요.",
    ),
});

export function amountInKrw(input: string): number | null {
  if (!/^\d+(?:\.\d{1,4})?$/.test(input.trim())) return null;
  const [whole, fraction = ""] = input.trim().split(".");
  const value = Number(whole) * 10_000 + Number(fraction.padEnd(4, "0"));
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function pricingErrors(values: RoomRegistrationValues): RegistrationErrors {
  const errors: RegistrationErrors = {};
  for (const field of ["monthlyRent", "deposit", "maintenanceFee"] as const) {
    if (
      (field === "deposit" && values.noDeposit) ||
      (field === "maintenanceFee" && values.noMaintenanceFee)
    )
      continue;
    const input = values[field].trim();
    if (input === "" && values.decideLater) continue;
    const amount = amountInKrw(input);
    const max = field === "monthlyRent" ? 100_000_000 : 1_000_000_000;
    if (amount === null || amount > max)
      errors[field] =
        input === ""
          ? "금액을 입력하거나 상담 후 결정을 선택해주세요."
          : `0원 초과 ${max / 10_000}만 원 이하로 입력해주세요.`;
  }
  return errors;
}

export function validateRegistrationStep(
  step: number,
  values: RoomRegistrationValues,
): RegistrationErrors {
  if (step === 5) return pricingErrors(values);
  const schema = [
    z.object({ registrantRelationship: z.enum(["owner", "familyProxy"]) }),
    locationSchema,
    householdSchema,
    guestSpaceSchema,
    facilitiesSchema,
    contactSchema,
  ][step === 6 ? 5 : step];
  if (!schema) return {};
  const result = schema.safeParse(values);
  const errors: RegistrationErrors = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && key in values) Object.assign(errors, { [key]: issue.message });
    }
  }
  if (step === 3 && values.offeredRoomCount > values.totalRoomCount)
    errors.offeredRoomCount = "집 전체 방 개수보다 많이 제공할 수 없어요.";
  return errors;
}
