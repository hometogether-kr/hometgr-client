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

const paymentTypes = {
  reservationFee: "예약금",
  contractFee: "계약금",
  serviceFee: "서비스 이용료",
  careFee: "케어비",
  deposit: "보증금",
  rent: "월세",
  maintenanceFee: "관리비",
  cleaningFee: "청소비",
};

const paymentStatuses = {
  pending: "결제 대기",
  requested: "결제 요청",
  completed: "결제 완료",
  failed: "결제 실패",
  cancelled: "결제 취소",
  refundRequested: "환불 요청",
  refundCompleted: "환불 완료",
};

const timestamp = z.iso.datetime({ offset: true });
const paymentSchema = z.object({
  id: z.uuid(),
  reservationId: z.uuid(),
  paymentType: z.enum([
    "reservationFee",
    "contractFee",
    "serviceFee",
    "careFee",
    "deposit",
    "rent",
    "maintenanceFee",
    "cleaningFee",
  ]),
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
  createdAt: timestamp,
  paidAt: timestamp.nullable(),
  refundedAt: timestamp.nullable(),
});

const paymentListSchema = z.object({
  items: z.array(paymentSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().positive(),
});

// 집주인 모드에서도 이 계정이 직접 결제한 내역만 조회한다.
export async function fetchMemberPayments(page: number, limit: number, signal: AbortSignal) {
  const dto = await apiRequest({
    path: "/me/payments",
    searchParams: { page, limit },
    schema: paymentListSchema,
    signal,
  });
  return {
    total: dto.total,
    page: dto.page,
    totalPages: dto.totalPages,
    items: dto.items.map((item) => ({
      id: item.id,
      type: paymentTypes[item.paymentType],
      amount: item.amountKrw,
      status: item.paymentStatus,
      statusLabel: paymentStatuses[item.paymentStatus],
      date: item.refundedAt ?? item.paidAt ?? item.createdAt,
      dateLabel: item.refundedAt ? "환불" : item.paidAt ? "결제" : "생성",
    })),
  };
}
