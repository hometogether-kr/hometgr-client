"use client";

import { useId, useState } from "react";

import {
  canUseVisitAction,
  formatReservationDateTime,
  isVisitStateError,
  rejectReasonDtoSchema,
  visitCommandErrorMessage,
  type VisitReservationDetail,
} from "@/domains/reservation";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";
import { TextArea } from "@/shared/ui/text-area";
import { useToast } from "@/shared/ui/toast";

import type { HostRejectReason, HostVisitCommand } from "../api/host-reservation-command.api";
import { useHostReservationCommand } from "../model/use-host-reservation-commands";

const rejectReasons: Record<HostRejectReason, string> = {
  alreadyInProgress: "이미 진행 중인 계약이 있어요",
  moveInDateMismatch: "입주 일정이 맞지 않아요",
  stayPeriodMismatch: "거주 기간이 맞지 않아요",
  conditionMismatch: "요청 조건이 맞지 않아요",
  other: "기타",
};

const actionCopy = {
  acceptances: "방문 예약 확정",
  rejections: "방문 신청 거절",
  cancellations: "방문 예약 취소",
};

export function HostReservationActions({
  reservation,
  account,
  serverTime,
  refresh,
}: {
  reservation: VisitReservationDetail;
  account: string;
  serverTime: number;
  refresh: () => Promise<unknown>;
}) {
  const fieldId = useId();
  const { showToast } = useToast();
  const mutation = useHostReservationCommand(account, reservation.id);
  const [slot, setSlot] = useState<number | null>(null);
  const [mode, setMode] = useState<HostVisitCommand["action"] | null>(null);
  const [reason, setReason] = useState<HostRejectReason | "">("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const { actions } = reservation;
  const canAccept = canUseVisitAction(actions.accept, serverTime);
  const canReject = canUseVisitAction(actions.reject, serverTime);
  const canCancel = canUseVisitAction(actions.cancel, serverTime);
  const candidates = reservation.candidates.filter(
    (candidate) => candidate.selectable && Date.parse(candidate.startsAt) > serverTime,
  );
  const chosen = candidates.find((candidate) => candidate.slot === slot);
  const trimmed = message.trim();
  const tooLong = Array.from(trimmed).length > 1000;
  const validMessage = !!trimmed && !tooLong;

  let command: HostVisitCommand | undefined;
  const expectedVersion = reservation.version;
  if (mode === "acceptances" && canAccept && chosen) {
    command = { action: mode, body: { expectedVersion, candidateSlot: chosen.slot } };
  }
  if (mode === "rejections" && canReject && reason && validMessage) {
    command = { action: mode, body: { expectedVersion, reason, message: trimmed } };
  }
  if (mode === "cancellations" && canCancel && validMessage) {
    command = { action: mode, body: { expectedVersion, message: trimmed } };
  }

  function open(next: HostVisitCommand["action"]) {
    setError("");
    setReason("");
    setMessage("");
    setMode(next);
  }

  async function confirm() {
    if (!command || mutation.isPending) return;
    setError("");
    try {
      await mutation.mutateAsync(command);
      setMode(null);
      const result = {
        acceptances: "방문 예약을 확정했어요.",
        rejections: "방문 신청을 거절했어요.",
        cancellations: "방문 예약을 취소했어요.",
      };
      showToast(result[command.action], { variant: "success" });
    } catch (cause) {
      setError(
        visitCommandErrorMessage(cause, "방문 예약을 처리하지 못했어요. 다시 시도해 주세요."),
      );
      if (isVisitStateError(cause)) await refresh();
    }
  }

  return (
    <div className="space-y-3">
      {canAccept && candidates.length > 0 && (
        <>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-body-2 font-semibold text-grayscale-900">
              확정할 시간 선택
            </legend>
            {candidates.map((candidate) => (
              <label
                key={candidate.slot}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-grayscale-200 px-3 py-2.5"
              >
                <input
                  type="radio"
                  name={fieldId}
                  checked={slot === candidate.slot}
                  onChange={() => setSlot(candidate.slot)}
                />
                <time dateTime={candidate.startsAt}>
                  {formatReservationDateTime(candidate.startsAt)}
                </time>
              </label>
            ))}
          </fieldset>
          <BtnCta className="w-full" disabled={!chosen} onClick={() => open("acceptances")}>
            {actionCopy.acceptances}
          </BtnCta>
        </>
      )}
      {canReject && (
        <BtnCta variant="stroke" className="w-full" onClick={() => open("rejections")}>
          {actionCopy.rejections}
        </BtnCta>
      )}
      {canCancel && (
        <BtnCta variant="emphasize" className="w-full" onClick={() => open("cancellations")}>
          {actionCopy.cancellations}
        </BtnCta>
      )}
      {reservation.status === "confirmed" && !canCancel && (
        <p className="rounded-xl bg-grayscale-70 p-3 text-label-1 text-grayscale-700">
          온라인 취소 가능 시간이 지났어요.
        </p>
      )}
      {mode && (
        <Modal
          open
          title={actionCopy[mode]}
          onClose={() => {
            if (!mutation.isPending) setMode(null);
          }}
          footer={
            <div className="flex flex-wrap gap-2">
              <BtnCta
                variant="stroke"
                className="flex-1"
                disabled={mutation.isPending}
                onClick={() => setMode(null)}
              >
                닫기
              </BtnCta>
              <BtnCta
                className="flex-1"
                loading={mutation.isPending}
                disabled={!command}
                onClick={() => void confirm()}
              >
                {actionCopy[mode]}
              </BtnCta>
            </div>
          }
        >
          {mode === "acceptances" ? (
            <p className="text-body-2 text-grayscale-700">
              {chosen ? (
                <>
                  <time dateTime={chosen.startsAt}>
                    {formatReservationDateTime(chosen.startsAt)}
                  </time>
                  에 방문 예약을 확정할까요?
                </>
              ) : (
                "현재 선택한 시간으로 예약을 확정할 수 없어요."
              )}
            </p>
          ) : (
            <>
              {mode === "rejections" && (
                <label className="flex flex-col gap-2 text-body-2 text-grayscale-800">
                  거절 사유
                  <select
                    value={reason}
                    disabled={mutation.isPending}
                    onChange={(event) => {
                      const parsed = rejectReasonDtoSchema.safeParse(event.target.value);
                      setReason(parsed.success ? parsed.data : "");
                    }}
                    className="rounded-lg border border-grayscale-300 bg-white px-3 py-2.5"
                  >
                    <option value="">사유 선택</option>
                    {rejectReasonDtoSchema.options.map((value) => (
                      <option key={value} value={value}>
                        {rejectReasons[value]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <TextArea
                label="신청자에게 전달할 메시지 (필수)"
                size="m"
                value={message}
                maxLength={2000}
                disabled={mutation.isPending}
                onChange={(event) => setMessage(event.target.value)}
                error={tooLong ? "메시지를 1,000자 이내로 입력해 주세요." : undefined}
              />
              {!error && !(mode === "rejections" ? canReject : canCancel) && (
                <p role="status" className="text-body-2 text-grayscale-700">
                  예약 상태가 바뀌어 이 작업을 진행할 수 없어요.
                </p>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="text-body-2 text-system-error">
              {error}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
