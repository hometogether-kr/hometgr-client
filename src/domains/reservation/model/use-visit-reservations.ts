"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { reservationQueryKeys } from "../api/reservation-query-keys";
import {
  fetchMyVisitReview,
  fetchVisitRequestContext,
  fetchVisitReservation,
  fetchVisitReservations,
} from "../api/visit-reservation.api";
import type {
  ReservationTab,
  ReservationViewer,
  VisitReservationDetail,
} from "./visit-reservation";

export function useVisitReservations(
  viewer: ReservationViewer,
  account: string,
  tab: ReservationTab,
  page: number,
) {
  return useQuery({
    queryKey: reservationQueryKeys.list(viewer, account, tab, page),
    queryFn: ({ signal }) => fetchVisitReservations(viewer, tab, page, signal),
  });
}

export function useVisitContext(roomId: string, account: string, enabled = true) {
  return useQuery({
    queryKey: reservationQueryKeys.context(roomId, account),
    queryFn: ({ signal }) => fetchVisitRequestContext(roomId, signal),
    enabled,
  });
}

function reservationBoundaries(reservation: VisitReservationDetail): number[] {
  const { actions, address, status, visit, candidates, responseDeadlineAt } = reservation;
  const times = [
    status === "pending" ? responseDeadlineAt : null,
    status === "confirmed" ? visit?.scheduledAt : null,
    address.fullAccessUntilExclusive,
    ...Object.values(actions)
      .filter((action) => action.allowed)
      .map((action) => action.untilExclusive),
    ...candidates
      .filter((candidate) => candidate.selectable)
      .map((candidate) => candidate.startsAt),
  ];
  return times.flatMap((time) => (time ? [Date.parse(time)] : []));
}

export function useVisitReservation(viewer: ReservationViewer, account: string, id: string) {
  const query = useQuery({
    queryKey: reservationQueryKeys.detail(viewer, account, id),
    queryFn: ({ signal }) => fetchVisitReservation(viewer, id, signal),
  });
  const [sampledAt, setSampledAt] = useState(Date.now);
  const { data, dataUpdatedAt, error, isPending, refetch } = query;
  const serverTime = data ? Date.parse(data.serverNow) + Math.max(0, sampledAt - dataUpdatedAt) : 0;
  const nextBoundary = data
    ? reservationBoundaries(data.reservation)
        .filter((boundary) => boundary > serverTime)
        .sort((a, b) => a - b)[0]
    : undefined;

  useEffect(() => {
    if (!data || nextBoundary === undefined) return;
    const serverTimeAtReceipt = Date.parse(data.serverNow);
    const delay = nextBoundary - serverTimeAtReceipt - Math.max(0, Date.now() - dataUpdatedAt);
    const refresh = () => {
      setSampledAt(Date.now());
      void refetch();
    };
    const timer = window.setTimeout(refresh, Math.max(0, delay));
    return () => window.clearTimeout(timer);
  }, [data, dataUpdatedAt, nextBoundary, refetch]);

  return { data, error, isPending, refetch, serverTime };
}

export function useMyVisitReview(account: string, reservationId: string, visitId: string) {
  return useQuery({
    queryKey: reservationQueryKeys.review(account, reservationId, visitId),
    queryFn: ({ signal }) => fetchMyVisitReview(reservationId, visitId, signal),
  });
}
