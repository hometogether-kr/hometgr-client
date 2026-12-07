import Link from "next/link";

import {
  type ReservationViewer,
  type VisitReservationTab,
  visitStatusLabels,
} from "@/domains/reservation";
import { cn } from "@/shared/lib/cn";

import { getReservationListHref } from "../lib/get-reservation-list-href";

interface ReservationTabGroup {
  label: string;
  statuses: readonly VisitReservationTab[];
}

const tabs: Record<ReservationViewer, ReservationTabGroup[]> = {
  student: [
    { label: "전체", statuses: ["all"] },
    { label: "승인 대기", statuses: ["pending"] },
    { label: "예약 확정", statuses: ["confirmed"] },
    { label: "방문 완료", statuses: ["completed"] },
    { label: "거절/취소", statuses: ["rejected", "cancelled", "expired"] },
  ],
  host: [
    { label: "전체", statuses: ["all"] },
    { label: "대기 중", statuses: ["pending"] },
    { label: "예약 확정", statuses: ["confirmed"] },
    { label: "지난 예약", statuses: ["completed", "cancelled", "rejected", "expired"] },
  ],
};

export function ReservationTabs({
  viewer,
  activeTab,
  total,
}: {
  viewer: ReservationViewer;
  activeTab: VisitReservationTab;
  total?: number;
}) {
  const groups = tabs[viewer];
  const activeGroup = groups.find(({ statuses }) => statuses.includes(activeTab));

  return (
    <div className="space-y-4">
      <nav aria-label="예약 상태" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div className="flex min-w-max gap-6 border-b border-grayscale-300/70 md:gap-8">
          {groups.map(({ label, statuses }) => {
            const active = statuses.includes(activeTab);
            const selectedGroupTotal =
              active && statuses.length === 1 && activeTab !== "all" ? total : undefined;
            return (
              <Link
                key={label}
                href={getReservationListHref(viewer, active ? activeTab : statuses[0])}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-9 items-center border-b-2 border-transparent text-label-1 font-medium whitespace-nowrap text-grayscale-600 hover:text-grayscale-900 md:text-body-2",
                  active && "border-grayscale-900 font-semibold text-grayscale-900",
                )}
              >
                {label}
                {selectedGroupTotal === undefined ? "" : ` (${selectedGroupTotal})`}
              </Link>
            );
          })}
        </div>
      </nav>
      {activeGroup && activeGroup.statuses.length > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label={activeGroup.label + " 세부 상태"}>
          {activeGroup.statuses.map((status) =>
            status === "all" ? null : (
              <Link
                key={status}
                href={getReservationListHref(viewer, status)}
                aria-current={status === activeTab ? "page" : undefined}
                className={cn(
                  "rounded-full border border-grayscale-300 px-4 py-1.5 text-label-1 text-grayscale-600 hover:border-primary-500",
                  status === activeTab &&
                    "border-primary-500 bg-primary-100 font-semibold text-primary-600",
                )}
              >
                {visitStatusLabels[status]}
                {status === activeTab && total !== undefined ? ` (${total})` : ""}
              </Link>
            ),
          )}
        </nav>
      )}
    </div>
  );
}
