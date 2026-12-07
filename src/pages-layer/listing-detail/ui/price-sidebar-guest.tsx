import Link from "next/link";

import { formatMonthlyRent, formatPriceKrw, type RoomPrice } from "@/domains/listing";

import { KakaoInquiryLink } from "./kakao-inquiry-link";

export function PriceSidebarGuest({ price, visitHref }: { price: RoomPrice; visitHref?: string }) {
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
        {visitHref && (
          <Link
            href={visitHref}
            className="flex min-h-14 items-center justify-center rounded-xl bg-primary-500 px-4 text-body-1 font-semibold text-white hover:bg-primary-600"
          >
            방문 예약 신청
          </Link>
        )}
        <p className="text-center text-body-2 font-medium text-grayscale-500">
          로그인 없이 카카오 채널로 문의할 수 있어요.
        </p>
      </div>
    </aside>
  );
}
