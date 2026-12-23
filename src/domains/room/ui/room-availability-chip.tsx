import { z } from "zod";

import { cn } from "@/shared/lib/cn";

import type { Room } from "../model/room";

type MoveIn = Pick<Room, "availability" | "availableFrom">;

const seoulDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const calendarDate = z.iso.date();
const timestamp = z.iso.datetime({ offset: true });

export function getMoveInBadge(
  { availability, availableFrom }: MoveIn,
  variant: "default" | "card" = "default",
) {
  const neutral = "bg-grayscale-100 text-grayscale-700";
  if (availability === "occupied") return { label: "현재 입주 불가", color: neutral };
  let date = availableFrom;
  if (date && timestamp.safeParse(date).success) date = seoulDay.format(new Date(date));
  const today = seoulDay.format(new Date());
  if (
    availability === "immediate" &&
    (date === null || (calendarDate.safeParse(date).success && date <= today))
  ) {
    return { label: "즉시 입주 가능", color: "bg-primary-500 text-white", immediate: true };
  }
  if (
    availability === "scheduled" &&
    date &&
    calendarDate.safeParse(date).success &&
    date > today
  ) {
    if (variant === "card") {
      return {
        label: `${date.slice(2, 4)}년 ${Number(date.slice(5, 7))}월 입주 가능`,
        color: "bg-[#fafcff] text-[#1c222b] font-extrabold",
        scheduled: true,
      };
    }
    return {
      label: date.slice(2, 4) + "년 " + date.slice(5, 7) + "월부터 입주 가능",
      color: "bg-orange-100 text-orange-900",
    };
  }
  return { label: "입주 가능일 확인 필요", color: neutral };
}

export function RoomAvailabilityChip({ room, className }: { room: MoveIn; className?: string }) {
  const { label, color } = getMoveInBadge(room);
  return (
    <span
      className={cn(
        "inline-flex rounded-lg px-2 py-1 text-xs font-semibold sm:px-3 sm:py-1.5 sm:text-label-1",
        color,
        className,
      )}
    >
      {label}
    </span>
  );
}
