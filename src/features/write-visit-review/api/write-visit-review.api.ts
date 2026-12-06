import { visitReviewResponseSchema } from "@/domains/reservation";
import { apiRequest } from "@/shared/api";

import type { VisitReviewInput } from "../model/visit-review.schema";

export async function writeVisitReview(
  reservationId: string,
  body: VisitReviewInput & { visitId: string },
  requestKey: string,
) {
  const { review } = await apiRequest({
    method: "POST",
    path: `/me/reservations/${encodeURIComponent(reservationId)}/reviews`,
    body,
    headers: { "Idempotency-Key": requestKey },
    schema: visitReviewResponseSchema,
  });
  return review;
}
