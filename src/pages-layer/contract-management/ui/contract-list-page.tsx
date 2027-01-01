"use client";

import { useInfiniteQuery, useQueries, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import {
  type ContractPhase,
  contractQueryKeys,
  type ContractRole,
  fetchContractDetail,
  fetchContractList,
} from "@/domains/contract";
import { useHostRoomIndex } from "@/domains/listing-draft";
import { useContractCommand } from "@/features/manage-contract";
import { HostRoomInfo } from "@/features/view-host-room";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Icon } from "@/shared/ui/icons";
import { useToast } from "@/shared/ui/toast";

import { ContractAccess } from "./contract-access";
import { ContractDecisionDialog } from "./contract-actions";
import {
  contractCardClass,
  ContractLayout,
  ContractNotice,
  ContractPhoto,
  ContractStatus,
  formatContractDay,
  HostRequestLabel,
  useContractRoom,
} from "./contract-layout";

type ContractFilter = ContractPhase | "STUDENT_REQUESTS" | "MOVE_IN_PREPARATION";

const hostFilters: ReadonlyArray<{ value?: ContractFilter; label: string }> = [
  { label: "전체" },
  { value: "REQUESTED", label: "계약요청" },
  { value: "AGREEMENT_IN_PROGRESS", label: "서명대기" },
  { value: "MOVE_IN_PREPARATION", label: "입주준비" },
  { value: "ACTIVE", label: "계약중" },
];

const studentFilters: typeof hostFilters = [
  { label: "전체" },
  { value: "STUDENT_REQUESTS", label: "계약 요청됨" },
  { value: "MOVE_IN_PREPARATION", label: "입주준비" },
  { value: "ACTIVE", label: "계약 완료" },
];

const closedFilters: typeof hostFilters = [
  { value: "ENDED", label: "계약종료" },
  { value: "RETURNED", label: "반려" },
  { value: "CANCELLED", label: "취소" },
];

function belongsToFilter(
  filter: ContractFilter | undefined,
  phase: ContractPhase,
  awaitingPayment: boolean | undefined,
) {
  switch (filter) {
    case "STUDENT_REQUESTS":
      return (
        phase === "REQUESTED" || (phase === "AGREEMENT_IN_PROGRESS" && awaitingPayment === false)
      );
    case "MOVE_IN_PREPARATION":
      return phase === "PREPARING_MOVE_IN" || awaitingPayment === true;
    case "AGREEMENT_IN_PROGRESS":
      return phase === filter && awaitingPayment === false;
    default:
      return !filter || phase === filter;
  }
}

export function ContractListPage({ role }: { role: ContractRole }) {
  const listHref = role === "host" ? ROUTES.contracts.hostList : ROUTES.contracts.studentList;
  return (
    <ContractAccess role={role} returnTo={listHref}>
      {(user) => (
        <ContractListContent key={user.id} listHref={listHref} role={role} userId={user.id} />
      )}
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
  const [filter, setFilter] = useState<ContractFilter>();
  const [returnTarget, setReturnTarget] = useState<string | null>(null);
  const [checkingReturn, setCheckingReturn] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const command = useContractCommand(userId, role);
  const { showToast } = useToast();
  const phase =
    filter === "STUDENT_REQUESTS" || filter === "MOVE_IN_PREPARATION" ? undefined : filter;
  const query = useInfiniteQuery({
    queryKey: contractQueryKeys.list(userId, role, phase),
    queryFn: ({ pageParam, signal }) => fetchContractList({ role, page: pageParam, phase, signal }),
    initialPageParam: 1,
    getNextPageParam: ({ page, size, total }) => (page * size < total ? page + 1 : undefined),
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  // 목록 API의 한 상태에 서명 중과 최초 입금 대기가 함께 들어 있어 해당 계약만 상세 상태를 읽습니다.
  const inProgress = items.filter((item) => item.phase === "AGREEMENT_IN_PROGRESS");
  const agreements = useQueries({
    queries: inProgress.map(({ id }) => ({
      queryKey: contractQueryKeys.detail(userId, role, id),
      queryFn: ({ signal }) => fetchContractDetail(role, id, signal),
      staleTime: 15_000,
      select: (detail: Awaited<ReturnType<typeof fetchContractDetail>>) =>
        !!detail.agreement?.formedAt,
    })),
  });
  const paymentById = new Map(inProgress.map(({ id }, index) => [id, agreements[index]?.data]));
  const visible = items.filter((item) =>
    belongsToFilter(filter, item.phase, paymentById.get(item.id)),
  );
  const hostAccount = `${userId}:host`;
  const returnRequest = returnTarget && items.find((item) => item.id === returnTarget);
  const hostRooms = useHostRoomIndex(
    role === "host" && visible.some((item) => item.phase === "REQUESTED") ? hostAccount : undefined,
  );
  const detailHref = role === "host" ? ROUTES.contracts.hostDetail : ROUTES.contracts.studentDetail;
  const filters = [...(role === "host" ? hostFilters : studentFilters), ...closedFilters];
  const filtersByAgreement =
    filter === "MOVE_IN_PREPARATION" ||
    filter === "AGREEMENT_IN_PROGRESS" ||
    filter === "STUDENT_REQUESTS";
  const isCheckingPayment = filtersByAgreement && agreements.some((item) => item.isPending);
  const paymentStatusUnavailable = filtersByAgreement && agreements.some((item) => item.isError);

  async function openReturn(id: string) {
    setCheckingReturn(id);
    try {
      const detail = await queryClient.fetchQuery({
        queryKey: contractQueryKeys.detail(userId, role, id),
        queryFn: ({ signal }) => fetchContractDetail(role, id, signal),
      });
      if (detail.allowedActions.includes("RETURN")) {
        setReturnTarget(id);
      } else {
        showToast("현재 반려할 수 없는 계약이에요.", { variant: "error" });
        void query.refetch();
      }
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : "계약 상태를 확인하지 못했어요.", {
        variant: "error",
      });
    } finally {
      setCheckingReturn(null);
    }
  }

  return (
    <ContractLayout
      title="계약 관리"
      listHref={listHref}
      back={{ href: ROUTES.myPage, text: "마이페이지로 돌아가기" }}
    >
      <section aria-label="계약 목록" className={contractCardClass}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
          <div role="group" aria-label="계약 상태" className="flex flex-wrap gap-1.5 sm:gap-2">
            {filters.map((tab) => (
              <button
                key={tab.label}
                type="button"
                aria-pressed={filter === tab.value}
                onClick={() => setFilter(tab.value)}
                className={cn(
                  "min-h-11 rounded-xl border px-3 text-label-1 font-semibold outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-primary-500 sm:px-4",
                  filter === tab.value
                    ? "border-primary-500 text-primary-600"
                    : "border-transparent text-grayscale-700 hover:bg-grayscale-100",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-label-1 font-semibold text-primary-600">최신순</span>
        </div>

        {(query.isPending || isCheckingPayment) && (
          <ContractNotice>계약 목록을 불러오고 있어요.</ContractNotice>
        )}
        {query.isError && !query.data && (
          <div className="flex flex-wrap items-center gap-3">
            <ContractNotice error>
              {query.error instanceof ApiError && query.error.status === 404
                ? "현재 계약 관리 서비스를 이용할 수 없어요."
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
        {paymentStatusUnavailable && (
          <div className="flex flex-wrap items-center gap-3">
            <ContractNotice error>일부 계약의 서명·입금 상태를 불러오지 못했어요.</ContractNotice>
            <BtnCta
              size="xs"
              variant="stroke"
              onClick={() => {
                for (const agreement of agreements) {
                  if (agreement.isError) void agreement.refetch();
                }
              }}
            >
              다시 시도
            </BtnCta>
          </div>
        )}
        {query.data && !visible.length && !isCheckingPayment && !paymentStatusUnavailable && (
          <div className="py-6">
            <ContractNotice>
              {query.hasNextPage
                ? "현재 불러온 목록에 해당하는 계약이 없어요."
                : "표시할 계약이 없어요."}
            </ContractNotice>
          </div>
        )}

        <ul className="divide-y divide-dashed divide-grayscale-200">
          {visible.map((item) => {
            const awaitingPayment = paymentById.get(item.id) === true;
            const awaitingSignature = paymentById.get(item.id) === false;
            const isHostRequest = role === "host" && item.phase === "REQUESTED";
            const edit = role === "student" && item.phase === "RETURNED";
            const cancelled = item.phase === "CANCELLED" || item.phase === "RETURNED";
            const showPayment = role === "student" && awaitingPayment;
            const status = awaitingPayment
              ? role === "host"
                ? "결제대기"
                : "결제 대기중"
              : awaitingSignature
                ? "서명대기"
                : role === "student" && item.phase === "REQUESTED"
                  ? "계약 요청됨"
                  : undefined;
            const href = detailHref(item.id);
            const detailLabel = isHostRequest ? "계약서 검토" : edit ? "계약서 수정하기" : "계약서";
            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 py-5 md:flex-nowrap md:py-8"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {role === "student" ? (
                    <StudentContractPhoto
                      listingId={item.listingId}
                      userId={userId}
                      inactive={cancelled}
                    />
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-full bg-grayscale-100 text-grayscale-600 md:size-[88px]">
                      <Icon name="person" size={30} />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-col items-start gap-1">
                    <ContractStatus phase={item.phase}>{status}</ContractStatus>
                    <div className="flex max-w-full min-w-0 flex-wrap items-center gap-x-2">
                      {role === "host" && (
                        <p className="text-heading-2 font-semibold break-words md:text-title-3">
                          {item.counterpartyName}
                        </p>
                      )}
                      {isHostRequest ? (
                        <HostRoomInfo
                          account={hostAccount}
                          context="contract"
                          roomId={item.listingId}
                          name={item.listingName}
                          summary={hostRooms?.get(item.listingId)}
                        />
                      ) : (
                        <Link
                          className={cn(
                            "inline-flex min-w-0 items-center gap-1 break-words underline-offset-4 hover:underline",
                            role === "host"
                              ? "text-label-1 text-grayscale-700"
                              : "text-heading-2 font-semibold md:text-title-3",
                          )}
                          href={ROUTES.roomDetail(item.listingId)}
                        >
                          <span className="min-w-0 [overflow-wrap:anywhere]">
                            {item.listingName}
                          </span>
                          <Icon
                            name="chevron_right"
                            size={16}
                            className="shrink-0 text-grayscale-400"
                          />
                        </Link>
                      )}
                    </div>
                    <span className="rounded-lg border border-grayscale-200 px-2 py-1 text-caption-1">
                      {isHostRequest ? "입주희망" : "계약기간"} {formatContractDay(item.startDate)}
                      {!isHostRequest && ` ~ ${formatContractDay(item.endDate)}`}
                    </span>
                  </div>
                </div>
                <div className="ml-auto flex flex-wrap justify-end gap-2 md:shrink-0">
                  {isHostRequest && (
                    <BtnCta
                      variant="stroke"
                      loading={checkingReturn === item.id}
                      disabled={checkingReturn !== null}
                      onClick={() => void openReturn(item.id)}
                    >
                      반려
                    </BtnCta>
                  )}
                  <Link
                    href={edit ? `${href}?view=edit` : showPayment ? `${href}?view=document` : href}
                    aria-label={`${item.listingName} ${detailLabel}`}
                    className={cn(
                      "inline-flex min-h-12 shrink-0 items-center rounded-xl border px-4 text-label-1 font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary-500",
                      isHostRequest || edit
                        ? "border-primary-500 bg-primary-500 text-white hover:bg-primary-600"
                        : "border-primary-200 text-primary-600 hover:bg-primary-50",
                    )}
                  >
                    {detailLabel}
                  </Link>
                  {showPayment && (
                    <Link
                      href={href}
                      className="inline-flex min-h-12 shrink-0 items-center rounded-xl border border-primary-500 bg-primary-500 px-4 text-label-1 font-semibold text-white outline-offset-2 hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-primary-500"
                    >
                      결제 진행하기
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {(query.hasNextPage || query.isFetchNextPageError) && (
          <div className="mt-4 flex flex-col items-center gap-2">
            {query.isFetchNextPageError && (
              <ContractNotice error>다음 계약 목록을 불러오지 못했어요.</ContractNotice>
            )}
            <button
              type="button"
              className="flex min-h-11 items-center gap-1.5 px-3 text-label-1 font-semibold text-primary-600 underline-offset-4 hover:underline disabled:text-grayscale-600"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              <Icon name="expand_more" size={16} className="text-grayscale-500" />
              {query.isFetchingNextPage
                ? "불러오는 중"
                : query.isFetchNextPageError
                  ? "다시 시도"
                  : "더보기"}
            </button>
          </div>
        )}
      </section>
      {returnTarget && (
        <ContractDecisionDialog
          key={returnTarget}
          action="return"
          contractId={returnTarget}
          requestLabel={
            returnRequest && (
              <HostRequestLabel
                request={returnRequest}
                location={hostRooms?.get(returnRequest.listingId)}
              />
            )
          }
          isPending={command.isPending}
          onClose={() => {
            if (!command.isPending) setReturnTarget(null);
          }}
          onSubmit={async (decision) => {
            try {
              if (await command.submit(decision)) setReturnTarget(null);
            } catch (error) {
              showToast(
                error instanceof ApiError ? error.message : "계약 요청을 처리하지 못했어요.",
                { variant: "error" },
              );
            }
          }}
        />
      )}
    </ContractLayout>
  );
}

function StudentContractPhoto({
  listingId,
  userId,
  inactive,
}: {
  listingId: string;
  userId: string;
  inactive: boolean;
}) {
  const room = useContractRoom(listingId, userId);
  return (
    <ContractPhoto
      url={room.isError ? null : room.data?.imageUrl}
      className={cn("size-14 rounded-xl md:size-[88px]", inactive && "grayscale")}
    />
  );
}
