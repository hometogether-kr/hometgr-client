import type { ReactNode } from "react";

import {
  ReservationHostCard,
  ReservationLocationCard,
  ReservationRoomSummary,
  ReservationStatusSummary,
  type ReservationViewer,
  type VisitReservationDetail,
} from "@/domains/reservation";

import { ReservationDetailAside } from "./reservation-detail-aside";

export interface ReservationDetailProps {
  reservation: VisitReservationDetail;
  viewer: ReservationViewer;
  serverTime: number;
  children: ReactNode;
}

export function ReservationDetail({
  reservation,
  viewer,
  serverTime,
  children,
}: ReservationDetailProps) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
      <div className="flex min-w-0 flex-col gap-5">
        <ReservationStatusSummary reservation={reservation} />
        <ReservationRoomSummary room={reservation.room} />
        <ReservationLocationCard
          address={reservation.address}
          region={reservation.room.region}
          serverTime={serverTime}
          pending={reservation.status === "pending"}
        />
        <ReservationHostCard participant={reservation.participant} viewer={viewer} />
      </div>
      <ReservationDetailAside reservation={reservation}>{children}</ReservationDetailAside>
    </div>
  );
}
