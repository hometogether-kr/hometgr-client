import { useQueries, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import {
  fetchSettlementReceipt,
  type SettlementPaymentStatus,
  settlementQueryKeys,
  type SettlementRound,
} from "@/domains/settlement";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";

import {
  contractCardClass,
  ContractNotice,
  formatContractDay,
  formatContractTime,
  formatWon,
} from "../contract-layout";
import { SettlementDepositAccount } from "./settlement-deposit-account";
import {
  LedgerRow,
  monthLabel,
  settlementActionLink,
  SettlementAmountCard,
  settlementBackLink,
  type SettlementBadge,
  type SettlementContractProps,
  SettlementContractSummary,
  settlementDashboardColumns,
  settlementDetailColumns,
  SettlementFact,
  SettlementLedger,
  SettlementListingCard,
  SettlementNoticeCard,
  SettlementShell,
  type SettlementTab,
  todayInSeoul,
  useLedgerPeriod,
} from "./settlement-layout";
import { paymentStatusOptions, roundsOptions, settlementAmountItems } from "./settlement-round";

interface StudentSettlementProps extends SettlementContractProps {
  recordId?: string;
  chooser?: ReactNode;
}

const listLimit = 5;

function isPaid(status?: SettlementPaymentStatus) {
  return status?.state === "PAID" && status.matchState === "MATCHED";
}

function studentBadge(
  round: SettlementRound,
  status: SettlementPaymentStatus | undefined,
  error: boolean,
  cancelled: boolean,
): SettlementBadge {
  if (isPaid(status)) {
    return {
      label: round.amounts.totalKrw === 0 ? "납부 필요 없음" : "납부 완료",
      tone: "complete",
    };
  }
  if (cancelled || status?.state === "CANCELLED") return { label: "납부 취소", tone: "neutral" };
  if (!status) return { label: error ? "상태 확인 필요" : "확인 중", tone: "neutral" };
  if (status.state === "EXPIRED") return { label: "납부 기한 지남", tone: "attention" };
  if (status.matchState === "REVIEW_REQUIRED") return { label: "입금 검토 중", tone: "attention" };
  if (round.amounts.totalKrw === null || status.remainingKrw === null)
    return { label: "납부 금액 확정 대기", tone: "neutral" };
  if (status.state === "OVERDUE") return { label: "납부 기한 지남", tone: "attention" };
  if (status.matchState === "PARTIAL") return { label: "부분 입금", tone: "pending" };
  if (status.state === "NOT_OPEN") return { label: "납부 예정", tone: "neutral" };
  return { label: "납부 대기", tone: "pending" };
}

function periodLabel(round: SettlementRound) {
  return (
    formatContractDay(round.period.startDate) + " ~ " + formatContractDay(round.period.endDate)
  );
}

function DueTime({ round }: { round: SettlementRound }) {
  return (
    <time dateTime={round.dueAt ?? round.dueDate}>
      {round.dueAt ? formatContractTime(round.dueAt) : formatContractDay(round.dueDate)}
    </time>
  );
}

function GuestLedgerRow({
  round,
  contractId,
  status,
  error,
  cancelled,
}: {
  round: SettlementRound;
  contractId: string;
  status?: SettlementPaymentStatus;
  error: boolean;
  cancelled: boolean;
}) {
  const paidAt = status && isPaid(status) && status.matchedKrw > 0 ? status.paidAt : null;
  const date = paidAt ? (
    <>
      <time dateTime={paidAt}>{formatContractTime(paidAt)}</time> 납부 확인
    </>
  ) : !cancelled && status?.state !== "CANCELLED" && round.amounts.totalKrw !== null ? (
    <>
      <DueTime round={round} /> 납부 기한
    </>
  ) : undefined;
  return (
    <LedgerRow
      href={ROUTES.settlements.forContract("student", contractId, round.id)}
      title={monthLabel(round.period.startDate)}
      number={round.roundNumber}
      amount={round.amounts.totalKrw}
      badge={studentBadge(round, status, error, cancelled)}
      date={date}
    />
  );
}

function StudentSettlementLedger({
  rounds,
  firstRound,
  ...props
}: StudentSettlementProps & { rounds: SettlementRound[]; firstRound: SettlementRound }) {
  const { contract, userId, chooser } = props;
  const cancelled = contract.phase === "CANCELLED";
  const [tab, setTab] = useState<SettlementTab>("all");
  const [visible, setVisible] = useState(listLimit);
  const today = todayInSeoul();
  const lastDue = rounds.findLastIndex((round) => round.dueDate <= today);
  const currentRound = rounds[lastDue] ?? firstRound;
  const nextRound = lastDue >= 0 ? rounds[lastDue + 1] : undefined;
  const period = useLedgerPeriod(
    rounds.map((round) => round.period.startDate),
    currentRound.period.startDate,
  );
  const periodRows = rounds.filter((round) => period.includes(round.period.startDate)).reverse();
  const ids = [
    ...new Set(
      [...periodRows, currentRound, ...(nextRound ? [nextRound] : [])].map((round) => round.id),
    ),
  ];
  const statuses = useQueries({ queries: ids.map((id) => paymentStatusOptions(userId, id)) });
  const byRound = new Map(ids.map((id, index) => [id, statuses[index]]));
  const activeRound =
    isPaid(byRound.get(currentRound.id)?.data) && nextRound ? nextRound : currentRound;
  const activeStatus = byRound.get(activeRound.id)?.data;
  const filtered = periodRows.filter((round) => {
    if (tab === "all") return true;
    const status = byRound.get(round.id)?.data;
    if (!status) return false;
    if (tab === "completed") return isPaid(status);
    return (
      !cancelled && !isPaid(status) && status.state !== "CANCELLED" && status.state !== "EXPIRED"
    );
  });
  const incompleteStatus = periodRows.some((round) => byRound.get(round.id)?.isPending);
  const statusErrors = periodRows.some((round) => byRound.get(round.id)?.isError);

  return (
    <SettlementShell role="student" action={chooser}>
      <div className={settlementDashboardColumns}>
        <div className="min-w-0 space-y-4">
          <SettlementListingCard {...props} />
          <SettlementLedger
            title="월세 납부 내역"
            tab={tab}
            onTabChange={(value) => {
              setTab(value);
              setVisible(listLimit);
            }}
            tabs={{ pending: "납부 대기", completed: "납부 완료" }}
            period={period}
            onMore={
              filtered.length > visible ? () => setVisible((count) => count + listLimit) : undefined
            }
          >
            {filtered.length > 0 ? (
              <ul className="mt-3">
                {filtered.slice(0, visible).map((round) => {
                  const status = byRound.get(round.id);
                  return (
                    <GuestLedgerRow
                      key={round.id}
                      round={round}
                      contractId={contract.id}
                      status={status?.isError ? undefined : status?.data}
                      error={!!status?.isError}
                      cancelled={cancelled}
                    />
                  );
                })}
              </ul>
            ) : (
              <div className="mt-6">
                <ContractNotice error={statusErrors}>
                  {incompleteStatus
                    ? "납부 상태를 불러오고 있어요."
                    : statusErrors
                      ? "일부 납부 상태를 불러오지 못했어요. 전체 탭에서 회차를 확인해 주세요."
                      : "선택한 조건에 해당하는 납부 내역이 없어요."}
                </ContractNotice>
              </div>
            )}
          </SettlementLedger>
        </div>
        <div className="min-w-0 space-y-4">
          {!cancelled && activeStatus?.state !== "CANCELLED" && (
            <SettlementAmountCard
              title="이번 납부"
              period={periodLabel(activeRound)}
              items={settlementAmountItems(activeRound)}
              totalLabel="총 납입금"
              total={activeRound.amounts.totalKrw}
              action={
                <Link
                  className={cn(settlementActionLink, "w-full")}
                  href={ROUTES.settlements.forContract("student", contract.id, activeRound.id)}
                >
                  {isPaid(activeStatus)
                    ? "납부 내역"
                    : activeRound.amounts.totalKrw === null
                      ? "회차 상세 보기"
                      : "납부 상세 보기"}
                </Link>
              }
            />
          )}
          <SettlementContractSummary role="student" {...props} />
        </div>
      </div>
    </SettlementShell>
  );
}

function StudentReceipt({
  round,
  userId,
  backHref,
}: {
  round: SettlementRound;
  userId: string;
  backHref: string;
}) {
  const receipt = useQuery({
    queryKey: settlementQueryKeys.receipt(userId, round.id),
    queryFn: ({ signal }) => fetchSettlementReceipt(round.id, signal),
  });

  if (receipt.isPending) {
    return <SettlementNoticeCard>납부 내역을 불러오고 있어요.</SettlementNoticeCard>;
  }
  if (receipt.isError) {
    return (
      <SettlementNoticeCard onRetry={() => void receipt.refetch()}>
        납부 내역을 불러오지 못했어요.
      </SettlementNoticeCard>
    );
  }
  const { data } = receipt;
  return (
    <div className="space-y-4">
      <SettlementAmountCard
        title={monthLabel(round.period.startDate)}
        period={periodLabel(round)}
        items={settlementAmountItems(round)}
        totalLabel="총 납입금"
        total={data.amountKrw}
      >
        <dl className="mt-5 space-y-3 rounded-2xl bg-grayscale-100/70 p-5 text-body-2">
          <SettlementFact label="납부 회차">{data.roundNumber}회차</SettlementFact>
          <SettlementFact label="납부 방식">
            {data.method === "NO_CHARGE" ? "납부 필요 없음" : "계좌이체"}
          </SettlementFact>
          {data.method === "BANK_TRANSFER" && data.paidAt && (
            <SettlementFact label="납부 확인일">
              <time dateTime={data.paidAt}>{formatContractTime(data.paidAt)}</time>
            </SettlementFact>
          )}
        </dl>
      </SettlementAmountCard>
      <Link className={settlementBackLink} href={backHref}>
        정산 관리로 이동
      </Link>
    </div>
  );
}

function StudentRoundDetail({
  round,
  ...props
}: StudentSettlementProps & { round: SettlementRound }) {
  const { contract, userId } = props;
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const status = useQuery(paymentStatusOptions(userId, round.id));
  const result = status.isError ? undefined : status.data;
  const paid = isPaid(result);
  const cancelled = !paid && (contract.phase === "CANCELLED" || result?.state === "CANCELLED");
  const pricePending = round.amounts.totalKrw === null || result?.remainingKrw === null;
  const canPay =
    !cancelled &&
    !pricePending &&
    (result?.state === "WAITING" || result?.state === "OVERDUE") &&
    result.matchState !== "REVIEW_REQUIRED" &&
    (result.remainingKrw ?? 0) > 0;
  const badge = studentBadge(round, result, status.isError, cancelled);
  const backHref = ROUTES.settlements.forContract("student", contract.id);
  const title = paid
    ? "납부 내역"
    : cancelled
      ? "취소된 납부 회차"
      : canPay && result?.state === "WAITING"
        ? "월세와 관리비를 납부해주세요"
        : result
          ? badge.label
          : "납부 정보";
  const confirmationTitle = status.isError
    ? "입금 상태를 확인하지 못했어요"
    : paid
      ? "입금이 확인되었습니다"
      : result?.matchState === "PARTIAL"
        ? "일부 입금이 확인되었습니다"
        : result?.matchState === "REVIEW_REQUIRED"
          ? "입금 내역을 확인 중입니다"
          : "입금이 확인되지 않았습니다";

  async function confirmDeposit() {
    await status.refetch();
    setConfirmationOpen(true);
  }

  return (
    <SettlementShell role="student" title={title}>
      <div className={settlementDetailColumns}>
        <div className="min-w-0 space-y-4">
          {status.isPending ? (
            <SettlementNoticeCard>입금 상태를 불러오고 있어요.</SettlementNoticeCard>
          ) : status.isError ? (
            <SettlementNoticeCard onRetry={() => void status.refetch()}>
              입금 상태를 불러오지 못했어요.
            </SettlementNoticeCard>
          ) : paid ? (
            <StudentReceipt round={round} userId={userId} backHref={backHref} />
          ) : (
            <>
              {!cancelled && (
                <SettlementAmountCard
                  title={monthLabel(round.period.startDate)}
                  period={periodLabel(round)}
                  items={settlementAmountItems(round)}
                  totalLabel="총 납입금"
                  total={round.amounts.totalKrw}
                />
              )}
              <section className={contractCardClass}>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                  <h2 className="text-title-3 font-bold">
                    {canPay ? "입금 계좌 안내" : "납부 정보"}
                  </h2>
                  {canPay && (
                    <p className="text-label-1 text-grayscale-700">
                      은행 앱에서 입금 후 납부 상태를 확인해주세요.
                    </p>
                  )}
                </div>
                {canPay && <SettlementDepositAccount />}
                {!cancelled && !pricePending && (
                  <dl className="mt-3 rounded-[14px] bg-grayscale-100/70 px-5 py-3 text-body-2">
                    <SettlementFact label="입금기한">
                      <DueTime round={round} />
                    </SettlementFact>
                  </dl>
                )}
                {result && (
                  <dl className="mt-3 space-y-2 rounded-[14px] bg-grayscale-100/70 px-5 py-3 text-body-2">
                    <SettlementFact label="납부 상태">{badge.label}</SettlementFact>
                    {result.matchedKrw > 0 && (
                      <SettlementFact label="확인된 입금">
                        {formatWon(result.matchedKrw)}
                      </SettlementFact>
                    )}
                    {!cancelled && !pricePending && result.remainingKrw !== null && (
                      <SettlementFact label="남은 금액">
                        {formatWon(result.remainingKrw)}
                      </SettlementFact>
                    )}
                  </dl>
                )}
              </section>
              <div className="flex flex-wrap justify-end gap-3">
                <Link className={settlementBackLink} href={backHref}>
                  정산 관리로 돌아가기
                </Link>
                {canPay && (
                  <BtnCta
                    size="m"
                    loading={status.isFetching}
                    onClick={() => void confirmDeposit()}
                  >
                    입금하였습니다
                  </BtnCta>
                )}
              </div>
            </>
          )}
        </div>
        <SettlementContractSummary role="student" {...props} />
      </div>
      {confirmationOpen &&
        (status.isError ||
          paid ||
          canPay ||
          (!cancelled && result?.matchState === "REVIEW_REQUIRED")) && (
          <Modal
            open
            title={confirmationTitle}
            onClose={() => setConfirmationOpen(false)}
            footer={
              <BtnCta size="m" className="w-full" onClick={() => setConfirmationOpen(false)}>
                확인
              </BtnCta>
            }
          >
            {status.isError ? (
              <ContractNotice error>잠시 후 입금 상태를 다시 확인해 주세요.</ContractNotice>
            ) : result && (paid || result.matchedKrw > 0) ? (
              <dl className="space-y-3 rounded-xl bg-grayscale-100/70 p-5 text-body-2">
                <SettlementFact label="확인된 입금">{formatWon(result.matchedKrw)}</SettlementFact>
                {!paid && result.remainingKrw !== null && (
                  <SettlementFact label="남은 금액">
                    {formatWon(result.remainingKrw)}
                  </SettlementFact>
                )}
                {paid && result.matchedKrw > 0 && result.paidAt && (
                  <SettlementFact label="납부 확인일">
                    <time dateTime={result.paidAt}>{formatContractTime(result.paidAt)}</time>
                  </SettlementFact>
                )}
              </dl>
            ) : (
              <ContractNotice>이미 입금하셨다면 잠시 후 상태를 다시 확인해 주세요.</ContractNotice>
            )}
          </Modal>
        )}
    </SettlementShell>
  );
}

export function StudentSettlement(props: StudentSettlementProps) {
  const { contract, userId, recordId, chooser } = props;
  const rounds = useQuery(roundsOptions(userId, contract.id));

  let notice: ReactNode;
  if (rounds.isPending) {
    notice = <SettlementNoticeCard>납부 회차를 불러오고 있어요.</SettlementNoticeCard>;
  } else if (rounds.isError) {
    notice = (
      <SettlementNoticeCard onRetry={() => void rounds.refetch()}>
        납부 회차를 불러오지 못했어요.
      </SettlementNoticeCard>
    );
  } else if (recordId) {
    const round = rounds.data.find((item) => item.id === recordId);
    if (round) return <StudentRoundDetail key={round.id} round={round} {...props} />;
    notice = <SettlementNoticeCard>이 계약에서 납부 회차를 찾을 수 없어요.</SettlementNoticeCard>;
  } else {
    const [firstRound] = rounds.data;
    if (firstRound) {
      return <StudentSettlementLedger {...props} rounds={rounds.data} firstRound={firstRound} />;
    }
    notice = <SettlementNoticeCard>조회할 납부 회차가 아직 없어요.</SettlementNoticeCard>;
  }

  return (
    <SettlementShell role="student" action={chooser}>
      {notice}
    </SettlementShell>
  );
}
