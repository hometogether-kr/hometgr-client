"use client";

import { type ReactNode, useId, useState } from "react";

import type { ContractDocument, ContractRole, ContractTerms } from "@/domains/contract";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Checkbox } from "@/shared/ui/checkbox";

import {
  contractCardClass,
  ContractNotice,
  formatContractDay,
  formatContractTime,
  formatWon,
} from "./contract-layout";
import { ContractRules } from "./contract-proposal-form";

export function ContractConditions({ terms }: { terms: ContractTerms }) {
  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-4 text-heading-2 font-semibold">계약 조건</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <ContractCondition label="입주 희망일">
            {formatContractDay(terms.startDate)}
          </ContractCondition>
          <ContractCondition label="계약 기간">{terms.durationMonths}개월</ContractCondition>
          <ContractCondition label="입주 인원">{terms.occupantCount}명</ContractCondition>
          <ContractCondition label="보증금 / 월세·관리비">
            {formatWon(terms.depositKrw)} / {formatWon(terms.monthlyTotalKrw)}
          </ContractCondition>
        </dl>
      </section>

      <section>
        <h2 className="mb-4 text-heading-2 font-semibold">규칙</h2>
        <ContractRules houseRules={terms.houseRules} specialTerms={terms.specialTerms} />
      </section>

      {terms.message && (
        <section>
          <h2 className="mb-4 text-heading-2 font-semibold">게스트 메시지</h2>
          <p className="rounded-xl bg-grayscale-100/60 p-5 text-body-2 break-words whitespace-pre-wrap">
            {terms.message}
          </p>
        </section>
      )}
    </div>
  );
}

function ContractCondition({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-[14px] border border-primary-200 bg-grayscale-70 px-4 py-3.5 md:px-5">
      <dt className="mb-1 text-label-2 font-semibold text-grayscale-800">{label}</dt>
      <dd className="text-body-1 font-bold [overflow-wrap:anywhere] text-primary-600 md:text-headline-1">
        {children}
      </dd>
    </div>
  );
}

interface ContractSignatureProps {
  document: ContractDocument;
  role: ContractRole;
  canSubmit: boolean;
  isPending: boolean;
  error: string | null;
  onSubmit: (documentVersion: number, consentItemIds: string[]) => void;
}

export function ContractSignature({
  document,
  role,
  canSubmit,
  isPending,
  error,
  onSubmit,
}: ContractSignatureProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const consentId = useId();
  const { agreement, consentItems } = document;
  const requiredItems = consentItems.filter((item) => item.required);
  const isComplete =
    consentItems.length > 0 &&
    selected.length > 0 &&
    requiredItems.every((item) => selected.includes(item.id));
  const myAgreement = role === "host" ? agreement.host : agreement.student;

  return (
    <section aria-label="계약 서명" className={contractCardClass}>
      <h2 className="mb-4 text-heading-2 font-semibold">계약 동의</h2>
      <dl className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ["임대인", agreement.host],
            ["임차인", agreement.student],
          ] as const
        ).map(([label, signer]) => (
          <div key={label} className="min-w-0 rounded-xl bg-grayscale-100/60 p-4">
            <dt className="text-label-1 font-medium text-grayscale-700">{label}</dt>
            <dd className="mt-1 text-body-2 font-semibold">
              {signer.submitted ? "서명 완료" : "서명 대기"}
            </dd>
            {signer.submittedAt && (
              <dd className="mt-1 text-caption-1 text-grayscale-600">
                {formatContractTime(signer.submittedAt)}
              </dd>
            )}
          </div>
        ))}
      </dl>

      {canSubmit && !myAgreement.submitted && !agreement.formedAt && (
        <form
          className="mt-5 flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (isComplete && !isPending) {
              onSubmit(
                agreement.documentVersion,
                consentItems.filter((item) => selected.includes(item.id)).map((item) => item.id),
              );
            }
          }}
        >
          <fieldset disabled={isPending} className="space-y-2">
            <legend className="mb-2 text-label-1 font-semibold">서명에 필요한 동의</legend>
            {consentItems.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2 rounded-xl bg-grayscale-100/60 p-3 text-body-2"
              >
                <Checkbox
                  id={`${consentId}-${item.id}`}
                  size="24"
                  className="shrink-0 focus-within:rounded-md focus-within:outline-2 focus-within:outline-primary-500"
                  checked={selected.includes(item.id)}
                  onChange={(event) => {
                    const checked = event.currentTarget.checked;
                    setSelected((previous) =>
                      checked ? [...previous, item.id] : previous.filter((id) => id !== item.id),
                    );
                  }}
                />
                <label
                  className="min-w-0 cursor-pointer break-words"
                  htmlFor={`${consentId}-${item.id}`}
                >
                  {item.text} {item.required && <span className="text-primary-600">(필수)</span>}
                </label>
              </div>
            ))}
          </fieldset>
          {error && <ContractNotice error>{error}</ContractNotice>}
          <div className="flex justify-end">
            <BtnCta
              type="submit"
              size="m"
              className="md:min-w-[210px]"
              loading={isPending}
              disabled={!isComplete}
            >
              계약하기
            </BtnCta>
          </div>
        </form>
      )}
      {myAgreement.submitted && !agreement.formedAt && (
        <div className="mt-4">
          <ContractNotice>상대방의 서명을 기다리고 있어요.</ContractNotice>
        </div>
      )}
    </section>
  );
}
