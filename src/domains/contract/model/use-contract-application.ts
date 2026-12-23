"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchContractApplication } from "../api/contract.api";
import { contractQueryKeys } from "../api/contract-query-keys";

export function useContractApplication(listingId: string, userId: string | undefined) {
  return useQuery({
    queryKey: contractQueryKeys.application(userId ?? "", listingId),
    queryFn: ({ signal }) => fetchContractApplication(listingId, signal),
    enabled: !!userId,
    staleTime: 30_000,
  });
}
