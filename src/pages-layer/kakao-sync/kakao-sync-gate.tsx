"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useSession, useSessionHint } from "@/domains/user";
import { ROUTES } from "@/shared/config";

import type { SyncResult } from "./model/guidance";
import { ExitButton, SyncScreen, SyncShell } from "./ui/sync-screen";

export function KakaoSyncGate({ children }: { children: ReactNode }) {
  const hinted = useSessionHint();
  const path = usePathname();
  // 동의 전에도 약관을 열 수 있어야 한다. 콜백 결과는 해당 페이지에서 상태를 합쳐 표시한다.
  if (
    !hinted ||
    path === ROUTES.terms ||
    path === ROUTES.privacyPolicy ||
    path === ROUTES.auth.kakaoContinue ||
    path.startsWith("/dev/")
  )
    return children;
  return <MemberAccess>{children}</MemberAccess>;
}

export function KakaoSyncResult(props: SyncResult) {
  return <MemberAccess result={props} />;
}

function MemberAccess({ result, children }: { result?: SyncResult; children?: ReactNode }) {
  const { account, isLoading, isError, refetch } = useSession();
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
  const sync = account?.kakaoSync;
  if (!result && !sync?.required) return children;
  return (
    <SyncScreen
      result={result}
      account={account}
      required={sync?.required === true}
      missing={result?.missing.length ? result.missing : (sync?.missing ?? [])}
    />
  );
}
