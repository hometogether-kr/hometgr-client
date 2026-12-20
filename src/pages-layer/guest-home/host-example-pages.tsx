import Image from "next/image";
import Link from "next/link";

import { reviewPath, rulesPath } from "./model/host-examples";
import { HostCard, ProfileIcon } from "./ui/host-card";
import { ProfileBackLink } from "./ui/profile-back-link";

import s from "./ui/profiles.module.css";

const reviews = [
  ["개인 시간", "방에서 공부할 때는 먼저 문자로 연락해 주셔서\n시험 기간에도 집중하기 좋았어요."],
  [
    "공용공간",
    "아침에는 욕실 사용 시간이 겹쳤어요. 수업 시간을\n미리 알려 드리니 준비하기 한결 편해졌어요.",
  ],
  [
    "함께한 일상",
    "도서관에서 빌려 오신 책을 식탁에 두고 가끔\n서로 읽은 이야기를 나눈 게 기억에 남아요.",
  ],
  [
    "입주 전 알아둘 점",
    "저녁에는 집이 조용한 편이에요. 늦게 통화할 일이\n많다면 서로 편한 시간을 먼저 얘기해 보세요.",
  ],
];
export function HostReviewPage() {
  return (
    <main className={s.reviews}>
      <header>
        <ProfileBackLink href="/#host-examples">←　돌아가기</ProfileBackLink>
      </header>
      <div className={s.columns}>
        <div>
          <HostCard index={0} />
          <Link href={rulesPath}>생활규칙 확인하기　→</Link>
        </div>
        <section>
          <h1>
            생활 리뷰{" "}
            <span className={s.rating}>
              <ProfileIcon name="star" />
              4.5 (4)
            </span>
          </h1>
          <p>디자인 예시입니다. 실제 평점과 후기가 아닙니다.</p>
          {reviews.map(([title, body]) => (
            <div key={title}>
              <h2>{title}</h2>
              <p>{body}</p>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
const rules = [
  [
    "함께 지낼 분",
    "동거인과 호스트의 일과, 선호하는 교류와 중요하게 여기는 점, 이미 키우는 반려동물을 확인해요.",
  ],
  [
    "주방·욕실",
    "자유 조리, 간단 조리, 사용 불가 중 어디에 해당하는지와 냉장고 칸, 식기 제공, 욕실 사용 인원을 확인해요.",
  ],
  ["개인방·귀가", "잠금장치와 출입 원칙, 귀가 제한과 늦은 시간 주의사항을 확인해요."],
  [
    "세탁·청소",
    "세탁 가능 시간과 방식을 살펴보세요. 내 방과 사용한 욕실은 원래 상태로 정리하고 추가 분담은 미리 합의해요.",
  ],
  ["공통 원칙", "외부인 방문, 게스트의 반려동물 동반, 실내 흡연은 허용하지 않아요."],
];
export function HostRulesPage() {
  return (
    <main className={s.rules}>
      <header>
        <ProfileBackLink href={reviewPath}>‹　뒤로</ProfileBackLink>
        <Link href="/">
          <Image src="/images/guest-web/logo.svg" alt="Home Together" width={155} height={28} />
        </Link>
      </header>
      <h1>호스트와 생활규칙</h1>
      <p>
        가볍게 인사하고 각자 쉬는 생활도 가능해요. 집마다 다른 아래 항목을 방문 전에 확인하세요.
      </p>
      <Image
        src="/images/guest-web/profile-walk.png"
        width={760}
        height={290}
        alt="단지 안의 귀갓길"
      />
      <small>생활 예시 이미지 · 실제 매물 사진 아님</small>
      {rules.map(([title, body]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
      <ProfileBackLink href={reviewPath}>조건 확인하고 돌아가기</ProfileBackLink>
    </main>
  );
}
