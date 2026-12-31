import "server-only";

import { cookies, headers } from "next/headers";
import type { NextResponse } from "next/server";

import { isKakaoTalk } from "../model/notification-login";

export const AUTO_LOGIN_COOKIE = "ht_kakao_auto";
export const LOGOUT_COOKIE = "ht_kakao_logged_out";

export async function canTryNotificationLogin() {
  return isKakaoTalk((await headers()).get("user-agent")) && !(await cookies()).has(LOGOUT_COOKIE);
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
