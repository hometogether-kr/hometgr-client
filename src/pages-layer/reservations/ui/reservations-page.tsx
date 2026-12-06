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
  if (query.isPending)
    return (
      <p role="status" className="rounded-[20px] bg-white p-7">
        예약 목록을 불러오고 있어요.
      </p>
    );
  if (query.error || !query.data) {
    return (
      <ReservationProblem
        error={query.error}
        returnTo={returnTo}
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <ReservationList viewer={viewer} activeTab={activeTab} data={query.data} />;
}

export function ReservationsPage({ viewer, activeTab, requestedPage }: ReservationsPageProps) {
  const student = viewer === "student";
  return (
    <SiteLayout>
      <div className="mx-auto flex w-full max-w-[1176px] flex-1 flex-col px-4 py-10 md:px-6 md:py-20">
        <header className="mb-8 md:mb-12">
          <h1 className="text-heading-1 font-bold text-grayscale-900 md:text-title-1">
            {student ? "예약 관리" : "방문 예약 관리"}
          </h1>
          <p className="mt-2 text-body-2 text-grayscale-600 md:text-body-1">
            {student
              ? "신청한 방문 예약의 진행 상태와 일정을 확인해 보세요."
              : "들어온 방문 신청과 확정된 일정을 확인해 보세요."}
          </p>
        </header>
        <ReservationAccess
          viewer={viewer}
          returnTo={getReservationListHref(viewer, activeTab, requestedPage)}
        >
          {(account) => (
            <>
              <ReservationTabs viewer={viewer} activeTab={activeTab} />
              <div className="mt-6 md:mt-8">
                <ReservationsContent
                  viewer={viewer}
                  activeTab={activeTab}
                  requestedPage={requestedPage}
                  account={account}
                />
              </div>
            </>
          )}
        </ReservationAccess>
      </div>
    </SiteLayout>
  );
}
