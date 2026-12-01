"use client";

import { useRef, useState } from "react";

import {
  type GuestOption,
  initialRegistrationValues,
  type RegistrationErrors,
  type RoomRegistrationValues,
} from "./room-intake.types";
import { validateRegistrationStep } from "./room-registration.schema";

interface RoomRegistrationOptions {
  submitRegistration?: (values: RoomRegistrationValues) => Promise<void>;
}

// API 연결 전에는 기존 완료 화면 미리보기만 제공한다. 실제 저장은 하지 않는다.
function previewRegistration() {
  return Promise.resolve();
}

export function useRoomRegistration({
  submitRegistration = previewRegistration,
}: RoomRegistrationOptions = {}) {
  const [values, setValues] = useState<RoomRegistrationValues>(initialRegistrationValues);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentAgreed, setConsentAgreed] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState<
    "idle" | "pending" | "error" | "success"
  >("idle");
  const submissionLock = useRef(false);
  const completed = submissionStatus === "success";
  const isSubmitting = submissionStatus === "pending";

  function updateValue<Key extends keyof RoomRegistrationValues>(
    key: Key,
    value: RoomRegistrationValues[Key],
  ) {
    if (submissionLock.current) return;
    setValues((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "totalRoomCount" && typeof value === "number"
        ? { offeredRoomCount: Math.min(previous.offeredRoomCount, value) }
        : {}),
    }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setConsentAgreed(false);
    setSubmissionStatus("idle");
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
    if (submissionLock.current || completed) return;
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
    if (submissionLock.current) return;
    const next = { ...values, decideLater: true };
    const nextErrors = validateRegistrationStep(5, next);
    setValues(next);
    setErrors(nextErrors);
    setConsentAgreed(false);
    if (Object.keys(nextErrors).length === 0) setStep(6);
  }

  function goBack() {
    if (submissionLock.current) return;
    setStep((current) => Math.max(0, current - 1));
    setErrors({});
  }

  async function confirmRegistration() {
    if (!consentOpen || !consentAgreed || submissionLock.current || completed) return;
    // React가 비활성 상태를 렌더링하기 전의 연속 클릭도 차단한다.
    submissionLock.current = true;
    setSubmissionStatus("pending");
    try {
      await submitRegistration(values);
      setSubmissionStatus("success");
      setConsentOpen(false);
      setValues(initialRegistrationValues);
    } catch {
      setSubmissionStatus("error");
      // 성공 후에는 잠금을 유지해 완료 화면 렌더링 전의 재호출도 막는다.
      submissionLock.current = false;
    }
  }

  function updateConsentAgreed(agreed: boolean) {
    if (submissionLock.current) return;
    setConsentAgreed(agreed);
  }

  function closeConsent() {
    if (submissionLock.current) return;
    setConsentOpen(false);
  }

  return {
    values,
    step,
    errors,
    completed,
    isSubmitting,
    submissionFailed: submissionStatus === "error",
    consentOpen,
    consentAgreed,
    updateValue,
    toggleOption,
    advance,
    goBack,
    decideAfterConsultation,
    confirmRegistration,
    setConsentAgreed: updateConsentAgreed,
    closeConsent,
  };
}
