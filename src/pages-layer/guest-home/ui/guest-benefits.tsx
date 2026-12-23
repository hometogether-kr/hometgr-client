import Image from "next/image";

import { HostProfiles } from "./host-profiles";

import s from "./web.module.css";

const life = [
  [
    "people",
    "집주인과 단둘이, 넓은 공간을 여유롭게",
    <>
      넓은 거실과 주방을 집주인 한 분과만 나눠써요.
      <br />내 일정에 맞춰 식사하고, 개인공간에서 편하게 쉬어요.
    </>,
  ],
  [
    "sunrise",
    "등교 준비도 내 속도에 맞춰서",
    <>
      <b>98%</b>의 게스트가 시니어 집주인과 생활패턴이 겹치지 않았다고 답했어요.
      <br />
      전체 매물의 <b>70%</b>는 게스트가 <b>화장실을 단독</b>으로 <b>사용</b>해요.
      <br />
      (2026년 하반기 기준)
    </>,
  ],
  [
    "checklist",
    "누가 먼저 살았든, 같은 생활 규칙을 지켜요",
    <>
      홈투게더가 꼭 필요한 규칙만 정해 집주인의 동의를 미리 받았어요.
      <br />
      서로의 일상을 존중하며 자유롭게 지내요.
    </>,
  ],
  [
    "safe",
    "조용한 내 방, 안심되는 귀갓길",
    <>
      방음이 잘되고 공동현관 보안까지 갖춘 아파트에서
      <br />
      조용히 공부하고, 늦게 귀가해도 마음 편히 쉴 수 있어요.
    </>,
  ],
] as const;
const rules = [
  [
    "pot",
    "주방을 사용할 수 있어요",
    "조리 범위는 입주 전 미리 확인하고, 사용한 그릇은 바로 설거지해 주세요.",
  ],
  [
    "fridge",
    "냉장고 한 칸은 나만 써요",
    "식재료와 반찬을 따로 보관할 수 있도록 한 칸을 비워 드려요.",
  ],
  [
    "clean",
    "입주했을 때만큼 깨끗하게 유지해요",
    "주방이나 욕실을 쓰고 나면 음식물이나 머리카락을 치워 주세요.",
  ],
  [
    "washer",
    "오후 10시 이후에는 세탁기를 돌리지 않아요",
    "세탁이 끝나는 시간까지 고려해서 조금 일찍 돌려주세요.",
  ],
];
const steps = [
  [
    "visit",
    "방 문의",
    <>
      보고 싶은 방과 방문 희망 날짜, 시간을
      <br />
      홈투게더에 알려주세요.
    </>,
  ],
  [
    "door",
    "집 방문",
    <>
      호스트가 승인하면 방을 둘러보고
      <br />
      호스트를 만나 이야기를 나눠요.
    </>,
  ],
  [
    "decide",
    "바로 결정하지 않아도 돼요",
    <>
      방문 후 홈투게더가 두 분께 따로
      <br />
      의사를 여쭤보니 부담 갖지 마세요.
    </>,
  ],
  [
    "contract",
    "전자계약·입주",
    <>
      두 분 모두 원하면 전자계약을 맺고
      <br />
      이사 날짜만 정하면 돼요.
    </>,
  ],
] as const;
const support = [
  {
    icon: "verify",
    title: "집과 호스트를",
    action: "먼저 확인해요",
    items: [
      <>
        방을 등록하기 전에{" "}
        <strong>
          주택의 소유자와
          <br />
          권리관계
        </strong>
        를 확인해요.
      </>,
      <>
        <strong>방과 공용공간</strong>이 기준에 맞는지 살피고
        <br />
        부족한 가구와 비품을 갖춰요.
      </>,
      <>
        홈투게더에 방을 올리는 호스트의
        <br />
        <strong>신원과 가족관계, 이전 직업</strong>을 확인해요.
      </>,
    ],
  },
  {
    icon: "agreement",
    title: "계약이 잘 지켜지도록",
    action: "끝까지 챙겨요",
    items: [
      <>
        양쪽 모두에게 합리적인 생활규칙을
        <br />
        제안하고 <strong>호스트의 서명</strong>을 받아요.
      </>,
      <>
        <strong>전자계약</strong>을 진행하고 약속한 내용을
        <br />
        양쪽 모두 지키는지 확인해요.
      </>,
      <>
        입주 후에도 편하게 연락할 수 있는
        <br />
        <strong>전담 매니저</strong>를 배정해요.
      </>,
    ],
  },
  {
    icon: "help",
    title: "생활 속 불편을",
    action: "함께 해결해요",
    items: [
      <>
        <strong>일주일에 한 번</strong> 안부를 묻고 작은 불편도
        <br />
        갈등이 되기 전에 함께 풀어요.
      </>,
      <>
        물건 파손 등으로 갈등이 생기면
        <br />
        <strong>계약을 기준으로</strong> 양쪽 의견을 조율해요.
      </>,
      <>
        직접 말하기 힘든 내용은 대신 전해요.
        <br />
        필요할 때는 <strong>이사도 지원</strong>해요.
      </>,
    ],
  },
];
export function GuestBenefits() {
  return (
    <>
      <section id="about" className={s.life}>
        <div className={s.wrap}>
          <p>집주인과 함께 살면 어떨까요?</p>
          <h2>함께 살아도, 내 생활은 내 방식대로.</h2>
          <div>
            {life.map(([icon, title, body]) => (
              <article key={icon}>
                <h3>
                  <Image src={`/images/guest-web/${icon}.svg`} alt="" width={50} height={50} />
                  {title}
                </h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <HostProfiles />
      <section className={s.rules}>
        <h2>홈투게더 공통 생활규칙</h2>
        <div className={s.night}>
          <h3>통금은 없어요</h3>
          <p>
            귀가 시간은 자유예요. 외박할 때는
            <br />
            집주인에게 미리 문자를 남겨주세요.
          </p>
          <blockquote>
            오늘은 친구 집에서 자고 올게요!
            <br />
            내일 오후에 들어갈 예정이에요.
          </blockquote>
        </div>
        <ul>
          {rules.map(([icon, title, body]) => (
            <li key={icon}>
              <span>
                <Image src={`/images/guest-web/${icon}.svg`} alt="" width={30} height={30} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.steps}>
        <div className={s.row}>
          <h2>
            집과 호스트 정보를
            <br />
            미리 확인하고 결정하세요.
          </h2>
          <aside>
            <b>3~4개월</b>단기 계약도 가능해요
          </aside>
        </div>
        <ol>
          {steps.map(([icon, title, body], i) => (
            <li key={icon}>
              <Image src={`/images/guest-web/${icon}.svg`} alt="" width={160} height={124} />
              <h3>
                <span>0{i + 1}</span>
                {title}
              </h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className={s.support}>
        <div className={s.wrap}>
          <h2>게스트를 위한 홈투게더의 책임 범위와 안전망</h2>
          <div>
            {support.map(({ icon, title, action, items }) => (
              <article key={icon}>
                <h3>
                  <span>
                    {title}
                    <br />
                    <b>{action}</b>
                  </span>
                  <Image src={`/images/guest-web/${icon}.svg`} alt="" width={100} height={94} />
                </h3>
                <ul>
                  {items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
