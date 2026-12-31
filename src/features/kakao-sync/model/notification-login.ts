import { z } from "zod";

import { ROUTES } from "@/shared/config";
import { parseAuthReturnPath } from "@/shared/lib/auth-return";

export function isKakaoTalk(userAgent: string | null) {
  return /\bKAKAOTALK\b/i.test(userAgent ?? "");
}

// 알림에는 별도 표식이 없다. 조회용 상세 주소만 복원하고 신청·편집·추적 파라미터는 버린다.
export function notificationTarget(value: unknown) {
  const path = parseAuthReturnPath(value);
  if (!path) return null;
  const [pathname] = path.split(/[?#]/, 1);
  const match = /^\/(host\/)?(reservations|contracts)\/([^/]+)$/.exec(pathname);
  if (!match || !z.uuid().safeParse(match[3]).success) return null;

  const mode = match[1] ? "host" : "guest";
  const id = match[3];
  if (match[2] === "reservations") {
    const detail = mode === "host" ? ROUTES.hostReservationDetail : ROUTES.reservationDetail;
    return { mode, returnTo: detail(id) };
  }
  const detail = mode === "host" ? ROUTES.contracts.hostDetail : ROUTES.contracts.studentDetail;
  const view = new URL(path, "https://app.invalid").searchParams.get("view");
  return { mode, returnTo: detail(id) + (view === "document" ? "?view=document" : "") };
}

export function isNotificationEntry(
  navigation: Pick<PerformanceNavigationTiming, "type" | "name"> | undefined,
  url: URL,
  referrer: string,
) {
  if (navigation?.type !== "navigate" || new URL(navigation.name).pathname !== url.pathname)
    return false;
  return !referrer || new URL(referrer).origin !== url.origin;
}
