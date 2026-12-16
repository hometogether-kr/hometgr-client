"use client";

import { useVisitContext } from "@/domains/reservation";
import { useSession } from "@/domains/user";
import { labels, readSearch } from "@/features/discover-rooms";
import { VisitRequestUnavailable, VisitSlotPicker } from "@/features/request-visit";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { BackLink } from "@/shared/ui/back-link";
import { BtnCta } from "@/shared/ui/btn-cta";
import { SiteLayout } from "@/widgets/site-layout";

import { RoomReservationSummary } from "./room-reservation-summary";

export function VisitRequestPage({
  roomId,
  returnHref = "/rooms",
}: {
  roomId: string;
  returnHref?: string;
}) {
  const conditions = Object.values(labels(readSearch(returnHref) ?? {})).join(" · ");
  const { account: user, isLoading, onboardingRequired } = useSession();
  const account = user ? `${user.id}:${user.role}` : "anonymous";
  const query = useVisitContext(roomId, account, !isLoading);
  const context = query.data;
  const unavailable = query.error instanceof ApiError && query.error.kind === "notFound";

  return (
    <SiteLayout contentClassName="bg-primary-50" showFooter={false}>
      <div className="mx-auto flex w-[calc(100%-2rem)] max-w-[1176px] flex-1 flex-col pt-10 pb-16 md:w-[calc(100%-3rem)] md:pt-12 md:pb-[100px]">
        <BackLink
          href={
            ROUTES.roomDetail(roomId) +
            "?" +
            new URLSearchParams({ returnTo: returnHref }).toString()
          }
        >
          방 상세로 돌아가기
        </BackLink>
        {conditions && (
          <p className="my-5 text-grayscale-700">
            찾던 조건 · {conditions} <br />
            희망 거주 일정과 방문 일시는 달라요.
          </p>
        )}
        <h1 className="mb-8 text-heading-1 font-bold text-grayscale-900 md:text-title-1">
          방문 예약 신청
        </h1>
        {query.isPending ? (
          <p role="status" className="rounded-[20px] bg-white p-5 md:p-10">
            방문 가능 시간을 불러오고 있어요.
          </p>
        ) : query.error || !context ? (
          <section className="space-y-4 rounded-[20px] bg-white p-5 md:p-10">
            <p role="alert">
              {unavailable
                ? "현재 이 매물은 방문 예약을 신청할 수 없어요."
                : "방문 가능 시간을 불러오지 못했어요."}
            </p>
            {!unavailable && (
              <BtnCta
                variant="stroke"
                loading={query.isFetching}
                onClick={() => void query.refetch()}
              >
                다시 불러오기
              </BtnCta>
            )}
          </section>
        ) : (
          <div className="space-y-6 md:space-y-8">
            <RoomReservationSummary room={context.room} />
            {user?.role === "student" && !onboardingRequired && context.canRequestVisit ? (
              <VisitSlotPicker
                key={account}
                account={account}
                context={context}
                refreshContext={async () => {
                  const result = await query.refetch();
                  return result.isSuccess ? result.data : undefined;
                }}
              />
            ) : (
              <VisitRequestUnavailable context={context} />
            )}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
