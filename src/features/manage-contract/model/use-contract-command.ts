"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";

import { contractQueryKeys, type ContractRole } from "@/domains/contract";
import { ApiError } from "@/shared/api";

import { type ContractCommand, sendContractCommand } from "../api/contract-command.api";

interface RequestAttempt {
  fingerprint: string;
  key: string;
}

export function useContractCommand(userId: string, role: ContractRole) {
  const queryClient = useQueryClient();
  const attempt = useRef<RequestAttempt | null>(null);
  const busy = useRef(false);
  const mutation = useMutation({
    mutationFn: ({ command, key }: { command: ContractCommand; key: string }) =>
      sendContractCommand(command, key),
    onSuccess: async ({ id, detail }) => {
      if (detail) queryClient.setQueryData(contractQueryKeys.detail(userId, role, id), detail);
      await queryClient.invalidateQueries({ queryKey: contractQueryKeys.account(userId, role) });
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.kind === "conflict") {
        await queryClient.invalidateQueries({ queryKey: contractQueryKeys.account(userId, role) });
      }
    },
  });

  async function submit(command: ContractCommand) {
    if (busy.current) return;
    busy.current = true;
    try {
      // 같은 요청의 응답이 유실되더라도 새 계약이나 동의를 만들지 않도록 키를 재사용합니다.
      const fingerprint = JSON.stringify(command);
      if (attempt.current?.fingerprint !== fingerprint) {
        attempt.current = { fingerprint, key: crypto.randomUUID() };
      }
      const result = await mutation.mutateAsync({ command, key: attempt.current.key });
      attempt.current = null;
      return result;
    } finally {
      busy.current = false;
    }
  }

  return { submit, isPending: mutation.isPending };
}
