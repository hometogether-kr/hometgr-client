import Link from "next/link";

import type { VisitRequestContext } from "@/domains/reservation";
import { ROUTES } from "@/shared/config";

export function VisitRequestUnavailable({ context }: { context: VisitRequestContext }) {
  const returnQuery = new URLSearchParams({ returnTo: ROUTES.newRoomReservation(context.room.id) });
  switch (context.blockedReason) {
    case "LOGIN_REQUIRED":
      return (
        <VisitRequestNotice
          message="방문 예약을 신청하려면 로그인해 주세요."
          href={`${ROUTES.auth.login}?${returnQuery}`}
          label="로그인"
        />
      );
    case "ONBOARDING_REQUIRED":
      return (
        <VisitRequestNotice
          message="방문 예약을 신청하려면 가입을 완료해 주세요."
          href={`${ROUTES.auth.terms}?${returnQuery}`}
          label="가입 계속하기"
        />
      );
    case "DUPLICATE_ACTIVE_RESERVATION":
      return (
        <VisitRequestNotice
          message="이 매물에 진행 중인 방문 예약이 있어요."
          href={
            context.blockingReservationId
              ? ROUTES.reservationDetail(context.blockingReservationId)
              : ROUTES.reservations
          }
          label="예약 내역 보기"
        />
      );
    case "ROLE_NOT_ALLOWED":
      return (
        <VisitRequestNotice
          message="입주자 모드에서 방문 예약을 신청할 수 있어요."
          href={ROUTES.myPage}
          label="내 계정으로 이동"
        />
      );
    default:
      return <VisitRequestNotice message="현재 이 매물은 방문 예약을 신청할 수 없어요." />;
  }
}

function VisitRequestNotice({
  message,
  href,
  label,
}: {
  message: string;
  href?: string;
  label?: string;
}) {
  return (
    <section className="space-y-4 rounded-[20px] bg-white p-5 md:p-10">
      <p role="status" className="text-body-1 text-grayscale-700">
        {message}
      </p>
      {href && (
        <Link href={href} className="text-label-1 font-semibold text-primary-600 underline">
          {label}
        </Link>
      )}
    </section>
  );
}
