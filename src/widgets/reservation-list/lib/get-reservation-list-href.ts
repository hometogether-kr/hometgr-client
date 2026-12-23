import type { ReservationViewer, VisitReservationTab } from "@/domains/reservation";
import { ROUTES } from "@/shared/config";

export function getReservationListHref(
  viewer: ReservationViewer,
  tab: VisitReservationTab,
  page = 1,
) {
  const path = viewer === "host" ? ROUTES.hostReservations : ROUTES.reservations;
  const params = new URLSearchParams();
  if (tab !== "all") params.set("status", tab);
  if (page > 1) params.set("page", String(page));
  return params.size ? `${path}?${params}` : path;
}
