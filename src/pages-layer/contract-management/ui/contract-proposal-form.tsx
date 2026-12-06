"use client";

import { type FormEvent, type ReactNode, useId, useState } from "react";

import type { ContractApplication, ContractTerms } from "@/domains/contract";
import {
  CONTRACT_MAX_AMOUNT,
  CONTRACT_MAX_MONTHS,
  type ContractProposal,
  contractProposalSchema,
} from "@/features/manage-contract";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";

import {
  contractCardClass,
  contractFieldClass,
  ContractNotice,
  formatContractDay,
  formatWon,
} from "./contract-layout";

export function ContractRules({
  houseRules,
  specialTerms,
}: Pick<ContractTerms, "houseRules" | "specialTerms">) {
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-grayscale-100/60 p-5 text-body-2">
      {houseRules.length ? (
        <ul className="space-y-1">
          {houseRules.map((rule, index) => (
            <li key={index} className="break-words whitespace-pre-wrap">
              {rule}
            </li>
          ))}
        </ul>
      ) : (
        <p>등록된 생활규칙이 없어요.</p>
      )}
      {specialTerms.length > 0 && (
        <div>
          <p className="mb-1 font-semibold">특약</p>
          <ul className="space-y-1">
            {specialTerms.map((term, index) => (
              <li key={index} className="break-words whitespace-pre-wrap">
                {term}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface ContractProposalFormProps {
  defaults: ContractApplication["defaults"];
  name: string;
  terms?: ContractTerms;
  isPending: boolean;
  error: string | null;
  onSubmit: (proposal: ContractProposal) => Promise<void>;
  onCancel: () => void;
}

const limitMessage = "입주일, 최소 계약 기간, 입주 인원과 계약 금액을 확인해 주세요.";

function readNumber(value: string) {
  return value.trim() ? Number(value) : Number.NaN;
}

export function ContractProposalForm({
  defaults,
  name,
  terms,
  isPending,
  error,
  onSubmit,
  onCancel,
}: ContractProposalFormProps) {
  const [startDate, setStartDate] = useState(terms?.startDate ?? defaults.earliestStartDate);
  const [duration, setDuration] = useState(
    String(terms?.durationMonths ?? defaults.minDurationMonths),
  );
  const [occupants, setOccupants] = useState(String(terms?.occupantCount ?? 1));
  const [deposit, setDeposit] = useState(String(terms?.depositKrw ?? defaults.depositKrw));
  const [rent, setRent] = useState(
    String(terms?.settlementPricing?.rentKrw ?? terms?.monthlyTotalKrw ?? defaults.monthlyRentKrw),
  );
  const [message, setMessage] = useState(terms?.message ?? "");
  const [validationError, setValidationError] = useState(false);
  const [review, setReview] = useState<ContractProposal | null>(null);
  const messageId = useId();

  const maintenanceFee = terms
    ? terms.settlementPricing?.maintenanceKrw
    : defaults.maintenanceFeeKrw;

  function reviewProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const rentKrw = readNumber(rent);
    const result = contractProposalSchema.safeParse({
      listingTermsVersion: defaults.listingTermsVersion,
      startDate,
      durationMonths: readNumber(duration),
      occupantCount: readNumber(occupants),
      depositKrw: readNumber(deposit),
      monthlyTotalKrw: rentKrw + (maintenanceFee ?? 0),
      ...(maintenanceFee !== undefined && {
        monthlyRentKrw: rentKrw,
        maintenanceFeeKrw: maintenanceFee,
      }),
      message: message.trim() || undefined,
    });
    if (
      !result.success ||
      result.data.startDate < defaults.earliestStartDate ||
      result.data.durationMonths < defaults.minDurationMonths ||
      (defaults.maxOccupants !== null && result.data.occupantCount > defaults.maxOccupants)
    ) {
      setValidationError(true);
      return;
    }

    setValidationError(false);
    setReview(result.data);
  }

  return (
    <>
      <form onSubmit={reviewProposal} className="flex flex-col gap-5">
        <div className="grid gap-5 md:grid-cols-2">
          <section className={contractCardClass}>
            <h2 className="mb-5 text-heading-2 font-semibold">입주 희망 날짜</h2>
            <div className="space-y-4">
              <ProposalField label="입주 희망일">
                <input
                  aria-label="입주 희망일"
                  className={contractFieldClass}
                  type="date"
                  value={startDate}
                  min={defaults.earliestStartDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  required
                />
              </ProposalField>
              <ProposalField label="계약 기간" unit="개월">
                <input
                  aria-label="계약 기간(개월)"
                  className={contractFieldClass}
                  type="number"
                  inputMode="numeric"
                  min={defaults.minDurationMonths}
                  max={CONTRACT_MAX_MONTHS}
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  required
                />
              </ProposalField>
              <ProposalField label="입주 인원" unit="명">
                <input
                  aria-label="입주 인원(명)"
                  className={contractFieldClass}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={defaults.maxOccupants ?? undefined}
                  value={occupants}
                  onChange={(event) => setOccupants(event.target.value)}
                  required
                />
              </ProposalField>
            </div>
          </section>

          <section className={contractCardClass}>
            <h2 className="mb-5 text-heading-2 font-semibold">계약 금액</h2>
            <div className="space-y-4">
              <ProposalField label="보증금" unit="원">
                <input
                  aria-label="보증금(원)"
                  className={contractFieldClass}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={CONTRACT_MAX_AMOUNT}
                  value={deposit}
                  onChange={(event) => setDeposit(event.target.value)}
                  required
                />
              </ProposalField>
              <ProposalField
                label={maintenanceFee === undefined ? "월세·관리비" : "월세"}
                unit="원"
              >
                <input
                  aria-label={maintenanceFee === undefined ? "월세·관리비(원)" : "월세(원)"}
                  className={contractFieldClass}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={CONTRACT_MAX_AMOUNT - (maintenanceFee ?? 0)}
                  value={rent}
                  onChange={(event) => setRent(event.target.value)}
                  required
                />
              </ProposalField>
              {maintenanceFee !== undefined && maintenanceFee > 0 && (
                <p className="text-label-1 text-grayscale-600">
                  관리비 {formatWon(maintenanceFee)}이 월 납부액에 포함돼요.
                </p>
              )}
            </div>
          </section>
        </div>

        <section className={contractCardClass}>
          <h2 className="mb-5 text-heading-2 font-semibold">규칙</h2>
          <ContractRules houseRules={defaults.houseRules} specialTerms={defaults.specialTerms} />
        </section>
        <div className={contractCardClass}>
          <label className="mb-5 block text-heading-2 font-semibold" htmlFor={messageId}>
            게스트 메시지
          </label>
          <textarea
            id={messageId}
            rows={3}
            maxLength={1000}
            className={contractFieldClass}
            placeholder="집주인에게 전할 말이 있다면 적어주세요."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        {validationError && <ContractNotice error>{limitMessage}</ContractNotice>}
        {error && !review && <ContractNotice error>{error}</ContractNotice>}
        <div className="flex flex-wrap justify-end gap-2">
          <BtnCta variant="stroke" onClick={onCancel}>
            계약 취소
          </BtnCta>
          <BtnCta type="submit" className="md:min-w-[210px]">
            계약서 만들기
          </BtnCta>
        </div>
      </form>

      {review && (
        <Modal
          open
          onClose={() => {
            if (!isPending) setReview(null);
          }}
          title="계약 조건을 다시 확인해주세요"
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <BtnCta variant="stroke" disabled={isPending} onClick={() => setReview(null)}>
                다시 확인
              </BtnCta>
              <BtnCta
                loading={isPending}
                disabled={review.listingTermsVersion !== defaults.listingTermsVersion}
                onClick={() => void onSubmit(review)}
              >
                {terms ? "계약 다시 요청하기" : "계약서 보내기"}
              </BtnCta>
            </div>
          }
        >
          <p className="font-semibold">{name}</p>
          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-grayscale-70 p-4 text-body-2">
            <dt>입주 희망일</dt>
            <dd>{formatContractDay(review.startDate)}</dd>
            <dt>계약 기간</dt>
            <dd>{review.durationMonths}개월</dd>
            <dt>입주 인원</dt>
            <dd>{review.occupantCount}명</dd>
            <dt>보증금</dt>
            <dd>{formatWon(review.depositKrw)}</dd>
            <dt>월세·관리비</dt>
            <dd>{formatWon(review.monthlyTotalKrw)}</dd>
          </dl>
          {review.listingTermsVersion !== defaults.listingTermsVersion && (
            <ContractNotice error>
              매물 조건이 바뀌었어요. 신청서를 다시 확인해 주세요.
            </ContractNotice>
          )}
          {error && <ContractNotice error>{error}</ContractNotice>}
        </Modal>
      )}
    </>
  );
}

function ProposalField({
  label,
  unit,
  children,
}: {
  label: string;
  unit?: string;
  children: ReactNode;
}) {
  return (
    <label className="grid min-w-0 grid-cols-[minmax(80px,0.3fr)_1fr] items-center gap-3 text-label-1 font-medium text-grayscale-700">
      <span>{label}</span>
      <span className={unit ? "relative min-w-0 [&>input]:pr-14" : "min-w-0"}>
        {children}
        {unit && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-grayscale-600"
          >
            {unit}
          </span>
        )}
      </span>
    </label>
  );
}
