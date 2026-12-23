import { cn } from "@/shared/lib/cn";
import { Icon } from "@/shared/ui/icons";

import { getVisitDayLabel } from "../lib/format-reservation-date";
import {
  isClosedVisit,
  visitContactTimeLabels,
  type VisitReservationDetail,
  type VisitStatus,
} from "../model/visit-reservation";

const statusCopy: Record<VisitStatus, { title: string; description: string }> = {
  pending: { title: "승인 대기 중", description: "집주인이 예약을 확인하고 있습니다." },
  confirmed: { title: "예약 확정", description: "집주인이 방문을 승인했습니다." },
  completed: { title: "방문 완료", description: "예정 시간이 지나 방문 완료 처리됐어요." },
  cancelled: { title: "예약 취소", description: "방문 예약이 취소됐어요." },
  rejected: { title: "예약 거절", description: "집주인이 방문 신청을 거절했어요." },
  expired: { title: "예약 만료", description: "승인 마감 시간이 지나 방문 신청이 만료됐어요." },
};

export function ReservationStatusSummary({
  reservation,
  serverTime,
}: {
  reservation: VisitReservationDetail;
  serverTime: number;
}) {
  const { status, termination, participant, visit } = reservation;
  const closed = isClosedVisit(status);
  const pending = status === "pending";
  const dayLabel =
    status === "confirmed" && visit ? getVisitDayLabel(visit.scheduledAt, serverTime) : null;
  const contactTime = participant.contactTime && visitContactTimeLabels[participant.contactTime];
  const showHost = (pending || closed) && !!participant.name;
  const description =
    termination?.reasonCode === "ALL_CANDIDATES_UNAVAILABLE"
      ? "선택한 희망 시간을 모두 예약할 수 없어 신청이 만료됐어요."
      : statusCopy[status].description;

  return (
    <section className="space-y-6 rounded-[20px] border border-grayscale-300/70 p-5 md:px-9 md:py-8">
      <div className="flex items-center gap-4 md:gap-7">
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full",
            pending && "size-14 bg-primary-100 text-primary-500 md:size-[90px]",
            closed && "size-14 bg-system-error text-white md:size-[76px]",
            !pending && !closed && "size-10 bg-grayscale-900 text-white",
          )}
        >
          <Icon
            name={pending ? "refresh" : closed ? "close" : "check"}
            size={pending || closed ? 46 : 24}
          />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3">
            {statusCopy[status].title}
          </h2>
          <p className="text-body-2 text-grayscale-700">{description}</p>
        </div>
        {dayLabel && (
          <span className="shrink-0 rounded-full bg-grayscale-100 px-3 py-0.5 text-label-1 font-semibold text-primary-600 md:text-body-1">
            {dayLabel}
          </span>
        )}
      </div>
      {(showHost || (pending && contactTime) || termination?.message) && (
        <dl className="grid gap-5 border-t border-grayscale-200 pt-6 sm:grid-cols-2">
          {showHost && (
            <div className="space-y-2">
              <dt className="text-body-2 text-grayscale-700">호스트 정보</dt>
              <dd className="text-body-1 font-semibold break-words text-grayscale-900">
                {participant.name} 집주인
              </dd>
            </div>
          )}
          {pending && contactTime && (
            <div className="space-y-2">
              <dt className="text-body-2 text-grayscale-700">집주인 선호 연락 시간</dt>
              <dd className="text-body-1 font-semibold text-grayscale-900">{contactTime}</dd>
            </div>
          )}
          {termination?.message && (
            <div className="space-y-2 sm:col-span-2">
              <dt className="text-body-2 text-grayscale-700">
                {status === "rejected" ? "거절 사유" : "취소 사유"}
              </dt>
              <dd className="text-body-1 break-words whitespace-pre-wrap text-grayscale-900">
                {termination.message}
              </dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
