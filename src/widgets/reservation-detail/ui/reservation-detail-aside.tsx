"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import {
  formatReservationDateTime,
  isClosedVisit,
  type VisitReservationDetail,
} from "@/domains/reservation";
import { ROUTES } from "@/shared/config";
import { useToast } from "@/shared/ui/toast";

const availabilityLabels = {
  available: "",
  elapsed: "시간 지남",
  blocked: "예약 불가",
  closed: "",
};

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(5.5rem,1fr)_minmax(0,2fr)] items-start gap-4">
      <dt className="text-grayscale-600">{label}</dt>
      <dd className="text-right break-words text-grayscale-900">{children}</dd>
    </div>
  );
}

export function ReservationDetailAside({
  reservation,
  children,
}: {
  reservation: VisitReservationDetail;
  children: ReactNode;
}) {
  const { showToast } = useToast();
  const { reservationNumber, createdAt, responseDeadlineAt, status, visit, candidates } =
    reservation;

  async function copyReservationNumber() {
    try {
      await navigator.clipboard.writeText(reservationNumber);
      showToast("예약 번호를 복사했어요.", { variant: "success" });
    } catch {
      showToast("예약 번호를 복사하지 못했어요.", { variant: "error" });
    }
  }

  if (isClosedVisit(status)) {
    const title =
      status === "expired" ? "방문 신청이 만료된 매물이에요" : "예약이 취소/거절된 매물이에요";
    return (
      <aside className="space-y-4 rounded-[20px] border border-grayscale-300/70 p-5 md:px-9 md:py-8">
        <h2 className="text-headline-1 font-semibold text-grayscale-900 md:mb-12 md:text-title-2">
          {title}
        </h2>
        <Link
          href={ROUTES.roomMap}
          className="flex h-11 items-center justify-center rounded-xl bg-primary-500 px-4 text-label-1 font-semibold text-white hover:opacity-80"
        >
          다른 매물 찾아보기
        </Link>
        {children}
      </aside>
    );
  }

  return (
    <aside className="min-w-0 space-y-6 lg:pt-2">
      <h2 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3">
        방문 예약 정보
      </h2>
      <dl className="space-y-4 text-body-2">
        <DetailRow label="예약 번호">
          <span className="break-all">{reservationNumber}</span>
          <button
            type="button"
            className="ml-2 rounded px-1 font-semibold text-primary-600 underline"
            onClick={() => void copyReservationNumber()}
          >
            복사
          </button>
        </DetailRow>
        <DetailRow label="신청 일시">
          <time dateTime={createdAt}>{formatReservationDateTime(createdAt)}</time>
        </DetailRow>
        {status === "pending" && (
          <DetailRow label="승인 마감">
            <time dateTime={responseDeadlineAt}>
              {formatReservationDateTime(responseDeadlineAt)}
            </time>
          </DetailRow>
        )}
        {visit && (
          <DetailRow label="방문 일시">
            <time dateTime={visit.scheduledAt}>{formatReservationDateTime(visit.scheduledAt)}</time>
          </DetailRow>
        )}
        {!visit && candidates.length > 0 && (
          <DetailRow label="희망 방문 일시">
            <ul className="space-y-1.5">
              {candidates.map(({ slot, startsAt, availability }) => (
                <li key={slot}>
                  <time dateTime={startsAt}>{formatReservationDateTime(startsAt)}</time>
                  {availabilityLabels[availability] && (
                    <span className="ml-2 text-label-1 text-grayscale-600">
                      {availabilityLabels[availability]}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </DetailRow>
        )}
      </dl>
      {children}
    </aside>
  );
}
