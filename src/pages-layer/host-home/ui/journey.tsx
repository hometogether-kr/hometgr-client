"use client";
import Link from "next/link";
import { useRef, useState } from "react";

import { ROUTES } from "@/shared/config";

import { Arrows } from "./interactive";
import { JourneyPreview } from "./journey-preview";

import s from "./web.module.css";

const steps = [
  [
    "우리 집 빈방",
    "등록하기",
    "방 사진과 희망 월세, 원하는 거주 조건을 알려주세요.",
    "필요한 등록 및 계약 절차를 안내해 드립니다.",
  ],
  ["학생", "모집하기", "홈투게더가 집을 소개하고", "거주할 학생을 모집합니다."],
  ["학생 소개서", "받아보기", "입주를 희망하는 학생을 확인하고,", "학생의 소개서를 보내드립니다."],
  [
    "직접 만나보고",
    "결정하기",
    "마음에 드는 학생과 만나보세요.",
    "함께 살고 싶은 학생을 직접 결정하시면 됩니다.",
  ],
  ["계약 및", "입주하기", "생활 규칙을 정하고", "학생의 입주 계약과 일정을 진행합니다."],
  [
    "편안하게",
    "함께 생활하기",
    "입주 이후에도 월세 정산과 거주 관리를",
    "홈투게더가 도와드립니다.",
  ],
];
export function Journey({ guide = false }: { guide?: boolean }) {
  const [step, setStep] = useState(0);
  const [title, action, description, detail] = steps[step];
  const dragStart = useRef<number | null>(null);
  const move = (delta: number) =>
    setStep((current) => (current + delta + steps.length) % steps.length);
  return (
    <section
      className={s.journey}
      aria-label="방 등록부터 거주 관리까지"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") move(e.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div>
        <h2>방 등록부터 거주 관리까지, 어렵지 않아요.</h2>
        <p>복잡한 과정은 홈투게더가 도와드립니다.</p>
        <div className={s.progress}>
          <span style={{ height: step * 50 + "px" }} />
          {steps.map(([name, action], i) => (
            <button
              key={name}
              aria-label={name + " " + action}
              aria-current={step === i ? "step" : undefined}
              data-complete={i < step}
              onClick={() => setStep(i)}
            />
          ))}
        </div>
        <div aria-live="polite">
          <strong>0{step + 1}</strong> <span>/</span> 06
          <h3>
            {title}
            <br />
            {action}
          </h3>
          <p>
            {description}
            <br />
            {detail}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Arrows label="단계" move={move} />
          {!guide && <Link href={ROUTES.intro.hostGuide}>집주인 가이드에서 자세히 보기 ↗</Link>}
        </div>
      </div>
      <div
        className={s.demo}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          dragStart.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary || dragStart.current === null) return;
          const distance = e.clientX - dragStart.current;
          dragStart.current = null;
          if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1);
        }}
        onPointerCancel={() => {
          dragStart.current = null;
        }}
      >
        <JourneyPreview index={step} unoptimized={!guide} />
      </div>
    </section>
  );
}
