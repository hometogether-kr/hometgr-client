"use client";

import { useHostRoomIndex } from "@/domains/listing-draft";
import { type ReservationViewer, useVisitReservation } from "@/domains/reservation";
import { HostReservationFlow } from "@/features/manage-host-reservation";
import {
  ReservationAccess,
  ReservationProblem,
  StudentReservationActions,
} from "@/features/manage-reservation";
import { HostRoomInfo } from "@/features/view-host-room";
import { ROUTES } from "@/shared/config";
import { ReservationDetail } from "@/widgets/reservation-detail";
import { SiteLayout } from "@/widgets/site-layout";

import { ReservationDetailBackLink } from "./reservation-detail-back-link";
import { ReservationSubmission } from "./reservation-submission";

export interface ReservationDetailPageProps {
  reservationId: string;
  viewer?: ReservationViewer;
  showSubmission?: boolean;
  openScheduleChange?: boolean;
}

const standardWidth = "mx-auto w-[calc(100%-2rem)] max-w-[1176px] md:w-[calc(100%-3rem)]";

function ReservationContent({
  reservationId,
  viewer,
  returnTo,
  account,
  showSubmission,
  openScheduleChange,
}: Required<ReservationDetailPageProps> & { returnTo: string; account: string }) {
  const query = useVisitReservation(viewer, account, reservationId);
  const hostRooms = useHostRoomIndex(
    viewer === "host" && query.data && !query.error ? account : undefined,
  );
  if (query.isPending || !query.data || query.error) {
    return (
      <div className={standardWidth + " py-10 md:py-20"}>
        {query.isPending ? (
          <p role="status" className="rounded-[20px] bg-white p-7">
            예약 상세를 불러오고 있어요.
          </p>
        ) : (
          <ReservationProblem
            error={query.error}
            returnTo={returnTo}
            onRetry={() => void query.refetch()}
          />
        )}
      </div>
    );
  }

  const { reservation } = query.data;
  const actionProps = {
    reservation,
    account,
    serverTime: query.serverTime,
    refresh: query.refetch,
  };
  if (viewer === "host") {
    return (
      <div className={standardWidth + " pt-8 pb-16 md:pt-10 md:pb-[120px]"}>
        <HostReservationFlow
          key={reservationId}
          {...actionProps}
          roomInfo={
            <HostRoomInfo
              account={account}
              context="visit"
              roomId={reservation.room.id}
              className={
                reservation.status === "pending"
                  ? undefined
                  : "text-headline-1 font-semibold text-grayscale-900 md:text-title-3"
              }
              name={reservation.room.title}
              summary={hostRooms?.get(reservation.room.id)}
            />
          }
        />
      </div>
    );
  }
  if (showSubmission && reservation.status === "pending") {
    return (
      <ReservationSubmission reservation={reservation}>
        <StudentReservationActions {...actionProps} presentation="submission" />
      </ReservationSubmission>
    );
  }
  return (
    <div className="mx-auto flex w-[calc(100%-2rem)] max-w-[1520px] flex-col gap-8 pt-10 pb-16 md:w-[calc(100%-3rem)] md:gap-12 md:pt-[120px] md:pb-[100px]">
      <ReservationDetailBackLink
        href={ROUTES.reservations}
        label="예약 상세 정보"
        ariaLabel="예약 관리 목록으로"
      />
      <ReservationDetail reservation={reservation} serverTime={query.serverTime}>
        <StudentReservationActions
          key={reservationId + ":" + String(openScheduleChange)}
          {...actionProps}
          openScheduleChange={openScheduleChange}
        />
      </ReservationDetail>
    </div>
  );
}

export function ReservationDetailPage({
  reservationId,
  viewer = "student",
  showSubmission = false,
  openScheduleChange = false,
}: ReservationDetailPageProps) {
  const host = viewer === "host";
  const returnTo = host
    ? ROUTES.hostReservationDetail(reservationId)
    : ROUTES.reservationDetail(reservationId);
  return (
    <SiteLayout showFooter={false} contentClassName={host ? "bg-primary-50" : undefined}>
      <ReservationAccess viewer={viewer} returnTo={returnTo}>
        {(account) => (
          <ReservationContent
            reservationId={reservationId}
            viewer={viewer}
            returnTo={returnTo}
            account={account}
            showSubmission={showSubmission}
            openScheduleChange={openScheduleChange}
          />
        )}
      </ReservationAccess>
    </SiteLayout>
  );
}
