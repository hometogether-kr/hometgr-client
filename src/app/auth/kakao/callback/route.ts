import { type NextRequest, NextResponse } from "next/server";

import {
  ACCOUNT_MODE_HOME,
  AUTH_MODE_COOKIE,
  type AuthOwnerResponseDto,
  authOwnerResponseDtoSchema,
  getPageAccountMode,
  resolveAccountMode,
  toMemberRole,
  toUserRole,
} from "@/domains/user";
import {
  attemptCookie,
  clearAttempt,
  completedPath,
  legacyCallbackSchema,
  readAttempt,
  syncCallbackSchema,
} from "@/features/kakao-sync/server";
import { requestMemberRole } from "@/features/switch-account-mode/server";
import {
  backendFetch,
  clearOAuthStateCookieFromResponse,
  readOAuthStateCookie,
  writeSessionTokensToResponse,
  writeSignupNoticeToResponse,
} from "@/shared/api/server";
import { ROUTES } from "@/shared/config";
import { getServerEnv } from "@/shared/config/env.server";
import { AUTH_RETURN_TO_COOKIE, parseAuthReturnPath } from "@/shared/lib/auth-return";

import { getKakaoAuthEnvironmentHeaders } from "../environment-headers.server";

export async function GET(request: NextRequest) {
  const { APP_BASE_URL } = getServerEnv();
  const query = request.nextUrl.searchParams;
  const original = parseAuthReturnPath(request.cookies.get(AUTH_RETURN_TO_COOKIE)?.value);
  const savedMode = request.cookies.get(AUTH_MODE_COOKIE)?.value;
  const ref = await readAttempt();
  const state = query.get("state");
  const stateCookie = await readOAuthStateCookie();
  const loginUrl = new URL(ROUTES.auth.login, APP_BASE_URL);
  if (original) loginUrl.searchParams.set("returnTo", original);
  if (savedMode === "guest" || savedMode === "host") loginUrl.searchParams.set("mode", savedMode);
  const redirect = (destination: URL) =>
    NextResponse.redirect(destination, { status: 303, headers: { "Cache-Control": "no-store" } });
  function fail(reason: string) {
    loginUrl.searchParams.set("error", reason);
    const response = redirect(loginUrl);
    clearOAuthStateCookieFromResponse(response);
    response.cookies.delete(AUTH_RETURN_TO_COOKIE);
    response.cookies.delete(AUTH_MODE_COOKIE);
    return response;
  }
  function resume(reason: string) {
    const url = new URL(ROUTES.auth.kakaoContinue, APP_BASE_URL);
    url.searchParams.set("reason", reason);
    const response = redirect(url);
    clearOAuthStateCookieFromResponse(response);
    if (reason === "cancelled") clearAttempt(response);
    return response;
  }

  // 다른 탭의 오래된 콜백이 현재 탭의 진행 중인 시도를 지우지 않게 한다.
  if (!state || !stateCookie || stateCookie !== "kakao_oauth_state=" + state) {
    loginUrl.searchParams.set("error", "kakao_state_expired");
    return redirect(loginUrl);
  }
  const denied = query.get("error") === "access_denied";
  const code = query.get("code");
  if (denied && !ref) return fail("kakao_cancelled");
  if (!denied && (!code || query.has("error"))) return ref ? resume("retry") : fail("kakao_failed");

  const params = new URLSearchParams({ state });
  if (denied) params.set("error", "access_denied");
  else if (code) params.set("code", code);
  const cookie = ref ? stateCookie + "; " + attemptCookie(ref.proof) : stateCookie;
  let upstream: Response;
  try {
    upstream = await backendFetch("/auth/kakao/callback?" + params.toString(), {
      redirect: "manual",
      headers: { cookie, ...getKakaoAuthEnvironmentHeaders(APP_BASE_URL) },
    });
  } catch {
    return ref ? resume("retry") : fail("kakao_unavailable");
  }
  const body: unknown = await upstream.json().catch(() => null);
  if (!upstream.ok) {
    if (!ref) return fail("kakao_failed");
    if (upstream.status === 401) return resume("account");
    if (
      upstream.status === 409 &&
      typeof body === "object" &&
      body &&
      "code" in body &&
      body.code === "KAKAO_SYNC_WITHDRAWAL_PENDING"
    )
      return resume("unlink");
    return resume("retry");
  }

  let owner: AuthOwnerResponseDto;
  let isNewMember = false;
  let returnTo = original;
  if (ref) {
    const parsed = syncCallbackSchema.safeParse(body);
    if (!parsed.success || parsed.data.attemptId !== ref.id) return resume("retry");
    const result = parsed.data;
    if (result.flowStatus === "CANCELED") return resume("cancelled");
    if (denied) return resume("retry");
    if (result.flowStatus === "SIGNUP_PENDING") return resume("pending");
    if (result.flowStatus === "CONSENT_REQUIRED") {
      // 기존 회원은 제한된 세션으로 본인 거래만 조회할 수 있다. 역할 전환은 동의 후 수행한다.
      const response = resume("pending");
      writeSessionTokensToResponse(response, result, result.user);
      writeSignupNoticeToResponse(response, null);
      return response;
    }
    if (result.onboardingRequired) return resume("retry");
    // 집주인으로 역할을 바꾼 응답에는 콜백의 가입 여부가 없다.
    isNewMember = result.isNewMember;
    owner = result;
    returnTo = completedPath(original, result.returnTo);
  } else {
    const parsed = legacyCallbackSchema.safeParse(body);
    if (!parsed.success) return fail("kakao_failed");
    owner = parsed.data;
  }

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
        return fail("mode_switch_failed");
      }
      owner = result.data;
    } catch {
      return fail("mode_switch_failed");
    }
  }
  const destination = new URL(
    onboardingRequired ? ROUTES.auth.terms : (returnTo ?? ACCOUNT_MODE_HOME[mode]),
    APP_BASE_URL,
  );
  if (onboardingRequired && returnTo) destination.searchParams.set("returnTo", returnTo);
  const response = redirect(destination);
  if (!onboardingRequired) {
    response.cookies.delete(AUTH_MODE_COOKIE);
    response.cookies.delete(AUTH_RETURN_TO_COOKIE);
  }
  if (ref) clearAttempt(response);
  writeSessionTokensToResponse(response, owner, owner.user);
  writeSignupNoticeToResponse(response, isNewMember ? owner.user.id : null);
  clearOAuthStateCookieFromResponse(response);
  return response;
}
