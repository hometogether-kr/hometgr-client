import { studentVisitDetailSchema, toVisitReservationResult } from "@/domains/reservation";
import { apiRequest } from "@/shared/api";

export async function cancelStudentReservation(
  id: string,
  body: { expectedVersion: number; message?: string },
  requestKey: string,
) {
  const dto = await apiRequest({
    method: "POST",
    path: `/me/reservations/${encodeURIComponent(id)}/cancellations`,
    body,
    headers: { "Idempotency-Key": requestKey },
    schema: studentVisitDetailSchema,
  });
  return toVisitReservationResult(dto);
}
