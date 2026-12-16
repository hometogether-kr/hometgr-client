import Image from "next/image";

import { DiscoveryHeader, Resume, SearchBox } from "@/features/discover-rooms";
import { GuestRegionForm } from "@/features/request-guest-region";
import { StartHostListingLink } from "@/features/start-host-listing";
import { Icon } from "@/shared/ui/icons";
import { Footer } from "@/widgets/footer";

import { FAQs } from "./model/life";
import { DesktopListings, ProfileRules } from "./ui/desktop-rooms";

import s from "./ui/desktop.module.css";

const steps = [
  { title: "방 문의", description: "관심 있는 방을 알려주세요." },
  { title: "소개·조건 확인", description: "서로의 소개와 생활조건을 확인해요." },
  { title: "집 방문", description: "집과 함께 지낼 분을 직접 만나요." },
  { title: "계약·입주", description: "확인을 마친 뒤 서로 동의해 진행해요." },
];
const roles = [
  {
    title: "집과 생활정보 확인",
    description: "집·호스트·공간 이용 정보를 확인하고 정리해요.",
    icon: "fact_check",
  },
  {
    title: "방문과 입주 안내",
    description: "방문 일정을 조율하고 계약·입주를 안내해요.",
    icon: "calendar_month",
  },
  {
    title: "거주 중 소통 지원",
    description: "생활 문의를 받고 필요한 내용을 호스트와 조율해요.",
    icon: "forum",
  },
];

// 출처 및 공개 동의를 모두 확인한 원문만 이 위치에 연결한다.
const published: readonly { id: string; text: string; source: string }[] = [];
function Reviews() {
  if (!published.length) return null;
  return (
    <section id="reviews">
      <h2>먼저 지낸 분들의 이야기</h2>
      <div className={s.three}>
        {published.slice(0, 3).map((review) => (
          <blockquote key={review.id}>
            <p>{review.text}</p>
            <cite>{review.source}</cite>
          </blockquote>
        ))}
      </div>
    </section>
  );
}
export function DesktopLanding() {
  return (
    <>
      <DiscoveryHeader home desktop />
      <main className={s.page}>
        <section className={s.hero} id="hero">
          <div className={s.intro}>
            <h1>
              내 방은 편하게.
              <br />
              생활은 <em>여유롭게.</em>
            </h1>
            <p>공간도, 함께 지낼 분도. 입주 전에 직접 확인하세요.</p>
            <SearchBox desktopHero />
            <a href="#move-in" className={s.more}>
              입주 과정 보기 <Icon name="arrow_downward" size={18} />
            </a>
          </div>
          <Image
            src="/images/guest-landing/imgFrame256.png"
            width={1620}
            height={1080}
            priority
            sizes="(max-width: 1280px) 55vw, 690px"
            alt="넓은 소파와 TV가 있는 아파트 거실"
          />
        </section>
        <section id="housing">
          <h2 id="life">단지 안의 집에서, 여유로운 생활.</h2>
          <div className={s.housing}>
            <figure>
              <Image
                src="/images/guest-landing/imgFrame251.png"
                width={4032}
                height={3024}
                sizes="(max-width: 1280px) 66vw, 792px"
                alt="큰 창으로 빛이 들어오는 거실"
              />
              <figcaption>여유 있는 거실</figcaption>
            </figure>
            <figure>
              <Image
                unoptimized
                src="/images/guest-life/arrival.webp"
                width={512}
                height={512}
                alt="단지 보행로를 걷는 모습"
              />
              <figcaption>
                단지 안의 귀갓길 <small>생활 예시 · 생성 이미지</small>
              </figcaption>
            </figure>
          </div>
        </section>
        <ProfileRules />
        <DesktopListings />
        <section id="move-in" className={s.process}>
          <h2 id="steps">직접 보고, 만나보고 결정하세요.</h2>
          <ol>
            {steps.map(({ title, description }, i) => (
              <li key={title}>
                <span>0{i + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
          <p className={s.note}>문의만으로 계약이 확정되지 않아요.</p>
        </section>
        <section id="support" className={s.support}>
          <h2>
            입주 준비부터 거주하는 동안까지,
            <br />
            홈투게더가 함께합니다.
          </h2>
          <ul className={s.three}>
            {roles.map(({ title, description, icon }) => (
              <li key={title}>
                <Icon name={icon} size={36} />
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </section>
        <Reviews />
        <section className={s.faq} id="faq">
          <h2>자주 묻는 질문</h2>
          <div>
            {FAQs.map(([q, a]) => (
              <details key={q} name="desktop-faq">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section id="search-end" aria-label="방 찾기와 상담" className={s.end}>
          <Resume desktop />
        </section>
        <details id="region-request" className={s.extras}>
          <summary>원하는 지역 요청과 방 등록</summary>
          <GuestRegionForm />
          <StartHostListingLink className={s.more}>홈투게더에 방 등록하기</StartHostListingLink>
          <a href="https://pf.kakao.com/_BKlhX" target="_blank" rel="noopener noreferrer">
            카카오 채널 추가
          </a>
        </details>
      </main>
      <Footer />
    </>
  );
}
