import Link from "next/link";
import type { ReactNode } from "react";

import { formatMonthlyRent, formatPriceKrw } from "@/domains/listing";
import {
  formatReservationDateTime,
  ReservationJourneyHeading,
  ReservationPropertyPreview,
  type VisitReservationDetail,
} from "@/domains/reservation";
import { GuestVisitCover } from "@/features/discover-rooms";
import { ROUTES } from "@/shared/config";
import { Icon } from "@/shared/ui/icons";

const footerLink =
  "inline-flex h-11 items-center justify-center rounded-xl px-4 text-center text-label-1 font-semibold hover:opacity-80";

export function ReservationSubmission({
  reservation,
  children,
}: {
  reservation: VisitReservationDetail;
  children: ReactNode;
}) {
  const { room, candidates, address } = reservation;
  return (
    <div className="flex flex-1 flex-col bg-primary-50">
      <div className="mx-auto flex w-[calc(100%-2rem)] max-w-[940px] flex-col gap-8 py-12 md:w-[calc(100%-3rem)] md:gap-10 md:py-[120px]">
        <ReservationJourneyHeading illustration="success" title="방문 예약 신청이 완료되었습니다!">
          제안하신 일정을 집주인이 확인 중입니다. 승인 시 예약이 최종 확정됩니다.
        </ReservationJourneyHeading>
        <section className="space-y-7 rounded-[20px] bg-grayscale-50 p-5 md:space-y-8 md:p-12">
          <ReservationPropertyPreview
            thumbnail={<GuestVisitCover room={room} eager />}
            room={room}
            eyebrow={`보증금 ${formatPriceKrw(room.depositKrw)} / 월세 ${formatMonthlyRent(room.monthlyRentKrw)}`}
            caption={address.building || address.approximate || room.subtitle || room.region}
            className="sm:h-[156px] sm:w-[212px]"
            eager
          />
          <div className="space-y-5 border-t border-grayscale-200 pt-6 md:pt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3">
                선택한 방문 일정
              </h2>
              {children}
            </div>
            <ul className="space-y-3">
              {candidates.map(({ slot, startsAt }) => (
                <li
                  key={slot}
                  className="flex items-center gap-3 text-body-1 text-grayscale-800 md:text-headline-2"
                >
                  <Icon name="calendar_today" size={22} className="shrink-0 text-grayscale-700" />
                  <time dateTime={startsAt}>{formatReservationDateTime(startsAt)}</time>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <div className="mx-auto grid w-full max-w-[672px] gap-3 pt-3 sm:grid-cols-2 md:pt-7">
          <Link href={ROUTES.rooms} className={footerLink + " bg-primary-100 text-primary-600"}>
            다른 매물 둘러보기
          </Link>
          <Link
            href={ROUTES.reservationDetail(reservation.id)}
            replace
            className={footerLink + " bg-primary-500 text-white"}
          >
            예약 내역 확인
          </Link>
        </div>
      </div>
    </div>
  );
}
