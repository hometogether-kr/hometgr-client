import { z } from "zod";

import {
  studentVisitDetailSchema,
  toVisitReservationResult,
  visitDateTimeSchema,
} from "@/domains/reservation";
import { apiRequest } from "@/shared/api";

const createReservationInputSchema = z.object({
  roomId: z.uuid(),
  visitRequestTimes: z.array(visitDateTimeSchema).min(1).max(3),
});

export type CreateReservationInput = z.infer<typeof createReservationInputSchema>;

export async function createReservation(input: CreateReservationInput, requestKey: string) {
  const { roomId, visitRequestTimes } = createReservationInputSchema.parse(input);
  const [visitRequestDate1, visitRequestDate2 = null, visitRequestDate3 = null] = visitRequestTimes;

  return toVisitReservationResult(
    await apiRequest({
      method: "POST",
      path: `/rooms/${encodeURIComponent(roomId)}/reservations`,
      headers: { "Idempotency-Key": requestKey },
      body: { visitRequestDate1, visitRequestDate2, visitRequestDate3 },
      schema: studentVisitDetailSchema,
    }),
  );
}
