"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchSessionIdentity, fetchUserProfile } from "../api/me.api";
import type { SessionIdentity } from "../api/user.dto";
import { userQueryKeys } from "../api/user-query-keys";
import { useSessionHint } from "./session-hint";

export function useSession({ mode = "hinted" }: { mode?: "hinted" | "always" } = {}) {
  const hintedAuthenticated = useSessionHint();
  const identity = useQuery({
    queryKey: userQueryKeys.identity(),
    queryFn: ({ signal }) => fetchSessionIdentity(signal),
    enabled: mode === "always" || hintedAuthenticated,
  });
  const account = identity.data ?? null;

  return {
    account,
    isLoading: identity.isLoading,
    isError: identity.isError,
    refetch: identity.refetch,
    isAuthenticated: identity.data === undefined ? hintedAuthenticated : account !== null,
    onboardingRequired: account?.onboardingRequired ?? false,
  };
}

export type UseSessionResult = ReturnType<typeof useSession>;

/** 상세 정보가 필요한 화면에서만 호출합니다. 신청 권한은 useSession의 역할로 판단합니다. */
export function useUserProfile(account: SessionIdentity | null) {
  return useQuery({
    queryKey: userQueryKeys.me(account),
    queryFn: ({ signal }) => fetchUserProfile(signal),
    enabled: account !== null,
    select: (profile) =>
      profile.user.id === account?.id && profile.user.role === account.role ? profile : null,
  });
}
