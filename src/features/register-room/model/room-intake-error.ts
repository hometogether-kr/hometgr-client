import { ApiError } from "@/shared/api";

export function getRoomIntakeErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return "요청이 많아요. 잠시 후 다시 전송해 주세요.";
    if (error.code === "ROOM_INTAKE_REQUEST_ID_REUSED")
      return "전송 정보를 확인해야 해요. 입력 내용을 확인한 뒤 다시 시도해 주세요.";
    if (error.kind === "validation") return "입력 내용을 확인한 뒤 다시 전송해 주세요.";
    if (error.kind === "network" || error.kind === "contract")
      return "전송 결과를 확인하지 못했어요. 입력한 내용은 그대로예요. 다시 시도해 주세요.";
  }
  return "전송을 완료하지 못했어요. 입력한 내용은 그대로예요. 잠시 후 다시 시도해 주세요.";
}
