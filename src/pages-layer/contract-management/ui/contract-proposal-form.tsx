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

import { ContractOverview, ContractRules } from "./contract-document";
import {
  contractCardClass,
  contractFieldClass,
  ContractLayout,
  ContractNotice,
  ContractRoom,
  formatWon,
  useContractRoom,
} from "./contract-layout";

interface ContractProposalFormProps {
  defaults: ContractApplication["defaults"];
  listingId: string;
  listingName: string;
  userId: string;
  tenantName: string;
  listHref: string;
  terms?: ContractTerms;
  returnReason?: string | null;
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
  listingId,
  listingName,
  userId,
  tenantName,
  listHref,
  terms,
  returnReason,
  isPending,
  error,
  onSubmit,
  onCancel,
}: ContractProposalFormProps) {
  const initialDeposit = terms?.depositKrw ?? defaults.depositKrw;
  const initialRent =
    terms?.settlementPricing?.rentKrw ?? terms?.monthlyTotalKrw ?? defaults.monthlyRentKrw;
  const [startDate, setStartDate] = useState(terms?.startDate ?? defaults.earliestStartDate);
  const [duration, setDuration] = useState(
    String(terms?.durationMonths ?? defaults.minDurationMonths),
  );
  const [occupants, setOccupants] = useState(String(terms?.occupantCount ?? 1));
  const [deposit, setDeposit] = useState(String(initialDeposit));
  const [rent, setRent] = useState(String(initialRent));
  const [message, setMessage] = useState(terms?.message ?? "");
  const [validationError, setValidationError] = useState(false);
  const [review, setReview] = useState<ContractProposal | null>(null);
  const messageId = useId();
  const room = useContractRoom(listingId, userId);

  const maintenanceFee = terms
    ? terms.settlementPricing?.maintenanceKrw
    : defaults.maintenanceFeeKrw;
  const canChangeOccupants = defaults.maxOccupants !== 1 || (terms?.occupantCount ?? 1) > 1;
  const pricingChanged = initialDeposit !== readNumber(deposit) || initialRent !== readNumber(rent);
  const back = { href: listHref, text: "계약서 관리로 돌아가기" };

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

  if (review) {
    const termsChanged = review.listingTermsVersion !== defaults.listingTermsVersion;

    return (
      <ContractLayout
        title="계약 조건을 다시 확인해주세요"
        listHref={listHref}
        back={back}
        step={0}
        focusTitle
      >
        <ContractOverview
          listingId={listingId}
          listingName={listingName}
          userId={userId}
          landlordName={room.data?.hostName ?? null}
          tenantName={tenantName}
          changed={pricingChanged}
          terms={{
            ...review,
            ...(maintenanceFee !== undefined && { monthlyRentKrw: readNumber(rent) }),
            message: review.message ?? null,
            houseRules: defaults.houseRules,
            specialTerms: defaults.specialTerms,
          }}
        />
        {termsChanged && (
          <div className="mt-4">
            <ContractNotice error>
              매물 조건이 바뀌었어요. 신청서를 다시 확인해 주세요.
            </ContractNotice>
          </div>
        )}
        {error && !termsChanged && (
          <div className="mt-4">
            <ContractNotice error>{error}</ContractNotice>
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="min-h-11 px-3 text-label-1 text-grayscale-700 underline-offset-4 hover:underline"
            disabled={isPending}
            onClick={() => setReview(null)}
          >
            계약 조건 수정
          </button>
          <div className="ml-auto flex flex-wrap justify-end gap-2">
            <BtnCta variant="stroke" disabled={isPending} onClick={onCancel}>
              계약 취소
            </BtnCta>
            <BtnCta
              className="md:min-w-[214px]"
              loading={isPending}
              disabled={termsChanged}
              onClick={() => void onSubmit(review)}
            >
              {terms ? "계약 다시 요청하기" : "계약서 보내기"}
            </BtnCta>
          </div>
        </div>
      </ContractLayout>
    );
  }

  return (
    <ContractLayout title="계약 요청사항을 확인해주세요" listHref={listHref} back={back}>
      <div className={`${contractCardClass} mb-5`}>
        <ContractRoom listingId={listingId} name={listingName} userId={userId} />
        {returnReason && <p className="mt-4 text-body-2">반려 사유 {returnReason}</p>}
      </div>
      <form onSubmit={reviewProposal} className="flex flex-col gap-5">
        <div className="grid gap-4 md:grid-cols-2">
          <section className={contractCardClass}>
            <h2 className="mb-6 text-heading-2 font-semibold">입주 희망 날짜</h2>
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
              {canChangeOccupants && (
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
              )}
            </div>
          </section>

          <section className={contractCardClass}>
            <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 className="text-heading-2 font-semibold">계약 금액</h2>
              <span className="text-label-2 text-grayscale-700">
                투어 시 협의한 금액으로 수정 가능
              </span>
              {pricingChanged && (
                <span className="ml-auto rounded-sm border border-primary-300 bg-primary-100 px-1.5 text-label-2 text-primary-600">
                  수정사항이 있습니다
                </span>
              )}
            </div>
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
                <p className="text-label-2 text-grayscale-700">
                  관리비 {formatWon(maintenanceFee)}이 월 납부액에 포함돼요.
                </p>
              )}
            </div>
          </section>
        </div>

        <section className={contractCardClass}>
          <h2 className="mb-6 text-heading-2 font-semibold">규칙</h2>
          <ContractRules houseRules={defaults.houseRules} specialTerms={defaults.specialTerms} />
        </section>
        <div className={contractCardClass}>
          <label className="mb-6 block text-heading-2 font-semibold" htmlFor={messageId}>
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
        {error && !validationError && <ContractNotice error>{error}</ContractNotice>}
        <div className="flex flex-wrap justify-end gap-2">
          <BtnCta variant="stroke" onClick={onCancel}>
            계약 취소
          </BtnCta>
          <BtnCta type="submit" className="md:min-w-[214px]">
            계약서 만들기
          </BtnCta>
        </div>
      </form>
    </ContractLayout>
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
    <label className="grid min-w-0 items-center gap-2 sm:grid-cols-[104px_minmax(0,1fr)]">
      <span className="text-body-1 font-medium text-grayscale-700">{label}</span>
      <span className={unit ? "relative min-w-0 [&>input]:pr-14" : "min-w-0"}>
        {children}
        {unit && (
          <span
            className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-body-2 text-grayscale-700"
            aria-hidden="true"
          >
            {unit}
          </span>
        )}
      </span>
    </label>
  );
}
