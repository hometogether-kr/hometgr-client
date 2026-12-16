import Link from "next/link";

import {
  canUseVisitAction,
  ReservationCard,
  type ReservationViewer,
  type VisitReservationPage,
  type VisitReservationTab,
} from "@/domains/reservation";
import { GuestVisitCover } from "@/features/discover-rooms";
import { ROUTES } from "@/shared/config";

import { getReservationListHref } from "../lib/get-reservation-list-href";
import { ReservationPagination } from "./reservation-pagination";

export function ReservationList({
  viewer,
  activeTab,
  data,
}: {
  viewer: ReservationViewer;
  activeTab: VisitReservationTab;
  data: VisitReservationPage;
}) {
  const { items, total, page, limit, serverNow } = data;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const detailHref = viewer === "host" ? ROUTES.hostReservationDetail : ROUTES.reservationDetail;
  if (page > totalPages) {
    return (
      <div className="space-y-3 rounded-[20px] bg-white p-7">
        <p>이 페이지에 표시할 예약이 없어요.</p>
        <Link
          href={getReservationListHref(viewer, activeTab, totalPages)}
          className="font-semibold text-primary-600 underline"
        >
          마지막 페이지로 이동
        </Link>
      </div>
    );
  }
  if (!items.length) {
    return (
      <p className="rounded-[20px] bg-white p-10 text-center text-grayscale-600">
        표시할 예약이 없어요.
      </p>
    );
  }
  const serverTime = Date.parse(serverNow);
  return (
    <section aria-label="방문 예약 목록" className="space-y-10 md:space-y-16">
      <div className="space-y-4 md:space-y-6">
        {items.map((reservation) => (
          <ReservationCard
            thumbnail={
              viewer === "student" ? <GuestVisitCover room={reservation.room} /> : undefined
            }
            key={reservation.id}
            reservation={reservation}
            viewer={viewer}
            detailHref={detailHref(reservation.id)}
            changeHref={
              viewer === "student" &&
              canUseVisitAction(reservation.actions.cancelAndReapply, serverTime)
                ? ROUTES.reservationDetail(reservation.id) + "?action=change"
                : undefined
            }
          />
        ))}
      </div>
      <ReservationPagination
        activeTab={activeTab}
        viewer={viewer}
        currentPage={page}
        totalPages={totalPages}
      />
    </section>
  );
}
