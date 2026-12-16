"use client";

import Link from "next/link";

import { useVisitContext } from "@/domains/reservation";
import { useSession } from "@/domains/user";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";

export function VisitRequestEntry({ roomId, returnHref }: { roomId: string; returnHref?: string }) {
  const { account, isLoading, onboardingRequired } = useSession();
  const student = account?.role === "student" && !onboardingRequired;
  const context = useVisitContext(
    roomId,
    account ? `${account.id}:${account.role}` : "anonymous",
    !!student && !isLoading,
  );
  const data = student && !isLoading && !context.isError ? context.data : undefined;
  if (data?.canRequestVisit) {
    return (
      <Link
        href={
          ROUTES.newRoomReservation(roomId) +
          (returnHref ? "?" + new URLSearchParams({ returnTo: returnHref }).toString() : "")
        }
        className="rounded-xl bg-primary-100 px-6 py-3.5 text-center text-body-1 font-semibold text-primary-600 hover:bg-primary-200 focus-visible:outline-2 focus-visible:outline-primary-500"
      >
        방문 예약 신청
      </Link>
    );
  }

  const duplicate = data?.blockedReason === "DUPLICATE_ACTIVE_RESERVATION";
  return (
    <>
      <BtnCta size="l" variant="sub" disabled loading={isLoading || (student && context.isLoading)}>
        방문 예약 신청
      </BtnCta>
      {duplicate ? (
        <Link
          href={
            data.blockingReservationId
              ? ROUTES.reservationDetail(data.blockingReservationId)
              : ROUTES.reservations
          }
          className="text-center font-semibold text-primary-600 underline"
        >
          예약 내역 보기
        </Link>
      ) : context.isError && student ? (
        <button
          type="button"
          className="text-center text-body-2 text-primary-600 underline"
          onClick={() => void context.refetch()}
        >
          방문 예약 가능 여부 다시 확인
        </button>
      ) : data?.blockedReason ? (
        <p className="text-center text-body-2 text-grayscale-600">
          현재 이 매물에 방문 예약을 신청할 수 없어요.
        </p>
      ) : null}
    </>
  );
}
