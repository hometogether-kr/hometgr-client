import "server-only";

import { cookies, headers } from "next/headers";
import type { NextResponse } from "next/server";
import { z } from "zod";

import type { AuthOwnerResponseDto } from "@/domains/user";
import { backendFetch } from "@/shared/api/server";
import { ROUTES } from "@/shared/config";

import { isKakaoTalk } from "../model/member-login";
import { attemptTarget } from "../model/return-target";

export const AUTO_LOGIN_COOKIE = "ht_kakao_auto";
export const LOGOUT_COOKIE = "ht_kakao_logged_out";

export async function canTryMemberLogin() {
  return isKakaoTalk((await headers()).get("user-agent")) && !(await cookies()).has(LOGOUT_COOKIE);
}

// 자동 로그인에는 가입 시도에서 확인한 초안 정보가 없다. 로그인한 소유자의 초안만 복원한다.
export async function memberReturnPath(path: string, owner: AuthOwnerResponseDto) {
  const draft = attemptTarget(path, true);
  if (draft?.kind !== "hostDraft") return path;
  if (owner.user.role !== "host") return ROUTES.listing.start;
  const response = await backendFetch("/host/rooms/drafts/" + draft.id, {
    accessToken: owner.accessToken,
    redirect: "manual",
  }).catch(() => null);
  const data: unknown = response?.ok ? await response.json().catch(() => null) : null;
  const verified = z.object({ draftId: z.literal(draft.id) }).safeParse(data);
  return verified.success ? path : ROUTES.listing.start;
}

const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

// 복귀 경로와 같은 기간 동안 자동 로그인 콜백을 일반 가입·동의 콜백과 구별한다.
export function setAutoLogin(response: NextResponse, active: boolean) {
  response.cookies.set(AUTO_LOGIN_COOKIE, active ? "1" : "", {
    ...options,
    path: "/auth/kakao",
    maxAge: active ? 1800 : 0,
  });
}

// 세션 만료와 직접 로그아웃을 구분한다. 사용자가 직접 로그인하면 해제한다.
export function setLoggedOut(response: NextResponse, loggedOut: boolean) {
  response.cookies.set(LOGOUT_COOKIE, loggedOut ? "1" : "", {
    ...options,
    maxAge: loggedOut ? 365 * 24 * 60 * 60 : 0,
  });
}
