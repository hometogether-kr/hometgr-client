"use client";

import { type ReservationViewer, useVisitReservation } from "@/domains/reservation";
import { HostReservationActions } from "@/features/manage-host-reservation";
import {
  ReservationAccess,
  ReservationProblem,
  StudentReservationActions,
} from "@/features/manage-reservation";
import { ROUTES } from "@/shared/config";
import { ReservationDetail } from "@/widgets/reservation-detail";
import { SiteLayout } from "@/widgets/site-layout";

import { ReservationDetailBackLink } from "./reservation-detail-back-link";

export interface ReservationDetailPageProps {
  reservationId: string;
  viewer?: ReservationViewer;
}

function ReservationContent({
  reservationId,
  viewer,
  returnTo,
  account,
}: {
  reservationId: string;
  viewer: ReservationViewer;
  returnTo: string;
  account: string;
}) {
  const query = useVisitReservation(viewer, account, reservationId);
  if (query.isPending) {
    return (
      <p role="status" className="rounded-[20px] bg-white p-7">
        예약 상세를 불러오고 있어요.
      </p>
    );
  }
  if (!query.data || query.error) {
    return (
      <ReservationProblem
        error={query.error}
        returnTo={returnTo}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const { reservation } = query.data;
  const actionProps = {
    reservation,
    account,
    serverTime: query.serverTime,
    refresh: query.refetch,
  };
  return (
    <ReservationDetail reservation={reservation} viewer={viewer} serverTime={query.serverTime}>
      {viewer === "host" ? (
        <HostReservationActions {...actionProps} />
      ) : (
        <StudentReservationActions {...actionProps} />
      )}
    </ReservationDetail>
  );
}

export function ReservationDetailPage({
  reservationId,
  viewer = "student",
}: ReservationDetailPageProps) {
  const host = viewer === "host";
  const returnTo = host
    ? ROUTES.hostReservationDetail(reservationId)
    : ROUTES.reservationDetail(reservationId);
  return (
    <SiteLayout>
      <div className="mx-auto flex w-full max-w-[1176px] flex-col gap-8 px-4 py-10 md:px-6 md:py-20">
        <ReservationDetailBackLink
          href={host ? ROUTES.hostReservations : ROUTES.reservations}
          label="예약 상세 정보"
          ariaLabel="예약 관리 목록으로"
        />
        <ReservationAccess viewer={viewer} returnTo={returnTo}>
          {(account) => (
            <ReservationContent
              reservationId={reservationId}
              viewer={viewer}
              returnTo={returnTo}
              account={account}
            />
          )}
        </ReservationAccess>
      </div>
    </SiteLayout>
  );
}
