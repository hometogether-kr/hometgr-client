import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

/**
 * 세션 쿠키
 *
 * 토큰은 브라우저 JavaScript가 읽을 수 없도록 httpOnly 쿠키에만 보관합니다.
 * (API 문서 권장: refresh token을 localStorage/sessionStorage/IndexedDB에 두지 않음)
 */
const ACCESS_TOKEN_COOKIE = "ht_access_token";
const REFRESH_TOKEN_COOKIE = "ht_refresh_token";
const DISPLAY_NAME_COOKIE = "ht_display_name";
const SIGNUP_NOTICE_COOKIE = "ht_signup_notice";
const OAUTH_STATE_COOKIE = "ht_oauth_state";

/** 카카오 인증 화면을 오가는 동안만 유지하면 되는 값입니다. */
const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;
const REFRESH_TOKEN_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const isProduction = process.env.NODE_ENV === "production";

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  /**
   * 카카오가 외부 origin에서 콜백으로 돌려보내므로 strict를 쓰면 첫 요청에
   * 쿠키가 실리지 않습니다. lax면 top-level GET 이동에는 전송됩니다.
   */
  sameSite: "lax",
  path: "/",
} as const;

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

const IDENTITY_COOKIE_OPTIONS = { ...BASE_COOKIE_OPTIONS, path: "/api/auth/session-identity" };

// 가입 직후의 세션 확인에서만 사용한다. URL에는 가입 여부나 회원번호를 넣지 않는다.
export function writeSignupNoticeToResponse(response: NextResponse, userId: string | null) {
  response.cookies.set(SIGNUP_NOTICE_COOKIE, userId ?? "", {
    ...IDENTITY_COOKIE_OPTIONS,
    maxAge: userId ? 120 : 0,
  });
}

export async function readSignupNotice() {
  return (await cookies()).get(SIGNUP_NOTICE_COOKIE)?.value;
}

// 이름은 화면 표시에만 사용합니다. 서버가 검증한 계정 ID와 일치할 때만 읽습니다.
export async function readSessionDisplayName(userId: string): Promise<string | null> {
  const value = (await cookies()).get(DISPLAY_NAME_COOKIE)?.value;
  const prefix = `${userId}:`;
  if (!value?.startsWith(prefix)) return null;
  const name = value.slice(prefix.length);
  return name.length > 0 && name.length <= 100 ? name : null;
}

export function writeSessionTokensToResponse(
  response: NextResponse,
  { accessToken, refreshToken }: SessionTokens,
  displayUser?: { id: string; name: string | null },
): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, BASE_COOKIE_OPTIONS);
  response.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
  });
  if (displayUser) {
    response.cookies.set(DISPLAY_NAME_COOKIE, `${displayUser.id}:${displayUser.name ?? ""}`, {
      ...IDENTITY_COOKIE_OPTIONS,
      maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
    });
  }
}

export function clearSessionTokensFromResponse(response: NextResponse): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", { ...BASE_COOKIE_OPTIONS, maxAge: 0 });
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", { ...BASE_COOKIE_OPTIONS, maxAge: 0 });
  response.cookies.set(DISPLAY_NAME_COOKIE, "", { ...IDENTITY_COOKIE_OPTIONS, maxAge: 0 });
  writeSignupNoticeToResponse(response, null);
}

export function writeOAuthStateCookieToResponse(
  response: NextResponse,
  rawCookiePair: string,
): void {
  response.cookies.set(OAUTH_STATE_COOKIE, rawCookiePair, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
  });
}

export function clearOAuthStateCookieFromResponse(response: NextResponse): void {
  response.cookies.set(OAUTH_STATE_COOKIE, "", { ...BASE_COOKIE_OPTIONS, maxAge: 0 });
}

/**
 * 세션 쿠키가 있는지만 확인합니다.
 *
 * 토큰의 유효성까지는 알 수 없지만, 첫 HTML을 로그인 상태로 그릴지 판단하는 데는
 * 충분합니다. 실제 계정은 세션 확인 응답으로 확정합니다.
 */
export async function hasSessionCookie(): Promise<boolean> {
  const cookieStore = await cookies();

  return cookieStore.has(ACCESS_TOKEN_COOKIE) || cookieStore.has(REFRESH_TOKEN_COOKIE);
}

export async function readSessionTokens(): Promise<Partial<SessionTokens>> {
  const cookieStore = await cookies();

  return {
    accessToken: cookieStore.get(ACCESS_TOKEN_COOKIE)?.value,
    refreshToken: cookieStore.get(REFRESH_TOKEN_COOKIE)?.value,
  };
}

/**
 * access token은 만료 시각을 알 수 없어 세션 쿠키로 두고,
 * 브라우저를 다시 열었을 때는 refresh token으로 복구합니다.
 */
export async function writeSessionTokens({
  accessToken,
  refreshToken,
}: SessionTokens): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ACCESS_TOKEN_COOKIE, accessToken, BASE_COOKIE_OPTIONS);
  cookieStore.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
  });
}

export async function clearSessionTokens(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.delete(ACCESS_TOKEN_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
  cookieStore.set(DISPLAY_NAME_COOKIE, "", { ...IDENTITY_COOKIE_OPTIONS, maxAge: 0 });
  cookieStore.set(SIGNUP_NOTICE_COOKIE, "", { ...IDENTITY_COOKIE_OPTIONS, maxAge: 0 });
}

/**
 * 백엔드가 발급한 OAuth state 쿠키를 그대로 보관합니다.
 *
 * 콜백에서 백엔드에 다시 돌려줘야 state 검증을 통과할 수 있어, 값을 해석하지 않고
 * `name=value` 문자열 그대로 저장합니다.
 */
export async function writeOAuthStateCookie(rawCookiePair: string): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(OAUTH_STATE_COOKIE, rawCookiePair, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
  });
}

/**
 * `Set-Cookie` 헤더 목록에서 `name=value` 쌍만 뽑아 `Cookie` 헤더 값으로 만듭니다.
 * Path·HttpOnly 같은 속성은 백엔드로 되돌려 보낼 때 필요하지 않습니다.
 */
export function toCookieHeaderValue(setCookieHeaders: readonly string[]): string {
  return setCookieHeaders
    .map((header) => header.split(";", 1)[0].trim())
    .filter(Boolean)
    .join("; ");
}

export async function readOAuthStateCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(OAUTH_STATE_COOKIE)?.value;
}

export async function clearOAuthStateCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(OAUTH_STATE_COOKIE);
}
