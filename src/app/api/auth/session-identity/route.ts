import { NextResponse } from "next/server";
import { z } from "zod";

import {
  readSessionTokens,
  refreshTokenPair,
  writeSessionTokensToResponse,
} from "@/shared/api/server";
import { getServerEnv } from "@/shared/config/env.server";

const headers = { "Cache-Control": "private, no-store" };
const studentClaims = z.object({
  sub: z.uuid(),
  role: z.literal("student"),
  onboardingCompleted: z.literal(true),
  adminRole: z.null(),
});

/** 기존 집주인 중 학생 프로필이 없는 회원도 예약·계약에서 사용할 본인 식별자만 복구합니다. */
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(getServerEnv().APP_BASE_URL).origin) {
    return new NextResponse(null, { status: 403, headers });
  }
  const { refreshToken } = await readSessionTokens();
  if (!refreshToken) return new NextResponse(null, { status: 401, headers });

  const pair = await refreshTokenPair(refreshToken);
  if (!pair) return new NextResponse(null, { status: 503, headers });

  // 세션을 검증한 API가 현재 권한으로 새로 발급한 응답에서 식별자만 읽습니다.
  const payload = pair.accessToken.split(".")[1];
  if (!payload) return new NextResponse(null, { status: 502, headers });
  let claims: unknown;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return new NextResponse(null, { status: 502, headers });
  }
  const parsed = studentClaims.safeParse(claims);
  if (!parsed.success) return new NextResponse(null, { status: 403, headers });

  const response = NextResponse.json({ id: parsed.data.sub, role: parsed.data.role }, { headers });
  writeSessionTokensToResponse(response, pair);
  return response;
}
