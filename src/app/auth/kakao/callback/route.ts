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
  AUTO_LOGIN_COOKIE,
  autoCallbackSchema,
  clearAttempt,
  completedPath,
  isKakaoTalk,
  legacyCallbackSchema,
  LOGOUT_COOKIE,
  memberLoginTarget,
  memberReturnPath,
  readAttempt,
  setAutoLogin,
  setLoggedOut,
  syncCallbackSchema,
} from "@/features/kakao-sync/server";
import { requestMemberRole } from "@/features/switch-account-mode/server";
import {
  backendFetch,
  clearOAuthStateCookieFromResponse,
  hasSessionCookie,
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
  const auto = request.cookies.has(AUTO_LOGIN_COOKIE);
  const path = request.cookies.get(AUTH_RETURN_TO_COOKIE)?.value;
  const target = auto ? memberLoginTarget(path) : null;
  const original = auto ? (target?.returnTo ?? null) : parseAuthReturnPath(path);
  const savedMode = target?.mode ?? request.cookies.get(AUTH_MODE_COOKIE)?.value;
  const ref = auto ? null : await readAttempt();
  const state = query.get("state");
  const stateCookie = await readOAuthStateCookie();
  const loginUrl = new URL(ROUTES.auth.login, APP_BASE_URL);
  if (original) loginUrl.searchParams.set("returnTo", original);
  if (savedMode === "guest" || savedMode === "host") loginUrl.searchParams.set("mode", savedMode);
  const redirect = (destination: URL) =>
    NextResponse.redirect(destination, { status: 303, headers: { "Cache-Control": "no-store" } });
  function fail(reason?: string) {
    if (!auto && reason) loginUrl.searchParams.set("error", reason);
    const response = redirect(loginUrl);
    if (auto) setAutoLogin(response, false);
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
  if (
    !state ||
    query.getAll("state").length !== 1 ||
    stateCookie !== "kakao_oauth_state=" + state
  ) {
    if (!auto) loginUrl.searchParams.set("error", "kakao_state_expired");
    return redirect(loginUrl);
  }
  const error = query.get("error");
  const denied = error === "access_denied";
  const code = query.get("code");
  const params = new URLSearchParams({ state });
  if (auto) {
    if (!target || request.cookies.has(LOGOUT_COOKIE)) return fail();
    if (await hasSessionCookie()) return redirect(new URL(target.returnTo, APP_BASE_URL));
    // 카카오가 화면 없이 진행하지 못한 사유도 전용 state와 함께 API로 전달한다.
    if (query.getAll("code").length + query.getAll("error").length !== 1) return fail();
    if (error) params.set("error", error);
    else if (code) params.set("code", code);
    else return fail();
  } else {
    if (denied && !ref) return fail("kakao_cancelled");
    if (denied) params.set("error", "access_denied");
    else if (code && !query.has("error")) params.set("code", code);
    else return ref ? resume("retry") : fail("kakao_failed");
  }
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
  if (auto) {
    const parsed = autoCallbackSchema.safeParse(body);
    if (!target || error || !parsed.success || parsed.data.autoLoginStatus !== "COMPLETED")
      return fail();
    owner = parsed.data;
    returnTo = await memberReturnPath(target.returnTo, owner);
  } else if (ref) {
    const parsed = syncCallbackSchema.safeParse(body);
    if (!parsed.success || parsed.data.attemptId !== ref.id) return resume("retry");
    const result = parsed.data;
    if (result.flowStatus === "CANCELED") return resume("cancelled");
    if (denied) return resume("retry");
    if (result.flowStatus === "SIGNUP_PENDING") return resume("pending");
    if (result.flowStatus === "CONSENT_REQUIRED") {
      // 기존 회원은 제한된 세션으로 본인 거래만 조회할 수 있다. 역할 전환은 동의 후 수행한다.
      const response = resume("pending");
      setLoggedOut(response, false);
      writeSessionTokensToResponse(response, result, result.user);
      writeSignupNoticeToResponse(response, null);
      return response;
    }
    if (result.onboardingRequired) return resume("retry");
    // 집주인으로 역할을 바꾼 응답에는 콜백의 가입 여부가 없다.
    isNewMember = result.isNewMember;
    owner = result;
    returnTo = completedPath(original, result.returnTo, {
      resumeApplication: !isNewMember && isKakaoTalk(request.headers.get("user-agent")),
    });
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
  // 자동 로그인으로 회원의 역할을 바꾸지 않는다. 상세 화면이 당사자 권한을 확인한다.
  if (!auto && !onboardingRequired && currentMode && currentMode !== mode) {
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
  if (auto) setAutoLogin(response, false);
  else setLoggedOut(response, false);
  writeSessionTokensToResponse(response, owner, owner.user);
  writeSignupNoticeToResponse(response, isNewMember ? owner.user.id : null);
  clearOAuthStateCookieFromResponse(response);
  return response;
}
