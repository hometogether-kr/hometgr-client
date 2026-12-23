"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateVisitReservation, useVisitRequestKey } from "@/domains/reservation";

import { createReservation, type CreateReservationInput } from "../api/create-reservation.api";

export function useCreateReservation(account: string) {
  const queryClient = useQueryClient();
  const getRequestKey = useVisitRequestKey();
  const mutation = useMutation({
    mutationFn: (input: CreateReservationInput) => createReservation(input, getRequestKey(input)),
    onSuccess: (result) => updateVisitReservation(queryClient, "student", account, result),
  });

  return { createReservation: mutation.mutateAsync };
}
