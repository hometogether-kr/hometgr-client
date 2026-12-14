"use client";

import { useRouter } from "next/navigation";

import { saveOnboardingTermsAgreement } from "@/features/agree-terms";
import { OnboardingTermsPage } from "@/pages-layer/onboarding-terms";
import { ROUTES } from "@/shared/config";
import { parseAuthReturnPath } from "@/shared/lib/auth-return";

export default function Page() {
  const router = useRouter();
  function navigate(path: string) {
    const returnTo = parseAuthReturnPath(
      new URLSearchParams(window.location.search).get("returnTo"),
    );
    router.push(returnTo ? `${path}?${new URLSearchParams({ returnTo })}` : path);
  }

  return (
    <OnboardingTermsPage
      onSubmit={(agreedIds) => {
        saveOnboardingTermsAgreement(agreedIds);
        navigate(ROUTES.auth.profile);
      }}
      onBack={() => navigate(ROUTES.auth.login)}
    />
  );
}
