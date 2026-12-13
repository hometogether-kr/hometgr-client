"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  ACCOUNT_MODE_HOME,
  type AccountMode,
  toSessionIdentity,
  useAccountMode,
  userQueryKeys,
  useSession,
  useUserProfile,
} from "@/domains/user";
import {
  clearOnboardingTermsAgreement,
  hasRequiredOnboardingTermsAgreement,
  isOnboardingTermAgreed,
} from "@/features/agree-terms";
import {
  completeOnboarding,
  OnboardingProfileForm,
  type OnboardingProfileValues,
} from "@/features/complete-onboarding";
import { ROUTES } from "@/shared/config";
import { formatKoreanPhone } from "@/shared/lib/korean-phone";
import { OnboardingLayout } from "@/widgets/onboarding-layout";

interface OnboardingProfilePageProps {
  returnMode: AccountMode;
  returnTo?: string | null;
}

export function OnboardingProfilePage({ returnMode, returnTo }: OnboardingProfilePageProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { account, isAuthenticated, isLoading, onboardingRequired, isError, refetch } = useSession({
    mode: "always",
  });
  const details = useUserProfile(onboardingRequired ? account : null);
  const profile = details.data;
  const { setMode } = useAccountMode();
  const [formError, setFormError] = useState<string>();
  const destination = returnTo ?? ACCOUNT_MODE_HOME[returnMode];
  const termsHref = returnTo
    ? `${ROUTES.auth.terms}?${new URLSearchParams({ returnTo })}`
    : ROUTES.auth.terms;

  // 세션과 브라우저에 저장된 동의 기록을 확인한 뒤 가입 화면에 머물 수 있습니다.
  useEffect(() => {
    if (isLoading || isError) return;
    if (!isAuthenticated) {
      const params = new URLSearchParams({ error: "session_expired" });
      if (returnTo) params.set("returnTo", returnTo);
      router.replace(`${ROUTES.auth.login}?${params}`);
    } else if (!onboardingRequired) {
      router.replace(destination);
    } else if (!hasRequiredOnboardingTermsAgreement()) {
      router.replace(termsHref);
    }
  }, [
    isLoading,
    isError,
    isAuthenticated,
    onboardingRequired,
    destination,
    returnTo,
    termsHref,
    router,
  ]);

  const mutation = useMutation({
    mutationFn: completeOnboarding,
    onSuccess: async (nextSession) => {
      if (nextSession.onboardingRequired) {
        setFormError("가입이 완료되지 않았습니다. 입력 정보와 약관 동의를 확인해주세요.");
        return;
      }
      clearOnboardingTermsAgreement();
      setMode(returnMode);
      await queryClient.cancelQueries({ queryKey: userQueryKeys.all });
      queryClient.setQueryData(userQueryKeys.identity(), toSessionIdentity(nextSession));
      queryClient.setQueryData(userQueryKeys.me(nextSession.user), nextSession);
      router.replace(destination);
    },
    onError: () => setFormError("가입을 완료하지 못했습니다. 잠시 후 다시 시도해주세요."),
  });

  function handleSubmit(values: OnboardingProfileValues) {
    if (mutation.isPending) return;
    setFormError(undefined);
    if (!hasRequiredOnboardingTermsAgreement()) {
      router.push(termsHref);
      return;
    }
    if (!profile?.user.email) {
      setFormError("카카오 계정 이메일 제공 동의가 필요합니다. 다시 로그인해주세요.");
      return;
    }
    const phone = formatKoreanPhone(values.phone);
    if (!phone) {
      setFormError("휴대폰 번호 형식을 확인해주세요.");
      return;
    }
    mutation.mutate({
      ...values,
      phone,
      email: profile.user.email,
      marketingOptIn: isOnboardingTermAgreed("marketing"),
    });
  }

  return (
    <OnboardingLayout
      title="기본 정보를 확인해주세요"
      description="이름과 연락처를 확인하면 가입이 완료됩니다."
      onBack={() => router.push(termsHref)}
    >
      {isError || details.isError ? (
        <div role="alert" className="space-y-3">
          <p>가입 정보를 불러오지 못했어요.</p>
          <button
            type="button"
            className="font-semibold text-primary-600 underline"
            onClick={() => void (isError ? refetch() : details.refetch())}
          >
            다시 불러오기
          </button>
        </div>
      ) : isLoading || !profile || !onboardingRequired ? (
        <div className="min-h-[340px]" role="status">
          가입 정보를 확인하고 있습니다.
        </div>
      ) : (
        <OnboardingProfileForm
          key={profile.user.id}
          initialName={profile.user.name ?? ""}
          initialPhone={profile.user.phone ?? ""}
          isSubmitting={mutation.isPending}
          error={formError}
          onSubmit={handleSubmit}
        />
      )}
    </OnboardingLayout>
  );
}
