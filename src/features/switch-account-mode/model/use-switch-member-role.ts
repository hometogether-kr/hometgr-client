"use client";

import { matchQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { userQueryKeys } from "@/domains/user";

import { switchMemberRole } from "../api/switch-member-role.api";

export function useSwitchMemberRole() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: switchMemberRole,
    onSuccess: async (account) => {
      // 전환 전에 시작한 조회가 이전 역할로 세션을 덮어쓰지 않게 합니다.
      await queryClient.cancelQueries();
      const queryKey = userQueryKeys.identity();
      queryClient.setQueryData(queryKey, account);
      void queryClient.invalidateQueries({
        predicate: (query) => !matchQuery({ queryKey, exact: true }, query),
      });
    },
  });

  return { switchMemberRole: mutation.mutateAsync, isSwitchingRole: mutation.isPending };
}
