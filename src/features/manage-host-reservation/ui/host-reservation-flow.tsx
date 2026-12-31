"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { formatMonthlyRent, formatPriceKrw } from "@/domains/listing";
import {
  canUseVisitAction,
  formatReservationDateTime,
  isVisitStateError,
  rejectReasonDtoSchema,
  ReservationJourneyHeading,
  ReservationParticipantAvatar,
  ReservationPropertyPreview,
  visitCommandErrorMessage,
  type VisitReservationDetail,
  visitStatusLabels,
} from "@/domains/reservation";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Icon } from "@/shared/ui/icons";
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

const successMessages = {
  acceptances: "방문 예약을 확정했어요.",
  rejections: "방문 신청을 거절했어요.",
  cancellations: "방문 예약을 취소했어요.",
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  weekday: "long",
});

const timeFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const choiceClass =
  "flex items-center justify-between gap-3 rounded-[20px] border border-grayscale-300 px-5 py-4 has-focus-visible:ring-2 has-focus-visible:ring-primary-500 md:px-9 md:py-7";
const listLinkClass =
  "inline-flex h-[46px] items-center justify-center rounded-[10px] bg-primary-500 px-6 text-label-1 font-semibold text-white hover:opacity-80";

function HostReservationSummary({
  reservation,
  roomInfo,
  children,
}: {
  reservation: VisitReservationDetail;
  roomInfo: React.ReactNode;
  children: React.ReactNode;
}) {
  const { room, address, participant, visit, status, termination } = reservation;
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[936px] flex-col gap-8 md:gap-10",
        status === "confirmed" && "md:pt-20",
      )}
    >
      {status === "confirmed" ? (
        <ReservationJourneyHeading illustration="success" title="예약이 확정되었습니다!">
          {participant.name
            ? `${participant.name} 학생과의 방문이 확정되었어요.`
            : "방문이 확정되었어요."}
          <br />
          정해진 시간에 방문할 예정입니다.
        </ReservationJourneyHeading>
      ) : (
        <header className="space-y-3 text-center">
          <h1 className="text-heading-1 font-semibold text-grayscale-900 md:text-title-1">
            {visitStatusLabels[status]}
          </h1>
          {status === "cancelled" && (
            <p className="text-body-2 text-grayscale-700">방문 예약이 취소됐어요.</p>
          )}
          {status === "expired" && (
            <p className="text-body-2 text-grayscale-700">방문 신청이 만료됐어요.</p>
          )}
        </header>
      )}
      <section className="space-y-6 rounded-[20px] bg-grayscale-50 p-5 md:p-8">
        <h2 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3">
          예약 요약
        </h2>
        <ReservationPropertyPreview
          room={room}
          title={roomInfo}
          eyebrow={`보증금 ${formatPriceKrw(room.depositKrw)} / 월세 ${formatMonthlyRent(room.monthlyRentKrw)}`}
          caption={address.building || address.approximate || room.subtitle || room.region}
        />
        <dl className="grid gap-6 border-y border-grayscale-200 py-6 sm:grid-cols-2 md:py-8">
          <div className="space-y-3">
            <dt className="text-label-1 text-grayscale-600">방문 신청 학생</dt>
            <dd className="flex items-center gap-2 text-headline-1 font-semibold break-words text-grayscale-900">
              <ReservationParticipantAvatar className="size-9" />
              <span>{participant.name ? `${participant.name} 님` : "학생"}</span>
            </dd>
          </div>
          {visit && (
            <div className="space-y-3">
              <dt className="text-label-1 text-grayscale-600">방문 일정</dt>
              <dd className="flex min-h-9 items-center gap-2 text-body-1 font-semibold text-grayscale-900 md:text-headline-1">
                <Icon name="calendar_today" size={22} className="text-grayscale-700" />
                <time dateTime={visit.scheduledAt}>
                  {formatReservationDateTime(visit.scheduledAt)}
                </time>
              </dd>
            </div>
          )}
        </dl>
        {participant.introduction && (
          <div className="space-y-3">
            <h3 className="text-label-1 font-medium text-grayscale-600">학생 자기소개</h3>
            <p className="rounded-xl bg-grayscale-100/70 p-4 text-body-2 break-words whitespace-pre-wrap text-grayscale-900 md:p-6">
              {participant.introduction}
            </p>
          </div>
        )}
        {termination?.message && (
          <div className="space-y-3">
            <h3 className="text-label-1 font-medium text-grayscale-600">
              {status === "rejected" ? "거절 사유" : "취소 사유"}
            </h3>
            <p className="text-body-2 break-words whitespace-pre-wrap text-grayscale-900">
              {termination.message}
            </p>
          </div>
        )}
      </section>
      {children}
    </div>
  );
}

export function HostReservationFlow({
  reservation,
  roomInfo,
  account,
  serverTime,
  refresh,
}: {
  reservation: VisitReservationDetail;
  roomInfo: React.ReactNode;
  account: string;
  serverTime: number;
  refresh: () => Promise<unknown>;
}) {
  const fieldId = useId();
  const { showToast } = useToast();
  const mutation = useHostReservationCommand(account, reservation.id);
  const [slot, setSlot] = useState<number | null>(null);
  const [mode, setMode] = useState<"reject" | "cancel" | null>(null);
  const [reason, setReason] = useState<HostRejectReason | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const { actions, candidates, participant, status } = reservation;
  const canAccept = canUseVisitAction(actions.accept, serverTime);
  const canReject = canUseVisitAction(actions.reject, serverTime);
  const canCancel = canUseVisitAction(actions.cancel, serverTime);
  const chosen = candidates.find(
    (candidate) =>
      candidate.slot === slot &&
      candidate.selectable &&
      Date.parse(candidate.startsAt) > serverTime,
  );
  const trimmed = message.trim();
  const tooLong = Array.from(trimmed).length > 1000;
  const validMessage = !!trimmed && !tooLong;
  const expectedVersion = reservation.version;
  const busy = mutation.isPending;

  function setAction(next: typeof mode) {
    setError("");
    setReason(null);
    setMessage("");
    setMode(next);
  }

  async function confirm(command: HostVisitCommand) {
    if (busy) return;
    setError("");
    try {
      await mutation.mutateAsync(command);
      setAction(null);
      showToast(successMessages[command.action], { variant: "success" });
    } catch (cause) {
      setError(
        visitCommandErrorMessage(cause, "방문 예약을 처리하지 못했어요. 다시 시도해 주세요."),
      );
      if (isVisitStateError(cause)) await refresh();
    }
  }

  const messageField = (
    <TextArea
      label="신청자에게 전달할 메시지 (필수)"
      size="m"
      value={message}
      maxLength={2000}
      disabled={busy}
      onChange={(event) => setMessage(event.target.value)}
      error={tooLong ? "메시지를 1,000자 이내로 입력해 주세요." : undefined}
    />
  );

  if (status !== "pending") {
    return (
      <HostReservationSummary reservation={reservation} roomInfo={roomInfo}>
        <div className="mx-auto w-full max-w-[672px] space-y-4 md:pt-6">
          {status === "confirmed" && !canCancel && (
            <p className="text-center text-label-1 text-grayscale-700">
              온라인 취소 가능 시간이 지났어요.
            </p>
          )}
          <div className={cn("grid gap-3", canCancel && "sm:grid-cols-2")}>
            {canCancel && (
              <BtnCta variant="sub" size="s" onClick={() => setAction("cancel")}>
                예약 취소
              </BtnCta>
            )}
            <Link href={ROUTES.hostReservations} className={listLinkClass}>
              목록으로
            </Link>
          </div>
        </div>
        {mode === "cancel" && (
          <Modal
            open
            title="방문 예약 취소"
            onClose={() => {
              if (!busy) setAction(null);
            }}
            footer={
              <div className="flex gap-2">
                <BtnCta
                  variant="stroke"
                  className="flex-1"
                  disabled={busy}
                  onClick={() => setAction(null)}
                >
                  닫기
                </BtnCta>
                <BtnCta
                  variant="emphasize"
                  className="flex-1"
                  loading={busy}
                  disabled={!canCancel || !validMessage}
                  onClick={() => {
                    if (canCancel && validMessage)
                      void confirm({
                        action: "cancellations",
                        body: { expectedVersion, message: trimmed },
                      });
                  }}
                >
                  방문 예약 취소
                </BtnCta>
              </div>
            }
          >
            {messageField}
            {error && (
              <p role="alert" className="text-body-2 text-system-error">
                {error}
              </p>
            )}
          </Modal>
        )}
      </HostReservationSummary>
    );
  }

  return (
    <div className="flex flex-col gap-6 md:gap-10">
      <Link
        href={ROUTES.hostReservations}
        className="inline-flex h-11 w-fit items-center gap-3 rounded-lg px-2 text-body-1 font-semibold text-grayscale-900 hover:bg-primary-100"
      >
        <Icon name="arrow_back_ios_new" size={24} />
        목록으로
      </Link>
      <div className="mx-auto w-full max-w-[936px]">
        {mode === "reject" ? (
          <form
            className="space-y-8 md:space-y-12"
            onSubmit={(event) => {
              event.preventDefault();
              if (canReject && reason && validMessage)
                void confirm({
                  action: "rejections",
                  body: { expectedVersion, reason, message: trimmed },
                });
            }}
          >
            <header className="space-y-2">
              <h1 className="text-heading-1 font-semibold text-grayscale-900 md:text-title-1">
                어떤 이유로 거절하시는지 알려주시면, 입주자에게 전달드릴게요
              </h1>
              <p className="text-label-1 text-grayscale-700">
                {participant.name && `${participant.name} 님 · `}
                {roomInfo}
              </p>
            </header>
            <fieldset disabled={busy || !canReject} className="space-y-3">
              <legend className="sr-only">거절 사유</legend>
              {rejectReasonDtoSchema.options.map((value) => (
                <label
                  key={value}
                  className={cn(
                    choiceClass,
                    "cursor-pointer bg-grayscale-50 text-body-1 font-medium md:min-h-[98px] md:text-title-3",
                    reason === value && "border-primary-500 bg-primary-100 text-primary-600",
                  )}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    name={fieldId}
                    checked={reason === value}
                    onChange={() => setReason(value)}
                  />
                  {rejectReasons[value]}
                </label>
              ))}
            </fieldset>
            {messageField}
            {error && (
              <p role="alert" className="text-body-2 text-system-error">
                {error}
              </p>
            )}
            {!canReject && (
              <p role="status" className="text-body-2 text-grayscale-700">
                예약 상태가 바뀌어 거절할 수 없어요.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <BtnCta variant="emphasize" size="s" disabled={busy} onClick={() => setAction(null)}>
                시간 선택으로 돌아가기
              </BtnCta>
              <BtnCta
                size="s"
                type="submit"
                loading={busy}
                disabled={!canReject || !reason || !validMessage}
              >
                방문 신청 거절
              </BtnCta>
            </div>
          </form>
        ) : (
          <div className="space-y-6 md:space-y-8">
            <div className="mb-10 md:mb-[72px]">
              <ReservationJourneyHeading
                illustration="calendar"
                title={
                  <>
                    학생이 아래 시간 중 하나에 방문하고 싶어요.
                    <br className="hidden sm:block" /> 언제가 편하세요?
                  </>
                }
              >
                신청한 시간 중 방문을 확정할 수 있는 시간을 골라 주세요.
              </ReservationJourneyHeading>
            </div>
            <section className="space-y-5 rounded-[20px] bg-grayscale-50 p-5 md:space-y-7 md:p-9">
              <h2 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3">
                학생 정보
              </h2>
              <div className="flex items-center gap-4 md:gap-6">
                <ReservationParticipantAvatar className="size-14 md:size-20" />
                <div className="min-w-0 space-y-2">
                  <p className="text-headline-1 font-semibold break-words text-grayscale-900 md:text-title-3">
                    {participant.name ? `${participant.name} 님` : "방문 신청 학생"}
                  </p>
                  {roomInfo}
                  {participant.introduction && (
                    <p className="text-body-2 break-words whitespace-pre-wrap text-grayscale-700">
                      {participant.introduction}
                    </p>
                  )}
                </div>
              </div>
            </section>
            <section className="space-y-5 rounded-[20px] bg-grayscale-50 p-5 md:space-y-7 md:p-9">
              <h2
                id={fieldId + "-title"}
                className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3"
              >
                되는 시간을 선택해 주세요
              </h2>
              <fieldset aria-labelledby={fieldId + "-title"} disabled={busy} className="space-y-3">
                {candidates.map((candidate) => {
                  const date = new Date(candidate.startsAt);
                  const elapsed =
                    candidate.availability === "elapsed" || date.getTime() <= serverTime;
                  const enabled = canAccept && candidate.selectable && !elapsed;
                  const selected = enabled && slot === candidate.slot;

                  return (
                    <label
                      key={candidate.slot}
                      className={cn(
                        choiceClass,
                        "md:min-h-[138px]",
                        selected && "border-primary-500 bg-primary-100 text-primary-600",
                        enabled
                          ? "cursor-pointer hover:border-primary-400"
                          : "cursor-not-allowed text-grayscale-600",
                      )}
                    >
                      <input
                        type="radio"
                        className="sr-only"
                        name={fieldId}
                        checked={selected}
                        disabled={!enabled}
                        onChange={() => setSlot(candidate.slot)}
                      />
                      <time
                        dateTime={candidate.startsAt}
                        className={cn("space-y-2", !enabled && "line-through")}
                      >
                        <span className="block text-headline-1 font-semibold md:text-title-3">
                          {dateFormatter.format(date)}
                        </span>
                        <span className="block text-body-1 md:text-headline-2">
                          {timeFormatter.format(date)}
                        </span>
                      </time>
                      {!enabled && (
                        <span className="shrink-0 text-label-1 text-system-error">
                          {elapsed ? "마감됨" : "예약 불가"}
                        </span>
                      )}
                    </label>
                  );
                })}
              </fieldset>
              {!canAccept && (
                <p role="status" className="text-body-2 text-grayscale-700">
                  지금 확정할 수 있는 시간이 없어요.
                </p>
              )}
              {error && (
                <p role="alert" className="text-body-2 text-system-error">
                  {error}
                </p>
              )}
            </section>
            <div className="grid gap-3 pt-3 sm:grid-cols-2 md:pt-7">
              <BtnCta
                variant="emphasize"
                size="s"
                disabled={!canReject || busy}
                onClick={() => setAction("reject")}
              >
                되는 시간이 없어요
              </BtnCta>
              <BtnCta
                size="s"
                loading={busy}
                disabled={!canAccept || !chosen}
                onClick={() => {
                  if (canAccept && chosen)
                    void confirm({
                      action: "acceptances",
                      body: { expectedVersion, candidateSlot: chosen.slot },
                    });
                }}
              >
                시간 확정
              </BtnCta>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
