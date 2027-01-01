import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import { formatReservationDateTime } from "../lib/format-reservation-date";
import {
  isClosedVisit,
  type ReservationViewer,
  type VisitReservationCard,
  visitStatusLabels,
} from "../model/visit-reservation";
import { ReservationParticipantAvatar } from "./reservation-participant-avatar";
import { ReservationStatusChip } from "./reservation-status-chip";
import { ReservationThumbnail } from "./reservation-thumbnail";

const linkClass =
  "inline-flex h-[46px] w-fit shrink-0 items-center justify-center rounded-[10px] px-6 text-label-1 font-semibold hover:opacity-80";

interface ReservationCardProps {
  reservation: VisitReservationCard;
  detailHref: string;
  viewer: ReservationViewer;
  changeHref?: string;
  hostRoomInfo?: ReactNode;
}

function HostReservationCard({
  reservation,
  detailHref,
  hostRoomInfo,
}: Pick<ReservationCardProps, "reservation" | "detailHref" | "hostRoomInfo">) {
  const { participant, room, status, visit, createdAt, candidates } = reservation;
  const startsAt = visit?.scheduledAt ?? candidates[0]?.startsAt ?? createdAt;

  return (
    <article className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-[20px] bg-grayscale-50 p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] md:min-h-[156px] md:gap-6 md:p-7">
      <ReservationParticipantAvatar className="size-14 md:size-[100px]" />
      <div className="min-w-0 space-y-2">
        <h2 className="text-headline-1 font-semibold break-words text-grayscale-900 md:text-title-3">
          {participant.name ? `${participant.name} 님` : "방문 신청 학생"}
        </h2>
        <p className="text-label-1 break-words text-grayscale-600">
          {status === "pending" ? "방문 신청" : visitStatusLabels[status]}{" "}
          <span aria-hidden="true">·</span>{" "}
          <time dateTime={startsAt}>{formatReservationDateTime(startsAt)}</time>
          {!visit && candidates.length > 1 && " 외 " + (candidates.length - 1) + "개"}{" "}
          <span aria-hidden="true">·</span> {hostRoomInfo ?? room.title}
        </p>
        {participant.introduction && (
          <p className="line-clamp-2 pt-1 text-body-2 break-words text-grayscale-800">
            {participant.introduction}
          </p>
        )}
      </div>
      <Link
        href={detailHref}
        className={
          linkClass + " ml-auto bg-primary-500 text-white max-sm:col-span-2 md:h-9 md:px-[18px]"
        }
      >
        {status === "pending" ? "일정 보러가기" : "상세 보기"}
      </Link>
    </article>
  );
}

export function ReservationCard({
  reservation,
  detailHref,
  viewer,
  changeHref,
  hostRoomInfo,
}: ReservationCardProps) {
  if (viewer === "host")
    return (
      <HostReservationCard
        reservation={reservation}
        detailHref={detailHref}
        hostRoomInfo={hostRoomInfo}
      />
    );

  const { room, participant, visit, createdAt, status } = reservation;
  const startsAt = visit?.scheduledAt ?? createdAt;
  const closed = isClosedVisit(status);

  return (
    <article className="flex flex-col gap-4 rounded-[20px] bg-grayscale-50 p-5 sm:flex-row sm:items-center md:min-h-[191px] md:gap-6 md:p-7">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl sm:h-[135px] sm:w-[180px]">
        <ReservationThumbnail key={room.thumbnailUrl} src={room.thumbnailUrl} alt={room.title} />
        <div className="absolute top-2.5 left-2.5">
          <ReservationStatusChip status={status} />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col justify-between gap-4 sm:min-h-[116px] sm:gap-6">
          <div className={cn("space-y-1.5 text-grayscale-900", closed && "text-grayscale-600")}>
            <h2
              className={cn(
                "text-headline-1 font-semibold break-words md:text-title-3",
                closed && "line-through",
              )}
            >
              {room.title}
            </h2>
            {participant.name && (
              <p className="text-body-2 break-words">집주인 {participant.name}</p>
            )}
          </div>
          <p className="text-label-1 text-grayscale-600">
            {status === "completed" ? "방문 완료" : visit ? "방문 일시" : "신청 일시"}{" "}
            <span aria-hidden="true">·</span>{" "}
            <time dateTime={startsAt}>{formatReservationDateTime(startsAt)}</time>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={detailHref}
            className={
              linkClass + " border border-grayscale-300 text-grayscale-700 hover:bg-grayscale-100"
            }
          >
            상세 보기
          </Link>
          {changeHref && (
            <Link href={changeHref} className={linkClass + " bg-primary-100 text-primary-600"}>
              일정 변경하기
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
