"use client";
import Image from "next/image";
import Link from "next/link";

import { useAccountMode, useSession } from "@/domains/user";
import { useKakaoAutoLogin } from "@/features/kakao-sync";
import { ROUTES } from "@/shared/config";

import s from "./web.module.css";

export function HostHeader({ guide = false }: { guide?: boolean }) {
  const { isAuthenticated } = useSession();
  const { setMode } = useAccountMode();
  const autoLogin = useKakaoAutoLogin();
  const href =
    isAuthenticated || autoLogin.enabled
      ? ROUTES.listing.start
      : ROUTES.auth.login +
        "?" +
        new URLSearchParams({ mode: "host", returnTo: ROUTES.listing.start }).toString();
  return (
    <header className={s.header}>
      <nav className={s.wrap} aria-label="집주인 메뉴">
        <Link href={ROUTES.intro.host}>
          <Image src="/images/host-web/logo.svg" alt="Home Together" width={155} height={28} />
        </Link>
        <Link href={ROUTES.intro.hostGuide} aria-current={guide ? "page" : undefined}>
          집주인 가이드
        </Link>
        <Link href={ROUTES.intro.host + "#host-faq"}>자주 묻는 질문</Link>
        <div className={s.headerActions}>
          <Link className={s.guestMode} onClick={() => setMode("guest")} href={ROUTES.intro.guest}>
            게스트 모드
          </Link>
          <Link className={s.button} onClick={() => setMode("host")} href={href}>
            집주인 시작하기
          </Link>
        </div>
      </nav>
    </header>
  );
}
