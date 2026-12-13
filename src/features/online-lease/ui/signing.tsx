"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import type {
  Challenge,
  LeaseDocument,
  LeaseInput,
  LeaseResult,
  LeaseSummary,
  SigningBody,
} from "@/domains/online-lease";

import { type LeaseClient, LeaseError, type PageAccess } from "../api/browser";
import { sharedNames } from "../model/form";
import { useLeaseTask } from "../model/use-lease-task";
import { Check, Note, Row, Screen, Secondary, SupportLink } from "./controls";

import styles from "./lease.module.css";

export function period(start: string | null, end: string | null) {
  return start && end ? start.replaceAll("-", ".") + " ~ " + end.replaceAll("-", ".") : "";
}
const consentLabels = [
  "계약서 전체 내용을 확인했으며, 해당 내용으로 계약 체결에 동의합니다.",
  "인증번호 확인에 성공하면 이 계약서에 전자서명이 제출되는 것에 동의합니다.",
];
function openSms(challenge: Challenge) {
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  window.location.href = ios ? challenge.smsUriIos : challenge.smsUri;
}
function useClock(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const update = () => setNow(Date.now());
    const frame = window.requestAnimationFrame(update);
    const timer = window.setInterval(update, 1000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [active]);
  return now;
}
export function LeaseSigning({
  api,
  access,
  document: doc,
  summary,
  input,
  onEdit,
  onComplete,
  onStale,
}: {
  api: LeaseClient;
  access: PageAccess;
  document: LeaseDocument;
  summary: LeaseSummary;
  input: LeaseInput;
  onEdit: (step: "house" | "bank") => void;
  onComplete: (result: Extract<LeaseResult, { status: "completed" }>) => void;
  onStale: () => Promise<void>;
}) {
  const resumable =
    access.attempt?.documentHash === doc.documentHash &&
    access.attempt.documentVersion === doc.documentVersion &&
    access.attempt.consentVersion === doc.consentVersion;
  const [phase, setPhase] = useState<
    "review" | "full" | "resume" | "code" | "waiting" | "expired" | "limited"
  >(resumable ? "resume" : "review");
  const [from, setFrom] = useState<"review" | "code">("review");
  const [consents, setConsents] = useState([resumable, resumable]);
  const [challenge, setChallenge] = useState<Challenge | null>(null),
    [nextCheck, setNextCheck] = useState(0);
  const intent = useRef<{ key: string; body: SigningBody } | null>(null);
  const task = useLeaseTask(),
    now = useClock(phase === "code" || phase === "waiting");
  const getSeconds = (value: string | undefined) =>
    value ? Math.max(0, Math.ceil((Date.parse(value) - now) / 1000)) : 0;
  const left = getSeconds(challenge?.expiresAt),
    delay = getSeconds(challenge?.nextIssueAt);
  const mode =
    challenge && (phase === "code" || phase === "waiting") && left === 0 ? "expired" : phase;
  const isDesktop = useDesktop();
  function openFull(source: "review" | "code") {
    setFrom(source);
    setPhase("full");
  }
  async function signingTask(action: () => Promise<void>) {
    await task.run(async () => {
      try {
        await action();
      } catch (cause) {
        if (cause instanceof LeaseError) {
          if (cause.status === 410) {
            intent.current = null;
            setChallenge(null);
            if (cause.code === "CHALLENGE_REVOKED") {
              await onStale();
              return;
            }
            setPhase("expired");
            return;
          }
          if (
            cause.code === "DOCUMENT_VERSION_MISMATCH" ||
            cause.code === "DOCUMENT_NOT_READY" ||
            cause.code === "CONTRACT_IMMUTABLE" ||
            cause.code === "VERSION_CONFLICT"
          ) {
            await onStale();
            return;
          }
          if (cause.code === "SIGNING_RATE_LIMITED") {
            setPhase("limited");
            return;
          }
        }
        throw cause;
      }
    });
  }
  async function issue(prepare: boolean) {
    await signingTask(async () => {
      if (prepare) {
        intent.current ??= {
          key: crypto.randomUUID(),
          body: {
            documentVersion: doc.documentVersion,
            documentHash: doc.documentHash,
            consentVersion: doc.consentVersion,
            accepted: true,
            presentation: isDesktop ? "desktop" : "mobile",
          },
        };
        await api.prepare(intent.current.key, intent.current.body);
      }
      const issued = await api.issue();
      intent.current = null;
      setChallenge(issued);
      setNextCheck(0);
      setPhase("code");
    });
  }
  async function confirm() {
    await signingTask(async () => {
      const status = await api.result();
      if (status.status === "completed") {
        onComplete(status);
        return;
      }
      if (status.status === "closed") {
        await onStale();
        return;
      }
      const result = await api.confirm();
      if (result.status === "completed") {
        onComplete(result);
        return;
      }
      if (!challenge) setChallenge(await api.issue());
      setNextCheck(Date.parse(result.nextCheckAt));
      setPhase("waiting");
    });
  }
  if (mode === "full")
    return (
      <Screen
        title={"주택 일부 임대차 및\n조건부 전대 동의 계약서"}
        action="확인하고 돌아가기"
        onAction={() => setPhase(from)}
      >
        <iframe
          className={styles.document}
          src={api.htmlUrl}
          sandbox=""
          referrerPolicy="no-referrer"
          title="회사 직인이 반영된 계약서 전문"
        />
      </Screen>
    );
  if (mode === "review")
    return (
      <Screen
        step={5}
        title={"계약 내용을\n확인해 주세요"}
        description="회사 서명이 반영된 계약서입니다."
        back={() => onEdit("bank")}
        action="문자 인증 시작"
        onAction={() => {
          if (challenge && left > 0) setPhase("code");
          else void issue(true);
        }}
        disabled={!consents.every(Boolean)}
        busy={task.busy}
        error={task.error}
      >
        <Note>월 임대료·보증금·특약은 미리 정해진 조건이며 변경할 수 없어요.</Note>
        <dl>
          <Row label="월 임대료">{summary.monthlyRentKrw.toLocaleString("ko-KR")}원</Row>
          <Row label="보증금">{summary.depositKrw.toLocaleString("ko-KR")}원</Row>
          <Row label="계약 기간">{period(doc.startDate, doc.endDate)}</Row>
          <Row label="임대 공간">
            방 {input.rentedRoomCount}개 · {input.rentedRoomDescription}
          </Row>
          <Row label="공동사용">{sharedNames(input)}</Row>
        </dl>
        <Secondary onClick={() => openFull("review")}>계약서 전체 보기</Secondary>
        <button type="button" className={styles.link} onClick={() => onEdit("house")}>
          입력 정보 수정
        </button>
        {consentLabels.map((label, i) => (
          <Check
            key={label}
            label={label}
            consent
            checked={consents[i]}
            change={(checked) => setConsents((old) => old.map((v, n) => (n === i ? checked : v)))}
          />
        ))}
        <details className={styles.note}>
          <summary>전자서명 동의 원문 보기</summary>
          <p>{doc.consentText}</p>
        </details>
        <Note>다음 화면의 인증코드를 등록된 휴대폰에서 문자로 보내 주세요.</Note>
      </Screen>
    );
  if (mode === "resume")
    return (
      <Screen
        step={6}
        title="문자 인증을 이어갈게요"
        description="현재 계약서의 인증 상태를 확인해 주세요."
        action="인증 화면으로 돌아가기"
        onAction={() => void issue(false)}
        busy={task.busy}
        error={task.error}
      >
        {access.attempt?.issued && (
          <Secondary onClick={() => void confirm()} disabled={task.busy}>
            이미 문자를 보냈어요 · 인증 확인
          </Secondary>
        )}
      </Screen>
    );
  if (mode === "expired")
    return (
      <Screen
        step={6}
        title={"인증코드 사용 시간이\n지났어요"}
        description="새 코드를 받아 등록된 휴대폰에서 다시 보내 주세요."
        back={() => setPhase("review")}
        action="새 코드 받기"
        onAction={() => void issue(true)}
        busy={task.busy}
        error={task.error}
      >
        <dl className={styles.signData}>
          <Row label="코드 상태">만료됨</Row>
        </dl>
        <Note>계약서와 동의 정보는 그대로 이어서 확인할 수 있어요.</Note>
        <button type="button" className={styles.link} onClick={() => setPhase("review")}>
          계약서 다시 보기
        </button>
      </Screen>
    );
  if (mode === "limited")
    return (
      <Screen
        step={6}
        title={"잠시 진행이\n중단되었어요"}
        description="인증 요청이 너무 많아 잠시 진행을 제한하고 있어요."
        back={() => setPhase("review")}
        action="인증 화면으로 돌아가기"
        onAction={() => setPhase(challenge ? "code" : "review")}
        error={task.error}
      >
        <Note>
          잠시 후 다시 시도해 주세요. 계속 문제가 생기면 <SupportLink>담당자에게 문의</SupportLink>
          해 주세요.
        </Note>
        <button type="button" className={styles.link} onClick={() => setPhase("review")}>
          계약서 다시 보기
        </button>
      </Screen>
    );
  const waiting = mode === "waiting";
  const title = waiting
    ? "아직 문자가\n확인되지 않았어요"
    : isDesktop
      ? "휴대폰으로 QR을 스캔해 주세요"
      : "인증코드를 문자로\n보내 주세요";
  const phone = "등록된 휴대폰(끝 " + access.last4 + ")";
  const description = waiting
    ? phone + "에서 문자를 보냈는지 확인해 주세요."
    : isDesktop
      ? phone + "의 카메라로 아래 QR을 스캔하세요. 문자 앱이 열리면 전송을 눌러 주세요."
      : phone + "에서 아래 번호로 코드를 보내 주세요.";
  async function copy(value: string) {
    await task.run(async () => {
      await navigator.clipboard.writeText(value);
    });
  }
  return (
    <Screen
      key={mode}
      step={6}
      title={title}
      description={description}
      back={() => setPhase("review")}
      action={waiting ? "다시 확인" : "인증 확인"}
      onAction={() => void confirm()}
      disabled={now < nextCheck}
      busy={task.busy}
      error={task.error}
    >
      {challenge &&
        (isDesktop && !waiting ? (
          <div className={styles.qr}>
            {challenge.qrCode ? (
              <Image
                unoptimized
                src={challenge.qrCode}
                alt="등록 휴대폰에서 문자 앱 열기"
                width={184}
                height={184}
              />
            ) : (
              <Secondary
                disabled={task.busy}
                onClick={() =>
                  void task.run(async () => {
                    const qr = await api.qr();
                    setChallenge({ ...challenge, ...qr });
                  })
                }
              >
                QR 다시 받기
              </Secondary>
            )}
            <span>문자 인증 QR</span>
          </div>
        ) : (
          <dl className={styles.signData}>
            <Row label="받는 번호">{challenge.receiver}</Row>
            <Row label="문자 내용">{challenge.code}</Row>
          </dl>
        ))}
      {challenge && !waiting && !isDesktop && (
        <Secondary onClick={() => openSms(challenge)}>문자 앱 열기</Secondary>
      )}
      {challenge && (
        <div className={styles.timer}>
          <span>
            남은 시간 {String(Math.floor(left / 60)).padStart(2, "0")}:
            {String(left % 60).padStart(2, "0")}
          </span>
          {!waiting && (
            <button
              type="button"
              disabled={delay > 0 || task.busy}
              onClick={() => void issue(true)}
            >
              {delay ? "새 코드는 " + delay + "초 후 발급" : "새 코드 받기"}
            </button>
          )}
        </div>
      )}
      <Note>
        {waiting
          ? "문자가 도착하는 데 시간이 걸릴 수 있어요. 보낸 문자에 코드만 있는지 확인한 뒤 다시 시도해 주세요."
          : isDesktop
            ? "문자를 보낸 뒤 이 화면에서 인증 확인을 눌러 주세요. 인증이 확인되면 서명이 제출됩니다."
            : "문자를 보낸 뒤 이 화면으로 돌아와 인증 확인을 눌러 주세요. 확인되면 계약에 서명이 제출됩니다."}
      </Note>
      {waiting ? (
        <button className={styles.link} type="button" onClick={() => setPhase("code")}>
          문자 보내는 화면으로 돌아가기
        </button>
      ) : (
        <button type="button" className={styles.link} onClick={() => openFull("code")}>
          계약서 다시 보기
        </button>
      )}
      {challenge && !waiting && (
        <details className={styles.fallback}>
          <summary>문자 앱을 열 수 없나요?</summary>
          {isDesktop && (
            <button type="button" className={styles.link} onClick={() => openSms(challenge)}>
              이 기기에서 문자 앱 열기
            </button>
          )}
          <p>
            {challenge.receiver}로 {challenge.code}을 보내 주세요.
          </p>
          <button
            className={styles.link}
            type="button"
            onClick={() => void copy(challenge.receiver)}
          >
            받는 번호 복사
          </button>
          {" · "}
          <button className={styles.link} type="button" onClick={() => void copy(challenge.code)}>
            코드 복사
          </button>
        </details>
      )}
    </Screen>
  );
}
function useDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return desktop;
}
