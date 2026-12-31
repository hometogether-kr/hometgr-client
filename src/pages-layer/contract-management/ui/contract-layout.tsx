import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import type { ContractDetail, ContractPhase } from "@/domains/contract";
import { fetchRoomCover } from "@/domains/listing";
import { type HostRoomLocation, useHostRoomPreview } from "@/domains/listing-draft";
import { HostRoomAddress, hostRoomIdentifier, HostRoomInfo } from "@/features/view-host-room";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BackLink } from "@/shared/ui/back-link";
import { Icon } from "@/shared/ui/icons";
import { SiteLayout } from "@/widgets/site-layout";

export const contractCardClass =
  "rounded-[28px] bg-grayscale-50 p-5 shadow-[0_0_26px_rgb(0_0_0/0.04)] md:p-7";
export const contractFieldClass =
  "w-full min-w-0 rounded-xl border border-grayscale-300 bg-grayscale-100/70 px-4 py-3 text-body-1 text-grayscale-900 placeholder:text-grayscale-500 focus:border-primary-500 focus:outline-2 focus:outline-primary-500 disabled:text-grayscale-500";

const won = new Intl.NumberFormat("ko-KR");
const seoulTime = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

export function formatWon(value: number) {
  return `${won.format(value)}원`;
}

export function formatContractDay(value: string) {
  return value.replaceAll("-", ".");
}

export function formatContractTime(value: string) {
  return seoulTime.format(new Date(value));
}

const phaseLabels: Record<ContractPhase, string> = {
  REQUESTED: "계약요청",
  RETURNED: "계약반려",
  AGREEMENT_IN_PROGRESS: "계약 진행",
  PREPARING_MOVE_IN: "입주 대기",
  ACTIVE: "계약중",
  ENDED: "계약종료",
  CANCELLED: "계약취소",
};

const phaseColors: Record<ContractPhase, string> = {
  REQUESTED: "text-green-700",
  RETURNED: "text-grayscale-700",
  AGREEMENT_IN_PROGRESS: "text-amber-700",
  PREPARING_MOVE_IN: "text-violet-700",
  ACTIVE: "text-primary-600",
  ENDED: "text-grayscale-700",
  CANCELLED: "text-grayscale-700",
};

export function ContractStatus({
  phase,
  children,
}: {
  phase: ContractPhase;
  children?: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-label-1 font-semibold",
        phaseColors[phase],
      )}
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />
      {children ?? phaseLabels[phase]}
    </span>
  );
}

export function useContractRoom(listingId: string, userId: string) {
  return useQuery({
    queryKey: ["rooms", listingId, "cover", userId],
    queryFn: ({ signal }) => fetchRoomCover(listingId, signal),
    retry: false,
    staleTime: 60_000,
  });
}

interface ContractRoomProps {
  listingId: string;
  name: string;
  userId: string;
}

type HostRequest = Pick<ContractDetail, "counterpartyName" | "listingName" | "listingId">;

export function HostRequestLabel({
  request,
  location,
}: {
  request: HostRequest;
  location?: HostRoomLocation;
}) {
  return (
    <p className="text-body-2 font-semibold [overflow-wrap:anywhere]">
      {request.counterpartyName} 님 · {hostRoomIdentifier(location) || request.listingName}
    </p>
  );
}

export function HostRequestDetailLabel({
  request,
  userId,
}: {
  request: HostRequest;
  userId: string;
}) {
  const preview = useHostRoomPreview(`${userId}:host`, request.listingId);
  return (
    <HostRequestLabel
      request={request}
      location={preview.isError ? undefined : preview.data?.location}
    />
  );
}

const roomClass =
  "flex min-w-0 items-center gap-4 rounded-xl focus-visible:outline-2 focus-visible:outline-primary-500";

export function HostContractRoom({ listingId, name, userId }: ContractRoomProps) {
  const account = `${userId}:host`;
  const preview = useHostRoomPreview(account, listingId);
  const room = preview.isError ? undefined : preview.data;
  return (
    <HostRoomInfo
      account={account}
      context="contract"
      roomId={listingId}
      name={name}
      className={roomClass}
    >
      <ContractRoomContent
        name={name}
        imageUrl={room?.imageUrl}
        address={room && <HostRoomAddress location={room.location} />}
      />
    </HostRoomInfo>
  );
}

export function ContractRoom({
  listingId,
  name,
  userId,
  compact = false,
}: ContractRoomProps & { compact?: boolean }) {
  const cover = useContractRoom(listingId, userId);
  const room = cover.isError ? undefined : cover.data;
  return (
    <Link href={ROUTES.roomDetail(listingId)} className={roomClass}>
      <ContractRoomContent
        name={name}
        imageUrl={room?.imageUrl}
        address={room?.addressRegion}
        compact={compact}
      />
    </Link>
  );
}

function ContractRoomContent({
  name,
  imageUrl,
  address,
  compact,
}: {
  name: string;
  imageUrl?: string | null;
  address?: ReactNode;
  compact?: boolean;
}) {
  return (
    <>
      {!compact && <ContractPhoto url={imageUrl} className="size-[72px] rounded-[24px]" />}
      <span className="min-w-0">
        {address && <span className="block text-label-1 text-grayscale-600">{address}</span>}
        <span
          className={cn(
            "block font-semibold break-words",
            compact ? "text-heading-2" : "text-heading-2 md:text-title-3",
          )}
        >
          {name}
        </span>
      </span>
      {!compact && <Icon name="chevron_right" className="shrink-0 text-grayscale-400" size={18} />}
    </>
  );
}

export function ContractPhoto({ url, className }: { url?: string | null; className: string }) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden bg-grayscale-100 text-grayscale-500",
        className,
      )}
    >
      {url && url !== failedImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- 원본 매물 사진의 서명 URL을 사용합니다.
        <img
          src={url}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedImage(url)}
        />
      ) : (
        <Icon name="home" size={28} />
      )}
    </span>
  );
}

export function ContractNotice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn("text-body-2", error ? "text-red-700" : "text-grayscale-700")}
    >
      {children}
    </div>
  );
}

interface ContractLayoutProps {
  title: string;
  listHref: string;
  sectionLabel?: string;
  titleAction?: ReactNode;
  back?: { href: string; text: string };
  step?: number;
  focusTitle?: boolean;
  children: ReactNode;
}

function focusHeading(heading: HTMLHeadingElement | null) {
  heading?.focus();
}

export function ContractLayout({
  title,
  listHref,
  sectionLabel = "계약 관리",
  titleAction,
  back,
  step,
  focusTitle,
  children,
}: ContractLayoutProps) {
  return (
    <SiteLayout showFooter={false} contentClassName="bg-linear-to-b from-[#f6f9fd] to-[#f1f7ff]">
      <div className="mx-auto w-full max-w-[1240px] px-5 pt-6 pb-20 lg:pt-8 lg:pb-40">
        <nav
          aria-label="현재 위치"
          className="mb-5 flex flex-wrap items-center gap-1 text-caption-1 text-grayscale-600 md:mb-6 md:px-3"
        >
          <Link className="underline-offset-2 hover:underline" href={ROUTES.myPage}>
            마이페이지
          </Link>
          <Icon name="chevron_right" size={14} />
          <Link
            href={listHref}
            className="underline-offset-2 hover:underline"
            aria-current={back?.href === ROUTES.myPage ? "page" : undefined}
          >
            {sectionLabel}
          </Link>
          {back && back.href !== ROUTES.myPage && (
            <>
              <Icon name="chevron_right" size={14} />
              <span aria-current="page">계약서</span>
            </>
          )}
        </nav>
        <div className="mb-6 flex flex-col gap-4 md:mb-10 md:flex-row md:items-end md:justify-between md:px-3">
          <div>
            {back && <BackLink href={back.href}>{back.text}</BackLink>}
            <h1
              ref={focusTitle ? focusHeading : undefined}
              tabIndex={focusTitle ? -1 : undefined}
              className={cn(
                "mt-1 text-title-3 font-semibold",
                step === undefined ? "md:text-display-3" : "md:text-title-1",
              )}
            >
              {title}
            </h1>
          </div>
          {titleAction}
          {step !== undefined && <ContractProgress step={step} />}
        </div>
        {children}
      </div>
    </SiteLayout>
  );
}

function ContractProgress({ step }: { step: number }) {
  return (
    <ol aria-label="계약 진행 단계" className="flex w-full self-start md:w-[420px] md:self-end">
      {["계약 검토", step === 1 ? "입금 대기" : "결제 대기", "입주 대기", "입주 완료"].map(
        (label, index) => (
          <li
            key={label}
            aria-current={step === index ? "step" : undefined}
            className={cn(
              "relative z-0 flex flex-1 flex-col items-center gap-2 text-label-2 font-medium",
              index === step ? "text-primary-600" : "text-grayscale-600",
              index > 0 &&
                "before:absolute before:top-[10px] before:-left-1/2 before:-z-10 before:h-[5px] before:w-full",
              index <= step ? "before:bg-primary-500" : "before:bg-primary-100",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "grid size-[25px] place-items-center rounded-full",
                index === step && "ring-[6px] ring-primary-100",
                index <= step
                  ? "bg-primary-500 text-white"
                  : "border-4 border-primary-100 bg-grayscale-50",
              )}
            >
              {index < step && <Icon name="check" size={14} />}
              {index === step && <span className="size-2 rounded-full bg-white" />}
            </span>
            {label}
          </li>
        ),
      )}
    </ol>
  );
}
