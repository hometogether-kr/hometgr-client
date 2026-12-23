import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

export function ReservationJourneyHeading({
  illustration,
  title,
  children,
}: {
  illustration: "calendar" | "success";
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <header className="flex flex-col items-center gap-4 text-center md:gap-5">
      <div
        className={cn(
          "flex size-[72px] items-center justify-center md:size-20",
          illustration === "calendar" && "mb-2 md:mb-3 md:size-[90px]",
        )}
      >
        {illustration === "calendar" ? (
          <span className="flex size-full items-center justify-center rounded-full bg-primary-100">
            <Image
              src="/figma/host-visit-calendar.svg"
              alt=""
              width={40}
              height={49}
              loading="eager"
              className="h-[39px] w-auto md:h-[49px]"
            />
          </span>
        ) : (
          <Image
            src="/figma/host-reservation-success.svg"
            alt=""
            width={80}
            height={80}
            loading="eager"
            className="h-auto w-full max-w-[80px]"
          />
        )}
      </div>
      <h1 className="text-heading-1 font-semibold text-balance text-grayscale-900 md:text-title-1">
        {title}
      </h1>
      <p className="text-body-2 text-grayscale-700">{children}</p>
    </header>
  );
}
