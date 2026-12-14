"use client";

import { useCallback, useRef, useState } from "react";

import type { LeaseDocument, LeaseInput, LeaseSummary, SavedInput } from "@/domains/online-lease";
import type { SelectedAddress } from "@/shared/lib/kakao-postcode";
import { AddressSearchDialog } from "@/shared/ui/address-search-dialog";

import { type LeaseClient, LeaseError } from "../api/browser";
import {
  addressOf,
  type EditStep,
  editSteps,
  formFrom,
  FormIssue,
  type LeaseForm,
  type Space,
  spaceLabels,
  stageInput,
} from "../model/form";
import { useLeaseTask } from "../model/use-lease-task";
import { Check, Field, Note, Screen, Secondary } from "./controls";

import styles from "./lease.module.css";

const copy = {
  house: ["계약할 집은\n어디에 있나요?", "임대할 주택의 주소를 입력해 주세요."],
  rooms: ["어떤 방을\n임대하시나요?", "방 개수와 함께 사용할 곳을 알려주세요."],
  host: ["본인 정보를\n입력해 주세요", "계약서에 들어갈 집주인 본인 정보입니다."],
  bank: ["임대료를 받을\n계좌를 알려주세요", "계약서에 기재할 계좌입니다."],
};
const inputNames: Partial<Record<keyof LeaseInput, string>> = {
  address: "주택 주소",
  rentedRoomCount: "임대할 방 개수",
  rentedRoomDescription: "방 위치·특징",
  sharedSpaces: "공동사용",
  facilities: "사용 시설",
  otherSharedSpace: "기타",
  otherFacility: "기타",
  hostName: "성명",
  hostAddress: "집주인 주소",
  hostBirthDate: "생년월일",
  contactPhone: "휴대폰 번호",
  bankName: "은행",
  accountNumber: "계좌번호",
  accountHolder: "예금주",
};
export function LeaseEditor({
  api,
  initial,
  savedSummary,
  initialStep,
  onBack,
  onReview,
}: {
  api: LeaseClient;
  initial: SavedInput;
  savedSummary: LeaseSummary;
  initialStep: EditStep;
  onBack: () => void;
  onReview: (input: SavedInput, summary: LeaseSummary, document: LeaseDocument) => void;
}) {
  const [step, setStep] = useState(initialStep),
    [saved, setSaved] = useState(initial),
    [summary, setSummary] = useState(savedSummary);
  const [form, setForm] = useState(() => formFrom(initial.input)),
    [issue, setIssue] = useState<FormIssue | null>(null);
  const [conflict, setConflict] = useState<{
    latest: SavedInput;
    summary: LeaseSummary;
    fields: string[];
  } | null>(null);
  const [search, setSearch] = useState(false);
  const task = useLeaseTask(),
    index = editSteps.indexOf(step),
    searchButton = useRef<HTMLDivElement>(null);
  const setValue = <K extends keyof LeaseForm>(key: K, value: LeaseForm[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setIssue(null);
  };
  const closeSearch = useCallback(() => {
    setSearch(false);
    searchButton.current?.querySelector("button")?.focus();
  }, []);
  const selectAddress = useCallback((address: SelectedAddress) => {
    setForm((old) => ({ ...old, address: address.address, detail: "", combinedAddress: false }));
    setIssue(null);
  }, []);
  function field(name: keyof LeaseForm) {
    return {
      name,
      value: String(form[name]),
      change: (v: string) => setValue(name, v),
      error: issue?.field === name ? issue.message : undefined,
    };
  }
  function move(next: EditStep) {
    setIssue(null);
    task.setError("");
    setConflict(null);
    setStep(next);
  }
  async function save(overwrite = false) {
    await task.run(async () => {
      let input: LeaseInput;
      const baseline = overwrite && conflict ? conflict.latest : saved;
      try {
        input = stageInput(step, form, baseline.input);
      } catch (cause) {
        if (!(cause instanceof FormIssue)) throw cause;
        setIssue(cause);
        document.getElementById(cause.field)?.focus();
        return;
      }
      try {
        const updated = await api.save(baseline.inputVersion, input);
        setSaved(updated);
        if (overwrite) setForm(formFrom(updated.input));
        setConflict(null);
        if (step !== "bank") {
          move(editSteps[index + 1]);
          return;
        }
        const current = overwrite && conflict ? conflict.summary : summary;
        await api.generate(updated.inputVersion, current.conditionsVersion);
        const [document, latest] = await Promise.all([api.document(), api.summary()]);
        if (latest.currentDocumentVersion !== document.documentVersion)
          throw new LeaseError("VERSION_CONFLICT", 409);
        onReview(updated, latest, document);
      } catch (cause) {
        if (!(cause instanceof LeaseError) || cause.code !== "VERSION_CONFLICT") throw cause;
        const [latest, newSummary] = await Promise.all([api.inputs(), api.summary()]);
        if (newSummary.status !== "in_progress") {
          window.location.reload();
          return;
        }
        const fields = (Object.keys(input) as (keyof LeaseInput)[])
          .filter((k) => JSON.stringify(latest.input[k]) !== JSON.stringify(baseline.input[k]))
          .map((k) => inputNames[k] ?? k);
        setConflict({ latest, summary: newSummary, fields: [...new Set(fields)] });
        setSummary(newSummary);
      }
    });
  }
  return (
    <Screen
      key={step}
      step={index + 1}
      title={step === "house" && issue ? "주택 주소를\n확인해 주세요" : copy[step][0]}
      description={
        step === "house" && issue ? "동·호수까지 정확하게 입력해 주세요." : copy[step][1]
      }
      back={() => (index ? move(editSteps[index - 1]) : onBack())}
      action={step === "bank" ? "계약서 확인하기" : "저장하고 다음"}
      onAction={() => void save()}
      busy={task.busy}
      disabled={!!conflict}
      error={task.error}
    >
      {step === "house" && (
        <>
          <Field label="주택 주소" {...field("address")} readOnly onClick={() => setSearch(true)} />
          {issue?.field !== "detail" && (
            <div ref={searchButton} className={styles.fullButton}>
              <Secondary onClick={() => setSearch(true)}>주소 검색</Secondary>
            </div>
          )}
          <Field
            label="상세주소"
            {...field("detail")}
            placeholder={issue?.field === "detail" ? issue.message : undefined}
          />
          <Note>
            {issue
              ? "입력한 내용은 유지됩니다. 빠진 항목을 확인해 주세요."
              : form.combinedAddress
                ? "저장된 전체 주소입니다. 변경하려면 주소 검색을 눌러 주세요."
                : "동·호수까지 정확하게 입력해 주세요."}
          </Note>
          {search && (
            <div className={styles.dialog}>
              <AddressSearchDialog open={search} onSelect={selectAddress} onClose={closeSearch} />
            </div>
          )}
        </>
      )}
      {step === "rooms" && (
        <>
          <div>
            <p className={styles.sectionLabel}>임대할 방 개수</p>
            <div className={styles.count}>
              <button
                type="button"
                aria-label="방 개수 줄이기"
                disabled={form.roomCount <= 1}
                onClick={() => setValue("roomCount", form.roomCount - 1)}
              >
                −
              </button>
              <output aria-live="polite">{form.roomCount}개</output>
              <button
                type="button"
                aria-label="방 개수 늘리기"
                disabled={form.roomCount >= 100}
                onClick={() => setValue("roomCount", form.roomCount + 1)}
              >
                +
              </button>
            </div>
          </div>
          <Field label="방 위치·특징" {...field("roomDescription")} maxLength={1000} />
          <p className={styles.sectionLabel} id="spaces-heading">
            함께 사용할 공간·시설
          </p>
          <p className={styles.muted}>여러 개를 선택할 수 있어요.</p>
          <div className={styles.grid} role="group" aria-labelledby="spaces-heading">
            {(Object.keys(spaceLabels) as Space[]).map((key) => (
              <Check
                key={key}
                label={spaceLabels[key]}
                checked={form.spaces.includes(key)}
                change={(enabled) =>
                  setValue(
                    "spaces",
                    enabled ? [...form.spaces, key] : form.spaces.filter((x) => x !== key),
                  )
                }
              />
            ))}
            <Check label="세탁기" checked={form.washer} change={(v) => setValue("washer", v)} />
            <Check label="기타" checked={form.other} change={(v) => setValue("other", v)} />
          </div>
          {form.other && <Field label="기타" {...field("otherText")} maxLength={100} />}
          <Note>
            {form.other
              ? "공간·시설 이름만 입력해 주세요."
              : "‘기타’를 고르면 공간·시설 이름을 적어주세요."}
          </Note>
        </>
      )}
      {step === "host" && (
        <>
          <Field label="성명" {...field("hostName")} maxLength={100} />
          <Field label="생년월일 8자리" {...field("birth")} inputMode="numeric" maxLength={8} />
          <Field label="휴대폰 번호" {...field("phone")} inputMode="tel" maxLength={13} />
          <Note>
            문자 인증과 계약 안내에 사용할 번호입니다. 번호가 다르면 담당자에게 문의해 주세요.
          </Note>
          <Field label="집주인 주소" {...field("hostAddress")} maxLength={1000} />
          <button
            type="button"
            className={styles.link}
            onClick={() => setValue("hostAddress", addressOf(form))}
          >
            계약할 집과 동일
          </button>
        </>
      )}
      {step === "bank" && (
        <>
          <Field label="은행" {...field("bank")} maxLength={100} />
          <Field label="계좌번호" {...field("account")} inputMode="numeric" maxLength={45} />
          <Field label="예금주" {...field("holder")} maxLength={100} />
          <Note>은행·계좌번호·예금주 이름을 한 번 더 확인해 주세요.</Note>
        </>
      )}
      {conflict && (
        <div role="alert" className={styles.stack}>
          <Note>
            {conflict.fields.length
              ? "다른 화면에서 변경된 항목이 있어요. " + conflict.fields.join(", ")
              : "저장된 계약 정보가 바뀌었어요."}
          </Note>
          <Secondary
            onClick={() => {
              setSaved(conflict.latest);
              setForm(formFrom(conflict.latest.input));
              setConflict(null);
            }}
          >
            최신 저장본 불러오기
          </Secondary>
          <Secondary disabled={task.busy} onClick={() => void save(true)}>
            내 입력으로 다시 저장
          </Secondary>
        </div>
      )}
    </Screen>
  );
}
