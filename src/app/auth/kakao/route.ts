import { type NextRequest, NextResponse } from "next/server";

import { AUTH_MODE_COOKIE, getPageAccountMode, resolveAccountMode } from "@/domains/user";
import {
  attemptCookie,
  clearAttempt,
  startAttempt,
  writeAttempt,
} from "@/features/kakao-sync/server";
import {
  backendFetch,
  writeOAuthStateCookieToResponse,
  writeSessionTokensToResponse,
} from "@/shared/api/server";
import { ROUTES } from "@/shared/config";
import { getServerEnv } from "@/shared/config/env.server";
import { AUTH_RETURN_TO_COOKIE, parseAuthReturnPath } from "@/shared/lib/auth-return";

import { getKakaoAuthEnvironmentHeaders } from "./environment-headers.server";

export function GET(request: NextRequest) {
  return authorize(request, "login");
}

// 성별 재동의는 마이페이지의 명시적인 요청에서만 시작한다.
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(getServerEnv().APP_BASE_URL).origin)
    return new NextResponse(null, { status: 403 });
  const body = await request.formData().catch(() => null);
  if (body?.get("genderAction") !== "RECONSENT") return new NextResponse(null, { status: 400 });
  return authorize(request, "gender");
}

async function authorize(request: NextRequest, action: "login" | "gender") {
  const { APP_BASE_URL } = getServerEnv();
  const reconsent = action === "gender";
  const returnTo = reconsent
    ? ROUTES.myPage
    : parseAuthReturnPath(request.nextUrl.searchParams.get("returnTo"));
  const mode = resolveAccountMode({
    pageMode: returnTo ? getPageAccountMode(new URL(returnTo, APP_BASE_URL).pathname) : null,
    savedMode: request.nextUrl.searchParams.get("mode"),
  });
  const loginUrl = new URL(ROUTES.auth.login, APP_BASE_URL);
  if (returnTo) loginUrl.searchParams.set("returnTo", returnTo);
  loginUrl.searchParams.set("mode", mode);
  try {
    const { attempt, proof, renewed } = await startAttempt(returnTo, reconsent);
    const response = await backendFetch("/auth/kakao", {
      redirect: "manual",
      headers: {
        ...getKakaoAuthEnvironmentHeaders(APP_BASE_URL),
        ...(proof ? { cookie: attemptCookie(proof) } : {}),
      },
    });
    const location = response.headers.get("location");
    const state = response.headers
      .getSetCookie()
      .find((pair) => pair.startsWith("kakao_oauth_state="))
      ?.split(";", 1)[0];
    if (
      !location ||
      !state ||
      !/^kakao_oauth_state=[\w-]{43}$/.test(state) ||
      response.status !== 302
    )
      throw new Error();
    const destination = new URL(location);
    if (
      destination.origin !== "https://kauth.kakao.com" ||
      destination.pathname !== "/oauth/authorize"
    )
      throw new Error();
    // POST에서 카카오로 이동할 때 폼 본문을 전달하지 않는다.
    const redirect = NextResponse.redirect(destination, {
      status: 303,
      headers: { "Cache-Control": "no-store" },
    });
    const options = {
      httpOnly: true,
      secure: new URL(APP_BASE_URL).protocol === "https:",
      sameSite: "lax",
      path: "/",
      maxAge: 1800,
    } as const;
    if (returnTo) redirect.cookies.set(AUTH_RETURN_TO_COOKIE, returnTo, options);
    else redirect.cookies.delete(AUTH_RETURN_TO_COOKIE);
    redirect.cookies.set(AUTH_MODE_COOKIE, mode, options);
    if (attempt && proof) writeAttempt(redirect, attempt, proof);
    else clearAttempt(redirect);
    if (renewed) writeSessionTokensToResponse(redirect, renewed);
    writeOAuthStateCookieToResponse(redirect, state);
    return redirect;
  } catch {
    loginUrl.searchParams.set("error", "kakao_unavailable");
    return NextResponse.redirect(loginUrl, 303);
  }
}
