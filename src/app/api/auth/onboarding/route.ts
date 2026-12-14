import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { AUTH_MODE_COOKIE, meResponseDtoSchema, putMeResponseDtoSchema } from "@/domains/user";
import {
  backendFetch,
  clearSessionTokensFromResponse,
  readSessionTokens,
  refreshTokenPair,
  writeSessionTokensToResponse,
} from "@/shared/api/server";
import { AUTH_RETURN_TO_COOKIE } from "@/shared/lib/auth-return";

const consentItemSchema = z.object({
  key: z.enum([
    "termsOfService",
    "privacyCollection",
    "locationBasedServiceTerms",
    "marketingOptIn",
  ]),
  agreed: z.boolean(),
  policyVersion: z.literal("1.0.0"),
});

const currentConsentKeys = [
  "termsOfService",
  "privacyCollection",
  "locationBasedServiceTerms",
  "marketingOptIn",
] as const;

const onboardingRequestSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(320),
  phone: z.string().trim().min(1),
  introduction: z.string().trim().min(1).max(1000).optional(),
  consents: z.object({
    items: z
      .array(consentItemSchema)
      .length(currentConsentKeys.length)
      .refine(
        (items) => items.every((item, index) => item.key === currentConsentKeys[index]),
        "동의 항목 순서가 올바르지 않습니다.",
      ),
  }),
});

function errorResponse(status: number, message: string, path: string): NextResponse {
  return NextResponse.json(
    { statusCode: status, message, path, timestamp: new Date().toISOString() },
    { status },
  );
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function readJsonRequest(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function putMe(body: unknown, accessToken?: string): Promise<Response> {
  return backendFetch("/me", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    accessToken,
  });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const parsed = onboardingRequestSchema.safeParse(await readJsonRequest(request));
  if (!parsed.success) {
    return errorResponse(400, "가입 정보를 확인해주세요.", request.nextUrl.pathname);
  }

  const { accessToken, refreshToken } = await readSessionTokens();

  let response: Response;
  try {
    response = await putMe(parsed.data, accessToken);
  } catch {
    return errorResponse(502, "API 서버에 연결하지 못했습니다.", request.nextUrl.pathname);
  }

  if (response.status === 401 && refreshToken) {
    const renewed = await refreshTokenPair(refreshToken);
    if (!renewed) {
      const nextResponse = errorResponse(401, "로그인이 필요합니다.", request.nextUrl.pathname);
      clearSessionTokensFromResponse(nextResponse);
      return nextResponse;
    }

    try {
      response = await putMe(parsed.data, renewed.accessToken);
    } catch {
      return errorResponse(502, "API 서버에 연결하지 못했습니다.", request.nextUrl.pathname);
    }
  }

  if (!response.ok) {
    const body = await readBody(response);
    return typeof body === "object" && body !== null
      ? NextResponse.json(body, { status: response.status })
      : errorResponse(response.status, "정보를 저장하지 못했습니다.", request.nextUrl.pathname);
  }

  const result = putMeResponseDtoSchema.safeParse(await readBody(response));
  if (!result.success) {
    return errorResponse(502, "API 응답 형식이 올바르지 않습니다.", request.nextUrl.pathname);
  }

  const { accessToken: nextAccessToken, refreshToken: nextRefreshToken, ...session } = result.data;

  const nextResponse = NextResponse.json(meResponseDtoSchema.parse(session), {
    headers: { "Cache-Control": "no-store", Pragma: "no-cache" },
  });
  nextResponse.cookies.delete(AUTH_MODE_COOKIE);
  nextResponse.cookies.delete(AUTH_RETURN_TO_COOKIE);
  writeSessionTokensToResponse(
    nextResponse,
    {
      accessToken: nextAccessToken,
      refreshToken: nextRefreshToken,
    },
    session.user,
  );

  return nextResponse;
}
