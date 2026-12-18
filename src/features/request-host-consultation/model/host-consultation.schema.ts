import { z } from "zod";

import { formatKoreanPhone } from "@/shared/lib/korean-phone";

const required = "필수 항목입니다";
const equipment = z.enum(["available", "unavailable", "planned"], { error: required });
export const houseSchema = z.object({
  regionName: z.string().trim().min(1, required).max(160, "위치는 160자 이내로 입력해 주세요."),
  buildingType: z.enum(["apartment", "detached_house", "villa"], { error: required }),
  livingArrangement: z.enum(["alone", "with_family"], { error: required }),
});
export const roomSchema = z.object({
  bathroomCount: z.enum(["one", "two_or_more"], { error: required }),
  deskStatus: equipment,
  airConditionerStatus: equipment,
  bedStatus: equipment,
});
export const hostConsultationFormSchema = z.object({
  ...houseSchema.shape,
  ...roomSchema.shape,
  phone: z
    .string()
    .min(1, required)
    .refine((value) => formatKoreanPhone(value) !== null, "올바른 휴대전화 번호를 입력해 주세요."),
  consent: z.literal(true, { error: required }),
});
export type HostConsultationFormValues = z.infer<typeof hostConsultationFormSchema>;
export type ConsultationDraft = Partial<Omit<HostConsultationFormValues, "consent">> & {
  consent: boolean;
  phone: string;
  regionName: string;
};
