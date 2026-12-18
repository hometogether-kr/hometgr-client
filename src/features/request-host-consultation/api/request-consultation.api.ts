import { z } from "zod";

import { apiRequest } from "@/shared/api";
import { formatKoreanPhone } from "@/shared/lib/korean-phone";

import { consultationPrivacyPolicy } from "../config/privacy-policy";
import type { HostConsultationFormValues } from "../model/host-consultation.schema";

const consultationReceiptSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  regionName: z.string(),
});

export function requestConsultation({ phone, consent, ...answers }: HostConsultationFormValues) {
  return apiRequest({
    method: "POST",
    path: "/host-consultation-requests",
    schema: consultationReceiptSchema,
    body: {
      formVersion: "v2",
      ...answers,
      phone: formatKoreanPhone(phone),
      privacyConsentAgreed: consent,
      privacyConsentVersion: consultationPrivacyPolicy.version,
    },
  });
}
