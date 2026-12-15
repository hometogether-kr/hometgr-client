"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { useContractApplication } from "@/domains/contract";
import { formatMonthlyRent, formatPriceKrw, type RoomPrice } from "@/domains/listing";
import { useSession } from "@/domains/user";
import { useSwitchMemberRole } from "@/features/switch-account-mode";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { useToast } from "@/shared/ui/toast";

import { KakaoInquiryLink } from "./kakao-inquiry-link";

export interface PriceSidebarMemberProps {
  roomId?: string;
  price: RoomPrice;
  visitAction?: ReactNode;
}

export function PriceSidebarMember({ roomId, price, visitAction }: PriceSidebarMemberProps) {
  const router = useRouter();
  const { account, isLoading, onboardingRequired } = useSession();
  const { switchMemberRole, isSwitchingRole } = useSwitchMemberRole();
  const { showToast } = useToast();
  const userId =
    roomId && !onboardingRequired && account?.role === "student" ? account.id : undefined;
  const canSwitchToGuest = !!roomId && !onboardingRequired && account?.role === "host";
  const application = useContractApplication(roomId ?? "", userId);
  const available = userId && !application.isError ? application.data : undefined;
  const existingContractId =
    available?.existingContractSource === "MANAGEMENT" ? available.existingContractId : null;
  const contractHref =
    roomId && available?.canRequest
      ? ROUTES.contracts.application(roomId)
      : existingContractId
        ? ROUTES.contracts.studentDetail(existingContractId)
        : null;
  const isContractLoading = !!userId && application.isLoading;
  const showContractInquiry = !!userId && !contractHref && !isContractLoading;
  const retryContract =
    application.isError && application.error instanceof ApiError && application.error.isRetryable;

  async function switchToGuest() {
    try {
      await switchMemberRole("guest");
      router.refresh();
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : "입주자 모드로 전환하지 못했어요.", {
        variant: "error",
      });
    }
  }

  return (
    <aside className="flex w-full flex-col gap-10 rounded-2xl border border-grayscale-200 bg-white p-7 md:w-[380px] md:shrink-0 md:p-9">
      <div className="flex flex-col gap-3">
        <p className="text-headline-1 font-medium text-grayscale-500">보증금 / 월세</p>
        <p className="text-title-2 font-semibold text-grayscale-800">
          {formatPriceKrw(price.depositKrw)} / {formatMonthlyRent(price.monthlyRentKrw)}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {showContractInquiry && (
          <p className="text-center text-body-2 font-medium text-grayscale-500">
            문의 사항은 카카오 채널로 문의해 주세요
          </p>
        )}
        <KakaoInquiryLink />
        <BtnCta
          size="l"
          className="w-full"
          loading={isContractLoading}
          disabled={!contractHref}
          title={showContractInquiry ? "계약은 카카오 채널로 문의해 주세요." : undefined}
          onClick={() => {
            if (contractHref) router.push(contractHref);
          }}
        >
          {existingContractId ? "진행 중인 계약 보기" : "바로 계약하기"}
        </BtnCta>
        {userId && retryContract && (
          <button
            type="button"
            className="text-center text-body-2 text-primary-600 underline"
            onClick={() => void application.refetch()}
          >
            계약 가능 여부 다시 확인
          </button>
        )}
        {visitAction ?? (
          <BtnCta size="l" variant="sub" disabled>
            방문 예약 신청
          </BtnCta>
        )}
        {canSwitchToGuest && (
          <BtnCta
            size="s"
            variant="stroke"
            loading={isSwitchingRole}
            onClick={() => void switchToGuest()}
          >
            입주자 모드로 전환
          </BtnCta>
        )}
        {roomId && onboardingRequired && (
          <Link
            href={`${ROUTES.auth.terms}?${new URLSearchParams({ returnTo: ROUTES.roomDetail(roomId) })}`}
            className="text-center font-semibold text-primary-600 underline"
          >
            가입 완료하고 신청하기
          </Link>
        )}
        {roomId && !account && !isLoading && (
          <p role="status" className="text-center text-body-2 text-grayscale-600">
            신청할 회원 정보를 확인하지 못했어요.
          </p>
        )}
      </div>
    </aside>
  );
}
