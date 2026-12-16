"use client";

import { useState } from "react";

import {
  canUseVisitAction,
  formatReservationDateTime,
  ReservationRoomSummary,
  useMyVisitReview,
  useVisitReservation,
  type VisitReview,
} from "@/domains/reservation";
import { GuestVisitCover } from "@/features/discover-rooms";
import { ReservationAccess, ReservationProblem } from "@/features/manage-reservation";
import { VisitReviewForm } from "@/features/write-visit-review";
import { ROUTES } from "@/shared/config";
import { SiteLayout } from "@/widgets/site-layout";

import { ReservationDetailBackLink } from "./reservation-detail-back-link";

export interface VisitReviewPageProps {
  reservationId: string;
}

function ReviewSummary({ review }: { review: VisitReview }) {
  return (
    <section className="space-y-4 rounded-[20px] border border-grayscale-200 bg-white p-5 md:p-9">
      <h2 className="text-headline-1 font-semibold text-grayscale-900">작성한 방문 후기</h2>
      <dl className="space-y-2 text-body-2 text-grayscale-800">
        <div className="flex flex-wrap gap-x-3">
          <dt>집주인과의 소통</dt>
          <dd>{review.hostRating} / 5</dd>
        </div>
        <div className="flex flex-wrap gap-x-3">
          <dt>매물과 설명의 일치</dt>
          <dd>{review.roomMatchRating} / 5</dd>
        </div>
      </dl>
      <p className="break-words whitespace-pre-wrap text-grayscale-900">{review.content}</p>
      <time className="text-label-1 text-grayscale-600" dateTime={review.createdAt}>
        {formatReservationDateTime(review.createdAt)}
      </time>
    </section>
  );
}

function SubmittedReview({
  account,
  reservationId,
  visitId,
}: {
  account: string;
  reservationId: string;
  visitId: string;
}) {
  const query = useMyVisitReview(account, reservationId, visitId);
  if (query.isPending)
    return (
      <p role="status" className="rounded-[20px] bg-white p-7">
        방문 후기를 불러오고 있어요.
      </p>
    );
  if (!query.data || query.error)
    return (
      <ReservationProblem
        error={query.error}
        returnTo={ROUTES.reservationReview(reservationId)}
        onRetry={() => void query.refetch()}
      />
    );
  return <ReviewSummary review={query.data} />;
}

function VisitReviewContent({
  reservationId,
  account,
}: VisitReviewPageProps & { account: string }) {
  const query = useVisitReservation("student", account, reservationId);
  const [saved, setSaved] = useState<VisitReview | null>(null);
  if (query.isPending)
    return (
      <p role="status" className="rounded-[20px] bg-white p-7">
        예약을 불러오고 있어요.
      </p>
    );
  if (!query.data || query.error)
    return (
      <ReservationProblem
        error={query.error}
        returnTo={ROUTES.reservationReview(reservationId)}
        onRetry={() => void query.refetch()}
      />
    );

  const { room, participant, review, actions } = query.data.reservation;
  const { visitId } = review;
  const mayWrite = canUseVisitAction(actions.writeReview, query.serverTime);
  return (
    <>
      <ReservationRoomSummary
        thumbnail={<GuestVisitCover room={room} />}
        room={room}
        hostName={participant.name}
      />
      {visitId && saved?.visitId === visitId ? (
        <ReviewSummary review={saved} />
      ) : visitId && review.submitted ? (
        <SubmittedReview account={account} reservationId={reservationId} visitId={visitId} />
      ) : visitId && mayWrite ? (
        <VisitReviewForm
          key={visitId}
          hostName={participant.name}
          account={account}
          reservationId={reservationId}
          visitId={visitId}
          onSaved={setSaved}
          refresh={query.refetch}
        />
      ) : (
        <p role="status" className="rounded-[20px] bg-white p-7 text-grayscale-700">
          후기를 작성할 수 있는 방문이 없어요.
        </p>
      )}
    </>
  );
}

export function VisitReviewPage({ reservationId }: VisitReviewPageProps) {
  return (
    <SiteLayout showFooter={false}>
      <div className="mx-auto flex w-[calc(100%-2rem)] max-w-[1180px] flex-col gap-7 pt-10 pb-16 md:w-[calc(100%-3rem)] md:gap-8 md:pt-[120px] md:pb-[100px]">
        <ReservationDetailBackLink
          href={ROUTES.reservationDetail(reservationId)}
          label="방문 후기 작성"
          ariaLabel="예약 상세로 돌아가기"
        />
        <ReservationAccess viewer="student" returnTo={ROUTES.reservationReview(reservationId)}>
          {(account) => (
            <VisitReviewContent key={account} account={account} reservationId={reservationId} />
          )}
        </ReservationAccess>
      </div>
    </SiteLayout>
  );
}
