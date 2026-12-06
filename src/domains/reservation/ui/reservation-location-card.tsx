import { formatReservationDateTime } from "../lib/format-reservation-date";
import type { VisitReservationDetail } from "../model/visit-reservation";

export function ReservationLocationCard({
  address,
  region,
  serverTime,
  pending,
}: {
  address: VisitReservationDetail["address"];
  region: string;
  serverTime: number;
  pending: boolean;
}) {
  const accessUntil = address.fullAccessUntilExclusive;
  const fullAddress = accessUntil && serverTime < Date.parse(accessUntil) ? address.full : null;
  const location = fullAddress || address.building || address.approximate || region;
  if (!location) return null;
  return (
    <section className="space-y-2 rounded-[20px] border border-grayscale-200 bg-white p-5 md:p-7">
      <h2 className="text-headline-1 font-semibold text-grayscale-900">방문 위치</h2>
      <p className="text-body-1 break-words text-grayscale-800">{location}</p>
      {fullAddress && accessUntil && (
        <p className="mt-2 text-label-1 text-grayscale-600">
          상세 주소는 <time dateTime={accessUntil}>{formatReservationDateTime(accessUntil)}</time>
          까지 확인할 수 있어요.
        </p>
      )}
      {pending && !fullAddress && (
        <p className="mt-2 text-label-1 text-grayscale-600">
          방문이 확정되면 상세 주소를 확인할 수 있어요.
        </p>
      )}
    </section>
  );
}
