import {
  contractAgreementSchema,
  contractCollectionPath,
  type ContractDetail,
  contractDetailSchema,
  contractParticipantPath,
} from "@/domains/contract";
import { apiRequest } from "@/shared/api";

import type { ContractProposal } from "../model/contract-proposal.schema";

export type ContractCommand =
  | { kind: "request"; listingId: string; proposal: ContractProposal }
  | { kind: "resubmit"; id: string; proposal: ContractProposal }
  | { kind: "accept" | "withdraw" | "cancel"; id: string }
  | { kind: "return" | "reject"; id: string; reason: string }
  | { kind: "sign"; id: string; documentVersion: number; consentItemIds: string[] };

interface ContractCommandResult {
  id: string;
  detail?: ContractDetail;
}

function postContract(path: string, requestKey: string, body?: unknown) {
  return apiRequest({
    method: "POST",
    path,
    headers: { "Idempotency-Key": requestKey },
    body,
    schema: contractDetailSchema,
  });
}

export async function sendContractCommand(
  command: ContractCommand,
  requestKey: string,
): Promise<ContractCommandResult> {
  if (command.kind === "request") {
    const detail = await postContract(contractCollectionPath("student"), requestKey, {
      listingId: command.listingId,
      ...command.proposal,
    });
    return { id: detail.id, detail };
  }

  const id = encodeURIComponent(command.id);
  switch (command.kind) {
    case "resubmit": {
      const detail = await postContract(
        `${contractCollectionPath("student")}/${id}/resubmit`,
        requestKey,
        command.proposal,
      );
      return { id: detail.id, detail };
    }
    case "withdraw": {
      const detail = await postContract(
        `${contractCollectionPath("student")}/${id}/withdraw`,
        requestKey,
      );
      return { id: detail.id, detail };
    }
    case "accept":
    case "return":
    case "reject": {
      const body = "reason" in command ? { reason: command.reason } : undefined;
      const detail = await postContract(
        `${contractCollectionPath("host")}/${id}/${command.kind}`,
        requestKey,
        body,
      );
      return { id: detail.id, detail };
    }
    case "cancel": {
      const detail = await postContract(
        `${contractParticipantPath(command.id)}/cancel`,
        requestKey,
      );
      return { id: detail.id, detail };
    }
    case "sign":
      await apiRequest({
        method: "POST",
        path: `${contractParticipantPath(command.id)}/signatures`,
        headers: { "Idempotency-Key": requestKey },
        body: {
          documentVersion: command.documentVersion,
          consentItemIds: command.consentItemIds,
        },
        schema: contractAgreementSchema,
      });
      return { id: command.id };
  }
}

export async function sendContractInquiry(contractId: string, message: string) {
  await apiRequest({
    method: "POST",
    path: "/supports",
    body: { inquiryType: "contract", body: `계약 ID ${contractId}\n\n${message}` },
  });
}
