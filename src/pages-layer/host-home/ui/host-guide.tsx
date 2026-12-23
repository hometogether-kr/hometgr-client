import Image from "next/image";
import Link from "next/link";

import { ROUTES } from "@/shared/config";

import { HostHeader } from "./host-header";
import { Journey } from "./journey";
import { RentLink } from "./rent-link";

import s from "./web.module.css";
const guides = [
  {
    title: "홈투게더 서비스 알아보기",
    description: "개인방은 따로, 생활공간은 함께",
    image: "/images/host-web/guide1.png",
    href: "https://blog.naver.com/home_together_/224417826561",
  },
  {
    title: "방 등록 절차 알아보기",
    description: "방 등록은 어떻게 진행되나요?",
    image: "/images/host-web/guide2.png",
    href: "https://blog.naver.com/home_together_/224420151557",
  },
];

const tips = [
  ["어떤 방을 등록할 수 있나요?", "지금 사는 집의 빈방도 학생의 개인방이 될 수 있어요."],
  ["가구를 새로 사야 하나요?", "집에 있는 가구부터 확인하고 필요한 것만 함께 정해요."],
  ["입주자는 누가 정하나요?", "학생의 소개서를 살펴보고 집주인이 직접 결정해요."],
  ["불편한 일이 생기면요?", "매니저가 양쪽 이야기를 듣고 해결 방법을 함께 찾아요."],
];
export function HostGuidePage() {
  return (
    <div className={s.web}>
      <HostHeader guide />
      <main>
        <section className={s.guide}>
          <h1>집주인 가이드</h1>
          <p>빈방을 내놓기 전 준비할 것부터 학생과 함께 지내는 방법까지 알아보세요.</p>
          <h2>처음이라면</h2>
          <div>
            {tips.map(([q, a], i) => (
              <Link key={q} href={i < 2 ? "#guides" : ROUTES.intro.host + "#host-faq"}>
                <b>{q}</b>
                <p>{a}</p>
              </Link>
            ))}
          </div>
          <h2 id="guides">방 등록부터 입주까지</h2>
          <div>
            {guides.map((g) => (
              <a key={g.title} href={g.href} target="_blank" rel="noreferrer">
                <Image width={276} height={144} loading="eager" alt="" src={g.image} />
                <strong>이용 가이드 ↗</strong>
                <b>{g.title}</b>
                <p>{g.description}</p>
              </a>
            ))}
            {[
              [
                "bedroom",
                "사진 가이드",
                "방 사진 잘 찍는 법",
                "채광과 방 구조가 한눈에 보이도록",
                "낮에 커튼을 열고 방 모서리에서 전체가 보이게 찍어 주세요. 학생이 사용할 가구와 공용 공간도 함께 보여 주세요.",
              ],
              [
                "living",
                "생활 가이드",
                "함께 지킬 생활 규칙 정하기",
                "주방 사용부터 방문객까지",
                "주방 사용과 정리 방법, 세탁 시간, 귀가 시간과 방문객 규칙을 입주 전에 학생과 함께 정해 주세요.",
              ],
            ].map(([image, label, title, subtitle, detail]) => (
              <details key={title}>
                <summary>
                  <Image
                    width={276}
                    height={144}
                    alt=""
                    src={"/images/host-web/" + image + ".png"}
                  />
                  <strong>{label} ⌄</strong>
                  <b>{title}</b>
                  <p>{subtitle}</p>
                </summary>
                <p>{detail}</p>
              </details>
            ))}
          </div>
        </section>
        <Journey guide />
        <section className={s.contact}>
          <div>
            <h3>더 궁금한 점이 있으신가요?</h3>
            <p>방 등록이나 학생과 함께 지내는 일에 대해 매니저에게 물어보세요.</p>
          </div>
          <Link href={ROUTES.intro.host + "#host-faq"}>자주 묻는 질문</Link>
          <a
            className={s.button}
            href="https://pf.kakao.com/_ZgxaxiX"
            target="_blank"
            rel="noreferrer"
          >
            카카오톡으로 문의
          </a>
        </section>
        <div className={s.bottom}>
          <RentLink />
          <Link href={ROUTES.intro.host}>집주인 홈으로 돌아가기</Link>
        </div>
      </main>
    </div>
  );
}
