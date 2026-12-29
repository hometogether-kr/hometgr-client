import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { fetchMemberPayments, userQueryKeys } from "@/domains/user";
import { cn } from "@/shared/lib/cn";
import { formatAmount } from "@/shared/lib/format-amount";
import { BtnCta } from "@/shared/ui/btn-cta";

const PAGE_SIZE = 5;
const paymentTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function PaymentHistory({ accountId }: { accountId: string }) {
  const [page, setPage] = useState(1);
  const payments = useQuery({
    queryKey: userQueryKeys.payments(accountId, page, PAGE_SIZE),
    queryFn: ({ signal }) => fetchMemberPayments(page, PAGE_SIZE, signal),
    placeholderData: keepPreviousData,
    gcTime: 0,
    retry: false,
  });
  const { data } = payments;

  if (payments.isLoading) return <p role="status">결제 내역을 불러오고 있어요.</p>;
  if (payments.isError || !data?.items.length) {
    return (
      <div className="flex flex-col items-center gap-3 py-4">
        {payments.isError ? (
          <>
            <p role="alert">결제 내역을 불러오지 못했어요.</p>
            <BtnCta variant="stroke" size="s" onClick={() => void payments.refetch()}>
              다시 불러오기
            </BtnCta>
          </>
        ) : (
          <p role="status">
            {page === 1 ? "결제 내역이 없어요." : "이 페이지에 결제 내역이 없어요."}
          </p>
        )}
        {page > 1 && (
          <BtnCta variant="stroke" size="s" onClick={() => setPage(1)}>
            첫 페이지로
          </BtnCta>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">본인 결제 내역</h2>
        <span className="text-label-2 text-grayscale-600">총 {formatAmount(data.total)}건</span>
      </div>
      <ul className="mt-1 divide-y divide-grayscale-100" aria-busy={payments.isFetching}>
        {data.items.map((item) => (
          <li className="py-3" key={item.id}>
            <div className="flex flex-wrap items-center justify-between gap-x-2 font-semibold">
              <span>{item.type}</span>
              <span className="ml-auto tabular-nums">{formatAmount(item.amount)}원</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-label-2">
              <span className="text-grayscale-600">
                <time dateTime={item.date}>{paymentTime.format(new Date(item.date))}</time>{" "}
                {item.dateLabel}
              </span>
              <span
                className={cn(
                  "ml-auto rounded-md px-2 py-0.5 font-medium",
                  item.status === "completed"
                    ? "bg-primary-50 text-primary-600"
                    : "bg-grayscale-100 text-grayscale-700",
                )}
              >
                {item.statusLabel}
              </span>
            </div>
          </li>
        ))}
      </ul>
      {data.totalPages > 1 && (
        <nav aria-label="결제 내역 페이지" className="mt-3 flex items-center justify-center gap-4">
          <BtnCta
            variant="stroke"
            size="xs"
            className="min-h-11"
            disabled={payments.isFetching || data.page === 1}
            onClick={() => setPage(data.page - 1)}
          >
            이전
          </BtnCta>
          <span aria-live="polite" className="tabular-nums">
            {data.page} / {data.totalPages}
          </span>
          <BtnCta
            variant="stroke"
            size="xs"
            className="min-h-11"
            disabled={payments.isFetching || data.page >= data.totalPages}
            onClick={() => setPage(data.page + 1)}
          >
            다음
          </BtnCta>
        </nav>
      )}
    </>
  );
}
