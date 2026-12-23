import Image from "next/image";

import { Footer } from "@/widgets/footer";

import { HostHeader } from "./ui/host-header";
import { HostServices } from "./ui/host-services";
import { Examples, Film, Questions } from "./ui/interactive";
import { Journey } from "./ui/journey";
import { RentLink } from "./ui/rent-link";

import s from "./ui/web.module.css";

const stories = [
  [
    "김장환 님",
    "74세",
    "처음에는 조금 고민했는데 막상 학생과 함께 지내보니 좋네요. 요즘 학생들은 방에서 잘 나오지 않지만, ",
    "마주치면 이야기도 나눠요.",
    " 아들이 결혼한 후 혼자서 적적했는데 잘 지내고 있습니다.",
  ],
  [
    "한현경 님",
    "71세",
    "학생이 참 예의 바르고 평소 생활하는 모습도 깔끔해요. 처음에는 다른 사람과 함께 생활하는 것이 조금 걱정되기도 했는데, ",
    "서로 배려하면서 지내니 생각보다 훨씬 편하고 좋네요.",
    " 좋은 학생을 소개해 주신 홈투게더에 감사드립니다.",
  ],
  [
    "박상현 · 김현지 님",
    "62세",
    "최근에 정년퇴직을 했는데, 어느 정도 모아둔 돈은 있어도 앞으로의 노후 생활이 걱정되더라고요. 그렇다고 월세를 받을 수 있는 집이 한 채 더 있는 것도 아니고요. ",
    "이사하지 않고도 매달 일정한 수입을 마련할 수 있다는 점이 참 좋았습니다.",
    " 앞으로의 생활에 조금이나마 여유가 생긴 것 같아 만족하고 있어요.",
  ],
];
const prep = [
  [
    "학생 밥도 챙겨 줘야 하나요?",
    "식사는 학생이 알아서 해요",
    "학생의 식사나 빨래를 챙기실 필요 없어요.",
  ],
  [
    "빈방에 짐이 많은데 괜찮을까요?",
    "짐을 모두 비우지 않아도 돼요",
    "학생이 지낼 공간을 먼저 살펴보고, 어떤 짐을 남겨도 될지 함께 정해요.",
  ],
  [
    "침대나 책상이 없어도 될까요?",
    "가구를 미리 사지 마세요",
    "지금 있는 가구를 매니저와 함께 살펴보고, 꼭 필요한 가구만 정해요.",
  ],
];
export function HostHomePage() {
  return (
    <div className={s.web}>
      <HostHeader />
      <main>
        <section className={s.hero}>
          <div aria-hidden="true">
            <span>빈 방</span>
            <Image src="/images/host-web/plus.svg" width={46} height={46} alt="" />
            생활비
          </div>
          <h1>
            <span>비어 있는 방 한 칸,</span>
            <strong>검증된 청년</strong>으로 안심하고,
            <br />
            <strong>매달 생활비</strong>로 여유롭게.
          </h1>
          <RentLink hero />
        </section>
        <section className={s.wrap}>
          <h2 className="text-center">홈투게더 집주인 이야기</h2>
          <div className={s.cards}>
            {stories.map(([name, age, body, bold, end], i) => (
              <article key={name}>
                <Image
                  loading={i === 0 ? "eager" : "lazy"}
                  unoptimized
                  src={"/images/host-web/story" + (i + 1) + ".png"}
                  width={376}
                  height={258}
                  alt=""
                />
                <div>
                  <b>
                    {name}　{age}
                  </b>
                  <p>
                    {body}
                    <strong>{bold}</strong>
                    {end}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <Film news />
        <div className={s.tint}>
          <section className={s.wrap}>
            <strong>빈방 준비</strong>
            <h2>지금 있는 빈방 그대로, 상담부터 받아보세요</h2>
            <div className={s.cards}>
              {prep.map(([question, title, body]) => (
                <article key={question}>
                  <div className={s.art} />
                  <strong>{question}</strong>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </section>
          <HostServices />
        </div>
        <Journey />
        <Film />
        <div className={s.tint}>
          <Examples />
          <section className={s.contact}>
            <div>
              <strong>집주인 전용 상담</strong>
              <h2>우리 집도 등록할 수 있을까요?</h2>
            </div>
            <a href="https://pf.kakao.com/_ZgxaxiX" target="_blank" rel="noreferrer">
              <Image src="/images/host-web/chat.svg" width={42} height={42} alt="" />
              <span>
                카카오톡 채팅 상담<small>홈투게더_집주인</small>
              </span>
            </a>
            <a href="tel:01045879428">
              <Image src="/images/host-web/phone.svg" width={42} height={42} alt="" />
              <span>
                대표 직통 전화 상담<small>010-4587-9428</small>
              </span>
            </a>
          </section>
        </div>
        <Questions />
        <section className={s.banner}>
          <h2>우리 집 빈 방, 한 달에 얼마 받을 수 있을까요?</h2>
          <RentLink />
        </section>
      </main>
      <Footer />
    </div>
  );
}
