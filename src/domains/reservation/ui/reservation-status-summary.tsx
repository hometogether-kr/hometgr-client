import type { VisitReservationDetail, VisitStatus } from "../model/visit-reservation";
import { ReservationStatusChip } from "./reservation-status-chip";

const statusDescriptions: Record<VisitStatus, string> = {
  pending: "집주인의 승인 또는 거절을 기다리고 있어요.",
  confirmed: "방문 일정이 확정됐어요.",
  completed: "예정 시간이 지나 방문 완료 처리됐어요.",
  cancelled: "방문 예약이 취소됐어요.",
  rejected: "집주인이 방문 신청을 거절했어요.",
  expired: "승인 마감 시간이 지나 방문 신청이 만료됐어요.",
};

export function ReservationStatusSummary({ reservation }: { reservation: VisitReservationDetail }) {
  const { status, termination } = reservation;
  const description =
    termination?.reasonCode === "ALL_CANDIDATES_UNAVAILABLE"
      ? "선택한 희망 시간을 모두 예약할 수 없어 신청이 만료됐어요."
      : statusDescriptions[status];
  return (
    <section className="space-y-3 rounded-[20px] border border-grayscale-200 bg-white p-5 md:p-7">
      <ReservationStatusChip status={status} />
      <h2 className="text-headline-1 font-semibold text-grayscale-900">{description}</h2>
      {termination?.message && (
        <p className="text-body-2 break-words whitespace-pre-wrap text-grayscale-700">
          {termination.message}
        </p>
      )}
    </section>
  );
}
