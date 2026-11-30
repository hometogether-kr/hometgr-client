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
            <h1 tabIndex={-1} ref={titleRef} className={styles.question}>
              {registrationQuestions[step].map((line, index) => (
                <span key={line}>
                  {index > 0 ? " " : ""}
                  {line}
                </span>
              ))}
            </h1>
            <fieldset className={styles.stepFields}>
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

                onClick={goBack}
              >
                이전
              </BtnCta>
            )}
            <BtnCta type="submit" className={styles.next}>
              {step === 6 ? "방 정보 등록하기" : "다음"}
            </BtnCta>
          </div>
        </div>
      </form>
      <RoomRegistrationConsent model={model} />
    </>
  );
}
