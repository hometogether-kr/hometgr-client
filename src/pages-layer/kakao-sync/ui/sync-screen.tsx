"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useState } from "react";

import { logout, type SessionIdentity } from "@/domains/user";
import { ROUTES } from "@/shared/config";
import { parseAuthReturnPath } from "@/shared/lib/auth-return";
import { BtnCta } from "@/shared/ui/btn-cta";

import { missingGuidance, resultCopy, type SyncResult } from "../model/guidance";
import { History } from "./history";

export function SyncShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-primary-50 px-4 py-9 [word-break:keep-all] text-grayscale-900 [&_button:enabled]:cursor-pointer">
      <Image src="/images/login/wordmark.svg" alt="홈투게더" width={150} height={27} priority />
      <section className="flex w-full max-w-[520px] flex-col rounded-[22px] border border-grayscale-200 bg-white p-5 shadow-sm sm:p-9">
        {children}
      </section>
    </main>
  );
}

export function ExitButton() {
  const [exiting, setExiting] = useState(false);
  return (
    <button
      type="button"
      className="min-h-11 text-label-1 text-grayscale-600 underline underline-offset-4"
      disabled={exiting}
      onClick={() => {
        setExiting(true);
        void logout().then(
          () => window.location.replace(ROUTES.auth.login),
          () => setExiting(false),
        );
      }}
    >
      로그아웃
    </button>
  );
}

interface Props {
  account: SessionIdentity | null;
  required: boolean;
  result?: SyncResult;
  missing: readonly string[];
}

export function SyncScreen({ account, required, result, missing }: Props) {
  const [history, setHistory] = useState(false);
  const [starting, setStarting] = useState(false);
  const [title, description] = resultCopy(result?.reason ?? "pending", !!account);
  const details = missingGuidance(missing);
  const canRead = required && (account?.role === "student" || account?.role === "host");

  function proceed() {
    if (result?.reason === "unavailable") {
      window.location.reload();
      return;
    }
    setStarting(true);
    const mode = result?.mode ?? (account?.role === "host" ? "host" : "guest");
    const params = new URLSearchParams({ mode });
    const path = result
      ? result.returnTo
      : parseAuthReturnPath(window.location.pathname + window.location.search);
    if (path) params.set("returnTo", path);
    window.location.assign(ROUTES.auth.kakaoStart + "?" + params.toString());
  }

  if (history && canRead)
    return (
      <SyncShell>
        <History
          accountId={account.id}
          viewer={account.role === "host" ? "host" : "student"}
          back={() => setHistory(false)}
        />
      </SyncShell>
    );
  const action =
    result?.reason === "unavailable"
      ? "상태 다시 확인하기"
      : required
        ? "필수 동의 진행하기"
        : "카카오로 다시 시작하기";
  return (
    <SyncShell>
      <p className="mb-3 text-label-1 font-semibold text-primary-600">
        {required ? "기존 회원 안내" : "카카오계정 연결"}
      </p>
      <h1 className="text-title-3 font-bold tracking-tight md:text-title-2">{title}</h1>
      <p className="mt-2 text-body-2 text-grayscale-600">{description}</p>
      {details.length > 0 && (
        <ul className="mt-5 list-disc space-y-2 rounded-xl bg-primary-50 p-4 pl-8 text-body-2">
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
      {required && (
        <div
          className={
            details.length ? "mt-4 text-body-2" : "mt-5 rounded-xl bg-primary-50 p-4 text-body-2"
          }
        >
          <p className="font-semibold">카카오에서 필요한 항목에 동의해 주세요.</p>
          <p className="mt-2">
            이름과 연락처(이메일·전화번호)는 회원 확인과 안내에, 생년월일은 만 19세 이상 확인에
            사용해요. 이 정보는 탈퇴할 때까지 보관해요. 연령대는 확인 후 삭제하고, 성별은 동의한
            경우에만 저장해요.
          </p>
        </div>
      )}
      {required && (
        <p className="mt-4 text-label-1 text-grayscale-600">
          필수 동의 전에는 기존 거래 내역 조회와 고객센터만 이용할 수 있어요.
        </p>
      )}
      <div className="my-5 flex flex-wrap gap-x-4 gap-y-1 text-label-2 text-grayscale-600 underline underline-offset-4">
        <a href={ROUTES.terms} target="_blank" rel="noopener noreferrer">
          이용약관
        </a>
        <a
          href={ROUTES.privacyPolicy + "?tab=collection"}
          target="_blank"
          rel="noopener noreferrer"
        >
          개인정보 수집·이용
        </a>
      </div>
      <BtnCta size="l" onClick={proceed} disabled={starting}>
        {action}
      </BtnCta>
      {canRead && (
        <BtnCta variant="stroke" className="mt-2" onClick={() => setHistory(true)}>
          기존 거래 내역 보기
        </BtnCta>
      )}
      {account && !required && (
        <a href={ROUTES.myPage} className="mt-4 text-center text-body-2 text-primary-600">
          내 정보로 돌아가기
        </a>
      )}
      {result?.active && (
        <form action={ROUTES.auth.kakaoCancel} method="post" className="mt-2 text-center">
          <button className="min-h-11 text-label-1 font-medium text-grayscale-600">
            {required ? "이번 동의 취소" : "진행 취소"}
          </button>
        </form>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5">
        <a
          href="https://pf.kakao.com/_BKlhX/chat"
          target="_blank"
          rel="noopener noreferrer"
          className="py-3 text-label-1 text-grayscale-600 underline underline-offset-4"
        >
          고객센터
        </a>
        {account && <ExitButton />}
      </div>
    </SyncShell>
  );
}
