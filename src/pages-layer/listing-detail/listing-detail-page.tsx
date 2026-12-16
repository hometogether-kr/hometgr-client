"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  GUEST_LOCATION_DISCLOSURE,
  MEMBER_LOCATION_DISCLOSURE,
  type RoomDetail,
} from "@/domains/listing";
import { orderDetailPhotos } from "@/domains/room";
import { useSession } from "@/domains/user";
import { useRooms } from "@/features/discover-rooms";
import { LoginPromptModal } from "@/features/prompt-login";
import { VisitRequestEntry } from "@/features/request-visit";
import { ROUTES } from "@/shared/config";
import { useGuestDesktop } from "@/shared/lib/use-guest-desktop";
import { BackLink } from "@/shared/ui/back-link";
import { SiteLayout } from "@/widgets/site-layout";

import { ContractCardGuest } from "./ui/contract-card-guest";
import { ContractCardMember } from "./ui/contract-card-member";
import { DescriptionCard } from "./ui/description-card";
import { GuestGuide, VisitInquiry } from "./ui/guest-guide";
import { HostCard } from "./ui/host-card";
import { ListingHeader } from "./ui/listing-header";
import { LocationCardGuest } from "./ui/location-card-guest";
import { LocationCardMember } from "./ui/location-card-member";
import { OptionsCard } from "./ui/options-card";
import { PhotoGalleryGuest } from "./ui/photo-gallery-guest";
import { PhotoGalleryMember } from "./ui/photo-gallery-member";
import { PriceSidebarGuest } from "./ui/price-sidebar-guest";
import { PriceSidebarMember } from "./ui/price-sidebar-member";

export interface ListingDetailPageProps {
  room: RoomDetail;
  returnHref: string;
}

/**
 * 매물 상세 (Figma: 3.1 매물 상세 - 비회원 · 3.2 매물 상세 - 회원,
 * node 1067:44532 · 1222:45286)
 *
 * 비회원/회원에 따라 계약 조건·위치·사진 갤러리가 다르게 렌더링됩니다. 비회원이
 * 잠긴 정보를 열람하려 하면 로그인 모달을 띄웁니다.
 */
export function ListingDetailPage({ room, returnHref }: ListingDetailPageProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useSession();
  const canViewMemberDetail = isAuthenticated && room.viewerAccess === "member";
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const desktop = useGuestDesktop();
  const { data } = useRooms({});
  const publicRoom = data?.find((v) => v.id === room.id);
  const occupied =
    publicRoom?.availability === "occupied" || room.moveInLabel.includes("입주 완료");
  const inquiry = (
    <VisitInquiry room={room} publicRoom={publicRoom} returnHref={returnHref} occupied={occupied} />
  );
  const requireLogin = () => setLoginModalOpen(true);

  // 세션 확인으로 토큰을 갱신한 뒤에는 회원용 매물 상세도 다시 조회합니다.
  useEffect(() => {
    if (!isLoading && isAuthenticated && room.viewerAccess === "guest") router.refresh();
  }, [isLoading, isAuthenticated, room.viewerAccess, room.id, router]);

  return (
    <SiteLayout background="white">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-7 px-5 py-8 md:gap-9 md:px-10 md:py-12">
        <nav aria-label="목록 복귀">
          <BackLink href={returnHref} scroll={false}>
            검색 결과로 돌아가기
          </BackLink>
        </nav>
        <ListingHeader
          room={{
            ...room,
            addressDisclosureNote: canViewMemberDetail
              ? MEMBER_LOCATION_DISCLOSURE
              : GUEST_LOCATION_DISCLOSURE,
          }}
        />

        {canViewMemberDetail ? (
          <PhotoGalleryMember
            photos={desktop ? orderDetailPhotos(room.id, room.photos) : room.photos}
          />
        ) : (
          <PhotoGalleryGuest
            photos={room.photos}
            photoCount={room.photoCount}
            onRequireLogin={requireLogin}
          />
        )}

        <div className="flex w-full flex-col gap-8 lg:flex-row lg:items-start lg:gap-12">
          <div className="flex w-full min-w-0 flex-col gap-7 md:flex-1">
            <GuestGuide room={room} member={canViewMemberDetail} publicRoom={publicRoom} />
            {canViewMemberDetail ? (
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
                <LocationCardMember buildingAddress={room.buildingAddress} />
              </>
            ) : (
              <>
                <ContractCardGuest price={room.price} onRequireLogin={requireLogin} />
                <LocationCardGuest onRequireLogin={requireLogin} />
              </>
            )}
            <HostCard
              roomId={room.id}
              host={room.host}
              href={`${ROUTES.roomHost(room.id)}?${new URLSearchParams({ returnTo: returnHref })}`}
            />
          </div>

          <div className="w-full lg:sticky lg:top-20 lg:w-[380px] lg:shrink-0">
            {isAuthenticated ? (
              <PriceSidebarMember
                roomId={room.id}
                price={room.price}
                inquiry={inquiry}
                visitAction={
                  occupied ? (
                    <p>현재 방문 신청이 불가능해요.</p>
                  ) : (
                    <VisitRequestEntry roomId={room.id} returnHref={returnHref} />
                  )
                }
              />
            ) : (
              <PriceSidebarGuest
                price={room.price}
                onLogin={occupied ? undefined : requireLogin}
                inquiry={inquiry}
              />
            )}
          </div>
        </div>
      </div>

      <LoginPromptModal open={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </SiteLayout>
  );
}
