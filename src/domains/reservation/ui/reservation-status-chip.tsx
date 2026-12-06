import { cn } from "@/shared/lib/cn";

import { type VisitStatus, visitStatusLabels } from "../model/visit-reservation";

const tones: Record<VisitStatus, string> = {
  pending: "bg-primary-100 text-primary-700",
  confirmed: "bg-primary-500 text-white",
  completed: "bg-grayscale-100 text-grayscale-800",
  cancelled: "bg-grayscale-100 text-grayscale-700",
  rejected: "bg-grayscale-100 text-grayscale-700",
  expired: "bg-grayscale-100 text-grayscale-700",
};

export function ReservationStatusChip({ status }: { status: VisitStatus }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center rounded-full px-3 text-label-2 font-semibold",
        tones[status],
      )}
    >
      {visitStatusLabels[status]}
    </span>
  );
}
