import { apiRequest } from "@/shared/api";

import type {
  ReservationTab,
  ReservationViewer,
  VisitRequestContext,
  VisitReservationPage,
  VisitReservationResult,
  VisitReview,
} from "../model/visit-reservation";
import {
  toVisitRequestContext,
  toVisitReservationCard,
  toVisitReservationResult,
} from "./visit-reservation.mapper";
import {
  hostVisitDetailSchema,
  hostVisitPageSchema,
  studentVisitDetailSchema,
  studentVisitPageSchema,
  visitRequestContextSchema,
  visitReviewResponseSchema,
} from "./visit-reservation.schema";

const reservationPaths = { student: "/me/reservations", host: "/host/reservations" };
export const RESERVATION_PAGE_SIZE = 8;

export async function fetchVisitReservations(
  viewer: ReservationViewer,
  tab: ReservationTab,
  page: number,
  signal: AbortSignal,
): Promise<VisitReservationPage> {
  const options = {
    path: reservationPaths[viewer],
    searchParams: { page, limit: RESERVATION_PAGE_SIZE, visitStatus: tab === "all" ? null : tab },
    signal,
  };
  const dto =
    viewer === "host"
      ? await apiRequest({ ...options, schema: hostVisitPageSchema })
      : await apiRequest({ ...options, schema: studentVisitPageSchema });
  return {
    serverNow: dto.serverNow,
    page: dto.page,
    limit: dto.limit,
    total: dto.total,
    items: dto.items.map(toVisitReservationCard),
  };
}

export async function fetchVisitReservation(
  viewer: ReservationViewer,
  id: string,
  signal: AbortSignal,
): Promise<VisitReservationResult> {
  const path = `${reservationPaths[viewer]}/${encodeURIComponent(id)}`;
  const dto =
    viewer === "host"
      ? await apiRequest({ path, schema: hostVisitDetailSchema, signal })
      : await apiRequest({ path, schema: studentVisitDetailSchema, signal });
  return toVisitReservationResult(dto);
}

export async function fetchVisitRequestContext(
  roomId: string,
  signal: AbortSignal,
): Promise<VisitRequestContext> {
  return toVisitRequestContext(
    await apiRequest({
      path: `/rooms/${encodeURIComponent(roomId)}/visit-request-context`,
      schema: visitRequestContextSchema,
      signal,
    }),
  );
}

export async function fetchMyVisitReview(
  reservationId: string,
  visitId: string,
  signal: AbortSignal,
): Promise<VisitReview> {
  const { review } = await apiRequest({
    path: `/me/reservations/${encodeURIComponent(reservationId)}/review`,
    searchParams: { visitId },
    schema: visitReviewResponseSchema,
    signal,
  });
  return review;
}
