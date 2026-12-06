import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import type { ContractPhase } from "@/domains/contract";
import { fetchRoomCover } from "@/domains/listing";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BackLink } from "@/shared/ui/back-link";
import { Icon } from "@/shared/ui/icons";
import { SiteLayout } from "@/widgets/site-layout";

export const contractCardClass = "rounded-[28px] bg-grayscale-50 p-5 md:p-7";
export const contractFieldClass =
  "w-full min-w-0 rounded-xl border border-grayscale-300 bg-grayscale-100/50 px-4 py-3 text-body-2 text-grayscale-900 placeholder:text-grayscale-500 focus:border-primary-500 focus:outline-2 focus:outline-primary-500 disabled:text-grayscale-500";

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

export function ContractRoom({
  listingId,
  name,
  userId,
}: {
  listingId: string;
  name: string;
  userId: string;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const cover = useQuery({
    queryKey: ["rooms", listingId, "cover", userId],
    queryFn: ({ signal }) => fetchRoomCover(listingId, signal),
    retry: false,
    staleTime: 60_000,
  });
  const room = cover.isError ? undefined : cover.data;
  const url = room?.imageUrl === failedImage ? null : room?.imageUrl;
  return (
    <Link
      href={ROUTES.roomDetail(listingId)}
      className="flex min-w-0 items-center gap-4 rounded-xl focus-visible:outline-2 focus-visible:outline-primary-500"
    >
      <span className="flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-grayscale-100 text-grayscale-500">
        {url ? (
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
      <span className="min-w-0">
        {room?.addressRegion && (
          <span className="block text-label-1 text-grayscale-600">{room.addressRegion}</span>
        )}
        <span className="block text-heading-2 font-semibold break-words md:text-title-3">
          {name}
        </span>
      </span>
      <Icon name="chevron_right" className="shrink-0 text-grayscale-400" size={18} />
    </Link>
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
  back?: { href: string; text: string };
  step?: number;
  children: ReactNode;
}

export function ContractLayout({ title, listHref, back, step, children }: ContractLayoutProps) {
  return (
    <SiteLayout
      showFooter={false}
      contentClassName="bg-linear-to-b from-grayscale-70 to-primary-50"
    >
      <div className="mx-auto w-full max-w-[1240px] px-5 pt-6 pb-20 lg:pt-8 lg:pb-40">
        <nav
          aria-label="현재 위치"
          className="mb-5 flex flex-wrap items-center gap-1 text-caption-1 text-grayscale-600 md:mb-7"
        >
          <Link className="underline-offset-2 hover:underline" href={ROUTES.myPage}>
            마이페이지
          </Link>
          <Icon name="chevron_right" size={14} />
          <Link href={listHref} className="underline-offset-2 hover:underline">
            계약 관리
          </Link>
          {back && back.href !== ROUTES.myPage && (
            <>
              <Icon name="chevron_right" size={14} />
              <span aria-current="page">계약서</span>
            </>
          )}
        </nav>
        <div className="mb-6 flex flex-col gap-4 md:mb-9 md:flex-row md:items-end md:justify-between">
          <div>
            {back && <BackLink href={back.href}>{back.text}</BackLink>}
            <h1 className="text-title-3 font-semibold md:text-display-3">{title}</h1>
          </div>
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
      {["계약 검토", "결제 대기", "입주 대기", "입주 완료"].map((label, index) => (
        <li
          key={label}
          aria-current={step === index ? "step" : undefined}
          className={cn(
            "relative z-0 flex flex-1 flex-col items-center gap-2 text-caption-1 font-medium",
            index === step ? "text-primary-600" : "text-grayscale-600",
            index > 0 &&
              "before:absolute before:top-2.5 before:-left-1/2 before:-z-10 before:h-[3px] before:w-full",
            index <= step ? "before:bg-primary-500" : "before:bg-primary-100",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "grid size-[22px] place-items-center rounded-full",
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
      ))}
    </ol>
  );
}
