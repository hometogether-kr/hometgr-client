import Image from "next/image";
import Link from "next/link";

import { DiscoveryHeader, FeaturedRooms, Resume, SearchBox } from "@/features/discover-rooms";
import { GuestRegionForm } from "@/features/request-guest-region";
import { StartHostListingLink } from "@/features/start-host-listing";
import { Footer } from "@/widgets/footer";

import { conditions, FAQs, steps } from "./model/life";

import s from "./ui/life.module.css";

function Picture({
  name,
  caption,
  early = false,
}: {
  name: string;
  caption?: string;
  early?: boolean;
}) {
  return (
    <figure>
      <Image
        width={name === "living" ? 1536 : 512}
        height={name === "living" ? 1024 : 512}
        unoptimized
        loading={early ? "eager" : "lazy"}
        src={`/images/guest-life/${name}.webp`}
        alt={caption ? "" : "개인방에서 공부하는 모습 예시"}
      />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
function Rows({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <dl className={s.rows}>
      {items.map(([title, text]) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
const chat = "https://pf.kakao.com/_BKlhX/chat";
function Advice({ label }: { label: string }) {
  return (
    <a className={s.link} href={chat} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  );
}

export function LifeLanding() {
  return (
    <>
      <DiscoveryHeader home />
      <main className={s.life}>
        <section className={s.hero}>
          <div className={s.heroGrid}>
            <header>
              <p>학교·직장 가까운 아파트에서</p>
              <h1>
                내 방은 편하게.
                <br />
                생활은 넓게.
              </h1>
              <p>
                집주인이 함께 사는 아파트의 개인방.
                <br />
                함께 쓸 공간과 생활규칙을 미리 확인해요.
              </p>
            </header>
            <div className={s.pair}>
              <Picture name="bedroom" early caption="내가 쓰는 개인방" />
              <div>
                <Picture name="living" early caption="함께 쓰는 거실과 식탁" />
                <p>
                  공용공간의 이용 범위는
                  <br />
                  집마다 달라요.
                </p>
              </div>
            </div>
            <SearchBox hero />
          </div>
          <small>공간과 인물 사진은 생활을 보여주기 위한 생성 이미지예요.</small>
        </section>
        <section className={s.stories}>
          <h2>
            먼저 살아본<span className={s.break}> </span>사람들의 일상
          </h2>
          <div className={s.story}>
            <Picture name="study" />
            <div className={s.stack}>
              <h4>생활 이야기 준비 중</h4>
              <p>
                개인 시간부터 공용공간 사용까지, 생활 모습을 자세히 전할 이야기를 준비하고 있어요.
                먼저 집의 공간과 생활조건을 살펴보세요.
              </p>
              <ol>
                {["혼자 보내는 시간", "호스트와의 거리", "공용공간 사용", "입주 전 알아둘 점"].map(
                  (t, i) => (
                    <li key={t}>
                      {i + 1}　{t}
                    </li>
                  ),
                )}
              </ol>
              <a className={s.link} href="#life">
                집의 공간 살펴보기
              </a>
            </div>
          </div>
        </section>
        <section id="life">
          <header>
            <p>공간과 일상</p>
            <h2>
              내 방에서 시작해,
              <br />
              집으로 넓어지는 하루.
            </h2>
            <p>
              밥은 식탁에서, 휴식은 거실에서.
              <br />
              혼자 있고 싶은 시간은 내 방에서.
            </p>
          </header>
          <div className={s.scale}>
            <Picture name="studio" caption="하나의 방에 모였던 생활" />
            <Picture name="living" caption="내 방은 따로, 생활은 더 넓게" />
          </div>
          <div className={s.stack}>
            <h3>집에 돌아온 뒤의 시간을 상상해 보세요.</h3>
            <p>같은 집의 공간과 생활 장면을 이어서 보여드려요.</p>
          </div>
          <div className={s.day}>
            <Picture name="arrival" caption="하루를 마치고 집으로" />
            <Picture name="entry" caption="들어와 한숨 돌리고" />
            <Picture name="dining" caption="식탁과 거실에서 내 속도로" />
            <Picture name="study" caption="혼자 쉬고 싶은 시간은 내 방에서" />
          </div>
          <a className={s.link} href="#people">
            함께 살 분과 생활규칙 보기
          </a>
        </section>
        <section id="people" className={s.people}>
          <header>
            <p>함께 살 사람과 생활조건</p>
            <h2>
              함께 살 분을 알아보고,
              <br />
              각자의 생활을 <span className={s.wide}>미리 </span>맞춰보세요.
            </h2>
            <p>
              누구와 살지, 어디까지 함께 쓸지.
              <br />
              입주 전에 확인하고 서로 결정해요.
            </p>
          </header>
          <div className={s.host}>
            <Picture name="reading" caption="각자의 시간을 존중하는 생활 · 생성 이미지" />
            <div className={s.stack}>
              <h3>함께 살기 전에 이야기해요</h3>
              <p>함께 사는 분들의 구성, 평소 생활시간, 편안한 교류 방식까지 확인하고 선택하세요.</p>
              <Rows
                items={[
                  ["함께 사는 분", "누구와 함께 지내게 되나요?"],
                  ["평소 생활", "생활시간과 교류 방식은 어떤가요?"],
                  ["각자의 시간", "개인방 출입과 사생활 기준을 확인해요."],
                ]}
              />
              <p>
                식사나 대화에 늘 함께해야 하는 의무는 없어요. 돌봄이나 가사노동을 조건으로 거주하는
                서비스도 아니에요.
              </p>
            </div>
          </div>
          <div className={s.stack}>
            <h3>내 생활과 맞는지 먼저 확인해요</h3>
            <div className={s.rules}>
              {[
                ["주방", "어디까지 조리할 수 있나요?"],
                ["욕실", "누구와, 몇 명이 함께 쓰나요?"],
                ["귀가", "늦은 귀가 때 지킬 약속이 있나요?"],
                ["개인방", "출입 기준과 잠금장치는 어떤가요?"],
              ].map(([t, p]) => (
                <div key={t}>
                  <h4>{t}</h4>
                  <p>{p}</p>
                </div>
              ))}
            </div>
            <details className={s.more}>
              <summary>생활조건 전체 보기</summary>
              <Rows items={conditions} />
            </details>
          </div>
          <div className={s.stack}>
            <b>모든 집에서 함께 지키는 약속</b>
            <div className={s.common}>
              <span>외부인 방문 불가</span>
              <span>게스트 반려동물 동반 불가</span>
              <span>실내 흡연 불가</span>
            </div>
            <p>호스트가 기르는 반려동물 유무는 별도로 확인해요.</p>
          </div>
          <a className={s.link} href="#rooms">
            방과 입주조건 보기
          </a>
        </section>
        <section id="rooms">
          <header>
            <p>나에게 맞는 방 찾기</p>
            <h2>
              내가 다니는 곳 가까이,
              <br />
              이런 일상이 있는 집을<span className={s.wide}> 찾아보세요</span>.
            </h2>
            <p>장소와 입주 일정, 생활조건으로 골라보세요.</p>
          </header>
          <SearchBox />
          <FeaturedRooms />
        </section>
        <section id="steps" className={s.steps}>
          <header>
            <p>문의부터 입주까지</p>
            <h2>
              마음에 드는 방을 찾았다면,
              <br />
              만나보고 결정하세요.
            </h2>
            <p>
              소개와 생활조건을 확인하고,
              <br />
              집과 함께 살 분을 만나보세요.
            </p>
          </header>
          <div className={s.table}>
            <div>
              <b>진행 단계</b>
              <b>내가 하는 일</b>
              <b>홈투게더가 돕는 일</b>
            </div>
            {steps.map(([n, t, me, team]) => (
              <div key={n}>
                <h4>
                  {n}　{t}
                </h4>
                <div>
                  <span>나　</span>
                  {me}
                </div>
                <div>
                  <span>홈투게더　</span>
                  {team}
                </div>
              </div>
            ))}
          </div>
          <p>
            문의만으로 계약이 확정되지 않아요.
            <br />
            게스트와 호스트가 서로 선택할 수 있어요.
          </p>
        </section>
        <section>
          <header>
            <p>홈투게더가 하는 일</p>
            <h2>
              입주 전의 확인부터,
              <br />
              살고 있는 동안의 연락까지.
            </h2>
            <p>
              집을 고를 때도, 생활 중 궁금한 일이 생겼을 때도.
              <br />
              홈투게더가 맡는 일을 확인해 보세요.
            </p>
          </header>
          <div className={s.work}>
            {[
              ["입주 전에", "방과 생활조건을 확인하고, 서로의 소개와 방문·계약 절차를 안내해요."],
              [
                "살고 있는 동안",
                "생활 중 궁금한 점과 불편을 접수하고, 필요한 내용을 호스트와 조율해요.",
              ],
              ["연장하거나 퇴실할 때", "계약조건에 따라 필요한 절차와 납부·정산 사항을 안내해요."],
            ].map(([t, p]) => (
              <div key={t}>
                <h4>{t}</h4>
                <p>{p}</p>
              </div>
            ))}
          </div>
          <div className={s.stack}>
            <h3>누가 어떤 일을 하나요?</h3>
            <Rows
              items={[
                ["직접 안내", "상호 소개·문의 접수·계약 및 정산 절차"],
                ["호스트와 조율", "공용공간 사용·생활 불편·시설 문제"],
                ["계약에 따라 확인", "계약 변경·비용 부담·보증금 반환 조건"],
              ]}
            />
          </div>
          <details className={s.more}>
            <summary>관리 범위와 문의 방법 보기</summary>
            <p>
              시설 문제나 불편이 생기면 발생 시점과 상황을 알려주세요. 호스트와 조율하고, 수리와
              비용 부담은 계약조건을 확인해 안내해요.
            </p>
            <Advice label="카카오 채널로 문의하기" />
          </details>
        </section>
        <section id="faq" className={s.faq}>
          <div>
            <h2>
              궁금한 점을
              <br />
              먼저 확인해 보세요.
            </h2>
            <p>질문을 누르면 답변을 볼 수 있어요.</p>
            <Advice label="더 궁금한 점 상담하기" />
          </div>
          <div>
            {FAQs.map(([q, a]) => (
              <details name="life-faq" key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className={s.final}>
          <header>
            <h2>
              내가 다니는 곳 가까이,
              <br />내 생활이 편안해지는 집을<span className={s.wide}> 찾아보세요</span>.
            </h2>
            <p>원하는 장소와 생활조건에서 시작해 보세요.</p>
          </header>
          <Resume />
          <div className={s.end}>
            <Link href="/">
              <Image src="/images/logos/logo-m.svg" alt="Home Together" width={155} height={28} />
            </Link>
            집주인과 함께 사는 아파트의 개인방을 연결해요.
          </div>
          <details className={s.other}>
            <summary>원하는 지역 요청과 방 등록</summary>
            <GuestRegionForm />
            <StartHostListingLink className={s.link}>홈투게더에 방 등록하기</StartHostListingLink>
            <a href="https://pf.kakao.com/_BKlhX" target="_blank" rel="noopener noreferrer">
              카카오 채널 추가
            </a>
          </details>
        </section>
      </main>
      <Footer />
    </>
  );
}
