"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { ACCOUNT_MODE_LABELS, type AccountMode, useAccountMode } from "@/domains/user";
import { memberLoginTarget } from "@/features/kakao-sync";
import { useSwitchMemberRole } from "@/features/switch-account-mode";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { useToast } from "@/shared/ui/toast";

import { SyncShell } from "./sync-screen";

const LAST_ATTEMPT = "ht_member_login";

function claimEntry(returnTo: string) {
  // 콜백 직후 쿠키가 유실돼도 같은 탭에서 인증을 반복하지 않는다.
  try {
    const last = sessionStorage.getItem(LAST_ATTEMPT);
    if (last) {
      const [time, path] = last.split("|");
      if (path === returnTo && Date.now() - Number(time) < 60_000) return false;
    }
    sessionStorage.setItem(LAST_ATTEMPT, Date.now() + "|" + returnTo);
    return true;
  } catch {
    // 재시도 방지를 보장할 수 없으면 직접 로그인만 제공한다.
    return false;
  }
}

// 로그인 없는 회원 화면에서만 마운트한다. 내부 이동·공개 화면에서의 신청도 같은 절차를 사용한다.
export function MemberLogin() {
  const path = usePathname();
  const query = useSearchParams();
  const target = memberLoginTarget(path + "?" + query.toString()) ?? memberLoginTarget(path);
  if (!target) return null;
  return <LoginAttempt key={target.returnTo} returnTo={target.returnTo} mode={target.mode} />;
}

function LoginAttempt({ returnTo, mode }: { returnTo: string; mode?: AccountMode }) {
  const form = useRef<HTMLFormElement>(null);
  const [manual, setManual] = useState(false);
  useEffect(() => {
    // 실제 표시되는 문서에서만 제출한다. 화면 이동이나 미리 렌더링 중에는 시작하지 않는다.
    const frame = window.requestAnimationFrame(() => {
      if (!form.current) return;
      if (!claimEntry(returnTo)) {
        setManual(true);
        return;
      }
      form.current.submit();
    });
    // 뒤로가기로 복원된 문서는 다시 제출하지 않는다.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        window.cancelAnimationFrame(frame);
        setManual(true);
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", onShow);
    };
  }, [returnTo]);

  if (manual) {
    const query = new URLSearchParams({ returnTo });
    if (mode) query.set("mode", mode);
    return (
      <SyncShell>
        <p>로그인 후 이용할 수 있어요.</p>
        <Link
          href={`${ROUTES.auth.login}?${query}`}
          className="mt-4 font-semibold text-primary-600"
        >
          로그인하기
        </Link>
      </SyncShell>
    );
  }
  return (
    <SyncShell>
      <p role="status">로그인 상태를 확인하고 있어요.</p>
      <form ref={form} hidden method="post" action={ROUTES.auth.kakaoStart}>
        <input type="hidden" name="action" value="auto" />
        <input type="hidden" name="returnTo" value={returnTo} />
      </form>
    </SyncShell>
  );
}

// 공유받은 링크를 열었다는 이유만으로 사용자 역할을 바꾸지 않는다.
export function MemberModePrompt({ mode }: { mode: AccountMode }) {
  const { switchMemberRole, isSwitchingRole } = useSwitchMemberRole();
  const { setMode } = useAccountMode();
  const { showToast } = useToast();

  async function changeMode() {
    try {
      await switchMemberRole(mode);
      setMode(mode);
    } catch {
      showToast("모드를 전환하지 못했어요. 다시 시도해 주세요.", { variant: "error" });
    }
  }

  return (
    <SyncShell>
      <h1 className="text-title-3 font-bold">{ACCOUNT_MODE_LABELS[mode]}에서 확인할 수 있어요.</h1>
      <BtnCta
        className="mt-5"
        size="l"
        loading={isSwitchingRole}
        disabled={isSwitchingRole}
        onClick={() => void changeMode()}
      >
        {ACCOUNT_MODE_LABELS[mode]}로 전환
      </BtnCta>
      <Link href={ROUTES.myPage} className="mt-4 text-center font-semibold text-primary-600">
        마이페이지로 돌아가기
      </Link>
    </SyncShell>
  );
}
