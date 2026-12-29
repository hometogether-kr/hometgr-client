import type { Metadata } from "next";
import { cookies } from "next/headers";
import { z } from "zod";

import { AUTH_MODE_COOKIE } from "@/domains/user";
import { lookupAttempt, readAttempt } from "@/features/kakao-sync/server";
import { KakaoSyncResult } from "@/pages-layer/kakao-sync";
import { AUTH_RETURN_TO_COOKIE, parseAuthReturnPath } from "@/shared/lib/auth-return";

export const metadata: Metadata = {
  title: "카카오계정 연결",
  robots: { index: false, follow: false },
  // 취소 폼의 동일 출처 POST에는 Origin을 보존하고 외부 페이지에는 보내지 않는다.
  referrer: "same-origin",
};

const reasonSchema = z.enum(["cancelled", "pending", "account", "retry", "unlink"]);

async function readResult(value: unknown) {
  const reason = reasonSchema.catch("pending").parse(value);
  const ref = await readAttempt();
  if (!ref)
    return {
      reason: reason === "cancelled" ? "cancelled" : "expired",
      missing: [],
      active: false,
    } as const;
  // 토큰이 없는 미완료 가입도 가능하므로 OAuth 시도 증명으로만 상태를 조회한다.
  const attempt = await lookupAttempt(ref).catch(() => null);
  if (!attempt) return { reason: "unavailable", missing: [], active: true } as const;
  const missing = attempt.missing;
  switch (attempt.status) {
    case "CANCELED":
      return { reason: "cancelled", missing: [], active: false } as const;
    case "EXPIRED":
      return { reason: "expired", missing: [], active: false } as const;
    case "COMPLETED":
      return { reason: "saved", missing: [], active: false } as const;
    case "PENDING":
      return {
        reason: reason === "cancelled" ? "pending" : reason,
        missing,
        active: true,
      } as const;
  }
}
export default async function Page({ searchParams }: PageProps<"/auth/kakao/continue">) {
  const jar = await cookies();
  const result = await readResult((await searchParams).reason);
  return (
    <KakaoSyncResult
      {...result}
      returnTo={parseAuthReturnPath(jar.get(AUTH_RETURN_TO_COOKIE)?.value)}
      mode={jar.get(AUTH_MODE_COOKIE)?.value === "host" ? "host" : "guest"}
    />
  );
}
