"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import {
  type ContractPhase,
  contractQueryKeys,
  type ContractRole,
  fetchContractList,
} from "@/domains/contract";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Icon } from "@/shared/ui/icons";

import { ContractAccess } from "./contract-access";
import {
  contractCardClass,
  ContractLayout,
  ContractNotice,
  ContractStatus,
  formatContractDay,
} from "./contract-layout";

const filters: ReadonlyArray<{ value?: ContractPhase; label: string }> = [
  { label: "전체" },
  { value: "REQUESTED", label: "계약요청" },
  { value: "AGREEMENT_IN_PROGRESS", label: "계약 진행" },
  { value: "PREPARING_MOVE_IN", label: "입주준비" },
  { value: "ACTIVE", label: "계약중" },
  { value: "ENDED", label: "계약종료" },
  { value: "RETURNED", label: "반려" },
  { value: "CANCELLED", label: "취소" },
];

export function ContractListPage({ role }: { role: ContractRole }) {
  const listHref = role === "host" ? ROUTES.contracts.hostList : ROUTES.contracts.studentList;
  return (
    <ContractAccess role={role} returnTo={listHref}>
      {(user) => <ContractListContent listHref={listHref} role={role} userId={user.id} />}
    </ContractAccess>
  );
}

function ContractListContent({
  listHref,
  role,
  userId,
}: {
  listHref: string;
  role: ContractRole;
  userId: string;
}) {
  const [phase, setPhase] = useState<ContractPhase>();
  const query = useInfiniteQuery({
    queryKey: contractQueryKeys.list(userId, role, phase),
    queryFn: ({ pageParam, signal }) => fetchContractList({ role, page: pageParam, phase, signal }),
    initialPageParam: 1,
    getNextPageParam: ({ page, size, total }) => (page * size < total ? page + 1 : undefined),
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const detailHref = role === "host" ? ROUTES.contracts.hostDetail : ROUTES.contracts.studentDetail;

  return (
    <ContractLayout
      title="계약서 관리"
      listHref={listHref}
      back={{ href: ROUTES.myPage, text: "마이페이지로 돌아가기" }}
    >
      <section aria-label="계약 목록" className={contractCardClass}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 md:mb-8">
          <div role="group" aria-label="계약 상태" className="flex flex-wrap gap-1.5 sm:gap-2">
            {filters.map((filter) => (
              <button
                key={filter.label}
                type="button"
                aria-pressed={phase === filter.value}
                onClick={() => setPhase(filter.value)}
                className={cn(
                  "min-h-11 rounded-xl border px-3 text-label-1 font-semibold outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-primary-500 sm:px-4",
                  phase === filter.value
                    ? "border-primary-500 text-primary-600"
                    : "border-transparent text-grayscale-700 hover:bg-grayscale-100",
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <span className="text-label-1 font-semibold text-primary-600">최신순</span>
        </div>

        {query.isPending && <ContractNotice>계약 목록을 불러오고 있어요.</ContractNotice>}
        {query.isError && !query.data && (
          <div className="flex flex-wrap items-center gap-3">
            <ContractNotice error>
              {query.error instanceof ApiError && query.error.status === 404
                ? "현재 계약관리 서비스를 이용할 수 없어요."
                : "계약 목록을 불러오지 못했어요."}
            </ContractNotice>
            <BtnCta
              size="xs"
              variant="stroke"
              loading={query.isFetching}
              onClick={() => void query.refetch()}
            >
              다시 시도
            </BtnCta>
          </div>
        )}
        {query.data && items.length === 0 && <ContractNotice>표시할 계약이 없어요.</ContractNotice>}

        <ul className="divide-y divide-dashed divide-grayscale-200">
          {items.map((item) => {
            const isRequest = item.phase === "REQUESTED" || item.phase === "RETURNED";
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 py-5 md:flex-nowrap md:py-8"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="grid size-14 shrink-0 place-items-center rounded-full bg-grayscale-100 text-grayscale-600 md:size-[88px]">
                    <Icon name="person" size={30} />
                  </span>
                  <div className="flex min-w-0 flex-col items-start gap-1">
                    <ContractStatus phase={item.phase} />
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2">
                      <p className="text-heading-2 font-semibold break-words md:text-title-3">
                        {item.counterpartyName}
                      </p>
                      <Link
                        className="min-w-0 text-label-1 break-words text-grayscale-700 hover:underline"
                        href={ROUTES.roomDetail(item.listingId)}
                      >
                        {item.listingName}
                      </Link>
                    </div>
                    <span className="rounded-lg border border-grayscale-200 px-2 py-1 text-caption-1">
                      {isRequest ? "입주희망" : "계약기간"} {formatContractDay(item.startDate)}
                      {!isRequest && ` ~ ${formatContractDay(item.endDate)}`}
                    </span>
                  </div>
                </div>
                <Link
                  href={detailHref(item.id)}
                  aria-label={`${item.listingName} ${role === "host" && item.phase === "REQUESTED" ? "계약서 검토" : "계약서"}`}
                  className={cn(
                    "inline-flex min-h-12 shrink-0 items-center rounded-xl border px-4 text-label-1 font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary-500",
                    role === "host" && item.phase === "REQUESTED"
                      ? "border-primary-500 bg-primary-500 text-white hover:bg-primary-600"
                      : "border-primary-200 text-primary-600 hover:bg-primary-50",
                  )}
                >
                  {role === "host" && item.phase === "REQUESTED" ? "계약서 검토" : "계약서"}
                </Link>
              </li>
            );
          })}
        </ul>

        {(query.hasNextPage || query.isFetchNextPageError) && (
          <div className="mt-4 flex flex-col items-center gap-2">
            {query.isFetchNextPageError && (
              <ContractNotice error>다음 계약 목록을 불러오지 못했어요.</ContractNotice>
            )}
            <BtnCta
              size="xs"
              variant="stroke"
              loading={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchNextPageError ? "다시 시도" : "더보기"}
            </BtnCta>
          </div>
        )}
      </section>
    </ContractLayout>
  );
}
