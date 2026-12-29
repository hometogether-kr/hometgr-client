import type { QueryClient } from "@tanstack/react-query";

import type { CurrentUser } from "../model/current-user";

/**
 * user 도메인 쿼리 키
 *
 * 무효화 범위를 한곳에서 관리하기 위해 문자열을 직접 쓰지 않고 이 객체만 사용합니다.
 */
export const userQueryKeys = {
  all: ["user"] as const,
  identity: () => [...userQueryKeys.all, "identity"] as const,
  profiles: () => [...userQueryKeys.all, "me"] as const,
  payments: (accountId: string, page: number, limit: number) =>
    [...userQueryKeys.profiles(), accountId, "payments", page, limit] as const,
  me: (account: Pick<CurrentUser, "id" | "role"> | null) =>
    [...userQueryKeys.profiles(), account?.id, account?.role] as const,
};

export async function clearUserSession(client: QueryClient) {
  await client.cancelQueries({ queryKey: userQueryKeys.all });
  client.setQueryData(userQueryKeys.identity(), null);
  client.removeQueries({ queryKey: userQueryKeys.profiles() });
}
