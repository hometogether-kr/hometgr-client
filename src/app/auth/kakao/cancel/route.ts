import { NextResponse } from "next/server";

import { AUTH_MODE_COOKIE } from "@/domains/user";
import { cancelAttempt, clearAttempt, readAttempt } from "@/features/kakao-sync/server";
import { clearOAuthStateCookieFromResponse } from "@/shared/api/server";
import { ROUTES } from "@/shared/config";
import { getServerEnv } from "@/shared/config/env.server";
import { AUTH_RETURN_TO_COOKIE } from "@/shared/lib/auth-return";

export async function POST(request: Request) {
  const { APP_BASE_URL } = getServerEnv();
  if (request.headers.get("origin") !== new URL(APP_BASE_URL).origin)
    return new NextResponse(null, { status: 403 });
  const target = new URL(ROUTES.auth.kakaoContinue, APP_BASE_URL);
  const ref = await readAttempt();
  if (ref) {
    const result = await cancelAttempt(ref).catch(() => null);
    if (!result || (!result.ok && result.status !== 404)) {
      target.searchParams.set("reason", "retry");
      return NextResponse.redirect(target, 303);
    }
  }
  target.searchParams.set("reason", "cancelled");
  const response = NextResponse.redirect(target, 303);
  clearAttempt(response);
  clearOAuthStateCookieFromResponse(response);
  response.cookies.delete(AUTH_MODE_COOKIE);
  response.cookies.delete(AUTH_RETURN_TO_COOKIE);
  return response;
}
