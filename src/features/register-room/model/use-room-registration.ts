"use client";

import { useState } from "react";

import {
  type GuestOption,
  initialRegistrationValues,
  type RegistrationErrors,
  type RoomRegistrationValues,
} from "./room-intake.types";
import { validateRegistrationStep } from "./room-registration.schema";

export function useRoomRegistration() {
  const [values, setValues] = useState<RoomRegistrationValues>(initialRegistrationValues);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentAgreed, setConsentAgreed] = useState(false);
  const [completed, setCompleted] = useState(false);

  function updateValue<Key extends keyof RoomRegistrationValues>(
    key: Key,
    value: RoomRegistrationValues[Key],
  ) {
    setValues((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "totalRoomCount" && typeof value === "number"
        ? { offeredRoomCount: Math.min(previous.offeredRoomCount, value) }
        : {}),
    }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setConsentAgreed(false);
  }

  function toggleOption(option: GuestOption) {
    const options =
      option === "none"
        ? values.options.includes("none")
          ? []
          : [option]
        : values.options.includes(option)
          ? values.options.filter((value) => value !== option)
          : [...values.options.filter((value) => value !== "none"), option];
    updateValue("options", options);
  }

  function advance() {
    const nextErrors = validateRegistrationStep(step, values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (step < 6) {
      setStep(step + 1);
      return;
    }
    for (let index = 0; index < 7; index++) {
      const previousErrors = validateRegistrationStep(index, values);
      if (Object.keys(previousErrors).length > 0) {
        setErrors(previousErrors);
        setStep(index);
        return;
      }
    }
    setConsentOpen(true);
  }

  function decideAfterConsultation() {
    const next = { ...values, decideLater: true };
    const nextErrors = validateRegistrationStep(5, next);
    setValues(next);
    setErrors(nextErrors);
    setConsentAgreed(false);
    if (Object.keys(nextErrors).length === 0) setStep(6);
  }

  function goBack() {
    setStep((current) => Math.max(0, current - 1));
    setErrors({});
  }

  function confirmRegistration() {
    if (!consentAgreed) return;
    // 화면 구현 범위: 동의 확인 후 완료 화면만 표시하며 저장 요청은 하지 않는다.
    setCompleted(true);
    setConsentOpen(false);
    setValues(initialRegistrationValues);
  }

  return {
    values,
    step,
    errors,
    completed,
    consentOpen,
    consentAgreed,
    updateValue,
    toggleOption,
    advance,
    goBack,
    decideAfterConsultation,
    confirmRegistration,
    setConsentAgreed,
    closeConsent: () => setConsentOpen(false),
  };
}
