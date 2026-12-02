import { ApiError, toApiError } from "@/shared/api";

import { type RoomIntakeSubmission, toRoomIntakeRequest } from "./room-intake.mapper";
import { roomIntakeReceiptSchema } from "./room-intake.schema";

export async function createRoomIntake(input: RoomIntakeSubmission) {
  const body = toRoomIntakeRequest(input);
  let response: Response;
  try {
    response = await fetch("/api/room-intakes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (cause) {
    throw new ApiError("전송 결과를 확인하지 못했어요. 다시 시도해 주세요.", {
      status: 0,
      kind: "network",
      cause,
    });
  }
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) throw toApiError(response.status, result);
  const receipt = roomIntakeReceiptSchema.safeParse(result);
  if ((response.status !== 200 && response.status !== 201) || !receipt.success) {
    throw new ApiError("접수 결과를 확인하지 못했어요. 다시 시도해 주세요.", {
      status: response.status,
      kind: "contract",
    });
  }
  return receipt.data;
}
