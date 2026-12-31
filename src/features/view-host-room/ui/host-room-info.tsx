"use client";

import { type ReactNode, useState } from "react";

import { formatPriceKrw } from "@/domains/listing";
import {
  type HostRoomLocation,
  type HostRoomSummary,
  useHostRoomPreview,
} from "@/domains/listing-draft";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Icon } from "@/shared/ui/icons";
import { Modal } from "@/shared/ui/modal";

function roomUnit(location: HostRoomLocation) {
  const dong = location.buildingDong?.trim();
  const unit = location.unitNumber?.trim();
  return [
    dong && /^\d+$/.test(dong) ? `${dong}동` : dong,
    unit && /^[a-zA-Z]?\d+$/.test(unit) ? `${unit}호` : unit,
  ]
    .filter(Boolean)
    .join(" ");
}

function buildingAddress(location: HostRoomLocation) {
  return (
    location.addressRoad?.trim() ||
    location.addressJibun?.trim() ||
    location.approximateLocation?.trim() ||
    location.addressRegion?.trim()
  );
}

export function hostRoomIdentifier(location: HostRoomLocation | undefined) {
  if (!location) return undefined;
  return roomUnit(location) || location.addressDetail?.trim() || buildingAddress(location);
}

export function HostRoomAddress({ location }: { location: HostRoomLocation }) {
  const address = buildingAddress(location);
  const unit = roomUnit(location);
  const extra = location.addressDetail?.trim();
  const detail = [unit, extra !== unit && extra].filter(Boolean).join(" ");
  if (!address && !detail) return null;
  return (
    <span className="block [overflow-wrap:anywhere]">
      {address}
      {address && detail && " "}
      {detail && (
        <span className="inline-block max-w-full font-semibold text-grayscale-800">{detail}</span>
      )}
    </span>
  );
}

interface RoomInfoProps {
  account: string;
  roomId: string;
  name: string;
  context: "visit" | "contract";
}

interface HostRoomInfoProps extends RoomInfoProps {
  summary?: HostRoomSummary;
  children?: ReactNode;
  className?: string;
}

export function HostRoomInfo({ summary, children, className, ...room }: HostRoomInfoProps) {
  const [open, setOpen] = useState(false);
  const name = room.context === "visit" ? summary?.title?.trim() || room.name : room.name;
  const identifier = hostRoomIdentifier(summary);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cn(
          "relative max-w-full min-w-0 rounded text-left [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500",
          !children &&
            "inline-flex items-center gap-1 align-bottom text-label-1 text-grayscale-700 underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-1.5 hover:underline",
          className,
        )}
      >
        {children ?? (
          <>
            <span className="line-clamp-2 min-w-0">{name}</span>
            {identifier && identifier !== name && (
              <>
                <span aria-hidden="true">·</span>
                <span className="line-clamp-2 max-w-[65%] shrink-0 font-semibold break-keep text-grayscale-800">
                  {identifier}
                </span>
              </>
            )}
            <Icon
              name="chevron_right"
              size={16}
              className="w-4 shrink-0 overflow-hidden text-grayscale-400"
            />
          </>
        )}
        <span className="sr-only"> 매물 정보 보기</span>
      </button>
      {open && (
        <Modal open title="매물 정보" onClose={() => setOpen(false)}>
          <RoomInfoContent {...room} name={name} />
        </Modal>
      )}
    </>
  );
}

function RoomInfoContent({ account, roomId, name, context }: RoomInfoProps) {
  const query = useHostRoomPreview(account, roomId);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  if (query.isPending) {
    return (
      <p role="status" className="text-body-2 text-grayscale-600">
        매물 정보를 불러오고 있어요.
      </p>
    );
  }
  if (query.isError) {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-body-2 text-grayscale-700">
          매물 정보를 불러오지 못했어요.
        </p>
        <BtnCta
          size="xs"
          variant="stroke"
          loading={query.isFetching}
          onClick={() => void query.refetch()}
        >
          다시 시도
        </BtnCta>
      </div>
    );
  }
  const { imageUrl, location, space, description, pricing } = query.data;
  const prices = [
    pricing.depositKrw !== null && `보증금 ${formatPriceKrw(pricing.depositKrw)}`,
    pricing.monthlyRentKrw !== null && `월세 ${formatPriceKrw(pricing.monthlyRentKrw)}`,
    pricing.maintenanceFeeKrw !== null && `관리비 ${formatPriceKrw(pricing.maintenanceFeeKrw)}`,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="space-y-4 [overflow-wrap:anywhere] text-grayscale-900">
      {imageUrl && imageUrl !== failedPhoto && (
        // eslint-disable-next-line @next/next/no-img-element -- 집주인에게 발급한 매물 사진 URL을 직접 사용합니다.
        <img
          src={imageUrl}
          alt={`${name} 매물 사진`}
          referrerPolicy="no-referrer"
          onError={() => setFailedPhoto(imageUrl)}
          className="h-[min(34dvh,260px)] w-full rounded-xl bg-grayscale-50 object-contain"
        />
      )}
      <div className="space-y-1">
        <h3 className="text-headline-1 font-semibold">{name}</h3>
        <HostRoomAddress location={location} />
      </div>
      {(space || description || (context === "visit" && prices)) && (
        <div className="space-y-2 border-t border-grayscale-200 pt-4 text-body-2 text-grayscale-700">
          {(space || description) && (
            <p className="whitespace-pre-wrap">
              {[space, description].filter(Boolean).join(" · ")}
            </p>
          )}
          {context === "visit" && prices && <p>{prices}</p>}
        </div>
      )}
    </div>
  );
}
