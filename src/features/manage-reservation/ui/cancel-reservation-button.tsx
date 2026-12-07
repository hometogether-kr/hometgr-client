"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  canUseVisitAction,
  isClosedVisit,
  isVisitStateError,
  visitCommandErrorMessage,
  type VisitReservationDetail,
} from "@/domains/reservation";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";
import { TextArea } from "@/shared/ui/text-area";
import { useToast } from "@/shared/ui/toast";

import { useCancelReservation } from "../model/use-cancel-reservation";

const linkStyle =
  "block rounded-xl border border-grayscale-200 px-5 py-3 text-center font-semibold text-primary-600 hover:bg-grayscale-70";
type CancellationMode = "withdraw" | "cancel" | "change";
const cancellationCopy = {
  withdraw: {
    button: "신청 철회",
    title: "방문 신청을 철회할까요?",
    description: "이 신청이 종료돼요. 다시 방문하려면 새로 신청해 주세요.",
  },
  cancel: {
    button: "예약 취소",
    title: "방문 예약을 취소할까요?",
    description: "확정된 방문 일정이 취소돼요.",
  },
  change: {
    button: "예약 취소 후 새로 신청",
    title: "기존 예약을 취소하고 다시 신청할까요?",
    description: "기존 일정은 먼저 취소되며, 새 일정은 집주인의 승인을 받아야 해요.",
  },
};

export function StudentReservationActions({
  reservation,
  account,
  serverTime,
  refresh,
  presentation = "detail",
  openScheduleChange = false,
}: {
  reservation: VisitReservationDetail;
  account: string;
  serverTime: number;
  refresh: () => Promise<unknown>;
  presentation?: "detail" | "submission";
  openScheduleChange?: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const mutation = useCancelReservation(account, reservation.id);
  const { actions, status, room, review } = reservation;
  const canCancel = canUseVisitAction(actions.cancel, serverTime);
  const canChange = canUseVisitAction(actions.cancelAndReapply, serverTime);
  const canReapply =
    room.availableForRequest &&
    (reservation.reapplicationRecommended || isClosedVisit(status) || status === "completed");
  const [mode, setMode] = useState<CancellationMode | null>(
    openScheduleChange && canChange ? "change" : null,
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submission = presentation === "submission";
  const canReview =
    review.visitId && (review.submitted || canUseVisitAction(actions.writeReview, serverTime));
  const requestHref = ROUTES.newRoomReservation(room.id);
  const activeCopy = mode ? cancellationCopy[mode] : null;
  const modeAllowed = mode === "change" ? canChange : canCancel;
  const trimmed = message.trim();
  const tooLong = Array.from(trimmed).length > 1000;

  function open(next: CancellationMode) {
    setMessage("");
    setError("");
    setMode(next);
  }

  async function confirm() {
    if (!mode || !modeAllowed || tooLong || mutation.isPending) return;
    setError("");
    try {
      await mutation.mutateAsync({
        expectedVersion: reservation.version,
        ...(trimmed ? { message: trimmed } : {}),
      });
      setMode(null);
      showToast(mode === "withdraw" ? "방문 신청을 철회했어요." : "방문 예약을 취소했어요.", {
        variant: "success",
      });
      if (mode === "change") router.push(requestHref);
    } catch (cause) {
      setError(
        visitCommandErrorMessage(cause, "방문 예약을 취소하지 못했어요. 다시 시도해 주세요."),
      );
      if (isVisitStateError(cause)) await refresh();
    }
  }

  return (
    <div className={submission ? undefined : "space-y-3"}>
      {!submission && canReview && (
        <Link href={ROUTES.reservationReview(reservation.id)} className={linkStyle}>
          {review.submitted ? "작성한 후기 보기" : "방문 후기 작성"}
        </Link>
      )}
      {(canCancel || (!submission && canChange)) && (
        <div
          className={cn("grid gap-3", !submission && canCancel && canChange && "sm:grid-cols-2")}
        >
          {!submission && canChange && (
            <BtnCta variant="sub" size="s" className="w-full" onClick={() => open("change")}>
              일정 변경하기
            </BtnCta>
          )}
          {canCancel && (
            <BtnCta
              variant="emphasize"
              size={submission ? "xs" : "s"}
              className={submission ? undefined : "w-full"}
              onClick={() => open(status === "pending" ? "withdraw" : "cancel")}
            >
              {status === "pending"
                ? cancellationCopy.withdraw.button
                : cancellationCopy.cancel.button}
            </BtnCta>
          )}
        </div>
      )}
      {!submission && status === "confirmed" && !canCancel && (
        <div className="space-y-1 rounded-xl bg-grayscale-70 p-3 text-label-1 text-grayscale-700">
          <p>온라인 취소 가능 시간이 지났어요.</p>
          <a
            className="font-semibold text-primary-600 underline"
            href="https://pf.kakao.com/_BKlhX/chat"
            target="_blank"
            rel="noopener noreferrer"
          >
            카카오 채널로 문의
          </a>
        </div>
      )}
      {!submission && canReapply && (
        <Link href={requestHref} className={linkStyle}>
          방문 예약 다시 신청
        </Link>
      )}
      {activeCopy && (
        <Modal
          open
          title={activeCopy.title}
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
                variant="emphasize"
                className="flex-1"
                loading={mutation.isPending}
                disabled={!modeAllowed || tooLong}
                onClick={() => void confirm()}
              >
                {activeCopy.button}
              </BtnCta>
            </div>
          }
        >
          <p className="text-body-2 text-grayscale-700">{activeCopy.description}</p>
          <TextArea
            label="사유 (선택)"
            size="m"
            value={message}
            maxLength={2000}
            disabled={mutation.isPending}
            onChange={(event) => setMessage(event.target.value)}
            error={tooLong ? "사유를 1,000자 이내로 입력해 주세요." : undefined}
          />
          {error && (
            <p role="alert" className="text-body-2 text-system-error">
              {error}
            </p>
          )}
          {!error && !modeAllowed && (
            <p role="status" className="text-body-2 text-grayscale-700">
              예약 상태가 바뀌어 이 작업을 진행할 수 없어요.
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
