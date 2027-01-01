"use client";

import { useMutation } from "@tanstack/react-query";
import { type ReactNode, useId, useState } from "react";

import type { ContractAction, ContractDetail } from "@/domains/contract";
import { type ContractCommand, sendContractInquiry } from "@/features/manage-contract";
import { ApiError } from "@/shared/api";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";
import { useToast } from "@/shared/ui/toast";

import { contractFieldClass, ContractNotice } from "./contract-layout";

const reasonActions = {
  return: {
    title: "계약 반려",
    label: "수정 요청 사유",
    description: "게스트에게 수정이 필요한 내용을 알려주세요.",
  },
  reject: {
    title: "계약 거절",
    label: "거절 사유",
    description: "거절 사유를 게스트에게 전달합니다.",
  },
} as const;

type DialogAction = keyof typeof reasonActions | "withdraw" | "cancel";

interface ContractActionsProps {
  contract: ContractDetail;
  requestLabel?: ReactNode;
  isPending: boolean;
  paymentPending?: boolean;
  onChange: (command: ContractCommand) => Promise<boolean>;
  onResubmit: () => void;
}

export function ContractActions({
  contract,
  requestLabel,
  isPending,
  paymentPending,
  onChange,
  onResubmit,
}: ContractActionsProps) {
  const [dialog, setDialog] = useState<DialogAction | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const can = (action: ContractAction) => contract.allowedActions.includes(action);
  const canReject = can("REJECT");
  const canWithdraw = can("WITHDRAW");
  const canCancel = can("CANCEL_BEFORE_MOVE_IN");
  const canContact = can("CONTACT_SUPPORT");
  const canReturn = can("RETURN");
  const canAccept = can("ACCEPT");
  const canResubmit = can("RESUBMIT");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-label-1 text-grayscale-700">
          {(canReject || (canCancel && paymentPending)) && (
            <button
              type="button"
              className="min-h-11 underline-offset-4 hover:underline"
              disabled={isPending}
              onClick={() => setDialog(canReject ? "reject" : "cancel")}
            >
              거절하고 계약 취소
            </button>
          )}
          {canContact && (
            <button
              type="button"
              className="min-h-11 underline-offset-4 hover:underline"
              disabled={isPending}
              onClick={() => setInquiryOpen(true)}
            >
              계약 문의
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          {canWithdraw && (
            <BtnCta variant="stroke" disabled={isPending} onClick={() => setDialog("withdraw")}>
              요청 철회
            </BtnCta>
          )}
          {canCancel && !paymentPending && (
            <BtnCta variant="stroke" disabled={isPending} onClick={() => setDialog("cancel")}>
              계약 취소
            </BtnCta>
          )}
          {canReturn && (
            <BtnCta variant="stroke" disabled={isPending} onClick={() => setDialog("return")}>
              계약 반려
            </BtnCta>
          )}
          {canAccept && (
            <BtnCta
              loading={isPending && !dialog}
              disabled={isPending}
              className="md:min-w-[210px]"
              onClick={() => void onChange({ kind: "accept", id: contract.id })}
            >
              계약 수락
            </BtnCta>
          )}
          {canResubmit && (
            <BtnCta disabled={isPending} onClick={onResubmit}>
              다시 요청하기
            </BtnCta>
          )}
        </div>
      </div>
      {dialog && (
        <ContractDecisionDialog
          key={dialog}
          action={dialog}
          contractId={contract.id}
          requestLabel={requestLabel}
          isPending={isPending}
          onClose={() => {
            if (!isPending) setDialog(null);
          }}
          onSubmit={async (command) => {
            if (await onChange(command)) setDialog(null);
          }}
        />
      )}
      {inquiryOpen && (
        <InquiryDialog
          contractId={contract.id}
          requestLabel={requestLabel}
          onClose={() => setInquiryOpen(false)}
        />
      )}
    </>
  );
}

export function ContractDecisionDialog({
  action,
  contractId,
  requestLabel,
  isPending,
  onClose,
  onSubmit,
}: {
  action: DialogAction;
  contractId: string;
  requestLabel?: ReactNode;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (command: ContractCommand) => Promise<void>;
}) {
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const isReasonAction = action === "return" || action === "reject";
  const title = isReasonAction
    ? reasonActions[action].title
    : action === "withdraw"
      ? "계약 요청 철회"
      : "계약 취소";
  const validReason = reason.trim().length > 0 && Array.from(reason.trim()).length <= 500;

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      footer={
        <div className="flex justify-end gap-2">
          <BtnCta variant="stroke" disabled={isPending} onClick={onClose}>
            돌아가기
          </BtnCta>
          <BtnCta
            loading={isPending}
            disabled={isReasonAction && !validReason}
            onClick={() =>
              void onSubmit(
                isReasonAction
                  ? { kind: action, id: contractId, reason: reason.trim() }
                  : { kind: action, id: contractId },
              )
            }
          >
            {title}
          </BtnCta>
        </div>
      }
    >
      {requestLabel}
      {isReasonAction ? (
        <div>
          <p className="mb-4 text-body-2">{reasonActions[action].description}</p>
          <label htmlFor={reasonId} className="mb-2 block text-label-1 font-semibold">
            {reasonActions[action].label}
          </label>
          <textarea
            id={reasonId}
            rows={4}
            maxLength={1000}
            className={contractFieldClass}
            value={reason}
            disabled={isPending}
            onChange={(event) => setReason(event.target.value)}
          />
          <p className="mt-1 text-right text-caption-1 text-grayscale-600">
            {Array.from(reason).length}/500
          </p>
        </div>
      ) : (
        <p className="text-body-2">
          {action === "withdraw" ? "이 계약 요청을 철회할까요?" : "입주 전 계약을 취소할까요?"}
        </p>
      )}
    </Modal>
  );
}

function InquiryDialog({
  contractId,
  requestLabel,
  onClose,
}: {
  contractId: string;
  requestLabel?: ReactNode;
  onClose: () => void;
}) {
  const inputId = useId();
  const [message, setMessage] = useState("");
  const { showToast } = useToast();
  const inquiry = useMutation({
    mutationFn: () => sendContractInquiry(contractId, message.trim()),
    onSuccess: () => {
      onClose();
      showToast("계약 문의를 접수했어요.", { variant: "success" });
    },
  });

  return (
    <Modal
      open
      title="계약 문의"
      onClose={() => {
        if (!inquiry.isPending) onClose();
      }}
      footer={
        <div className="flex justify-end gap-2">
          <BtnCta variant="stroke" disabled={inquiry.isPending} onClick={onClose}>
            돌아가기
          </BtnCta>
          <BtnCta
            disabled={!message.trim()}
            loading={inquiry.isPending}
            onClick={() => inquiry.mutate()}
          >
            문의 보내기
          </BtnCta>
        </div>
      }
    >
      {requestLabel}
      <div>
        <label htmlFor={inputId} className="mb-2 block text-label-1 font-semibold">
          문의 내용
        </label>
        <textarea
          id={inputId}
          rows={4}
          maxLength={1900}
          className={contractFieldClass}
          value={message}
          disabled={inquiry.isPending}
          onChange={(event) => setMessage(event.target.value)}
        />
      </div>
      {inquiry.isError && (
        <ContractNotice error>
          {inquiry.error instanceof ApiError ? inquiry.error.message : "문의를 접수하지 못했어요."}
        </ContractNotice>
      )}
    </Modal>
  );
}
