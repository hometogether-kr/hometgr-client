"use client";

import { useToast } from "@/shared/ui/toast";

import { SettlementFact } from "./settlement-layout";

const depositAccount = {
  holder: "주식회사 핀타",
  bank: "IBK 기업은행",
  number: "027-168222-04-010",
};

export function SettlementDepositAccount() {
  const { showToast } = useToast();

  async function copyAccountNumber() {
    try {
      await navigator.clipboard.writeText(depositAccount.number);
      showToast("계좌번호를 복사했어요.", { variant: "success" });
    } catch {
      showToast("계좌번호를 복사하지 못했어요.", { variant: "error" });
    }
  }

  return (
    <div className="mt-6 rounded-[14px] bg-grayscale-100/70 p-5">
      <h3 className="text-label-1 font-bold text-grayscale-900">계좌 정보</h3>
      <dl className="mt-4 space-y-3 text-label-1">
        <SettlementFact label="예금주">{depositAccount.holder}</SettlementFact>
        <SettlementFact label="은행">{depositAccount.bank}</SettlementFact>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <dt className="text-grayscale-700">계좌번호</dt>
          <dd className="ml-auto max-w-full min-w-0">
            <div className="flex max-w-full flex-wrap items-center justify-end gap-x-2.5 rounded-full border border-primary-300 bg-grayscale-50 px-3 text-primary-600">
              <span className="min-w-0 font-semibold [overflow-wrap:anywhere] tabular-nums">
                {depositAccount.number}
              </span>
              <span
                aria-hidden="true"
                className="h-[11.5px] w-px shrink-0 bg-[url('/icons/settlement-account-divider.svg')] bg-no-repeat"
              />
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-full text-caption-1 font-semibold whitespace-nowrap underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 sm:min-h-8"
                onClick={() => void copyAccountNumber()}
              >
                계좌번호 복사
              </button>
            </div>
          </dd>
        </div>
      </dl>
    </div>
  );
}
