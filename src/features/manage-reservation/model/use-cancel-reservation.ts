"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateVisitReservation, useVisitRequestKey } from "@/domains/reservation";

import { cancelStudentReservation } from "../api/cancel-reservation.api";

export function useCancelReservation(account: string, reservationId: string) {
  const client = useQueryClient();
  const requestKey = useVisitRequestKey();
  return useMutation({
    mutationFn: (body: { expectedVersion: number; message?: string }) =>
      cancelStudentReservation(reservationId, body, requestKey(body)),
    onSuccess: (result) => updateVisitReservation(client, "student", account, result),
  });
}
