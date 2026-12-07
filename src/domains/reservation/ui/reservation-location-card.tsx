import { getKakaoMapJavaScriptKey } from "@/shared/config";
import { KakaoMap } from "@/shared/ui/kakao-map";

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
  const mapKey = getKakaoMapJavaScriptKey();
  if (!location) return null;

  return (
    <section className="space-y-4 rounded-[20px] border border-grayscale-300/70 p-5 md:space-y-5 md:px-9 md:py-8">
      <h2 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3">
        방문 위치
      </h2>
      <p className="text-body-1 break-words text-grayscale-800">{location}</p>
      {fullAddress && accessUntil && (
        <p className="text-label-1 text-grayscale-600">
          상세 주소는 <time dateTime={accessUntil}>{formatReservationDateTime(accessUntil)}</time>
          까지 확인할 수 있어요.
        </p>
      )}
      {pending && !fullAddress && (
        <p className="text-label-1 text-grayscale-600">
          방문이 확정되면 상세 주소를 확인할 수 있어요.
        </p>
      )}
      {address.building && mapKey && (
        <KakaoMap address={address.building} javaScriptKey={mapKey} label="방문할 건물 위치 지도" />
      )}
    </section>
  );
}
