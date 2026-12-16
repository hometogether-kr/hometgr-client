import type { ReactNode } from "react";

import {
  isClosedVisit,
  ReservationHostCard,
  ReservationLocationCard,
  ReservationRoomSummary,
  ReservationStatusSummary,
  type VisitReservationDetail,
} from "@/domains/reservation";
import { GuestVisitCover } from "@/features/discover-rooms";

import { ReservationDetailAside } from "./reservation-detail-aside";

export interface ReservationDetailProps {
  reservation: VisitReservationDetail;
  serverTime: number;
  children: ReactNode;
}

export function ReservationDetail({ reservation, serverTime, children }: ReservationDetailProps) {
  const { status, participant, address, room } = reservation;
  const closed = isClosedVisit(status);
  const statusSummary = (
    <ReservationStatusSummary reservation={reservation} serverTime={serverTime} />
  );

  return (
    <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,33%)] xl:gap-12">
      <div className="flex min-w-0 flex-col gap-7">
        {!closed && statusSummary}
        <ReservationRoomSummary
          thumbnail={<GuestVisitCover room={room} />}
          room={room}
          hostName={participant.name}
        />
        {closed ? (
          statusSummary
        ) : (
          <ReservationLocationCard
            address={address}
            region={room.region}
            serverTime={serverTime}
            pending={status === "pending"}
          />
        )}
        {(status === "confirmed" || status === "completed") && (
          <ReservationHostCard participant={participant} />
        )}
      </div>
      <ReservationDetailAside reservation={reservation}>{children}</ReservationDetailAside>
    </div>
  );
}
