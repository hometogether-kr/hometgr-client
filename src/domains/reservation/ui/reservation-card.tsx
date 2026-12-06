import Link from "next/link";

import { formatReservationDateTime } from "../lib/format-reservation-date";
import type { ReservationViewer, VisitReservationCard } from "../model/visit-reservation";
import { ReservationStatusChip } from "./reservation-status-chip";
import { ReservationThumbnail } from "./reservation-thumbnail";

export function ReservationCard({
  reservation,
  detailHref,
  viewer,
}: {
  reservation: VisitReservationCard;
  detailHref: string;
  viewer: ReservationViewer;
}) {
  const { room, participant, visit, candidates, status } = reservation;
  const startsAt = visit?.scheduledAt ?? candidates[0]?.startsAt;

  return (
    <article className="flex flex-col gap-5 rounded-[20px] border border-grayscale-200 bg-white p-5 md:min-h-[191px] md:flex-row md:items-center md:gap-7 md:p-7">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[10px] md:h-[135px] md:w-[180px]">
        <ReservationThumbnail key={room.thumbnailUrl} src={room.thumbnailUrl} alt={room.title} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-headline-1 font-semibold text-grayscale-900">{room.title}</h2>
            {participant.name && (
              <p className="text-label-1 text-grayscale-600">
                {viewer === "host" ? "신청자" : "집주인"} {participant.name}
              </p>
            )}
          </div>
          {startsAt && (
            <div className="space-y-1">
              <p className="text-label-2 font-medium text-grayscale-600">
                {visit ? "방문 일시" : "첫 번째 희망 일시"}
              </p>
              <time dateTime={startsAt} className="text-body-1 font-semibold text-grayscale-800">
                {formatReservationDateTime(startsAt)}
              </time>
              {!visit && candidates.length > 1 && (
                <span className="ml-2 text-label-1 text-grayscale-600">
                  외 {candidates.length - 1}개
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-start gap-4 md:items-end">
          <ReservationStatusChip status={status} />
          <Link
            href={detailHref}
            className="rounded-lg border border-grayscale-200 px-4 py-2 text-label-1 font-semibold text-grayscale-800 hover:bg-grayscale-70"
          >
            상세 보기
          </Link>
        </div>
      </div>
    </article>
  );
}
