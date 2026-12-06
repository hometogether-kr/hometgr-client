import type { z } from "zod";

import {
  hostVisitDetailSchema,
  rejectReasonDtoSchema,
  toVisitReservationResult,
} from "@/domains/reservation";
import { apiRequest } from "@/shared/api";

export type HostRejectReason = z.infer<typeof rejectReasonDtoSchema>;
type Version = { expectedVersion: number };
export type HostVisitCommand =
  | { action: "acceptances"; body: Version & { candidateSlot: number } }
  | { action: "rejections"; body: Version & { reason: HostRejectReason; message: string } }
  | { action: "cancellations"; body: Version & { message: string } };

export async function sendHostVisitCommand(
  reservationId: string,
  command: HostVisitCommand,
  requestKey: string,
) {
  const dto = await apiRequest({
    method: "POST",
    path: `/host/reservations/${encodeURIComponent(reservationId)}/${command.action}`,
    body: command.body,
    headers: { "Idempotency-Key": requestKey },
    schema: hostVisitDetailSchema,
  });
  return toVisitReservationResult(dto);
}
