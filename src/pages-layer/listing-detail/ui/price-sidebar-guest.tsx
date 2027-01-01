import { formatMonthlyRent, formatPriceKrw, type RoomPrice } from "@/domains/listing";
import { BtnCta } from "@/shared/ui/btn-cta";

import { KakaoInquiryLink } from "./kakao-inquiry-link";

export function PriceSidebarGuest({
  price,
  onLogin,
}: {
  price: RoomPrice;
  onLogin?: (action: "contract" | "visit") => void;
}) {
  return (
    <aside className="flex w-full flex-col gap-10 rounded-2xl border border-grayscale-200 bg-white p-7 md:p-9 lg:w-[380px] lg:shrink-0">
      <div className="flex flex-col gap-3">
        <p className="text-headline-1 font-medium text-grayscale-500">보증금 / 월세</p>
        <p className="text-title-2 font-semibold text-grayscale-800">
          {formatPriceKrw(price.depositKrw)} / {formatMonthlyRent(price.monthlyRentKrw)}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <KakaoInquiryLink />
        <BtnCta size="l" disabled={!onLogin} onClick={() => onLogin?.("contract")}>
          바로 계약하기
        </BtnCta>
        <BtnCta size="l" variant="sub" disabled={!onLogin} onClick={() => onLogin?.("visit")}>
          방문 예약 신청
        </BtnCta>
      </div>
    </aside>
  );
}
