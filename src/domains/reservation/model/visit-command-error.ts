import { ApiError } from "@/shared/api";

export function isVisitStateError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.kind === "conflict" ||
      error.kind === "forbidden" ||
      error.kind === "notFound" ||
      error.kind === "unauthorized")
  );
}

export function visitCommandErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  if (error.code === "VERSION_CONFLICT")
    return "예약 정보가 변경됐어요. 새로 불러온 내용을 확인하고 다시 시도해 주세요.";
  if (error.code === "ROOM_SLOT_UNAVAILABLE")
    return "선택한 방문 시간을 예약할 수 없어요. 다른 희망 시간이 있는지 확인해 주세요.";
  return error.kind === "contract" ? fallback : error.message;
}
