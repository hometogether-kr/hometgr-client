"use client";

import { type ReactNode, useId, useState } from "react";

import type {
  ContractDetail,
  ContractDocument,
  ContractRole,
  ContractTerms,
} from "@/domains/contract";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Checkbox } from "@/shared/ui/checkbox";
import { Icon } from "@/shared/ui/icons";

import {
  contractCardClass,
  ContractNotice,
  ContractRoom,
  formatContractTime,
  formatWon,
  HostContractRoom,
} from "./contract-layout";

type ReviewTerms = Pick<
  ContractTerms,
  | "startDate"
  | "durationMonths"
  | "occupantCount"
  | "depositKrw"
  | "monthlyTotalKrw"
  | "houseRules"
  | "specialTerms"
  | "message"
> & { monthlyRentKrw?: number };

interface ContractOverviewProps {
  listingId: string;
  listingName: string;
  userId: string;
  hostRequest?: boolean;
  landlordName: string | null;
  tenantName: string;
  terms: ReviewTerms;
  agreement?: ContractDetail["agreement"];
  changed?: boolean;
  selectedRoom?: ReactNode;
  children?: ReactNode;
}

export function ContractOverview({
  listingId,
  listingName,
  userId,
  hostRequest,
  landlordName,
  tenantName,
  terms,
  agreement,
  changed,
  selectedRoom,
  children,
}: ContractOverviewProps) {
  const parties = [
    { label: "임대인", name: landlordName, consent: agreement?.host },
    { label: "임차인", name: tenantName, consent: agreement?.student },
  ];

  return (
    <article className={`${contractCardClass} space-y-8 md:space-y-10`}>
      <section>
        <h2 className="mb-4 text-heading-2 font-semibold">계약 매물</h2>
        {hostRequest ? (
          <HostContractRoom listingId={listingId} name={listingName} userId={userId} />
        ) : (
          <ContractRoom listingId={listingId} name={listingName} userId={userId} />
        )}
      </section>
      <section>
        <h2 className="mb-4 text-heading-2 font-semibold">계약인</h2>
        <dl className="grid gap-5 sm:grid-cols-2">
          {parties.map(({ label, name, consent }) => (
            <div key={label} className="flex min-w-0 items-center gap-4">
              <span className="grid size-[60px] shrink-0 place-items-center rounded-full bg-grayscale-100 text-grayscale-600 md:size-[72px]">
                <Icon name="person" size={28} />
              </span>
              <div className="min-w-0">
                <dt className="text-label-1 font-semibold text-primary-600">{label}</dt>
                <dd className="text-heading-2 font-semibold break-words">{name ?? "—"}</dd>
                {consent && (
                  <dd className="text-label-2 text-grayscale-700">
                    {consent.submitted ? "서명 완료" : "서명 대기"}
                    {consent.submittedAt && ` · ${formatContractTime(consent.submittedAt)}`}
                  </dd>
                )}
              </div>
            </div>
          ))}
        </dl>
      </section>
      <div className="border-t border-dashed border-grayscale-300 pt-7 md:pt-9">
        <ContractConditions terms={terms} changed={changed} selectedRoom={selectedRoom} />
      </div>
      {children}
    </article>
  );
}

export function ContractRules({
  houseRules,
  specialTerms,
}: Pick<ContractTerms, "houseRules" | "specialTerms">) {
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-grayscale-100/70 p-5 text-body-2">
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

const reviewDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" });

export function ContractConditions({
  terms,
  changed,
  selectedRoom,
}: {
  terms: ReviewTerms;
  changed?: boolean;
  selectedRoom?: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <section>
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-heading-2 font-semibold">계약 조건</h2>
          {changed && <span className="text-label-2 text-red-600">변경사항이 있습니다</span>}
          <span className="ml-auto text-label-2 text-grayscale-700">
            입주 인원 {terms.occupantCount}명
          </span>
        </div>
        <dl
          className={
            selectedRoom
              ? "grid grid-cols-2 gap-3 lg:grid-cols-4"
              : "grid grid-cols-2 gap-3 sm:grid-cols-3"
          }
        >
          <ContractCondition label="입주 희망일">
            {reviewDate.format(new Date(terms.startDate))}
          </ContractCondition>
          <ContractCondition label="계약 기간">{terms.durationMonths}개월</ContractCondition>
          {selectedRoom && <ContractCondition label="선택 호실">{selectedRoom}</ContractCondition>}
          <ContractCondition
            label={terms.monthlyRentKrw === undefined ? "보증금 / 월세·관리비" : "보증금 / 월세"}
          >
            {formatWon(terms.depositKrw)} /{" "}
            {formatWon(terms.monthlyRentKrw ?? terms.monthlyTotalKrw)}
            {terms.monthlyRentKrw !== undefined &&
              terms.monthlyRentKrw !== terms.monthlyTotalKrw && (
                <span className="mt-1 block text-label-2 font-medium text-grayscale-700">
                  관리비 포함 월 납부액 {formatWon(terms.monthlyTotalKrw)}
                </span>
              )}
          </ContractCondition>
        </dl>
      </section>

      <section>
        <h2 className="mb-4 text-heading-2 font-semibold">규칙</h2>
        <ContractRules houseRules={terms.houseRules} specialTerms={terms.specialTerms} />
      </section>

      <section>
        <h2 className="mb-4 text-heading-2 font-semibold">게스트 메시지</h2>
        <p className="rounded-xl bg-grayscale-100/70 p-5 text-body-2 break-words whitespace-pre-wrap">
          {terms.message || "남긴 메시지가 없어요."}
        </p>
      </section>
    </div>
  );
}

function ContractCondition({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-[14px] border border-primary-500 bg-grayscale-70 px-4 py-3.5 md:px-5">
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

  if (agreement.formedAt || (!canSubmit && !myAgreement.submitted)) return null;

  return (
    <section aria-label="계약 서명" className="border-t border-dashed border-grayscale-300 pt-6">
      <h2 className="mb-4 text-heading-2 font-semibold">계약 동의</h2>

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
