"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import type { VisitRequestContext } from "@/domains/reservation";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Icon } from "@/shared/ui/icons";

import { createVisitDateOptions } from "../model/create-visit-date-options";
import { useCreateReservation } from "../model/use-create-reservation";
import { useVisitSelection } from "../model/use-visit-selection";
import type { VisitDateOption } from "../model/visit-request.types";
import { DateStrip } from "./date-strip";
import { SelectedVisitSlots } from "./selected-visit-slots";
import { TimeSlotGrid } from "./time-slot-grid";

export interface VisitSlotPickerProps {
  context: VisitRequestContext;
  account: string;
  refreshContext: () => Promise<VisitRequestContext | undefined>;
}

function availableTimes(dates: VisitDateOption[]) {
  return new Set(
    dates.flatMap(({ slots }) =>
      slots.filter((slot) => slot.available).map((slot) => slot.startsAt),
    ),
  );
}

export function VisitSlotPicker({ context, account, refreshContext }: VisitSlotPickerProps) {
  const [selectedDate, setSelectedDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const router = useRouter();
  const { createReservation } = useCreateReservation(account);
  const dateOptions = createVisitDateOptions(context);
  const { maxCandidates } = context.policy;
  const {
    selectedVisitTimes,
    selectionMessage,
    toggleVisitTime,
    removeVisitTime,
    retainAvailableVisitTimes,
  } = useVisitSelection(maxCandidates, availableTimes(dateOptions));
  const selectedDateOption =
    dateOptions.find(({ date }) => date === selectedDate) ?? dateOptions[0];

  async function handleSubmit() {
    if (submitting.current || !context.canRequestVisit || !selectedVisitTimes.length) return;
    submitting.current = true;
    setBusy(true);
    setError("");

    try {
      const { reservation } = await createReservation({
        roomId: context.room.id,
        visitRequestTimes: selectedVisitTimes,
      });
      router.replace(`${ROUTES.reservationDetail(reservation.id)}?view=submitted`);
    } catch (cause) {
      const apiError = cause instanceof ApiError ? cause : null;
      setError(
        apiError?.code === "ROOM_SLOT_UNAVAILABLE"
          ? "선택한 시간 중 예약이 마감된 시간이 있어요. 가능한 시간을 다시 확인해 주세요."
          : (apiError?.message ?? "방문 예약을 신청하지 못했어요. 다시 시도해 주세요."),
      );
      try {
        if (
          apiError &&
          ["conflict", "validation", "unauthorized", "forbidden", "notFound"].includes(
            apiError.kind,
          )
        ) {
          const latest = await refreshContext();
          if (latest) retainAvailableVisitTimes(availableTimes(createVisitDateOptions(latest)));
        }
      } finally {
        submitting.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <div className="space-y-5 md:space-y-6">
      <fieldset disabled={busy} className="min-w-0 rounded-[20px] bg-grayscale-50 p-5 md:p-10">
        <legend className="sr-only">방문 희망 시간 선택</legend>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-body-1 font-semibold text-grayscale-900 md:text-headline-2">
            선택한 시간
          </h2>
          <span className="text-body-1 font-bold text-primary-500" aria-live="polite">
            {selectedVisitTimes.length}
            <span className="text-grayscale-600">/{maxCandidates}</span>
          </span>
        </div>
        <div className="mt-4 flex min-h-[68px] items-center rounded-xl border border-dashed border-grayscale-300 px-4 py-3">
          <SelectedVisitSlots selectedVisitTimes={selectedVisitTimes} onRemove={removeVisitTime} />
        </div>
        <div className="my-7 h-px bg-grayscale-200 md:my-8" />
        <div className="space-y-4">
          <h3 className="text-body-1 font-semibold text-grayscale-800">날짜 선택</h3>
          <DateStrip
            dates={dateOptions}
            selectedDate={selectedDateOption?.date ?? ""}
            onDateSelect={setSelectedDate}
          />
        </div>
        <div className="mt-8 space-y-4 md:mt-10">
          <h3 className="text-body-1 font-semibold text-grayscale-800">시간 선택</h3>
          <TimeSlotGrid
            slots={selectedDateOption?.slots ?? []}
            selectedVisitTimes={selectedVisitTimes}
            onSlotToggle={toggleVisitTime}
          />
        </div>
        <div className="mt-8 flex items-start gap-2 rounded-xl bg-grayscale-70 p-4 text-label-1 text-grayscale-600 md:p-6">
          <Icon name="info" size={20} className="mt-0.5 shrink-0 text-primary-500" />
          <div className="space-y-1">
            <p>희망 시간을 1개에서 최대 {maxCandidates}개까지 선택해 주세요.</p>
            <p>마지막 희망 시간까지 집주인이 확정하지 않으면 신청이 만료돼요.</p>
            <p>확정된 예약은 방문일 이틀 전까지 취소할 수 있어요.</p>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {selectionMessage}
        </p>
      </fieldset>
      {error && (
        <p role="alert" className="text-body-2 text-system-error">
          {error}
        </p>
      )}
      <BtnCta
        size="s"
        className="w-full md:mt-10"
        disabled={!selectedVisitTimes.length}
        loading={busy}
        onClick={() => void handleSubmit()}
      >
        방문 예약 요청 보내기
      </BtnCta>
    </div>
  );
}
