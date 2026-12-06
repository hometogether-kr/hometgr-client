import { apiRequest } from "@/shared/api";

import {
  contractAddressSchema,
  contractApplicationSchema,
  contractBillingSchema,
  contractDetailSchema,
  contractDocumentSchema,
  contractListSchema,
  type ContractPhase,
  type ContractRole,
} from "./contract.schema";

export function contractCollectionPath(role: ContractRole) {
  return role === "host" ? "/v2/host/contracts" : "/v2/me/contracts";
}

export function contractParticipantPath(contractId: string) {
  return `/v2/contracts/${encodeURIComponent(contractId)}`;
}

interface ContractListInput {
  role: ContractRole;
  page: number;
  phase?: ContractPhase;
  signal: AbortSignal;
}

export function fetchContractList({ role, page, phase, signal }: ContractListInput) {
  return apiRequest({
    path: contractCollectionPath(role),
    searchParams: { page, phase },
    schema: contractListSchema,
    signal,
  });
}

export function fetchContractApplication(listingId: string, signal: AbortSignal) {
  return apiRequest({
    path: `/v2/me/listings/${encodeURIComponent(listingId)}/contract-application`,
    schema: contractApplicationSchema,
    signal,
  });
}

export function fetchContractDetail(role: ContractRole, contractId: string, signal: AbortSignal) {
  return apiRequest({
    path: `${contractCollectionPath(role)}/${encodeURIComponent(contractId)}`,
    schema: contractDetailSchema,
    signal,
  });
}

export function fetchContractDocument(contractId: string, signal: AbortSignal) {
  return apiRequest({
    path: `${contractParticipantPath(contractId)}/document`,
    schema: contractDocumentSchema,
    signal,
  });
}

export function fetchContractBilling(contractId: string, signal: AbortSignal) {
  return apiRequest({
    path: `${contractParticipantPath(contractId)}/billing`,
    schema: contractBillingSchema,
    signal,
  });
}

export function fetchContractAddress(contractId: string, signal: AbortSignal) {
  return apiRequest({
    path: `${contractCollectionPath("student")}/${encodeURIComponent(contractId)}/address`,
    schema: contractAddressSchema,
    signal,
  });
}
