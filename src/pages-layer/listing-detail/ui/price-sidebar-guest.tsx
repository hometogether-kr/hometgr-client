import { formatMonthlyRent, formatPriceKrw, type RoomPrice } from "@/domains/listing";
import { BtnCta } from "@/shared/ui/btn-cta";

import { KakaoInquiryLink } from "./kakao-inquiry-link";

export function PriceSidebarGuest({
  price,
  onLogin,
  inquiry,
}: {
  price: RoomPrice;
  onLogin?: () => void;
  inquiry?: React.ReactNode;
}) {
  return (
    <aside className="flex w-full flex-col gap-6 rounded-2xl bg-[#f1f4f7] p-6">
      <div className="flex flex-col gap-3">
        <p className="text-headline-1 font-medium text-grayscale-500">보증금 / 월세</p>
        <p className="text-title-2 font-semibold text-grayscale-800">
          {formatPriceKrw(price.depositKrw)} / {formatMonthlyRent(price.monthlyRentKrw)}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {inquiry ?? <KakaoInquiryLink />}
        <BtnCta size="l" disabled>
          바로 계약하기
        </BtnCta>
        <BtnCta size="l" variant="sub" disabled>
          방문 예약 신청
        </BtnCta>
        {onLogin && (
          <button
            type="button"
            className="min-h-11 text-body-2 font-semibold text-primary-600 underline"
            onClick={onLogin}
          >
            로그인하고 신청하기
          </button>
        )}
      </div>
    </aside>
  );
}
