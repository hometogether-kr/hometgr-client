import { formatMonthlyRent, formatPriceKrw, type RoomPrice } from "@/domains/listing";
import { BtnCta } from "@/shared/ui/btn-cta";

import { KakaoInquiryLink } from "./kakao-inquiry-link";

export function PriceSidebarGuest({ price, onLogin }: { price: RoomPrice; onLogin?: () => void }) {
  return (
    <aside className="flex w-full flex-col gap-10 rounded-2xl border border-grayscale-200 bg-white p-7 md:w-[380px] md:shrink-0 md:p-9">
      <div className="flex flex-col gap-3">
        <p className="text-headline-1 font-medium text-grayscale-500">보증금 / 월세</p>
        <p className="text-title-2 font-semibold text-grayscale-800">
          {formatPriceKrw(price.depositKrw)} / {formatMonthlyRent(price.monthlyRentKrw)}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <KakaoInquiryLink />
        <BtnCta size="l" disabled={!onLogin} onClick={onLogin}>
          바로 계약하기
        </BtnCta>
        <BtnCta size="l" variant="sub" disabled={!onLogin} onClick={onLogin}>
          방문 예약 신청
        </BtnCta>
      </div>
    </aside>
  );
}
