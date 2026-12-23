import { queryOptions } from "@tanstack/react-query";

import {
  fetchSettlementPaymentStatus,
  fetchSettlementRounds,
  settlementQueryKeys,
  type SettlementRound,
} from "@/domains/settlement";

export function roundsOptions(userId: string, contractId: string) {
  return queryOptions({
    queryKey: settlementQueryKeys.rounds(userId, contractId),
    queryFn: ({ signal }) => fetchSettlementRounds(contractId, signal),
  });
}

export function paymentStatusOptions(userId: string, roundId: string) {
  return queryOptions({
    queryKey: settlementQueryKeys.paymentStatus(userId, roundId),
    queryFn: ({ signal }) => fetchSettlementPaymentStatus(roundId, signal),
    staleTime: 15_000,
  });
}

export function settlementAmountItems({
  amounts,
  isInitial,
}: Pick<SettlementRound, "amounts" | "isInitial">) {
  const items =
    amounts.rentKrw === null || amounts.maintenanceKrw === null
      ? [{ label: "월세·관리비", amount: amounts.monthlyTotalKrw }]
      : [
          { label: "월세", amount: amounts.rentKrw },
          { label: "관리비", amount: amounts.maintenanceKrw },
        ];
  return [
    ...items,
    { label: "홈투게더 수수료", amount: amounts.feeKrw },
    ...(isInitial && amounts.depositKrw > 0
      ? [{ label: "보증금", amount: amounts.depositKrw }]
      : []),
  ];
}
