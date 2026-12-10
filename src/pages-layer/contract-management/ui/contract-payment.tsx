import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import {
  type ContractBilling,
  type ContractDetail,
  contractQueryKeys,
  type ContractRole,
  fetchContractBilling,
} from "@/domains/contract";
import { BtnCta } from "@/shared/ui/btn-cta";

import {
  SettlementAmountCard,
  SettlementFact,
  SettlementNoticeCard,
} from "./settlement/settlement-layout";
import {
  paymentStatusOptions,
  roundsOptions,
  settlementAmountItems,
} from "./settlement/settlement-round";
import {
  contractCardClass,
  ContractNotice,
  ContractRoom,
  formatContractDay,
  formatContractTime,
  formatWon,
} from "./contract-layout";

interface ContractPaymentProps {
  contract: ContractDetail;
  role: ContractRole;
  userId: string;
  viewerName: string;
  selectedRoom: ReactNode;
  actions: ReactNode;
  onShowDocument: () => void;
}

function hostFirstRound(billing: ContractBilling | undefined, terms: ContractDetail["terms"]) {
  const items = billing?.initialPayment.items;
  const monthly = items?.find((item) => item.kind === "MONTHLY");
  if (!monthly || !items) return;
  const depositKrw = items.find((item) => item.kind === "DEPOSIT")?.amountKrw ?? 0;
  const pricing = terms.settlementPricing;
  const breakdown =
    pricing && pricing.rentKrw + pricing.maintenanceKrw === monthly.amountKrw ? pricing : undefined;
  const feeKrw = breakdown?.feeKrw ?? null;
  return {
    isInitial: true,
    amounts: {
      depositKrw,
      monthlyTotalKrw: monthly.amountKrw,
      rentKrw: breakdown?.rentKrw ?? null,
      maintenanceKrw: breakdown?.maintenanceKrw ?? null,
      feeKrw,
      totalKrw: feeKrw === null ? null : depositKrw + monthly.amountKrw + feeKrw,
    },
  };
}

export function ContractPayment({
  contract,
  role,
  userId,
  viewerName,
  selectedRoom,
  actions,
  onShowDocument,
}: ContractPaymentProps) {
  const { terms } = contract;
  const canView = contract.allowedActions.includes("VIEW_BILLING");
  const rounds = useQuery({
    ...roundsOptions(userId, contract.id),
    enabled: canView && role === "student",
  });
  const first = rounds.data?.find((round) => round.isInitial);
  const status = useQuery({
    ...paymentStatusOptions(userId, first?.id ?? ""),
    enabled: canView && role === "student" && !!first,
  });
  const billing = useQuery({
    queryKey: contractQueryKeys.billing(userId, role, contract.id),
    queryFn: ({ signal }) => fetchContractBilling(contract.id, signal),
    enabled: canView && role === "host",
  });
  const source = role === "student" ? rounds : billing;
  const round = role === "student" ? first : hostFirstRound(billing.data, terms);
  const total = round?.amounts.totalKrw;
  const remaining = role === "student" && !status.isError ? status.data?.remainingKrw : null;
  const invoices = role === "host" ? billing.data?.initialPayment.items : undefined;
  const principalRemaining = invoices?.some((item) => item.confirmedKrw > 0)
    ? invoices.reduce((sum, item) => sum + item.outstandingKrw, 0)
    : null;
  const pricing = terms.settlementPricing;
  const summaryItems = [
    { label: "임대인", value: role === "host" ? viewerName : contract.counterpartyName },
    { label: "임차인", value: role === "student" ? viewerName : contract.counterpartyName },
    {
      label: "계약 기간",
      value: `${formatContractDay(terms.startDate)} ~ ${formatContractDay(terms.endDate)}`,
    },
    ...(selectedRoom ? [{ label: "방", value: selectedRoom }] : []),
    {
      label: pricing ? "보증금 / 월세" : "보증금 / 월세·관리비",
      value: `${formatWon(terms.depositKrw)} / ${formatWon(pricing?.rentKrw ?? terms.monthlyTotalKrw)}`,
    },
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(310px,416px)]">
      <div className="space-y-4">
        {source.isLoading ? (
          <SettlementNoticeCard>최초 청구 내역을 불러오고 있어요.</SettlementNoticeCard>
        ) : source.isError ? (
          <SettlementNoticeCard onRetry={() => void source.refetch()}>
            청구 내역을 불러오지 못했어요.
          </SettlementNoticeCard>
        ) : canView && round ? (
          <SettlementAmountCard
            title="학생 입금 대기 금액"
            items={settlementAmountItems(round)}
            totalLabel={role === "host" ? "합계" : "총 납입금"}
            total={round.amounts.totalKrw}
          >
            {round.amounts.totalKrw === null && (
              <ContractNotice>납부 금액 확정 대기</ContractNotice>
            )}
            {remaining != null && total != null && remaining < total && (
              <dl className="mt-4 text-body-2">
                <SettlementFact label="남은 금액">{formatWon(remaining)}</SettlementFact>
              </dl>
            )}
            {principalRemaining != null && principalRemaining > 0 && (
              <dl className="mt-4 text-body-2">
                <SettlementFact label="보증금·월세·관리비 잔액">
                  {formatWon(principalRemaining)}
                </SettlementFact>
              </dl>
            )}
            {role === "student" && status.isError && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <ContractNotice error>입금 상태를 불러오지 못했어요.</ContractNotice>
                <BtnCta size="xs" variant="stroke" onClick={() => void status.refetch()}>
                  다시 시도
                </BtnCta>
              </div>
            )}
          </SettlementAmountCard>
        ) : (
          <SettlementNoticeCard>최초 청구 항목이 없어요.</SettlementNoticeCard>
        )}
        {canView && !source.isError && total != null && (
          <dl
            className={`${contractCardClass} flex flex-wrap justify-between gap-2 py-4 text-body-2 md:px-8 md:py-5`}
          >
            <dt className="font-semibold">입금기한</dt>
            <dd>{formatContractTime(contract.moveInCutoffAt)}까지</dd>
          </dl>
        )}
        {actions}
      </div>

      <section className={contractCardClass}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-title-3 font-semibold">계약서 요약</h2>
          <p className="min-w-0 rounded-full border border-grayscale-200 bg-grayscale-100/70 px-3 py-1.5 text-label-2 [overflow-wrap:anywhere]">
            <span className="mr-2 text-grayscale-700">계약 번호</span>
            <span className="font-semibold">{contract.id}</span>
          </p>
        </div>
        <ContractRoom
          listingId={contract.listingId}
          name={contract.listingName}
          userId={userId}
          compact
        />
        <dl className="mt-5 grid gap-3 text-body-2">
          {summaryItems.map(({ label, value }) => (
            <div className="rounded-xl bg-grayscale-100/70 px-5 py-4" key={label}>
              <dt className="mb-1 text-label-2 text-grayscale-700">{label}</dt>
              <dd className="font-semibold [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
        {contract.allowedActions.includes("VIEW_DOCUMENT") && (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              className="min-h-11 rounded-xl px-4 text-body-2 font-semibold text-primary-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500"
              onClick={onShowDocument}
            >
              계약서 전체 보기
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
