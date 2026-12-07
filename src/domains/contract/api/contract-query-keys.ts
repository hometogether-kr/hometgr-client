import type { ContractPhase, ContractRole } from "./contract.schema";

export const contractQueryKeys = {
  account: (userId: string, role: ContractRole) => ["contracts", userId, role] as const,
  list: (userId: string, role: ContractRole, phase?: ContractPhase) =>
    [...contractQueryKeys.account(userId, role), "list", phase ?? "all"] as const,
  application: (userId: string, listingId: string) =>
    [...contractQueryKeys.account(userId, "student"), "application", listingId] as const,
  detail: (userId: string, role: ContractRole, id: string) =>
    [...contractQueryKeys.account(userId, role), "detail", id] as const,
  document: (userId: string, role: ContractRole, id: string) =>
    [...contractQueryKeys.account(userId, role), "document", id] as const,
  billing: (userId: string, role: ContractRole, id: string) =>
    [...contractQueryKeys.account(userId, role), "billing", id] as const,
  address: (userId: string, id: string) =>
    [...contractQueryKeys.account(userId, "student"), "address", id] as const,
};
