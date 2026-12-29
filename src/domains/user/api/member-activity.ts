import { z } from "zod";

import { apiRequest } from "@/shared/api";

const contractLabels = {
  draft: "작성 중",
  sent: "서명 대기",
  studentSigned: "입주자 서명",
  hostSigned: "집주인 서명",
  completed: "계약 완료",
  cancelled: "취소",
};
const contractSchema = z.object({
  id: z.uuid(),
  contractStatus: z.enum([
    "draft",
    "sent",
    "studentSigned",
    "hostSigned",
    "completed",
    "cancelled",
  ]),
  contractStartDate: z.iso.date().nullable(),
  contractEndDate: z.iso.date().nullable(),
  monthlyRentKrw: z.number().int().nonnegative(),
});

// 동의 전 허용되는 계약 조회는 일반 계약 관리 화면의 v2 API와 응답 형식이 다르다.
export async function fetchMemberContracts(signal: AbortSignal) {
  const contracts = await apiRequest({
    path: "/me/contracts",
    schema: z.array(contractSchema),
    signal,
  });
  return contracts.map((item) => ({
    id: item.id,
    status: contractLabels[item.contractStatus],
    monthlyRent: item.monthlyRentKrw,
    period:
      [item.contractStartDate, item.contractEndDate].filter(Boolean).join(" ~ ") || "기간 미정",
  }));
}

const paymentLabels = {
  pending: "결제 대기",
  requested: "승인 요청",
  completed: "결제 완료",
  failed: "결제 실패",
  cancelled: "취소",
  refundRequested: "환불 요청",
  refundCompleted: "환불 완료",
};
const paymentSchema = z.object({
  id: z.uuid(),
  amountKrw: z.number().int().positive(),
  paymentStatus: z.enum([
    "pending",
    "requested",
    "completed",
    "failed",
    "cancelled",
    "refundRequested",
    "refundCompleted",
  ]),
});

export async function fetchMemberPayment(id: string, signal: AbortSignal) {
  const dto = await apiRequest({
    path: "/me/payments/" + z.uuid().parse(id),
    schema: paymentSchema,
    signal,
  });
  return { status: paymentLabels[dto.paymentStatus], amount: dto.amountKrw };
}
