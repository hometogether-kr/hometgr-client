import { HouseRules, Mediation, Receipt, StudentCheck } from "./service-scenes";

import s from "./web.module.css";
export function HostServices() {
  return (
    <section className={s.services} aria-labelledby="host-service-title">
      <strong>집주인 서비스</strong>
      <h2 id="host-service-title">함께 사는 일이기에, 처음부터 끝까지 세심하게 살핍니다</h2>
      <div>
        <article>
          <div aria-hidden="true">
            <StudentCheck />
          </div>
          <div>
            <h3>
              함께 살 학생은
              <br />“<em>직접</em>” 결정하세요
            </h3>
            <p>
              신원이 확인된 학생의 소개서를 받아보세요.
              <br />
              <b>직접 만나본 뒤 결정</b>하셔도 됩니다.
            </p>
          </div>
        </article>
        <article>
          <div aria-hidden="true">
            <HouseRules />
          </div>
          <div>
            <h3>
              우리 집에 맞게
              <br />
              생활 규칙을 정해요
            </h3>
            <p>
              주방 사용과 귀가 시간은 미리 정하고,
              <br />
              식사와 빨래는 학생이 직접 합니다.
            </p>
          </div>
        </article>
        <article>
          <div aria-hidden="true">
            <Mediation />
          </div>
          <div>
            <h3>
              말하기 어려운 일은
              <br />
              저희에게 맡기세요
            </h3>
            <p>
              <b>생활 중 불편한 점</b>을 말씀해 주시면
              <br />
              담당 매니저가 학생과 조율해 드립니다.
            </p>
          </div>
        </article>
        <article>
          <div aria-hidden="true">
            <Receipt />
          </div>
          <div>
            <h3>
              집주인이라면
              <br />
              이용료 <em className="text-primary-600">0원</em> <small>(2026년까지)</small>
            </h3>
            <p>
              학생 소개부터 계약, 월세 관리까지
              <br />
              <b>집주인께는 이용료를 받지 않습니다</b>.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
