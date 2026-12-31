"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { isNotificationEntry, notificationTarget } from "@/features/kakao-sync";
import { ROUTES } from "@/shared/config";

import { SyncShell } from "./sync-screen";

const LAST_ATTEMPT = "ht_notification_login";

function claimEntry() {
  const url = new URL(window.location.href);
  const target = notificationTarget(url.pathname + url.search);
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (!target || !isNotificationEntry(entry, url, document.referrer)) return null;

  // 콜백 직후 쿠키가 유실돼도 같은 탭에서 인증을 반복하지 않는다.
  try {
    const last = sessionStorage.getItem(LAST_ATTEMPT);
    if (last) {
      const [time, path] = last.split("|");
      if (path === target.returnTo && Date.now() - Number(time) < 60_000) return null;
    }
    sessionStorage.setItem(LAST_ATTEMPT, Date.now() + "|" + target.returnTo);
    return target.returnTo;
  } catch {
    // 재시도 방지를 보장할 수 없으면 직접 로그인만 제공한다.
    return null;
  }
}

// 세션이 없는 카카오톡 상세 진입에서만 확인 중 화면을 표시한다.
export function NotificationLogin({ children }: { children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const [skipped, setSkipped] = useState(false);
  useEffect(() => {
    // 실제 표시되는 문서에서만 제출한다. 화면 이동이나 미리 렌더링 중에는 시작하지 않는다.
    const frame = window.requestAnimationFrame(() => {
      if (!input.current?.form) return;
      const returnTo = claimEntry();
      if (!returnTo) {
        setSkipped(true);
        return;
      }
      input.current.value = returnTo;
      input.current.form.submit();
    });
    // 뒤로가기로 이 문서가 복원되면 자동 제출하지 않고 직접 로그인 링크를 보여준다.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) setSkipped(true);
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  if (skipped) return children;
  return (
    <SyncShell>
      <p role="status">로그인 상태를 확인하고 있어요.</p>
      <form hidden method="post" action={ROUTES.auth.kakaoStart}>
        <input type="hidden" name="action" value="notification" />
        <input ref={input} type="hidden" name="returnTo" />
      </form>
    </SyncShell>
  );
}
