"use client";

import { useState } from "react";

import { hostExamples } from "../model/host-examples";
import { HostCard, ProfileIcon } from "./host-card";

import s from "./profiles.module.css";

export function HostProfiles() {
  const [index, setIndex] = useState(0);
  const count = hostExamples.length;
  const move = (delta: number) => setIndex((current) => (current + delta + count) % count);
  return (
    <section className={s.section} id="host-examples" aria-labelledby="hosts-title">
      <div className={s.layout}>
        <div className={s.intro}>
          <h2 id="hosts-title">함께 지낼 집주인은 어떤 분인지 미리 확인하세요.</h2>
          <p>
            집주인은 평소 어떻게 하루를 보내고,
            <br />
            어떤 삶을 살아왔을까요?
          </p>
        </div>
        <div
          className={s.slider}
          role="group"
          aria-label="집주인 프로필 예시"
          onKeyDown={(e) => {
            if (e.altKey || e.metaKey || e.ctrlKey) return;
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              move(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}
        >
          <div className={s.stack}>
            <button
              type="button"
              className={s.last}
              aria-label="맨 뒤 카드 보기"
              onClick={() => move(-1)}
            />
            <button
              type="button"
              className={s.next}
              aria-label="두 번째 카드 보기"
              onClick={() => move(1)}
            />
            <HostCard index={index} onNext={() => move(1)} />
          </div>
          <div className={s.controls}>
            <button type="button" onClick={() => move(-1)} aria-label="이전 집주인">
              <ProfileIcon name="chevron_left" />
            </button>
            <span aria-live="polite" aria-atomic="true">
              <span className="sr-only">{hostExamples[index].name} </span>
              <strong>{index + 1}</strong> / {count}
            </span>
            <button type="button" onClick={() => move(1)} aria-label="다음 집주인">
              <ProfileIcon name="chevron_right" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
