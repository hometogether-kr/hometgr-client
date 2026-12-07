import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import {
  fetchHostSettlementPayout,
  fetchHostSettlementPayouts,
  type HostSettlementPayout,
  settlementQueryKeys,
} from "@/domains/settlement";
import { ROUTES } from "@/shared/config";

import {
  contractCardClass,
  ContractNotice,
  formatContractDay,
  formatContractTime,
} from "../contract-layout";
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

interface HostSettlementProps extends SettlementContractProps {
  recordId?: string;
  chooser?: ReactNode;
}

const listLimit = 5;
const badges: Record<HostSettlementPayout["payoutStatus"], SettlementBadge> = {
  scheduled: { label: "정산 예정", tone: "pending" },
  processing: { label: "정산 처리 중", tone: "pending" },
  completed: { label: "정산 완료", tone: "complete" },
  failed: { label: "지급 실패", tone: "attention" },
  onHold: { label: "지급 보류", tone: "attention" },
  cancelled: { label: "정산 취소", tone: "neutral" },
};

function PayoutDates({ payout }: { payout: HostSettlementPayout }) {
  const { originalScheduledDate, retryScheduledDate, paidAt, payoutStatus } = payout;
  return (
    <dl className="mt-5 space-y-2 rounded-xl bg-grayscale-100/70 px-4 py-3 text-label-1">
      <SettlementFact label="정산 예정일">
        <time dateTime={originalScheduledDate}>{formatContractDay(originalScheduledDate)}</time>
      </SettlementFact>
      {retryScheduledDate && (
        <SettlementFact label="재시도 예정일">
          <time dateTime={retryScheduledDate}>{formatContractDay(retryScheduledDate)}</time>
        </SettlementFact>
      )}
      {payoutStatus === "completed" && (
        <SettlementFact label="실제 지급일">
          {paidAt ? <time dateTime={paidAt}>{formatContractTime(paidAt)}</time> : "확인 중"}
        </SettlementFact>
      )}
    </dl>
  );
}

function HostLedgerRow({
  payout,
  contractId,
}: {
  payout: HostSettlementPayout;
  contractId: string;
}) {
  const { id, originalScheduledDate, retryScheduledDate, paidAt, payoutStatus, roundNumber } =
    payout;
  const completed = payoutStatus === "completed";
  const scheduledDate = retryScheduledDate ?? originalScheduledDate;
  const date = completed ? (
    paidAt && (
      <>
        <time dateTime={paidAt}>{formatContractTime(paidAt)}</time> 지급
      </>
    )
  ) : (
    <>
      <time dateTime={scheduledDate}>{formatContractDay(scheduledDate)}</time>{" "}
      {retryScheduledDate ? "재시도 예정" : "정산 예정"}
    </>
  );
  return (
    <LedgerRow
      href={ROUTES.settlements.forContract("host", contractId, id)}
      title={monthLabel(originalScheduledDate)}
      number={roundNumber}
      amount={completed ? payout.paidKrw : payout.expectedKrw}
      badge={badges[payoutStatus]}
      date={date}
    />
  );
}

function PayoutAmountCard({
  contract,
  payout,
  showDetail,
}: {
  contract: HostSettlementProps["contract"];
  payout: HostSettlementPayout;
  showDetail?: boolean;
}) {
  const completed = payout.payoutStatus === "completed";
  const pricing = contract.terms.settlementPricing;
  const items =
    pricing && pricing.rentKrw + pricing.maintenanceKrw === payout.expectedKrw
      ? [
          { label: "월세", amount: pricing.rentKrw },
          { label: "관리비", amount: pricing.maintenanceKrw },
        ]
      : [{ label: "월세·관리비", amount: payout.expectedKrw }];

  return (
    <SettlementAmountCard
      title={showDetail ? "정산금" : "정산 상세 내역"}
      period={monthLabel(payout.originalScheduledDate) + " · " + payout.roundNumber + "회차"}
      items={items}
      totalLabel={completed ? "실제 지급액" : "정산 예정 금액"}
      total={completed ? payout.paidKrw : payout.expectedKrw}
      action={
        showDetail && (
          <Link
            href={ROUTES.settlements.forContract("host", contract.id, payout.id)}
            className={settlementActionLink + " w-full"}
          >
            정산 상세 보기
          </Link>
        )
      }
    >
      <PayoutDates payout={payout} />
    </SettlementAmountCard>
  );
}

function HostSettlementLedger({
  payouts,
  ...props
}: HostSettlementProps & { payouts: HostSettlementPayout[] }) {
  const { contract, chooser } = props;
  const [tab, setTab] = useState<SettlementTab>("all");
  const [visible, setVisible] = useState(listLimit);
  const today = todayInSeoul();
  const ordered = [...payouts].sort((a, b) => b.roundNumber - a.roundNumber);
  const pending = ordered.filter(
    (payout) => payout.tab === "SCHEDULED" && payout.payoutStatus !== "cancelled",
  );
  const activePayout =
    pending.find(
      (payout) => (payout.retryScheduledDate ?? payout.originalScheduledDate) <= today,
    ) ??
    pending.at(-1) ??
    ordered.find((payout) => payout.payoutStatus === "completed");
  const period = useLedgerPeriod(
    ordered.map((payout) => payout.originalScheduledDate),
    activePayout?.originalScheduledDate,
  );
  const filtered = ordered.filter((payout) => {
    if (!period.includes(payout.originalScheduledDate)) return false;
    return tab === "all" || payout.tab === (tab === "pending" ? "SCHEDULED" : "COMPLETED");
  });

  return (
    <SettlementShell role="host" action={chooser}>
      <div className={settlementDashboardColumns}>
        <div className="min-w-0 space-y-4">
          <SettlementListingCard {...props} />
          <SettlementLedger
            title="월세 장부"
            tab={tab}
            onTabChange={(value) => {
              setTab(value);
              setVisible(listLimit);
            }}
            tabs={{ pending: "정산 예정", completed: "정산 완료" }}
            period={period}
            onMore={
              filtered.length > visible ? () => setVisible((count) => count + listLimit) : undefined
            }
          >
            {filtered.length > 0 ? (
              <ul className="mt-3">
                {filtered.slice(0, visible).map((payout) => (
                  <HostLedgerRow key={payout.id} payout={payout} contractId={contract.id} />
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <ContractNotice>
                  {payouts.length
                    ? "선택한 조건의 정산 내역이 없어요."
                    : "등록된 정산 내역이 없어요."}
                </ContractNotice>
              </div>
            )}
          </SettlementLedger>
        </div>
        <div className="min-w-0 space-y-4">
          {activePayout && (
            <PayoutAmountCard contract={contract} payout={activePayout} showDetail />
          )}
          <SettlementContractSummary {...props} role="host" />
        </div>
      </div>
    </SettlementShell>
  );
}

function HostPayoutDetail({ recordId, ...props }: HostSettlementProps & { recordId: string }) {
  const { contract, userId } = props;
  const payoutQuery = useQuery({
    queryKey: settlementQueryKeys.payout(userId, recordId),
    queryFn: ({ signal }) => fetchHostSettlementPayout(recordId, signal),
  });
  const payout = payoutQuery.data;
  const backLink = (
    <Link href={ROUTES.settlements.forContract("host", contract.id)} className={settlementBackLink}>
      정산 관리로 돌아가기
    </Link>
  );
  return (
    <SettlementShell role="host" title="정산 상세">
      {payoutQuery.isPending && (
        <SettlementNoticeCard>정산 정보를 불러오고 있어요.</SettlementNoticeCard>
      )}
      {payoutQuery.isError && (
        <SettlementNoticeCard onRetry={() => void payoutQuery.refetch()}>
          정산 정보를 불러오지 못했어요.
        </SettlementNoticeCard>
      )}
      {payoutQuery.isSuccess &&
        (payout?.contractId === contract.id ? (
          <div className={settlementDetailColumns}>
            <div className="min-w-0 space-y-4">
              <PayoutAmountCard contract={contract} payout={payout} />
              <section className={contractCardClass}>
                <h2 className="text-title-3 font-semibold">정산 상태</h2>
                <p className="mt-3 text-body-2 text-grayscale-800">
                  {badges[payout.payoutStatus].label}
                </p>
              </section>
              {backLink}
            </div>
            <SettlementContractSummary {...props} role="host" />
          </div>
        ) : (
          <SettlementNoticeCard>이 계약의 정산 내역을 찾을 수 없어요.</SettlementNoticeCard>
        ))}
      {(!payoutQuery.isSuccess || payout?.contractId !== contract.id) && (
        <div className="mt-4">{backLink}</div>
      )}
    </SettlementShell>
  );
}

function HostPayouts(props: HostSettlementProps) {
  const { contract, userId, chooser } = props;
  const payoutQuery = useQuery({
    queryKey: settlementQueryKeys.payouts(userId),
    queryFn: ({ signal }) => fetchHostSettlementPayouts(signal),
  });
  if (payoutQuery.data) {
    return (
      <HostSettlementLedger
        {...props}
        payouts={payoutQuery.data.filter((payout) => payout.contractId === contract.id)}
      />
    );
  }
  return (
    <SettlementShell role="host" action={chooser}>
      {payoutQuery.isError ? (
        <SettlementNoticeCard onRetry={() => void payoutQuery.refetch()}>
          정산 내역을 불러오지 못했어요.
        </SettlementNoticeCard>
      ) : (
        <SettlementNoticeCard>정산 내역을 불러오고 있어요.</SettlementNoticeCard>
      )}
    </SettlementShell>
  );
}

export function HostSettlement(props: HostSettlementProps) {
  return props.recordId ? (
    <HostPayoutDetail {...props} recordId={props.recordId} />
  ) : (
    <HostPayouts {...props} />
  );
}
