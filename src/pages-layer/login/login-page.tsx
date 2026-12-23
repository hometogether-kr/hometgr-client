"use client";

import Image from "next/image";
import Link from "next/link";

import { useAccountMode } from "@/domains/user";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";

export interface LoginPageProps {
  onKakaoLogin?: () => void;
  onExplore?: () => void;
}

export function LoginPage({ onKakaoLogin, onExplore }: LoginPageProps) {
  const { homeHref } = useAccountMode();
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="mx-auto flex h-16 w-[var(--site-content-width)] items-center md:h-[60px] md:w-[min(calc(100%-64px),1280px)] md:gap-[107px]">
        <Link href={homeHref} aria-label="홈투게더 홈">
          <Image
            src="/images/login/wordmark.svg"
            alt=""
            width={177}
            height={32}
            className="w-[177.492px] md:hidden"
          />
          <span className="hidden h-10 w-[152px] items-center gap-3 pl-[7px] text-label-1 font-bold whitespace-nowrap text-primary-600 md:flex">
            <Image src="/images/login/mark.svg" alt="" width={30} height={30} />
            Home Together
          </span>
        </Link>
        <nav aria-label="주 메뉴" className="hidden flex-1 items-center gap-3 text-label-1 md:flex">
          <Link className="p-2.5 text-primary-500" href={homeHref}>
            서비스 소개
          </Link>
          <Link className="p-2.5" href={ROUTES.roomMap}>
            방 찾기
          </Link>
          <a href="#kakao-login" className="ml-auto p-2.5">
            로그인/회원가입
          </a>
          <Link href={ROUTES.support} className="p-2.5">
            고객센터
          </Link>
        </nav>
      </header>
      <main className="mx-auto flex w-full flex-1 flex-col items-center justify-between gap-7 px-6 pt-8 pb-[max(28px,env(safe-area-inset-bottom))] text-center md:justify-center md:py-7">
        <div className="flex w-full max-w-[480px] flex-col items-center gap-6 pt-[clamp(20px,10.7dvh,90px)] md:gap-7 md:pt-0">
          <picture>
            <source media="(min-width: 768px)" srcSet="/images/login/welcome-desktop.svg" />
            <Image
              src="/images/login/welcome-mobile.svg"
              alt=""
              width={103}
              height={56}
              className="h-auto w-[103.2px] md:w-[129px]"
            />
          </picture>
          <h1 className="text-title-3 font-semibold tracking-[-0.01em] text-grayscale-900 md:text-display-2 md:font-bold md:tracking-[-0.02em]">
            함께 사는 일상,
            <br />
            여기서 시작해요
          </h1>
          <p className="text-body-1 text-grayscale-600">
            홈투게더는 카카오 계정으로
            <br />
            간편하게 시작할 수 있어요.
          </p>
        </div>
        <div className="flex w-full max-w-[360px] flex-col gap-2.5">
          <BtnCta
            id="kakao-login"
            variant="kakao"
            size="mobile"
            onClick={onKakaoLogin}
            className="h-14 gap-2.5 font-medium [&_img]:size-[22px]"
            leftIcon={<Image src="/images/login/kakao.svg" alt="" width={22} height={22} />}
          >
            카카오로 시작하기
          </BtnCta>
          <BtnCta
            variant="stroke"
            size="mobile"
            className="border-grayscale-200 font-medium"
            onClick={onExplore}
          >
            서비스 둘러보기
          </BtnCta>
          <p className="text-label-1 font-medium text-grayscale-600">
            처음 이용하시는 분은 인증 후 가입을 이어가요.
          </p>
        </div>
      </main>
    </div>
  );
}
