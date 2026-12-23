"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { formatKoreanPhoneInput } from "@/shared/lib/korean-phone";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";

import { consultationPrivacyPolicy } from "../config/privacy-policy";
import { useConsultation } from "../model/consultation-provider";
import {
  type ConsultationDraft,
  hostConsultationFormSchema,
  houseSchema,
  roomSchema,
} from "../model/host-consultation.schema";

import styles from "./host-consultation.module.css";

const titles = ["집에 대해 알려주세요", "빈방에 대해 알려주세요", "예상 월세를 안내해 드려요"];
const equipment = [
  { value: "available", label: "있음" },
  { value: "unavailable", label: "없음" },
  { value: "planned", label: "구매 예정" },
] as const;
type ChoiceName = Exclude<keyof ConsultationDraft, "phone" | "consent" | "regionName">;
interface Question {
  name: ChoiceName;
  title: string;
  options: readonly { value: string; label: string }[];
}
const houseQuestions = [
  {
    name: "buildingType",
    title: "건물 종류를 알려주세요",
    options: [
      { value: "apartment", label: "아파트" },
      { value: "detached_house", label: "단독주택" },
      { value: "villa", label: "빌라" },
    ],
  },
  {
    name: "livingArrangement",
    title: "현재 집에서 혼자 거주하고 계시나요? 가족과 함께 거주하고 계시나요?",
    options: [
      { value: "alone", label: "혼자 거주하고 있어요" },
      { value: "with_family", label: "가족과 함께 거주하고 있어요" },
    ],
  },
] as const satisfies readonly Question[];
const roomQuestions = [
  {
    name: "bathroomCount",
    title: "집에 화장실이 2개 이상인가요? (안방, 거실)",
    options: [
      { value: "one", label: "1개" },
      { value: "two_or_more", label: "2개 이상" },
    ],
  },
  { name: "deskStatus", title: "빈방에 책상이 있나요?", options: equipment },
  { name: "airConditionerStatus", title: "빈방에 에어컨이 있나요?", options: equipment },
  { name: "bedStatus", title: "빈방에 침대가 있나요?", options: equipment },
] as const satisfies readonly Question[];

function FieldError({ name, message }: { name: string; message?: string }) {
  return message ? (
    <span className={styles.error} id={name + "-error"} role="alert">
      {message}
    </span>
  ) : null;
}

export function HostConsultationForm({ step }: { step: 1 | 2 | 3 }) {
  const { draft, setDraft, submission } = useConsultation();
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [privacy, setPrivacy] = useState(false);
  const allowed = !houseSchema.safeParse(draft).success
    ? 1
    : !roomSchema.safeParse(draft).success
      ? 2
      : 3;
  useEffect(() => {
    if (step > allowed) router.replace(ROUTES.rentDiagnosis(allowed));
  }, [step, allowed, router]);

  function update(change: Partial<ConsultationDraft>) {
    setDraft((previous) => ({ ...previous, ...change }));
    setErrors((previous) =>
      Object.fromEntries(Object.entries(previous).filter(([name]) => !(name in change))),
    );
    if (submission.isError) submission.reset();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submission.isPending || submission.isSuccess || step > allowed) return;
    const result = step === 3 ? hostConsultationFormSchema.safeParse(draft) : null;
    if (result?.success) {
      submission.mutate(result.data);
      return;
    }
    const validation = result ?? (step === 1 ? houseSchema : roomSchema).safeParse(draft);
    if (!validation.success) {
      const messages: Record<string, string> = {};
      for (const issue of validation.error.issues)
        messages[String(issue.path[0])] ??= issue.message;
      setErrors(messages);
      event.currentTarget
        .querySelector<HTMLInputElement>('[name="' + Object.keys(messages)[0] + '"]')
        ?.focus();
      return;
    }
    router.push(ROUTES.rentDiagnosis(step === 1 ? 2 : 3));
  }

  const goHome = () => router.replace(ROUTES.home);
  const busy = submission.isPending;
  if (step > allowed) return null;
  return (
    <>
      <ol className={styles.steps} aria-label="진단 단계">
        {titles.map((title, i) => (
          <li key={title} aria-current={step === i + 1 ? "step" : undefined}>
            <b>{i + 1}</b>
            <span>{title}</span>
          </li>
        ))}
      </ol>
      <form onSubmit={submit} noValidate aria-busy={busy} className={styles.form}>
        <div className={styles.card}>
          {step === 1 && (
            <div>
              <label className={styles.question} htmlFor="regionName">
                <span>1-1</span>집 위치를 알려주세요
                <FieldError name="regionName" message={errors.regionName} />
              </label>
              <input
                className={styles.input}
                name="regionName"
                id="regionName"
                type="text"
                required
                maxLength={160}
                value={draft.regionName}
                onChange={(e) => update({ regionName: e.target.value })}
                aria-invalid={!!errors.regionName}
                aria-describedby={
                  errors.regionName ? "location-hint regionName-error" : "location-hint"
                }
              />
              <p id="location-hint" className={styles.hint}>
                근처 대학교나 지하철역 이름을 입력하셔도 괜찮아요.
              </p>
            </div>
          )}
          {step !== 3 ? (
            (step === 1 ? houseQuestions : roomQuestions).map(({ name, title, options }, index) => (
              <fieldset
                key={name}
                aria-describedby={errors[name] ? name + "-error" : undefined}
                disabled={busy}
              >
                <legend className={styles.question}>
                  <span>
                    {step}-{index + (step === 1 ? 2 : 1)}
                  </span>
                  {title}
                  <FieldError name={name} message={errors[name]} />
                </legend>
                <div className={styles.choices}>
                  {options.map(({ label, value }) => (
                    <label key={value} className={styles.choice}>
                      <input
                        className="sr-only"
                        type="radio"
                        required
                        name={name}
                        value={value}
                        checked={draft[name] === value}
                        onChange={() => update({ [name]: value })}
                      />
                      {name === "buildingType" && (
                        <span aria-hidden="true" className={styles.icon} data-building={value} />
                      )}
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))
          ) : (
            <div>
              <label className={styles.question} htmlFor="phone">
                전화번호를 알려주세요
                <FieldError name="phone" message={errors.phone} />
              </label>
              <p className={styles.hint}>입력하신 번호로 예상 월세를 안내해 드려요.</p>
              <input
                id="phone"
                name="phone"
                autoComplete="tel"
                inputMode="tel"
                type="tel"
                required
                disabled={busy}
                className={styles.input}
                value={draft.phone}
                onChange={(e) => update({ phone: formatKoreanPhoneInput(e.target.value) })}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "phone-error" : undefined}
              />
            </div>
          )}
        </div>
        <div className={step === 3 ? styles.finalBar : styles.actions}>
          {step === 3 && (
            <div className={styles.consent}>
              <label>
                <input
                  name="consent"
                  type="checkbox"
                  required
                  disabled={busy}
                  checked={draft.consent}
                  onChange={(e) => update({ consent: e.target.checked })}
                  aria-describedby={errors.consent ? "consent-error" : undefined}
                />
                개인정보 수집·이용 동의 (필수)
              </label>
              <button type="button" onClick={() => setPrivacy(true)}>
                수집 항목·목적·보유 기간 ›
              </button>
              <FieldError name="consent" message={errors.consent} />
            </div>
          )}
          <div className={styles.buttons}>
            {step !== 1 && (
              <BtnCta
                variant="stroke"
                disabled={busy}
                className="border-primary-300 bg-white text-primary-500"
                onClick={() => router.back()}
              >
                뒤로가기
              </BtnCta>
            )}
            <BtnCta type="submit" loading={busy}>
              {step === 3 ? "빈방 예상 월세 받기" : "다음 단계로"}
            </BtnCta>
          </div>
        </div>
        {submission.isError && step === 3 && (
          <p role="alert" className="mt-3 text-right text-system-error">
            {submission.error instanceof ApiError && submission.error.status === 409
              ? "같은 연락처와 지역으로 접수된 상담 신청이 있습니다. 담당자의 연락을 기다려주세요."
              : "접수 결과를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요."}
          </p>
        )}
      </form>
      <Modal open={privacy} onClose={() => setPrivacy(false)} title="개인정보 수집·이용 동의">
        <div className="space-y-3 break-keep text-grayscale-700">
          <p>
            수집 항목: 집 위치, 건물 종류, 거주 형태, 화장실 개수, 책상·에어컨·침대 상태, 전화번호
          </p>
          <p>수집 목적: 예상 월세 및 매니저 상담 안내와 지역별 수요 파악</p>
          <p>보유 기간: {consultationPrivacyPolicy.retention}</p>
          <p>동의를 거부할 수 있으나, 동의하지 않으면 상담 신청이 어렵습니다.</p>
        </div>
      </Modal>
      <Modal
        open={submission.isSuccess}
        onClose={goHome}
        title="신청이 완료됐어요"
        closeButton="none"
        classNames={{
          overlay: "bg-black/60",
          dialog: "md:w-[434px]",
          panel: "items-center gap-5 rounded-[28px] py-12 md:py-12",
          header: "flex-col gap-4",
          title: "text-2xl font-semibold",
        }}
      >
        <Image
          src="/images/rent-diagnosis/success.svg"
          alt=""
          width={80}
          height={80}
          loading="eager"
          className="-order-1"
        />
        <p className="text-center text-sm text-grayscale-700">
          입력하신 번호로 예상 월세를 안내해 드려요.
        </p>
        <BtnCta className="mt-2 w-full max-w-[296px]" onClick={goHome}>
          홈으로 가기
        </BtnCta>
      </Modal>
    </>
  );
}
