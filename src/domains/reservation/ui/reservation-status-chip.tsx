import { cn } from "@/shared/lib/cn";

import { type VisitStatus, visitStatusLabels } from "../model/visit-reservation";

const tones: Record<VisitStatus, string> = {
  pending: "border-[#eba02d] text-[#946300]",
  confirmed: "border-primary-500 text-primary-600",
  completed: "border-grayscale-500 text-grayscale-700",
  cancelled: "border-grayscale-500 text-grayscale-700",
  rejected: "border-grayscale-500 text-grayscale-700",
  expired: "border-grayscale-500 text-grayscale-700",
};

export function ReservationStatusChip({ status }: { status: VisitStatus }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full border bg-white px-2 text-caption-1 font-semibold",
        tones[status],
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {visitStatusLabels[status]}
    </span>
  );
}
