import "server-only";

import { httpErrorResponseDtoSchema } from "@/shared/api";
import { backendFetch } from "@/shared/api/server";
import { getServerEnv } from "@/shared/config/env.server";

import { roomIntakeReceiptSchema, roomIntakeRequestSchema } from "./room-intake.schema";

const MAX_BODY_BYTES = 16_384;
const PRODUCTION_ORIGINS = new Set(["https://hometogether.kr", "https://www.hometogether.kr"]);

function isAllowedIntakeOrigin(origin: string | null, appOrigin: string) {
  if (!origin) return false;
  // 공개 접수의 두 운영 주소만 서로 허용하고 개발·미리보기는 설정된 주소로 제한한다.
  return (
    origin === appOrigin || (PRODUCTION_ORIGINS.has(appOrigin) && PRODUCTION_ORIGINS.has(origin))
  );
}

function errorResponse(status: number, message: string, headers?: HeadersInit) {
  return Response.json(
    { statusCode: status, message, path: "/api/room-intakes", timestamp: new Date().toISOString() },
    {
      status,
      headers: { ...Object.fromEntries(new Headers(headers)), "Cache-Control": "no-store" },
    },
  );
}

async function readIntakeBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES)
    throw new RangeError("BODY_TOO_LARGE");
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RangeError("BODY_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
}

export async function receiveRoomIntake(request: Request): Promise<Response> {
  const url = new URL(request.url);
  let appOrigin: string;
  try {
    // Next.js 내부 요청 URL의 호스트 정규화와 무관하게 설정된 웹 origin을 확인한다.
    appOrigin = new URL(getServerEnv().APP_BASE_URL).origin;
  } catch {
    return errorResponse(503, "지금은 전송할 수 없어요. 잠시 후 다시 시도해 주세요.");
  }
  if (!isAllowedIntakeOrigin(request.headers.get("origin"), appOrigin))
    return errorResponse(403, "허용되지 않은 요청입니다.");
  if (
    url.search ||
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json"
  ) {
    return errorResponse(400, "올바른 접수 요청을 보내주세요.");
  }
  let body: unknown;
  try {
    body = await readIntakeBody(request);
  } catch (error) {
    return error instanceof RangeError
      ? errorResponse(413, "전송할 내용이 너무 큽니다.")
      : errorResponse(400, "입력 내용을 확인해 주세요.");
  }
  const parsed = roomIntakeRequestSchema.safeParse(body);
  if (!parsed.success) return errorResponse(400, "입력 내용을 확인해 주세요.");
  let response: Response;
  try {
    // 비회원 접수이며 쿠키·Authorization·사용자 지정 IP 헤더를 전달하지 않는다.
    response = await backendFetch("/room-intakes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(15_000),
      redirect: "error",
    });
  } catch {
    return errorResponse(502, "접수 서버에 연결하지 못했어요. 다시 시도해 주세요.");
  }
  const result: unknown = await response.json().catch(() => null);
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (!response.ok) {
    if (response.status < 400)
      return errorResponse(502, "접수 결과를 확인하지 못했어요. 다시 시도해 주세요.");
    const error = httpErrorResponseDtoSchema.safeParse(result);
    const retryAfter = response.headers.get("retry-after");
    if (response.status === 429 && retryAfter) headers.set("Retry-After", retryAfter);
    if (!error.success)
      return errorResponse(
        response.status,
        "전송을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.",
        headers,
      );
    return Response.json(error.data, { status: response.status, headers });
  }
  const receipt = roomIntakeReceiptSchema.safeParse(result);
  if ((response.status !== 200 && response.status !== 201) || !receipt.success) {
    return errorResponse(502, "접수 결과를 확인하지 못했어요. 다시 시도해 주세요.");
  }
  return Response.json(receipt.data, { status: response.status, headers });
}
