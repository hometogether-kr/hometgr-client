import { NextResponse } from "next/server";
import { z } from "zod";

import { syncAccessSchema, userRoleDtoSchema } from "@/domains/user";
import {
  backendFetch,
  clearSessionTokensFromResponse,
  readSessionDisplayName,
  readSessionTokens,
  readSignupNotice,
  refreshSessionTokens,
  writeSessionTokensToResponse,
  writeSignupNoticeToResponse,
} from "@/shared/api/server";
import { getServerEnv } from "@/shared/config/env.server";

const headers = { "Cache-Control": "private, no-store" };
const identityClaims = z.object({
  sub: z.uuid(),
  role: userRoleDtoSchema,
  onboardingCompleted: z.boolean(),
});

// 최초 접속에서는 /me의 동의 상태만 내려보낸다. 연락처 등은 상세 화면에서만 조회한다.
const accessEnvelope = z.object({
  user: z.object({ id: z.uuid(), role: userRoleDtoSchema }),
  kakaoSync: syncAccessSchema.optional(),
});

/** 새로고침 시 인증 서버의 현재 역할을 확인합니다. 매물별 신청 권한은 각 API가 확인합니다. */
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(getServerEnv().APP_BASE_URL).origin) {
    return new NextResponse(null, { status: 403, headers });
  }
  const { accessToken, refreshToken } = await readSessionTokens();
  if (!refreshToken) {
    // 갱신 불가로 판정한 세션의 남은 쿠키가 다음 로그인 시도를 가로막지 않게 한다.
    const response = new NextResponse(null, { status: 401, headers });
    if (accessToken) clearSessionTokensFromResponse(response);
    return response;
  }

  const { tokens, status } = await refreshSessionTokens(refreshToken);
  if (!tokens) {
    const response = new NextResponse(null, { status, headers });
    if (status === 401) clearSessionTokensFromResponse(response);
    return response;
  }

  // 세션을 검증한 API가 현재 권한으로 새로 발급한 응답에서 식별자만 읽습니다.
  const payload = tokens.accessToken.split(".")[1];
  if (!payload) return new NextResponse(null, { status: 502, headers });
  let claims: unknown;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return new NextResponse(null, { status: 502, headers });
  }
  const parsed = identityClaims.safeParse(claims);
  if (!parsed.success) return new NextResponse(null, { status: 502, headers });

  const { sub: id, role, onboardingCompleted } = parsed.data;
  let kakaoSync;
  if (role === "student" || role === "host") {
    const me = await backendFetch("/me", {
      accessToken: tokens.accessToken,
      redirect: "manual",
    }).catch(() => null);
    const data = me?.ok
      ? accessEnvelope.safeParse(await me.json().catch(() => null)).data
      : undefined;
    if (!data || data.user.id !== id || data.user.role !== role) {
      // 토큰 갱신과 동의 조회는 별도 요청이다. 재시도 시 갱신 전 토큰을 쓰지 않도록 한다.
      const failure = new NextResponse(null, { status: me?.status === 401 ? 401 : 502, headers });
      if (me?.status === 401) clearSessionTokensFromResponse(failure);
      else writeSessionTokensToResponse(failure, tokens);
      return failure;
    }
    kakaoSync = data.kakaoSync;
  }
  const name = await readSessionDisplayName(id);
  const signupNotice = await readSignupNotice();
  const signupCompleted =
    signupNotice === id && onboardingCompleted && kakaoSync?.required === false;
  const response = NextResponse.json(
    { id, role, onboardingRequired: !onboardingCompleted, name, kakaoSync, signupCompleted },
    { headers },
  );
  writeSessionTokensToResponse(response, tokens);
  if (signupNotice) writeSignupNoticeToResponse(response, null);
  return response;
}
