"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateVisitReservation, useVisitRequestKey } from "@/domains/reservation";

import { type HostVisitCommand, sendHostVisitCommand } from "../api/host-reservation-command.api";

export function useHostReservationCommand(account: string, reservationId: string) {
  const client = useQueryClient();
  const requestKey = useVisitRequestKey();

  return useMutation({
    mutationFn: (command: HostVisitCommand) =>
      sendHostVisitCommand(reservationId, command, requestKey(command)),
    onSuccess: (result) => updateVisitReservation(client, "host", account, result),
  });
}
