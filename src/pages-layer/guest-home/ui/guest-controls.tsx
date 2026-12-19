"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { useSession } from "@/domains/user";
import { AccountModeSwitch } from "@/features/switch-account-mode";
import { ROUTES } from "@/shared/config";
import { GnbMobile } from "@/widgets/gnb-mobile";

import s from "./web.module.css";

export function GuestHeader() {
  const { isAuthenticated, isLoading } = useSession();
  return (
    <div className="sticky top-0 z-40 bg-white">
      <div className="md:hidden">
        <GnbMobile variant="logo" />
      </div>
      <header className={s.header}>
        <Link href={ROUTES.home}>
          <Image src="/images/guest-web/logo.svg" alt="Home Together" width={155} height={28} />
        </Link>
        <nav aria-label="주 메뉴">
          <a href="#about">홈투게더 소개</a>
          <Link href={ROUTES.rooms}>방 찾기</Link>
          <a href="#guest-faq">FAQ</a>
        </nav>
        {isAuthenticated ? (
          <>
            <AccountModeSwitch />
            <Link href={ROUTES.myPage}>마이페이지</Link>
          </>
        ) : (
          <>
            <Link className={s.switch} href={ROUTES.intro.host}>
              집주인 전용
            </Link>
            {!isLoading && (
              <>
                <Link href={ROUTES.auth.login}>로그인</Link>
                <Link className={s.primary} href={ROUTES.auth.login}>
                  회원가입
                </Link>
              </>
            )}
          </>
        )}
      </header>
    </div>
  );
}

export function RoomNotice() {
  const [kind, setKind] = useState("대학교");
  return (
    <section className={s.notice}>
      <h2>원하시는 곳에 방이 없나요?</h2>
      <p>
        해당 지역에 매물이 나오면 <b>알림톡</b>으로 알려드립니다.
      </p>
      <div className={s.fields}>
        <div>
          <div role="group" aria-label="알림 기준">
            {["대학교", "희망 지역"].map((label) => (
              <button
                type="button"
                key={label}
                aria-pressed={kind === label}
                onClick={() => setKind(label)}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            key={kind}
            aria-label={kind}
            autoComplete="off"
            placeholder={
              kind === "대학교" ? "대학교 이름을 입력해 주세요" : "희망 지역을 입력해 주세요"
            }
          />
        </div>
        <label>
          전화번호
          <input type="tel" autoComplete="off" placeholder="010-0000-0000" />
        </label>
        <button className={s.primary} type="button" disabled aria-describedby="notice-status">
          새 매물 소식 받기
        </button>
      </div>
      <small id="notice-status">알림 신청 준비 중입니다. 입력한 정보는 전송되지 않습니다.</small>
    </section>
  );
}
