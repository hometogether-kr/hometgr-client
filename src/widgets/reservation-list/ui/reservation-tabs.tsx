import Link from "next/link";

import {
  type ReservationViewer,
  type VisitReservationTab,
  visitStatuses,
  visitStatusLabels,
} from "@/domains/reservation";
import { cn } from "@/shared/lib/cn";

import { getReservationListHref } from "../lib/get-reservation-list-href";

const tabs = ["all", ...visitStatuses] as const;

export function ReservationTabs({
  viewer,
  activeTab,
}: {
  viewer: ReservationViewer;
  activeTab: VisitReservationTab;
}) {
  return (
    <nav aria-label="예약 상태" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <div className="flex min-w-max gap-2 border-b border-grayscale-200">
        {tabs.map((tab) => (
          <Link
            key={tab}
            href={getReservationListHref(viewer, tab)}
            aria-current={activeTab === tab ? "page" : undefined}
            className={cn(
              "flex h-12 items-center border-b-2 border-transparent px-3 text-body-2 font-semibold whitespace-nowrap text-grayscale-600 hover:text-grayscale-900",
              activeTab === tab && "border-primary-500 text-primary-600",
            )}
          >
            {tab === "all" ? "전체" : visitStatusLabels[tab]}
          </Link>
        ))}
      </div>
    </nav>
  );
}
