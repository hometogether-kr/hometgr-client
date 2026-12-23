import Link from "next/link";

import type { ReservationViewer, VisitReservationTab } from "@/domains/reservation";
import { cn } from "@/shared/lib/cn";
import { Icon } from "@/shared/ui/icons";

import { getReservationListHref } from "../lib/get-reservation-list-href";

export interface ReservationPaginationProps {
  viewer: ReservationViewer;
  activeTab: VisitReservationTab;
  currentPage: number;
  totalPages: number;
}

interface PaginationArrowProps {
  direction: "previous" | "next";
  disabled: boolean;
  href: string;
}

function PaginationArrow({ direction, disabled, href }: PaginationArrowProps) {
  const label = direction === "previous" ? "이전 페이지" : "다음 페이지";
  const iconName = direction === "previous" ? "chevron_left" : "chevron_right";

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        aria-label={label}
        className="flex size-10 items-center justify-center rounded-lg text-grayscale-300"
      >
        <Icon name={iconName} size={22} />
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      className="flex size-10 items-center justify-center rounded-lg text-grayscale-600 transition-colors outline-none hover:bg-grayscale-70 focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
    >
      <Icon name={iconName} size={22} />
    </Link>
  );
}

export function ReservationPagination({
  viewer,
  activeTab,
  currentPage,
  totalPages,
}: ReservationPaginationProps) {
  if (totalPages <= 1) return null;
  const first = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const count = Math.min(5, totalPages);

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="예약 목록 페이지">
      <PaginationArrow
        direction="previous"
        disabled={currentPage === 1}
        href={getReservationListHref(viewer, activeTab, currentPage - 1)}
      />
      {Array.from({ length: count }, (_, index) => first + index).map((page) => {
        const active = page === currentPage;

        return (
          <Link
            key={page}
            href={getReservationListHref(viewer, activeTab, page)}
            aria-label={`${page}페이지`}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex size-10 items-center justify-center rounded-lg text-label-1 font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2",
              active ? "bg-primary-500 text-white" : "text-grayscale-600 hover:bg-grayscale-70",
            )}
          >
            {page}
          </Link>
        );
      })}
      <PaginationArrow
        direction="next"
        disabled={currentPage === totalPages}
        href={getReservationListHref(viewer, activeTab, currentPage + 1)}
      />
    </nav>
  );
}
