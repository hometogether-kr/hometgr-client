import Link from "next/link";
import type { ReactNode } from "react";

import { ROUTES } from "@/shared/config";

import type { VisitRoom } from "../model/visit-reservation";
import { ReservationPropertyPreview } from "./reservation-property-preview";

export function ReservationRoomSummary({
  room,
  hostName,
  thumbnail,
}: {
  room: VisitRoom;
  hostName?: string;
  thumbnail?: ReactNode;
}) {
  return (
    <section className="space-y-6 rounded-[20px] border border-grayscale-300/70 p-5 md:px-9 md:py-8">
      <h2 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3">
        매물 정보
      </h2>
      <ReservationPropertyPreview
        room={room}
        thumbnail={thumbnail}
        eyebrow={room.subtitle || room.region}
        caption={hostName ? `호스트 ${hostName}` : undefined}
      >
        {room.availableForRequest && (
          <Link
            href={ROUTES.roomDetail(room.id)}
            className="inline-flex h-[46px] shrink-0 items-center justify-center rounded-xl bg-primary-100 px-6 text-label-1 font-semibold text-primary-600 hover:opacity-80"
          >
            매물 정보 보기
          </Link>
        )}
      </ReservationPropertyPreview>
    </section>
  );
}
