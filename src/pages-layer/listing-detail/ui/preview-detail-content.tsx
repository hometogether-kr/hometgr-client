"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";

import { GUEST_LOCATION_DISCLOSURE, MEMBER_LOCATION_DISCLOSURE } from "@/domains/listing";
import type { MockRoomSource, MockRoomSourceOptions } from "@/features/preview-rooms";
import { previewRoomQueryKeys } from "@/features/preview-rooms";

import { ContractCardGuest } from "./contract-card-guest";
import { ContractCardMember } from "./contract-card-member";
import { DescriptionCard } from "./description-card";
import { ListingHeader } from "./listing-header";
import { LocationCardGuest } from "./location-card-guest";
import { LocationCardMember } from "./location-card-member";
import { OptionsCard } from "./options-card";
import { PhotoGalleryGuest } from "./photo-gallery-guest";
import { PhotoGalleryMember } from "./photo-gallery-member";
import { PriceSidebarGuest } from "./price-sidebar-guest";
import { PriceSidebarMember } from "./price-sidebar-member";

interface PreviewDetailContentProps {
  id: string;
  viewer: "guest" | "member";
  source: MockRoomSource;
  previewOptions: MockRoomSourceOptions;
}

export function PreviewDetailContent({
  id,
  viewer,
  source,
  previewOptions,
}: PreviewDetailContentProps) {
  const [notice, setNotice] = useState("");
  const {
    data: { room, location },
  } = useSuspenseQuery({
    queryKey: previewRoomQueryKeys.detail(previewOptions, id, viewer),
    queryFn: () => source.getRoomDetail(id, viewer),
    retry: false,
  });
  const explainLoginPreview = () =>
    setNotice(
      "실제 로그인은 실행하지 않습니다. 위의 회원 미리보기에서 공개 정보 차이를 확인할 수 있어요.",
    );

  return (
    <>
      {viewer === "member" ? (
        <PhotoGalleryMember photos={room.photos} />
      ) : (
        <PhotoGalleryGuest
          photos={room.photos}
          photoCount={room.photoCount}
          onRequireLogin={explainLoginPreview}
        />
      )}
      <ListingHeader
        room={{
          ...room,
          addressDisclosureNote:
            viewer === "member" ? MEMBER_LOCATION_DISCLOSURE : GUEST_LOCATION_DISCLOSURE,
        }}
      />
      <p role="status" className="min-h-6 text-sm text-grayscale-600">
        {notice || "가상 매물입니다. 실제 예약·계약은 진행되지 않습니다."}
      </p>
      <div className="flex w-full flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
        <div className="flex min-w-0 flex-1 flex-col gap-7">
          {viewer === "member" ? (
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
            </>
          ) : (
            <ContractCardGuest price={room.price} onRequireLogin={explainLoginPreview} />
          )}
          {viewer === "member" ? (
            <LocationCardMember
              buildingAddress={room.buildingAddress}
              coordinates={location.access === "member" ? location : null}
            />
          ) : (
            <LocationCardGuest onRequireLogin={explainLoginPreview} />
          )}
        </div>
        {viewer === "member" ? (
          <PriceSidebarMember price={room.price} />
        ) : (
          <PriceSidebarGuest price={room.price} />
        )}
      </div>
    </>
  );
}
