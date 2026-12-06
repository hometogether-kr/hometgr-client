"use client";

import type { ReactNode } from "react";

import { formatReservationDateTime, type VisitReservationDetail } from "@/domains/reservation";
import { useToast } from "@/shared/ui/toast";

const availabilityLabels = {
  available: "",
  elapsed: "시간 지남",
  blocked: "예약 불가",
  closed: "",
};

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

  return (
    <aside className="min-w-0 space-y-5 rounded-[20px] border border-grayscale-200 bg-white p-5 md:p-7">
      <h2 className="text-headline-1 font-semibold text-grayscale-900">방문 예약 정보</h2>
      <dl className="space-y-3 text-body-2 text-grayscale-800">
        <div className="space-y-1">
          <dt className="font-medium text-grayscale-600">예약 번호</dt>
          <dd className="flex flex-wrap items-center gap-x-3 break-all">
            {reservationNumber}
            <button
              type="button"
              className="rounded px-1 py-1 font-semibold text-primary-600 underline"
              onClick={() => void copyReservationNumber()}
            >
              복사
            </button>
          </dd>
        </div>
        <div>
          <dt className="font-medium text-grayscale-600">신청 일시</dt>
          <dd>
            <time dateTime={createdAt}>{formatReservationDateTime(createdAt)}</time>
          </dd>
        </div>
        {status === "pending" && (
          <div>
            <dt className="font-medium text-grayscale-600">승인 마감</dt>
            <dd>
              <time dateTime={responseDeadlineAt}>
                {formatReservationDateTime(responseDeadlineAt)}
              </time>
            </dd>
          </div>
        )}
        {visit && (
          <div>
            <dt className="font-medium text-grayscale-600">방문 일시</dt>
            <dd>
              <time dateTime={visit.scheduledAt}>
                {formatReservationDateTime(visit.scheduledAt)}
              </time>
            </dd>
          </div>
        )}
        {!visit && candidates.length > 0 && (
          <div>
            <dt className="mb-1 font-medium text-grayscale-600">희망 방문 일시</dt>
            <dd>
              <ul className="space-y-1">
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
            </dd>
          </div>
        )}
      </dl>
      {children}
    </aside>
  );
}
