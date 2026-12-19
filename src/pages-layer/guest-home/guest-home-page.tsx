import Image from "next/image";
import Link from "next/link";

import type { MockRoomSourceOptions } from "@/features/preview-rooms";
import { ROUTES } from "@/shared/config";
import { Footer } from "@/widgets/footer";

import { GuestBenefits } from "./ui/guest-benefits";
import { GuestHeader, RoomNotice } from "./ui/guest-controls";
import { GuestHero } from "./ui/guest-hero";
import { GuestProperties } from "./ui/guest-properties";
import { GuestQuestions } from "./ui/guest-questions";

import s from "./ui/web.module.css";

export function GuestHomePage({ previewOptions }: { previewOptions?: MockRoomSourceOptions }) {
  return (
    <div className={s.home}>
      <GuestHeader />
      <main>
        <GuestHero previewOptions={previewOptions} />
        {previewOptions ? (
          <p id="guest-properties" className="site-container py-8">
            모의 검색 미리보기 · 지역 선택 후 검색해 주세요.
          </p>
        ) : (
          <GuestProperties />
        )}
        <Link href={ROUTES.intro.host} className={s.host}>
          <span aria-hidden="true" />
          <div>
            우리 집 빈방으로 임대수익 얻고 싶다면?<strong>집주인 페이지 둘러보기</strong>
          </div>
        </Link>
        <GuestBenefits />
        <GuestQuestions />
        <RoomNotice />
      </main>
      <Footer className={s.footer} />
      <a
        href="https://pf.kakao.com/_BKlhX/chat"
        target="_blank"
        rel="noopener noreferrer"
        className={s.chat}
        aria-label="카카오톡으로 문의하기 (새 탭)"
      >
        <span>
          궁금한 점이 있나요?<strong>카카오톡으로 문의하기</strong>
        </span>
        <Image src="/images/guest-web/kakao.svg" alt="" width={34} height={32} />
      </a>
    </div>
  );
}
