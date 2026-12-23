import type { QueryClient } from "@tanstack/react-query";

import { reservationQueryKeys } from "../api/reservation-query-keys";
import type { ReservationViewer, VisitReservationResult } from "./visit-reservation";

export async function updateVisitReservation(
  client: QueryClient,
  viewer: ReservationViewer,
  account: string,
  result: VisitReservationResult,
) {
  const detailKey = reservationQueryKeys.detail(viewer, account, result.reservation.id);
  await client.cancelQueries({ queryKey: detailKey, exact: true });
  const current = client.getQueryData<VisitReservationResult>(detailKey);
  if (
    !current ||
    result.reservation.version > current.reservation.version ||
    (result.reservation.version === current.reservation.version &&
      Date.parse(result.serverNow) >= Date.parse(current.serverNow))
  ) {
    client.setQueryData(detailKey, result);
  }
  void client.invalidateQueries({ queryKey: reservationQueryKeys.lists() });
  void client.invalidateQueries({
    queryKey: reservationQueryKeys.roomContext(result.reservation.room.id),
  });
}
