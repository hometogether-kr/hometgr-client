"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";

import { clearUserSession, userQueryKeys } from "@/domains/user";
import { isKakaoTalk, memberLoginTarget } from "@/features/kakao-sync";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { parseAuthReturnPath } from "@/shared/lib/auth-return";

const MAX_RETRY_COUNT = 2;

function createQueryClient(onUnauthorized: () => void): QueryClient {
  /*
   * 세션이 끊긴 상태의 요청은 어느 화면에서 나갔든 결론이 같습니다.
   * 화면마다 401을 따로 처리하면 빠뜨리기 쉬워 여기서 한 번에 받습니다.
   */
  const handleError = (error: unknown) => {
    if (error instanceof ApiError && error.isUnauthorized) onUnauthorized();
    if (error instanceof ApiError && error.status === 403 && error.code === "KAKAO_SYNC_REQUIRED") {
      // 차단된 작업을 반복하지 않고 현재 계정의 동의 상태만 다시 확인한다.
      void client.invalidateQueries({ queryKey: userQueryKeys.identity(), exact: true });
    }
  };

  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        /*
         * 권한·검증 오류는 다시 보내도 결과가 같으므로 재시도하지 않고,
         * 네트워크·서버 오류만 짧게 재시도합니다.
         */
        retry: (failureCount, error) =>
          error instanceof ApiError
            ? error.isRetryable && failureCount < MAX_RETRY_COUNT
            : failureCount < MAX_RETRY_COUNT,
      },
      mutations: { retry: false },
    },
  });
  return client;
}

/**
 * 서버 상태 캐시 provider
 *
 * `QueryClient`를 모듈 최상단에서 만들면 서버에서 여러 사용자의 요청이 같은 캐시를
 * 공유하게 되므로, 클라이언트 렌더마다 한 번만 생성되도록 state에 담습니다.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const [queryClient] = useState(() => {
    // 핸들러가 자기 자신이 붙을 client를 참조해야 해서 한 단계 감쌉니다.
    const created: { client?: QueryClient } = {};

    created.client = createQueryClient(() => {
      // 헤더가 곧바로 비로그인으로 돌아오도록 세션 캐시를 비웁니다.
      if (created.client) void clearUserSession(created.client);
      const params = new URLSearchParams({ error: "session_expired" });
      const returnTo = parseAuthReturnPath(window.location.pathname + window.location.search);
      // 공통 인증 화면이 세션 소실을 처리한다. 실패한 변경 요청 자체는 다시 보내지 않는다.
      if (isKakaoTalk(navigator.userAgent) && memberLoginTarget(window.location.pathname)) return;
      if (returnTo) params.set("returnTo", returnTo);
      router.replace(`${ROUTES.auth.login}?${params}`);
    });

    return created.client;
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
