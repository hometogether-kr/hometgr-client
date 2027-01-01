import { z } from "zod";

import { ROUTES } from "@/shared/config";
import { parseAuthReturnPath } from "@/shared/lib/auth-return";

import type { ReturnTarget } from "../api/attempt.schema";
import { memberLoginTarget } from "./member-login";

function target(path: string | null): ReturnTarget | null {
  const safe = parseAuthReturnPath(path);
  if (!safe) return null;
  const { pathname, searchParams } = new URL(safe, "https://app.invalid");
  const listing = /^\/rooms\/([^/]+)(?:\/(?:reservations|contracts)\/new)?\/?$/.exec(pathname);
  if (listing && z.uuid().safeParse(listing[1]).success) return { kind: "listing", id: listing[1] };
  const draftId = z.uuid().safeParse(searchParams.get("draftId"));
  if (/^\/listing\/new\/steps\/(?:[1-9]|10)\/?$/.test(pathname) && draftId.success)
    return { kind: "hostDraft", id: draftId.data };
  return null;
}

export function attemptTarget(path: string | null, authenticated: boolean) {
  const destination = target(path);
  // 서버는 이미 로그인한 소유자의 초안만 복귀 대상으로 받는다.
  if (destination?.kind === "hostDraft" && !authenticated) return undefined;
  return destination ?? undefined;
}

export function completedPath(
  path: string | null,
  confirmed: ReturnTarget | null | undefined,
  options?: { resumeApplication: boolean },
): string | null {
  const original = target(path);
  if (confirmed?.kind === "listing") {
    // 기존 회원이 직접 로그인으로 전환했을 때도 서버가 확인한 동일 매물의 신청 화면만 연다.
    if (
      options?.resumeApplication &&
      original?.kind === "listing" &&
      original.id === confirmed.id
    ) {
      const application = memberLoginTarget(path);
      if (application) return application.returnTo;
    }
    return ROUTES.roomDetail(confirmed.id);
  }
  if (confirmed?.kind === "hostDraft") {
    return original?.kind === "hostDraft" && original.id === confirmed.id
      ? path
      : ROUTES.listing.step(1, confirmed.id);
  }
  if (original?.kind === "hostDraft") return ROUTES.listing.start;
  if (original?.kind === "listing") return ROUTES.roomDetail(original.id);
  return parseAuthReturnPath(path);
}
