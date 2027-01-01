"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { RoomDetail } from "@/domains/listing";
import { useSession } from "@/domains/user";
import { useKakaoAutoLogin } from "@/features/kakao-sync";
import { LoginPromptModal } from "@/features/prompt-login";
import { VisitRequestEntry } from "@/features/request-visit";
import { ROUTES } from "@/shared/config";
import { BackLink } from "@/shared/ui/back-link";
import { SiteLayout } from "@/widgets/site-layout";

import { ContractCardMember } from "./ui/contract-card-member";
import { DescriptionCard } from "./ui/description-card";
import { ListingHeader } from "./ui/listing-header";
import { LocationCardMember } from "./ui/location-card-member";
import { OptionsCard } from "./ui/options-card";
import { PhotoGalleryMember } from "./ui/photo-gallery-member";
import { PriceSidebarGuest } from "./ui/price-sidebar-guest";
import { PriceSidebarMember } from "./ui/price-sidebar-member";

export interface ListingDetailPageProps {
  room: RoomDetail;
  returnHref: string;
}

/** 공개 범위는 응답으로, 예약 및 계약 권한은 세션과 자격 조회로 결정한다. */
export function ListingDetailPage({ room, returnHref }: ListingDetailPageProps) {
  const { isAuthenticated, isLoading } = useSession();
  const hasFullDetail = room.viewerAccess === "full";
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const router = useRouter();
  const autoLogin = useKakaoAutoLogin();
  function requireLogin(action: "contract" | "visit") {
    if (!autoLogin.enabled) return setLoginModalOpen(true);
    // 신청 화면에서 자격을 다시 확인한다. 로그인만으로 신청서를 제출하지 않는다.
    router.push(
      action === "visit"
        ? ROUTES.newRoomReservation(room.id)
        : ROUTES.contracts.application(room.id),
    );
  }

  return (
    <SiteLayout background="white">
      <div className="mx-auto flex w-full max-w-[1920px] flex-col gap-10 px-4 py-8 md:gap-12 md:px-10 xl:px-[8%] 2xl:px-[200px] 2xl:py-[100px]">
        <nav aria-label="목록 복귀">
          <BackLink href={returnHref} scroll={false}>
            검색 결과로 돌아가기
          </BackLink>
        </nav>
        <PhotoGalleryMember key={room.id} photos={room.photos} />

        <ListingHeader room={room} />

        <div className="flex w-full flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
          <div className="flex w-full min-w-0 flex-col gap-7 lg:flex-1">
            {hasFullDetail ? (
              <>
                <ContractCardMember room={room} />
                <DescriptionCard
                  description={room.description}
                  currentResidentsDescription={room.currentResidentsDescription}
                  precautions={room.precautions}
                  moveInLabel={room.moveInLabel}
                  parkingLabel={room.parkingLabel}
                  petPolicyLabel={room.petPolicyLabel}
                />
                <OptionsCard amenities={room.amenities} />
                <LocationCardMember
                  buildingAddress={room.buildingAddress}
                  coordinates={room.coordinates}
                />
              </>
            ) : (
              <p role="status" className="rounded-xl bg-grayscale-50 p-6 text-grayscale-700">
                현재 공개된 정보만 표시하고 있어요. 상세 정보가 보이지 않으면 페이지를 새로고침해
                주세요.
              </p>
            )}
          </div>

          {isAuthenticated ? (
            <PriceSidebarMember
              roomId={room.id}
              price={room.price}
              visitAction={<VisitRequestEntry roomId={room.id} />}
            />
          ) : (
            <PriceSidebarGuest price={room.price} onLogin={isLoading ? undefined : requireLogin} />
          )}
        </div>
      </div>

      <LoginPromptModal open={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </SiteLayout>
  );
}
