"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import type { ReservationViewer } from "@/domains/reservation";
import { useSession } from "@/domains/user";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";

const linkClass = "font-semibold text-primary-600 underline underline-offset-4";
const panelClass = "space-y-4 rounded-[20px] bg-white p-7 text-body-1 text-grayscale-800";

export function ReservationAccess({
  viewer,
  returnTo,
  children,
}: {
  viewer: ReservationViewer;
  returnTo: string;
  children: (account: string) => ReactNode;
}) {
  const { session, isLoading, onboardingRequired } = useSession();
  const user = session.user;
  const params = new URLSearchParams({ returnTo });
  if (isLoading)
    return (
      <p role="status" className={panelClass}>
        계정을 확인하는 중이에요.
      </p>
    );
  if (!user) return <ReservationLogin returnTo={returnTo} />;
  if (onboardingRequired) {
    return (
      <div className={panelClass}>
        <p>예약을 이용하려면 가입을 완료해 주세요.</p>
        <Link href={`${ROUTES.auth.terms}?${params}`} className={linkClass}>
          가입 계속하기
        </Link>
      </div>
    );
  }
  if (user.role !== viewer) {
    return (
      <div className={panelClass}>
        <p>{viewer === "student" ? "입주자" : "집주인"} 모드에서 이 예약을 확인할 수 있어요.</p>
        <Link href={ROUTES.myPage} className={linkClass}>
          내 계정으로 이동
        </Link>
      </div>
    );
  }
  return children(`${user.id}:${user.role}`);
}

export function ReservationLogin({ returnTo }: { returnTo: string }) {
  return (
    <div className={panelClass}>
      <p>예약을 확인하려면 로그인해 주세요.</p>
      <Link
        href={`${ROUTES.auth.login}?${new URLSearchParams({ returnTo })}`}
        className={linkClass}
      >
        로그인
      </Link>
    </div>
  );
}

export function ReservationProblem({
  error,
  returnTo,
  onRetry,
}: {
  error: unknown;
  returnTo: string;
  onRetry?: () => void;
}) {
  if (error instanceof ApiError && error.isUnauthorized) {
    return <ReservationLogin returnTo={returnTo} />;
  }
  const unavailable =
    error instanceof ApiError && (error.kind === "notFound" || error.kind === "forbidden");
  return (
    <div className={panelClass} role="alert">
      <p>
        {unavailable
          ? "예약이 없거나 현재 계정으로 확인할 수 없어요."
          : "예약 정보를 불러오지 못했어요."}
      </p>
      {onRetry && !unavailable && (
        <BtnCta variant="stroke" onClick={onRetry}>
          다시 불러오기
        </BtnCta>
      )}
    </div>
  );
}
