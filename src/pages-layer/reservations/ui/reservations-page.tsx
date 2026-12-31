"use client";

import {
  type ReservationViewer,
  useVisitReservations,
  type VisitReservationTab,
} from "@/domains/reservation";
import { ReservationAccess, ReservationProblem } from "@/features/manage-reservation";
import {
  getReservationListHref,
  ReservationList,
  ReservationTabs,
} from "@/widgets/reservation-list";
import { SiteLayout } from "@/widgets/site-layout";

interface ReservationsPageProps {
  viewer: ReservationViewer;
  activeTab: VisitReservationTab;
  requestedPage: number;
}

function ReservationsContent({
  viewer,
  activeTab,
  requestedPage,
  account,
}: ReservationsPageProps & { account: string }) {
  const query = useVisitReservations(viewer, account, activeTab, requestedPage);
  const returnTo = getReservationListHref(viewer, activeTab, requestedPage);
  return (
    <>
      <ReservationTabs viewer={viewer} activeTab={activeTab} total={query.data?.total} />
      <div className="mt-6">
        {query.isPending ? (
          <p role="status" className="rounded-[20px] bg-white p-7">
            예약 목록을 불러오고 있어요.
          </p>
        ) : query.error || !query.data ? (
          <ReservationProblem
            error={query.error}
            returnTo={returnTo}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <ReservationList
            viewer={viewer}
            account={account}
            activeTab={activeTab}
            data={query.data}
          />
        )}
      </div>
    </>
  );
}

export function ReservationsPage({ viewer, activeTab, requestedPage }: ReservationsPageProps) {
  const student = viewer === "student";
  return (
    <SiteLayout contentClassName="bg-primary-50" showFooter={false}>
      <div className="mx-auto flex w-[calc(100%-2rem)] max-w-[1176px] flex-1 flex-col py-10 md:w-[calc(100%-3rem)] md:py-20">
        <header className="mb-4">
          <h1 className="text-heading-1 font-bold text-grayscale-900 md:text-title-1">예약 관리</h1>
          {student && (
            <p className="mt-2 text-body-2 text-grayscale-600 md:text-body-1">
              신청하신 방문 예약 내역을 확인하고 관리하세요.
            </p>
          )}
        </header>
        <ReservationAccess
          viewer={viewer}
          returnTo={getReservationListHref(viewer, activeTab, requestedPage)}
        >
          {(account) => (
            <ReservationsContent
              viewer={viewer}
              activeTab={activeTab}
              requestedPage={requestedPage}
              account={account}
            />
          )}
        </ReservationAccess>
      </div>
    </SiteLayout>
  );
}
