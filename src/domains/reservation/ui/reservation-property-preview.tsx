import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import type { VisitRoom } from "../model/visit-reservation";
import { ReservationThumbnail } from "./reservation-thumbnail";

export function ReservationPropertyPreview({
  room,
  eyebrow,
  thumbnail,
  caption,
  children,
  className,
  eager,
}: {
  room: VisitRoom;
  eyebrow?: ReactNode;
  thumbnail?: ReactNode;
  caption?: ReactNode;
  children?: ReactNode;
  className?: string;
  eager?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div
        className={cn(
          "relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl sm:h-[125px] sm:w-[180px]",
          className,
        )}
      >
        {thumbnail ?? (
          <ReservationThumbnail
            key={room.thumbnailUrl}
            src={room.thumbnailUrl}
            alt={room.title}
            eager={eager}
          />
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {eyebrow && (
          <p className="text-body-2 break-words text-grayscale-700 md:text-headline-2">{eyebrow}</p>
        )}
        <p className="text-headline-1 font-semibold break-words text-grayscale-900 md:text-title-3">
          {room.title}
        </p>
        {caption && (
          <p className="pt-1 text-body-2 break-words text-grayscale-600 md:pt-3">{caption}</p>
        )}
      </div>
      {children}
    </div>
  );
}
