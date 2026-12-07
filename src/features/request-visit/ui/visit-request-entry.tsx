"use client";

import Link from "next/link";

import { useVisitContext } from "@/domains/reservation";
import { useSession } from "@/domains/user";
import { ROUTES } from "@/shared/config";

export function VisitRequestEntry({ roomId }: { roomId: string }) {
  const { session, isLoading } = useSession();
  const user = session.user;
  const context = useVisitContext(
    roomId,
    user ? `${user.id}:${user.role}` : "anonymous",
    !isLoading && user !== null,
  );
  if (!user || isLoading || context.isPending || context.isError) return null;

  const className =
    "rounded-xl bg-primary-100 px-6 py-3.5 text-center text-body-1 font-semibold text-primary-600 hover:bg-primary-200 focus-visible:outline-2 focus-visible:outline-primary-500";
  if (context.data?.canRequestVisit) {
    return (
      <Link href={ROUTES.newRoomReservation(roomId)} className={className}>
        방문 예약 신청
      </Link>
    );
  }
  const blockingId = context.data?.blockingReservationId;
  if (context.data?.blockedReason === "DUPLICATE_ACTIVE_RESERVATION" && blockingId) {
    return (
      <Link href={ROUTES.reservationDetail(blockingId)} className={className}>
        예약 내역 보기
      </Link>
    );
  }
  return null;
}
