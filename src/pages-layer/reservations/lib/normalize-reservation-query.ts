import {
  RESERVATION_PAGE_SIZE,
  type VisitReservationTab,
  visitStatuses,
} from "@/domains/reservation";

export function normalizeReservationTab(value: string | string[] | undefined): VisitReservationTab {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (candidate === "visited") return "completed";
  return visitStatuses.find((status) => status === candidate) ?? "all";
}

export function normalizeReservationPage(value: string | string[] | undefined): number {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate || !/^[1-9]\d*$/.test(candidate)) return 1;
  const parsed = Number(candidate);
  return Number.isSafeInteger((parsed - 1) * RESERVATION_PAGE_SIZE) ? parsed : 1;
}
