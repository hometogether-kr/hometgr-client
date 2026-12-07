import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import type { ContractDetail, ContractRole } from "@/domains/contract";
import { fetchHostRoom, hostRoomQueryKeys } from "@/domains/listing-draft";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Icon } from "@/shared/ui/icons";

import {
  contractCardClass,
  ContractLayout,
  ContractNotice,
  ContractPhoto,
  ContractRoom,
  ContractStatus,
  formatContractDay,
  formatWon,
  useContractRoom,
} from "../contract-layout";

export const settlementDashboardColumns =
  "grid items-start gap-4 lg:grid-cols-[minmax(0,687fr)_minmax(0,496fr)] lg:gap-[17px]";
export const settlementDetailColumns =
  "grid items-start gap-5 lg:grid-cols-[minmax(0,765fr)_minmax(0,415fr)]";
export const settlementActionLink =
  "inline-flex min-h-12 items-center justify-center rounded-2xl bg-primary-500 px-5 text-center text-label-1 font-semibold text-white hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500";
export const settlementBackLink =
  "inline-flex min-h-12 items-center justify-center rounded-2xl border border-primary-200 bg-grayscale-50 px-5 text-center text-label-1 font-semibold text-primary-600 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-primary-500";

export interface SettlementContractProps {
  contract: ContractDetail;
  userId: string;
  viewerName: string;
}

interface SettlementShellProps {
  role: ContractRole;
  children: ReactNode;
  title?: string;
  action?: ReactNode;
}

export function SettlementShell({
  role,
  children,
  title = "정산 관리",
  action,
}: SettlementShellProps) {
  return (
    <ContractLayout
      title={title}
      listHref={ROUTES.settlements[role]}
      sectionLabel="정산 관리"
      titleAction={action}
      focusTitle={title !== "정산 관리"}
    >
      {children}
    </ContractLayout>
  );
}

export function SettlementNoticeCard({
  children,
  onRetry,
}: {
  children: ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div className={contractCardClass}>
      <ContractNotice error={!!onRetry}>{children}</ContractNotice>
      {onRetry && (
        <BtnCta className="mt-3" size="xs" variant="stroke" onClick={onRetry}>
          다시 시도
        </BtnCta>
      )}
    </div>
  );
}

export function SettlementListingCard({ contract, userId }: SettlementContractProps) {
  const cover = useContractRoom(contract.listingId, userId);
  const terms = contract.terms;

  return (
    <section className={cn(contractCardClass, "flex flex-wrap items-center gap-4 sm:flex-nowrap")}>
      <ContractPhoto
        url={cover.data?.imageUrl}
        className="size-[72px] rounded-2xl md:size-[88px]"
      />
      <div className="min-w-0 flex-1">
        <ContractStatus phase={contract.phase} />
        <h2 className="my-1 text-heading-2 font-bold break-words md:text-title-3">
          {contract.listingName}
        </h2>
        <p className="inline-block rounded-md border border-grayscale-200 bg-grayscale-50 px-2 py-1 text-caption-1 text-grayscale-700">
          계약 기간 {formatContractDay(terms.startDate)} ~ {formatContractDay(terms.endDate)}
        </p>
      </div>
      <div className="ml-auto text-right">
        <p className="text-label-2 text-grayscale-700">보증금 {formatWon(terms.depositKrw)}</p>
        <p className="mt-1 text-heading-2 font-semibold text-primary-600 md:text-title-3">
          {formatWon(terms.settlementPricing?.rentKrw ?? terms.monthlyTotalKrw)}
          <span className="ml-1 text-label-2">/월</span>
        </p>
      </div>
    </section>
  );
}

export function SettlementContractSummary({
  contract,
  userId,
  viewerName,
  role,
}: SettlementContractProps & { role: ContractRole }) {
  const { listingId, listingName, terms } = contract;
  const ownerRoom = useQuery({
    queryKey: [...hostRoomQueryKeys.detail(listingId), userId],
    queryFn: ({ signal }) => fetchHostRoom(listingId, signal),
    enabled: role === "host",
    retry: false,
  });
  const location = role === "host" ? ownerRoom.data?.data.location : undefined;
  const room = [location?.buildingDong, location?.unitNumber].filter(Boolean).join(" ");
  const details = [
    { label: "임대인", value: role === "host" ? viewerName : contract.counterpartyName },
    { label: "임차인", value: role === "student" ? viewerName : contract.counterpartyName },
    {
      label: "계약 기간",
      value: formatContractDay(terms.startDate) + " ~ " + formatContractDay(terms.endDate),
    },
    { label: "방", value: room || listingName },
    {
      label: terms.settlementPricing ? "보증금 / 월세" : "보증금 / 월세·관리비",
      value:
        formatWon(terms.depositKrw) +
        " / " +
        formatWon(terms.settlementPricing?.rentKrw ?? terms.monthlyTotalKrw),
    },
  ];
  const detailHref =
    role === "host"
      ? ROUTES.contracts.hostDetail(contract.id)
      : ROUTES.contracts.studentDetail(contract.id);

  return (
    <section className={contractCardClass}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-title-3 font-semibold">계약서 요약</h2>
        <p className="min-w-0 rounded-full border border-grayscale-200 bg-grayscale-100/70 px-3 py-1.5 text-label-2 [overflow-wrap:anywhere]">
          <span className="mr-2 text-grayscale-700">계약 번호</span>
          <span className="font-semibold">{contract.id}</span>
        </p>
      </div>
      <ContractRoom listingId={listingId} name={listingName} userId={userId} compact />
      <dl className="mt-5 grid gap-3 text-body-2">
        {details.map(({ label, value }) => (
          <div className="rounded-xl bg-grayscale-100/70 px-5 py-4" key={label}>
            <dt className="mb-1 text-label-2 text-grayscale-700">{label}</dt>
            <dd className="font-semibold [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      {contract.allowedActions.includes("VIEW_DOCUMENT") && (
        <div className="mt-5 flex justify-center">
          <Link
            href={detailHref + "?view=document"}
            className="inline-flex min-h-11 items-center rounded-xl px-4 text-body-2 font-semibold text-primary-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500"
          >
            계약서 전체 보기
          </Link>
        </div>
      )}
    </section>
  );
}

const seoulDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInSeoul() {
  const calendar = Object.fromEntries(
    seoulDate.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return `${calendar.year}-${calendar.month}-${calendar.day}`;
}

export function monthLabel(date: string) {
  return date.slice(0, 4) + "-" + Number(date.slice(5, 7)) + "월분";
}

function periodKey(date: string) {
  return date.slice(0, 4) + (Number(date.slice(5, 7)) <= 6 ? "-1" : "-2");
}

export function useLedgerPeriod(dates: string[], preferredDate?: string) {
  const [selection, setSelection] = useState<string>();
  const options = [...new Set(dates.map(periodKey))].sort().reverse();
  const preferred = preferredDate ? periodKey(preferredDate) : undefined;
  const value =
    [selection, periodKey(todayInSeoul()), preferred].find(
      (option) => option !== undefined && options.includes(option),
    ) ?? options[0];
  return {
    value,
    options,
    onChange: setSelection,
    includes: (date: string) => periodKey(date) === value,
  };
}

export type SettlementTab = "all" | "pending" | "completed";

interface SettlementLedgerProps {
  title: string;
  tab: SettlementTab;
  onTabChange: (tab: SettlementTab) => void;
  tabs: { pending: string; completed: string };
  period: ReturnType<typeof useLedgerPeriod>;
  children: ReactNode;
  onMore?: () => void;
}

export function SettlementLedger({
  title,
  tab,
  onTabChange,
  tabs,
  period,
  children,
  onMore,
}: SettlementLedgerProps) {
  const labels = { all: "전체", ...tabs };

  return (
    <section className={contractCardClass}>
      <h2 className="text-title-3 font-semibold">{title}</h2>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div role="group" aria-label={title + " 필터"} className="flex flex-wrap gap-3 sm:gap-5">
          {(["all", "pending", "completed"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              className={cn(
                "min-h-10 border-b-2 px-2 text-label-1 font-semibold focus-visible:outline-2 focus-visible:outline-primary-500",
                tab === key
                  ? "border-primary-500 text-primary-600"
                  : "border-transparent text-grayscale-700",
              )}
              onClick={() => onTabChange(key)}
            >
              {labels[key]}
            </button>
          ))}
        </div>
        {period.options.length > 0 && (
          <label className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-grayscale-200 bg-grayscale-50 px-2 text-label-2 text-grayscale-800 focus-within:outline-2 focus-within:outline-primary-500">
            <Icon name="calendar_month" size={16} className="text-grayscale-600" />
            <select
              aria-label="조회 기간"
              value={period.value}
              onChange={(event) => period.onChange(event.currentTarget.value)}
              className="min-h-9 bg-transparent font-semibold outline-hidden"
            >
              {period.options.map((key) => (
                <option key={key} value={key}>
                  {key.slice(2, 4)}년 {key.endsWith("1") ? "1월~6월" : "7월~12월"}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {children}
      {onMore && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-label-1 font-semibold text-grayscale-700 hover:bg-grayscale-100 focus-visible:outline-2 focus-visible:outline-primary-500"
            onClick={onMore}
          >
            <Icon name="keyboard_arrow_down" size={16} />
            더보기
          </button>
        </div>
      )}
    </section>
  );
}

export interface SettlementBadge {
  label: string;
  tone: "neutral" | "pending" | "complete" | "attention";
}

const badgeTones: Record<SettlementBadge["tone"], string> = {
  neutral: "text-grayscale-700",
  pending: "text-amber-700",
  complete: "text-primary-600",
  attention: "text-red-700",
};

export function LedgerRow({
  href,
  title,
  number,
  amount,
  badge,
  date,
}: {
  href: string;
  title: string;
  number: number;
  amount: number | null;
  badge: SettlementBadge;
  date?: ReactNode;
}) {
  return (
    <li className="border-b border-dashed border-grayscale-200 last:border-b-0">
      <Link
        href={href}
        className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 rounded-lg py-5 focus-visible:outline-2 focus-visible:outline-primary-500 md:py-7"
      >
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-label-1 font-semibold text-grayscale-700 md:text-headline-1">
            {title}
            <span className="border-l border-grayscale-200 pl-2 text-caption-1 font-medium">
              {number}회차
            </span>
          </p>
          <p className="mt-1 flex items-center gap-1 text-heading-2 font-semibold">
            {amount === null ? "금액 확인 중" : formatWon(amount)}
            <Icon name="chevron_right" size={18} className="text-grayscale-400" />
          </p>
        </div>
        <div className="ml-auto flex max-w-full flex-col items-end gap-2 text-right">
          <span
            className={cn(
              "min-w-[120px] rounded-lg border border-grayscale-200 px-2 py-1 text-center text-label-2 font-semibold",
              badgeTones[badge.tone],
            )}
          >
            {badge.label}
          </span>
          {date && <span className="text-caption-1 text-grayscale-700">{date}</span>}
        </div>
      </Link>
    </li>
  );
}

interface SettlementAmountCardProps {
  title: string;
  period?: ReactNode;
  items: readonly { label: string; amount: number | null }[];
  totalLabel: string;
  total: number | null;
  action?: ReactNode;
  children?: ReactNode;
}

export function SettlementAmountCard({
  title,
  period,
  items,
  totalLabel,
  total,
  action,
  children,
}: SettlementAmountCardProps) {
  return (
    <section className={cn(contractCardClass, "border border-primary-500 md:p-8")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-title-3 font-semibold">{title}</h2>
        {period && <p className="text-label-2 text-grayscale-700">{period}</p>}
      </div>
      <dl className="mt-6 space-y-2 text-body-2">
        {items.map(({ label, amount }) => (
          <div className="flex justify-between gap-3" key={label}>
            <dt>{label}</dt>
            <dd className="text-right font-semibold text-primary-600">
              {amount === null ? "금액 확인 중" : formatWon(amount)}
            </dd>
          </div>
        ))}
        <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-dashed border-grayscale-300 pt-5 text-heading-2 font-semibold md:text-title-3">
          <dt>{totalLabel}</dt>
          <dd className="text-right text-primary-600">
            {total === null ? "금액 확인 중" : formatWon(total)}
          </dd>
        </div>
      </dl>
      {children}
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}

export function SettlementFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
      <dt className="text-grayscale-700">{label}</dt>
      <dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
