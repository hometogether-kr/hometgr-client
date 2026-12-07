import type { VisitRequestContext } from "@/domains/reservation";

import type { VisitDateOption } from "./visit-request.types";

const DAY_MS = 86_400_000;

export function createVisitDateOptions({
  policy,
  blockedSlots,
  serverNow,
}: VisitRequestContext): VisitDateOption[] {
  const firstDay = Date.parse(policy.firstDate);
  const days = (Date.parse(policy.lastDate) - firstDay) / DAY_MS + 1;
  const slotDuration = policy.slotDurationMinutes * 60_000;
  const now = Date.parse(serverNow);
  const blockedIntervals = blockedSlots.map(({ startsAt, endsAt }) => ({
    start: Date.parse(startsAt),
    end: Date.parse(endsAt),
  }));
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(firstDay + index * DAY_MS).toISOString().slice(0, 10);
    return {
      date,
      slots: policy.allowedLocalTimes.map((time) => {
        const startsAt = `${date}T${time}:00+09:00`;
        const start = Date.parse(startsAt);
        const end = start + slotDuration;
        return {
          startsAt,
          available:
            start > now && !blockedIntervals.some((slot) => start < slot.end && slot.start < end),
        };
      }),
    };
  });
}
