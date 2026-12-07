import Image from "next/image";

import { cn } from "@/shared/lib/cn";

export function ReservationParticipantAvatar({ className }: { className?: string }) {
  return (
    <Image
      alt=""
      src="/figma/host-student-avatar.svg"
      width={100}
      height={100}
      loading="eager"
      className={cn("size-12 shrink-0 rounded-full bg-grayscale-100", className)}
    />
  );
}
