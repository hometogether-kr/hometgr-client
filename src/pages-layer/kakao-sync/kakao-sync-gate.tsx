"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { toMemberRole, userQueryKeys, useSession, useSessionHint } from "@/domains/user";
import {
  type MemberLoginTarget,
  memberLoginTarget,
  useKakaoAutoLogin,
} from "@/features/kakao-sync";
import { ROUTES } from "@/shared/config";
import { useToast } from "@/shared/ui/toast";

import type { SyncResult } from "./model/guidance";
import { MemberLogin, MemberModePrompt } from "./ui/member-login";
import { ExitButton, SyncScreen, SyncShell } from "./ui/sync-screen";

export function KakaoSyncGate({ children }: { children: ReactNode }) {
  const hinted = useSessionHint();
  const path = usePathname();
  const autoLogin = useKakaoAutoLogin();
  const target = autoLogin.enabled ? memberLoginTarget(path) : null;
  // 동의 전에도 약관을 열 수 있어야 한다. 콜백 결과는 해당 페이지에서 상태를 합쳐 표시한다.
  if (
    (!hinted && !target) ||
    path === ROUTES.terms ||
    path === ROUTES.privacyPolicy ||
    path === ROUTES.auth.kakaoContinue ||
    path.startsWith("/dev/")
  )
    return children;
  return <MemberAccess target={target}>{children}</MemberAccess>;
}

export function KakaoSyncResult(props: SyncResult) {
  return <MemberAccess result={props} />;
}

function MemberAccess({
  result,
  children,
  target,
}: {
  result?: SyncResult;
  children?: ReactNode;
  target?: MemberLoginTarget | null;
}) {
  const { account, isLoading, isError, refetch } = useSession();
  const client = useQueryClient();
  const { showToast } = useToast();

  useEffect(() => {
    if (!account?.signupCompleted) return;
    // 세션을 다시 읽지 않는 화면 이동에서도 안내를 한 번만 표시한다.
    const key = userQueryKeys.identity();
    if (client.getQueryData(key) !== account) return;
    client.setQueryData(key, { ...account, signupCompleted: false });
    showToast("가입이 완료됐어요", { variant: "success" });
  }, [account, client, showToast]);

  if (isLoading)
    return (
      <SyncShell>
        <p role="status">회원정보를 확인하고 있어요.</p>
      </SyncShell>
    );
  if (isError) {
    return (
      <SyncShell>
        <h1 className="text-title-3 font-bold">회원정보를 확인할 수 없어요</h1>
        <p className="mt-2 text-body-2 text-grayscale-600">잠시 뒤 다시 확인해 주세요.</p>
        <button
          className="mt-6 min-h-12 font-semibold text-primary-600"
          onClick={() => void refetch()}
        >
          다시 확인하기
        </button>
        <ExitButton />
      </SyncShell>
    );
  }
  if (target && !account) return <MemberLogin />;
  const sync = account?.kakaoSync;
  if (!result && !sync?.required) {
    const role = account && toMemberRole(account.role);
    if (target?.mode && role && role !== target.mode && !account?.onboardingRequired)
      return <MemberModePrompt mode={target.mode} />;
    return children;
  }
  return (
    <SyncScreen
      result={result}
      account={account}
      required={sync?.required === true}
      missing={result?.missing.length ? result.missing : (sync?.missing ?? [])}
    />
  );
}
