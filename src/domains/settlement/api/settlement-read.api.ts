import { z } from "zod";

import { apiRequest } from "@/shared/api";

import {
  type HostPayoutResponse,
  hostPayoutResponseSchema,
  type HostSettlementPayout,
  settlementPaymentStatusSchema,
  settlementReceiptSchema,
  settlementRoundsPageSchema,
} from "./settlement-read.schema";

export async function fetchSettlementRounds(contractId: string, signal: AbortSignal) {
  const path = `/me/contracts/${encodeURIComponent(contractId)}/billing-rounds`;
  const getPage = (page: number) =>
    apiRequest({
      path,
      searchParams: { page, limit: 100 },
      schema: settlementRoundsPageSchema,
      signal,
    });
  const firstPage = await getPage(1);
  const rounds = [...firstPage.items];
  for (let page = 2; page <= firstPage.meta.totalPages; page += 1) {
    const result = await getPage(page);
    rounds.push(...result.items);
  }
  return rounds;
}

export function fetchSettlementPaymentStatus(roundId: string, signal: AbortSignal) {
  return apiRequest({
    path: `/me/billing-rounds/${encodeURIComponent(roundId)}/payment-status`,
    schema: settlementPaymentStatusSchema,
    signal,
  });
}

export function fetchSettlementReceipt(roundId: string, signal: AbortSignal) {
  return apiRequest({
    path: `/me/billing-rounds/${encodeURIComponent(roundId)}/receipt`,
    schema: settlementReceiptSchema,
    signal,
  });
}

function toSettlementPayout({
  id,
  payoutStatus,
  settlement,
}: HostPayoutResponse): HostSettlementPayout | null {
  return settlement && { id, payoutStatus, ...settlement };
}

export async function fetchHostSettlementPayouts(signal: AbortSignal) {
  const payouts = await apiRequest({
    path: "/host/payouts",
    schema: z.array(hostPayoutResponseSchema),
    signal,
  });
  return payouts.map(toSettlementPayout).filter((payout) => payout !== null);
}

export async function fetchHostSettlementPayout(payoutId: string, signal: AbortSignal) {
  const payout = await apiRequest({
    path: `/host/payouts/${encodeURIComponent(payoutId)}`,
    schema: hostPayoutResponseSchema,
    signal,
  });
  return toSettlementPayout(payout);
}
