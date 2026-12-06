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
  isLoading,
  isError,
  onRetry,
  onShowDocument,
}: ContractPaymentProps) {
  const items = billing?.initialPayment.items ?? [];
  const amount = items.reduce((sum, item) => sum + item.amountKrw, 0);
  const outstanding = items.reduce((sum, item) => sum + item.outstandingKrw, 0);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(310px,416px)]">
      <div className="space-y-4">
        <section className={`${contractCardClass} border border-primary-500`}>
          <h2 className="mb-5 text-title-3 font-semibold">
            {role === "host" ? "학생 입금 대기 금액" : "최초 납부 내역"}
          </h2>
          {isLoading && <ContractNotice>최초 청구 내역을 불러오고 있어요.</ContractNotice>}
          {isError && (
            <div className="flex flex-wrap items-center gap-3">
              <ContractNotice error>청구 내역을 불러오지 못했어요.</ContractNotice>
              <BtnCta size="xs" variant="stroke" onClick={onRetry}>
                다시 시도
              </BtnCta>
            </div>
          )}
          {billing &&
            (items.length ? (
              <dl className="space-y-2 text-body-2">
                {items.map((item) => (
                  <div key={item.invoiceId} className="flex justify-between gap-3">
                    <dt>{item.kind === "DEPOSIT" ? "보증금" : "첫 달 월세·관리비"}</dt>
                    <dd className="text-right font-semibold text-primary-600">
                      {formatWon(item.amountKrw)}
                    </dd>
                  </div>
                ))}
                <div className="mt-5 flex justify-between gap-3 border-t border-dashed border-grayscale-300 pt-5 text-heading-2 font-semibold">
                  <dt>청구 합계</dt>
                  <dd className="text-right text-primary-600">{formatWon(amount)}</dd>
                </div>
                {outstanding > 0 && outstanding !== amount && (
                  <div className="flex justify-between gap-3">
                    <dt>청구 잔액</dt>
                    <dd>{formatWon(outstanding)}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <ContractNotice>최초 청구 항목이 없어요.</ContractNotice>
            ))}
        </section>
        <dl className={`${contractCardClass} flex flex-wrap justify-between gap-2 text-body-2`}>
          <dt className="font-semibold">입금기한</dt>
          <dd>{formatContractTime(contract.moveInCutoffAt)}까지</dd>
        </dl>
      </div>

      <section className={contractCardClass}>
        <h2 className="mb-5 text-title-3 font-semibold">계약서 요약</h2>
        <ContractRoom listingId={contract.listingId} name={contract.listingName} userId={userId} />
        <dl className="mt-5 grid gap-3 text-body-2">
          {[
            ["임대인", role === "host" ? viewerName : contract.counterpartyName],
            ["임차인", role === "student" ? viewerName : contract.counterpartyName],
            [
              "계약 기간",
              `${formatContractDay(contract.terms.startDate)} ~ ${formatContractDay(contract.terms.endDate)}`,
            ],
            [
              "보증금 / 월세·관리비",
              `${formatWon(contract.terms.depositKrw)} / ${formatWon(contract.terms.monthlyTotalKrw)}`,
            ],
          ].map(([label, value]) => (
            <div className="rounded-xl bg-grayscale-100/60 p-4" key={label}>
              <dt className="mb-1 text-label-2 text-grayscale-700">{label}</dt>
              <dd className="font-semibold [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
        {contract.allowedActions.includes("VIEW_DOCUMENT") && (
          <div className="mt-5 flex justify-center">
            <BtnCta variant="stroke" className="text-primary-600!" onClick={onShowDocument}>
              계약서 전체 보기
            </BtnCta>
          </div>
        )}
      </section>
    </div>
  );
}
