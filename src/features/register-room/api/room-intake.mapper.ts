import { formatKoreanPhone } from "@/shared/lib/korean-phone";

import { ROOM_INTAKE_FORM_VERSION, ROOM_INTAKE_PRIVACY_VERSION } from "../config/privacy-policy";
import type { RoomRegistrationValues } from "../model/room-intake.types";
import { amountInKrw } from "../model/room-registration.schema";
import { roomIntakeRequestSchema } from "./room-intake.schema";

export interface RoomIntakeSubmission {
  values: RoomRegistrationValues;
  requestId: string;
  consentAgreed: boolean;
}

function toPrice(input: string) {
  return input.trim() === ""
    ? { kind: "undecided" }
    : { kind: "amount", amountKrw: amountInKrw(input) };
}

export function toRoomIntakeRequest({ values, requestId, consentAgreed }: RoomIntakeSubmission) {
  // 미입력 금액은 사용자가 상담 후 결정을 선택했을 때만 허용한다.
  if (
    !values.decideLater &&
    [
      values.monthlyRent,
      ...(values.noDeposit ? [] : [values.deposit]),
      ...(values.noMaintenanceFee ? [] : [values.maintenanceFee]),
    ].some((amount) => amount.trim() === "")
  ) {
    throw new Error("ROOM_INTAKE_PRICING_REQUIRED");
  }
  return roomIntakeRequestSchema.parse({
    requestId,
    formVersion: ROOM_INTAKE_FORM_VERSION,
    registrantRelationship: values.registrantRelationship,
    location: { areaName: values.areaName, apartmentName: values.apartmentName },
    household: { totalRoomCount: values.totalRoomCount, residentCount: values.residentCount },
    guestSpace: { offeredRoomCount: values.offeredRoomCount, options: values.options },
    facilities: {
      kitchenUsage: values.kitchenUsage,
      washingMachineUsage: values.washingMachineUsage,
      bathroomUsage: values.bathroomUsage,
    },
    pricing: {
      monthlyRent: toPrice(values.monthlyRent),
      deposit: values.noDeposit ? { kind: "none" } : toPrice(values.deposit),
      maintenanceFee: values.noMaintenanceFee ? { kind: "none" } : toPrice(values.maintenanceFee),
    },
    contact: { name: values.contactName, phone: formatKoreanPhone(values.contactPhone) },
    privacyConsent: { agreed: consentAgreed, version: ROOM_INTAKE_PRIVACY_VERSION },
  });
}
