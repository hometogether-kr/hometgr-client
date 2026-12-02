"use client";

import { useEffect, useRef } from "react";

import { BtnCta } from "@/shared/ui/btn-cta";

import { registrationQuestions, registrationSteps } from "../model/room-intake.types";
import { useRoomRegistration } from "../model/use-room-registration";
import { RoomRegistrationComplete } from "./room-registration-complete";
import { RoomRegistrationConsent } from "./room-registration-consent";
import { RoomRegistrationStep } from "./room-registration-steps";

import styles from "./room-registration.module.css";

export function RoomRegistrationForm() {
  const model = useRoomRegistration();
  const { step, completed, advance, goBack } = model;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const hasMounted = useRef(false);

  useEffect(() => {
    if (hasMounted.current) {
      titleRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    hasMounted.current = true;
  }, [step, completed]);

  if (completed) return <RoomRegistrationComplete titleRef={titleRef} />;

  return (
    <>
      <form
        className={styles.form}
        aria-busy={model.isSubmitting}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          advance();
        }}
      >
        <div className={styles.body}>
          <div className={styles.content}>
            <div
              className={styles.progress}
              aria-label={`7단계 중 ${step + 1}단계: ${registrationSteps[step]}`}
            >
              <div className={styles.progressInfo}>
                <span>{registrationSteps[step]}</span>
                <span>{step + 1} / 7</span>
              </div>
              <div className={styles.progressSegments} aria-hidden="true">
                {registrationSteps.map((label, index) => (
                  <span key={label} data-active={index <= step} />
                ))}
              </div>
            </div>
            <div className={styles.questionGroup}>
              <h1 tabIndex={-1} ref={titleRef} className={styles.question}>
                {registrationQuestions[step].map((line, index) => (
                  <span key={line}>
                    {index > 0 ? " " : ""}
                    {line}
                  </span>
                ))}
              </h1>
              {step === 6 && (
                <p id="room-intake-contact-guide" className={styles.contactGuide}>
                  대리인의 연락처도 입력할 수 있어요.
                </p>
              )}
            </div>
            <fieldset
              className={styles.stepFields}
              disabled={model.isSubmitting}
              aria-describedby={step === 6 ? "room-intake-contact-guide" : undefined}
            >
              <RoomRegistrationStep model={model} />
            </fieldset>
          </div>
        </div>
        <div className={styles.navigation}>
          <div className={styles.navigationButtons}>
            {step > 0 && (
              <BtnCta
                variant="stroke"
                className={styles.previous}
                disabled={model.isSubmitting}
                onClick={goBack}
              >
                이전
              </BtnCta>
            )}
            <BtnCta type="submit" className={styles.next} disabled={model.isSubmitting}>
              {step === 6 ? "방 정보 전송하기" : "다음"}
            </BtnCta>
          </div>
        </div>
      </form>
      <RoomRegistrationConsent model={model} />
    </>
  );
}
