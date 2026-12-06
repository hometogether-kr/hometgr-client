"use client";

import { useRouter } from "next/navigation";

import { useContractApplication } from "@/domains/contract";
import { formatMonthlyRent, formatPriceKrw, type RoomPrice } from "@/domains/listing";
import { useSession } from "@/domains/user";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";

import { KakaoInquiryLink } from "./kakao-inquiry-link";

export interface PriceSidebarMemberProps {
  roomId?: string;
  price: RoomPrice;
  canRequestVisit: boolean;
}

export function PriceSidebarMember({ roomId, price, canRequestVisit }: PriceSidebarMemberProps) {
  const router = useRouter();
  const { session } = useSession();
  const userId = roomId && session.user?.role === "student" ? session.user.id : undefined;
  const application = useContractApplication(roomId ?? "", userId);
  const available = application.isError ? undefined : application.data;
  const existingContractId =
    available?.existingContractSource === "MANAGEMENT" ? available.existingContractId : null;
  const contractHref =
    roomId && available?.canRequest
      ? ROUTES.contracts.application(roomId)
      : existingContractId
        ? ROUTES.contracts.studentDetail(existingContractId)
        : null;

  return (
    <aside className="flex w-full flex-col gap-10 rounded-2xl border border-grayscale-200 bg-white p-7 md:w-[380px] md:shrink-0 md:p-9">
      <div className="flex flex-col gap-3">
        <p className="text-headline-1 font-medium text-grayscale-500">보증금 / 월세</p>
        <p className="text-title-2 font-semibold text-grayscale-800">
          {formatPriceKrw(price.depositKrw)} / {formatMonthlyRent(price.monthlyRentKrw)}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <p className="text-center text-body-2 font-medium text-grayscale-500">
          {contractHref
            ? "방문은 카카오 채널로 문의해 주세요."
            : "방문 및 계약은 카카오 채널로 문의해 주세요."}
        </p>
        <KakaoInquiryLink />
        <BtnCta
          size="l"
          className="w-full"
          loading={!!userId && application.isLoading}
          disabled={!contractHref}
          title={contractHref ? undefined : "계약은 카카오 채널로 문의해 주세요."}
          onClick={() => {
            if (contractHref) router.push(contractHref);
          }}
        >
          {existingContractId ? "진행 중인 계약 보기" : "바로 계약하기"}
        </BtnCta>
        <BtnCta
          variant="sub"
          size="l"
          className="w-full"
          disabled
          title="현재 카카오 채널로 문의해 주세요."
        >
          {canRequestVisit ? "방문 예약 신청" : "예약 내역 보기"}
        </BtnCta>
      </div>
    </aside>
  );
}
