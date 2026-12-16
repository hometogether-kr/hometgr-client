"use client";
import Image from "next/image";
import Link from "next/link";

import { useSession } from "@/domains/user";
import { AccountModeSwitch } from "@/features/switch-account-mode";
import { ROUTES } from "@/shared/config";

import s from "./search.module.css";
export function DiscoveryHeader({
  home = false,
  desktop = false,
}: {
  home?: boolean;
  desktop?: boolean;
}) {
  const { isAuthenticated } = useSession();
  return (
    <header className={s.header}>
      <Link href="/">
        <Image
          src="/images/logos/logo-m.svg"
          alt="Home Together"
          width={155}
          height={28}
          priority
        />
      </Link>
      <nav>
        <Link href={desktop ? "#housing" : "/#life"}>생활 안내</Link>
        <Link href={desktop ? "#move-in" : "/#steps"}>입주 과정</Link>
        {(!home || desktop) && <Link href="/#faq">FAQ</Link>}
        <Link href={desktop ? "#listings" : home ? "/rooms" : "#search"}>방 찾기</Link>
      </nav>
      <details>
        <summary aria-label="계정과 메뉴">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
            <path
              d="M3 5h18M3 12h18M3 19h18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </summary>
        <div>
          <Link href={isAuthenticated ? ROUTES.myPage : ROUTES.auth.login}>
            {isAuthenticated ? "마이페이지" : "로그인/회원가입"}
          </Link>
          <AccountModeSwitch />
          <Link href={desktop ? "#housing" : "/#life"}>생활 안내</Link>
          <Link href={desktop ? "#move-in" : "/#steps"}>입주 과정</Link>
          <Link href="/#faq">자주 묻는 질문</Link>
          <Link href={ROUTES.reservations}>예약 관리</Link>
          <Link href={ROUTES.favorites}>관심 목록</Link>
          <Link href={ROUTES.intro.host}>집주인 안내</Link>
          <Link href={ROUTES.support}>고객센터</Link>
        </div>
      </details>
    </header>
  );
}
