"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";

import {
  clearUserSession,
  logout,
  useAccountMode,
  useSession,
  useUserProfile,
} from "@/domains/user";
import { useUpdateIntroduction } from "@/features/edit-profile";
import { useKakaoAutoLogin } from "@/features/kakao-sync";
import { useDeleteAccount } from "@/features/manage-account-session";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Divider } from "@/shared/ui/divider";
import { Modal } from "@/shared/ui/modal";
import { useToast } from "@/shared/ui/toast";
import { SiteLayout } from "@/widgets/site-layout";

import { KakaoProfileSection } from "./ui/kakao-profile-section";
import { ProfileSection } from "./ui/profile-section";
import { SettlementSection } from "./ui/settlement-section";

/** Figma 646:26524 · 646:27147의 저장 완료 토스트 */
const SAVE_SUCCESS_MESSAGE = "수정이 성공적으로 완료되었습니다.";

function MyPageShell({ children }: { children: ReactNode }) {
  return (
    <SiteLayout>
      {/* 모바일은 흰 배경 위에 바로 얹히고(Figma 714:4444), 데스크톱만 회색 배경에 카드가 뜹니다. */}
      <div className="mx-auto flex w-full max-w-[850px] flex-1 flex-col gap-6 bg-white px-5 py-6 md:gap-16 md:bg-transparent md:py-20">
        {children}
      </div>
    </SiteLayout>
  );
}

export function MyPage() {
  const router = useRouter();
  const { mode } = useAccountMode();
  const { account, isLoading, isAuthenticated } = useSession();
  const profile = useUserProfile(account);
  const queryClient = useQueryClient();
  const autoLogin = useKakaoAutoLogin();
  const { deleteAccount, isDeletingAccount } = useDeleteAccount();
  const { updateIntroduction, isUpdating } = useUpdateIntroduction();
  const { showToast } = useToast();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  /** 사이드바(widgets/sidebar-mobile)와 같은 경로를 써서 로그아웃 후 상태가 어긋나지 않게 합니다. */
  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await logout();
      autoLogin.disable();
      await clearUserSession(queryClient);
      router.push(ROUTES.home);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const redirectToLogin = () => {
    router.replace(ROUTES.auth.login);
    router.refresh();
  };

  const handleDeleteConfirmClose = () => {
    if (!isDeletingAccount) setDeleteConfirmOpen(false);
  };

  const handleDeleteAccount = async () => {
    try {
      const { unlinkPending } = await deleteAccount();
      if (unlinkPending)
        showToast("회원 탈퇴가 완료됐어요. 카카오 연결 해제는 처리 중입니다.", {
          variant: "success",
        });
      setDeleteConfirmOpen(false);
      redirectToLogin();
    } catch (error) {
      if (error instanceof ApiError && error.isUnauthorized) {
        redirectToLogin();
        return;
      }

      showToast(error instanceof ApiError ? error.message : "회원 탈퇴를 처리하지 못했습니다.", {
        variant: "error",
      });
    }
  };

  if (isLoading) {
    return (
      <MyPageShell>
        <p className="py-24 text-center text-body-1 font-medium text-grayscale-600">
          불러오는 중...
        </p>
      </MyPageShell>
    );
  }

  if (!isAuthenticated || !account) {
    return (
      <MyPageShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-24 text-center">
          <h1 className="text-heading-2 font-semibold text-grayscale-900">로그인이 필요해요</h1>
          <p className="text-body-1 font-medium text-grayscale-600">
            계정 정보는 로그인 후 이용할 수 있어요.
          </p>
          <Link href={ROUTES.auth.login}>
            <BtnCta size="m">로그인하러 가기</BtnCta>
          </Link>
        </div>
      </MyPageShell>
    );
  }

  const user = profile.data?.user;
  const consents = profile.data?.consents;

  const handleIntroductionSave = async (introduction: string) => {
    if (!user || !consents) {
      showToast("현재 동의 정보를 확인할 수 없습니다.", { variant: "error" });
      return;
    }

    try {
      await updateIntroduction({ user, consents, introduction });
      showToast(SAVE_SUCCESS_MESSAGE, { variant: "success" });
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : "소개를 수정하지 못했습니다.", {
        variant: "error",
      });
    }
  };

  return (
    <MyPageShell>
      {/*
       * Figma 모바일은 이 제목을 GNB 타이틀로 처리하지만, 이 화면은 헤더 프로필에서
       * 들어오는 흐름이라 로고 GNB를 유지하기로 해서 본문에 제목을 남깁니다.
       */}
      <h1 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-2">
        계정 정보
      </h1>

      <div className="flex flex-col gap-6 md:gap-7">
        {user ? (
          <ProfileSection
            user={user}
            memberRole={mode}
            isSavingIntroduction={isUpdating}
            onSaveIntroduction={(introduction) => void handleIntroductionSave(introduction)}
          />
        ) : (
          <p role="status">
            {profile.isLoading
              ? "회원 프로필을 불러오는 중이에요."
              : "회원 프로필 정보를 불러오지 못했어요."}
          </p>
        )}

        {user?.memberRole && profile.data?.kakaoSync?.required === false && (
          <KakaoProfileSection user={user} />
        )}
        {(account.role === "student" || account.role === "host") &&
          [
            {
              href:
                account.role === "host" ? ROUTES.contracts.hostList : ROUTES.contracts.studentList,
              label: "계약서 관리",
            },
            { href: ROUTES.settlements[account.role], label: "정산 관리" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-12 items-center rounded-2xl border border-grayscale-200 bg-white px-5 py-4 font-semibold text-grayscale-900 hover:border-primary-300 focus-visible:outline-2 focus-visible:outline-primary-500"
            >
              {label}
            </Link>
          ))}

        {/* 모바일은 카드 대신 구분선으로 섹션을 나눕니다 (Figma 714:4470). */}
        {mode === "host" && (
          <>
            <Divider className="md:hidden" />
            <SettlementSection onEdit={() => router.push(ROUTES.settlementAccount)} />
          </>
        )}
      </div>

      <div
        role="group"
        aria-label="계정 관리"
        className="flex w-full flex-col items-center gap-2 border-t border-grayscale-200 pt-6 md:pt-8"
      >
        <BtnCta
          variant="stroke"
          size="m"
          loading={isLoggingOut}
          disabled={isLoggingOut}
          className="w-full bg-white hover:bg-grayscale-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500 md:w-[240px]"
          onClick={() => {
            void handleLogout();
          }}
        >
          {isLoggingOut ? "로그아웃 중..." : "로그아웃"}
        </BtnCta>
        <button
          type="button"
          disabled={isLoggingOut || isDeletingAccount}
          aria-busy={isDeletingAccount || undefined}
          onClick={() => setDeleteConfirmOpen(true)}
          className="inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-label-2 font-medium text-grayscale-600 underline-offset-4 transition-colors hover:text-grayscale-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-grayscale-600 disabled:hover:no-underline"
        >
          {isDeletingAccount ? "탈퇴 처리 중..." : "회원 탈퇴"}
        </button>
      </div>

      <Modal
        open={deleteConfirmOpen}
        onClose={handleDeleteConfirmClose}
        title="회원 탈퇴"
        footer={
          <div className="flex w-full gap-2">
            <BtnCta
              variant="stroke"
              size="l"
              className="flex-1"
              disabled={isDeletingAccount}
              onClick={handleDeleteConfirmClose}
            >
              취소
            </BtnCta>
            <BtnCta
              variant="emphasize"
              size="l"
              className="flex-1 bg-system-error! text-white"
              disabled={isDeletingAccount}
              onClick={() => {
                void handleDeleteAccount();
              }}
            >
              {isDeletingAccount ? "처리 중..." : "탈퇴하기"}
            </BtnCta>
          </div>
        }
      >
        <p className="text-body-1 font-medium [word-break:keep-all] text-grayscale-700">
          탈퇴하면 계정 정보가 삭제되며 되돌릴 수 없습니다.
        </p>
      </Modal>
    </MyPageShell>
  );
}
