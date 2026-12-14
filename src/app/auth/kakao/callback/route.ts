import { type NextRequest, NextResponse } from "next/server";

import {
  ACCOUNT_MODE_HOME,
  AUTH_MODE_COOKIE,
  authOwnerResponseDtoSchema,
  getPageAccountMode,
  resolveAccountMode,
  toMemberRole,
  toUserRole,
} from "@/domains/user";
import { requestMemberRole } from "@/features/switch-account-mode/server";
import {
  backendFetch,
  clearOAuthStateCookieFromResponse,
  readOAuthStateCookie,
  writeSessionTokensToResponse,
} from "@/shared/api/server";
import { ROUTES } from "@/shared/config";
import { getServerEnv } from "@/shared/config/env.server";
import { AUTH_RETURN_TO_COOKIE, parseAuthReturnPath } from "@/shared/lib/auth-return";

import { getKakaoAuthEnvironmentHeaders } from "../environment-headers.server";

/**
 * 카카오 로그인 콜백 (BFF)
 *
 * 카카오는 이 경로로 사용자를 되돌려 보냅니다. 인가 코드를 API 서버와 교환하는 일은
 * 서버끼리 처리하고, 브라우저에는 토큰 대신 httpOnly 쿠키와 화면 이동만 남깁니다.
 *
 * 전제: API 서버에 등록된 카카오 redirect URI가 `{APP_BASE_URL}/auth/kakao/callback`
 * 이어야 합니다. 토큰 교환은 인증 시작에 사용한 redirect URI와 같은 값을 요구합니다.
 */
export async function GET(request: NextRequest) {
  const { APP_BASE_URL } = getServerEnv();
  const loginUrl = new URL(ROUTES.auth.login, APP_BASE_URL);
  const searchParams = request.nextUrl.searchParams;
  const returnTo = parseAuthReturnPath(request.cookies.get(AUTH_RETURN_TO_COOKIE)?.value);
  if (returnTo) loginUrl.searchParams.set("returnTo", returnTo);

  const savedMode = request.cookies.get(AUTH_MODE_COOKIE)?.value;
  const failWith = (reason: string) => {
    if (savedMode === "guest" || savedMode === "host") loginUrl.searchParams.set("mode", savedMode);
    loginUrl.searchParams.set("error", reason);
    const response = NextResponse.redirect(loginUrl);
    clearOAuthStateCookieFromResponse(response);
    response.cookies.delete(AUTH_RETURN_TO_COOKIE);
    return response;
  };

  // 사용자가 동의 화면에서 취소하면 code 대신 error가 옵니다.
  if (searchParams.get("error")) return failWith("kakao_cancelled");

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  if (!code || !state) return failWith("kakao_cancelled");

  const stateCookie = await readOAuthStateCookie();
  if (!stateCookie) return failWith("kakao_state_expired");

  let response: Response;
  try {
    response = await backendFetch(
      `/auth/kakao/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
      { headers: { cookie: stateCookie, ...getKakaoAuthEnvironmentHeaders(APP_BASE_URL) } },
    );
  } catch {
    return failWith("kakao_unavailable");
  }

  if (!response.ok) return failWith("kakao_failed");

  const parsed = authOwnerResponseDtoSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) return failWith("kakao_failed");

  let owner = parsed.data;
  const { onboardingRequired } = owner;
  const currentMode = toMemberRole(owner.user.role);

  const mode = resolveAccountMode({
    pageMode: returnTo ? getPageAccountMode(new URL(returnTo, APP_BASE_URL).pathname) : null,
    savedMode: savedMode ?? currentMode,
  });
  if (!onboardingRequired && currentMode && currentMode !== mode) {
    try {
      const switched = await requestMemberRole(toUserRole(mode), owner.accessToken);
      const result = authOwnerResponseDtoSchema.safeParse(await switched.json());
      if (
        !switched.ok ||
        !result.success ||
        result.data.user.id !== owner.user.id ||
        result.data.user.role !== toUserRole(mode) ||
        result.data.onboardingRequired
      ) {
        return failWith("mode_switch_failed");
      }
      owner = result.data;
    } catch {
      return failWith("mode_switch_failed");
    }
  }
  const nextPath = onboardingRequired ? ROUTES.auth.terms : (returnTo ?? ACCOUNT_MODE_HOME[mode]);
  const destination = new URL(nextPath, APP_BASE_URL);
  if (onboardingRequired && returnTo) destination.searchParams.set("returnTo", returnTo);
  const redirectResponse = NextResponse.redirect(destination);
  if (!onboardingRequired) {
    redirectResponse.cookies.delete(AUTH_MODE_COOKIE);
    redirectResponse.cookies.delete(AUTH_RETURN_TO_COOKIE);
  }
  writeSessionTokensToResponse(redirectResponse, owner, owner.user);
  clearOAuthStateCookieFromResponse(redirectResponse);

  return redirectResponse;
}
