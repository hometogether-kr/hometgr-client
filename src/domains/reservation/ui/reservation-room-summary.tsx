import Link from "next/link";

import { ROUTES } from "@/shared/config";

import type { VisitRoom } from "../model/visit-reservation";
import { ReservationThumbnail } from "./reservation-thumbnail";

export function ReservationRoomSummary({ room }: { room: VisitRoom }) {
  return (
    <section className="flex flex-col gap-5 rounded-[20px] border border-grayscale-200 bg-white p-5 sm:flex-row sm:items-center md:p-7">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl sm:w-[180px]">
        <ReservationThumbnail key={room.thumbnailUrl} src={room.thumbnailUrl} alt={room.title} />
      </div>
      <div className="min-w-0 space-y-1">
        <h2 className="text-headline-1 font-semibold text-grayscale-900">{room.title}</h2>
        {room.subtitle && <p className="text-body-2 text-grayscale-700">{room.subtitle}</p>}
        {room.region && <p className="text-label-1 text-grayscale-600">{room.region}</p>}
        {room.availableForRequest && (
          <Link
            href={ROUTES.roomDetail(room.id)}
            className="inline-block pt-2 font-semibold text-primary-600 underline underline-offset-4"
          >
            매물 상세 보기
          </Link>
        )}
      </div>
    </section>
  );
}
