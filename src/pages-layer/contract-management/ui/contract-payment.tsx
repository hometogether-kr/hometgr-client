import type { ReactNode } from "react";

import type { ContractBilling, ContractDetail, ContractRole } from "@/domains/contract";
import { BtnCta } from "@/shared/ui/btn-cta";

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
  billing: ContractBilling | undefined;
  selectedRoom: ReactNode;
  actions: ReactNode;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onShowDocument: () => void;
}

export function ContractPayment({
  contract,
  role,
  userId,
  viewerName,
  billing,
  selectedRoom,
  actions,
  isLoading,
  isError,
  onRetry,
  onShowDocument,
}: ContractPaymentProps) {
  const items = billing?.initialPayment.items ?? [];
  const amount = items.reduce((sum, item) => sum + item.amountKrw, 0);
  const outstanding = items.reduce((sum, item) => sum + item.outstandingKrw, 0);
  const { terms } = contract;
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
  const monthlyRows = items
    .filter((item) => item.kind === "MONTHLY")
    .flatMap((item) => {
      if (pricing && pricing.rentKrw + pricing.maintenanceKrw === item.amountKrw) {
        return [
          { key: `${item.invoiceId}-rent`, label: "첫 달 월세", amountKrw: pricing.rentKrw },
          {
            key: `${item.invoiceId}-maintenance`,
            label: "첫 달 관리비",
            amountKrw: pricing.maintenanceKrw,
          },
        ];
      }
      return [{ key: item.invoiceId, label: "첫 달 월세·관리비", amountKrw: item.amountKrw }];
    });
  const rows = [
    ...monthlyRows,
    ...items
      .filter((item) => item.kind === "DEPOSIT")
      .map((item) => ({ key: item.invoiceId, label: "보증금", amountKrw: item.amountKrw })),
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(310px,416px)]">
      <div className="space-y-4">
        <section className={`${contractCardClass} border border-primary-500 md:px-8`}>
          <h2 className="text-title-3 font-semibold">학생 입금 대기 금액</h2>
          <p className="mt-2 text-label-1 text-grayscale-700">
            입금이 확인되기 전에는 결제가 완료되지 않습니다.
          </p>
          <div className="mt-7">
            {isLoading && <ContractNotice>최초 청구 내역을 불러오고 있어요.</ContractNotice>}
            {isError && (
              <div className="flex flex-wrap items-center gap-3">
                <ContractNotice error>청구 내역을 불러오지 못했어요.</ContractNotice>
                <BtnCta size="xs" variant="stroke" onClick={onRetry}>
                  다시 시도
                </BtnCta>
              </div>
            )}
            {billing && rows.length > 0 && (
              <dl className="space-y-2 text-body-2">
                {rows.map((row) => (
                  <div key={row.key} className="flex justify-between gap-3">
                    <dt>{row.label}</dt>
                    <dd className="shrink-0 text-right font-semibold text-primary-600">
                      {formatWon(row.amountKrw)}
                    </dd>
                  </div>
                ))}
                <div className="mt-5 flex justify-between gap-3 border-t border-dashed border-grayscale-300 pt-5 text-title-3 font-semibold">
                  <dt>{role === "host" ? "합계" : "총 납입금"}</dt>
                  <dd className="text-right text-primary-600">{formatWon(amount)}</dd>
                </div>
                {outstanding > 0 && outstanding !== amount && (
                  <div className="flex justify-between gap-3">
                    <dt>청구 잔액</dt>
                    <dd>{formatWon(outstanding)}</dd>
                  </div>
                )}
              </dl>
            )}
            {!isLoading && !isError && !rows.length && (
              <ContractNotice>최초 청구 항목이 없어요.</ContractNotice>
            )}
          </div>
        </section>
        <dl
          className={`${contractCardClass} flex flex-wrap justify-between gap-2 py-4 text-body-2 md:px-8 md:py-5`}
        >
          <dt className="font-semibold">입금기한</dt>
          <dd>{formatContractTime(contract.moveInCutoffAt)}까지</dd>
        </dl>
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
