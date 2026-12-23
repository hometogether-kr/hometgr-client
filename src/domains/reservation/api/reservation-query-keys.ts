import type { ReservationTab, ReservationViewer } from "../model/visit-reservation";

export const reservationQueryKeys = {
  all: ["reservations"] as const,
  lists: () => [...reservationQueryKeys.all, "list"] as const,
  list: (viewer: ReservationViewer, account: string, tab: ReservationTab, page: number) =>
    [...reservationQueryKeys.lists(), viewer, account, tab, page] as const,
  detail: (viewer: ReservationViewer, account: string, id: string) =>
    [...reservationQueryKeys.all, "detail", viewer, account, id] as const,
  contexts: () => [...reservationQueryKeys.all, "context"] as const,
  roomContext: (roomId: string) => [...reservationQueryKeys.contexts(), roomId] as const,
  context: (roomId: string, account: string) =>
    [...reservationQueryKeys.roomContext(roomId), account] as const,
  review: (account: string, reservationId: string, visitId: string) =>
    [...reservationQueryKeys.all, "review", account, reservationId, visitId] as const,
};
