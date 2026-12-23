"use client";

import { skipToken, useQueries, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  type ContractPhase,
  contractQueryKeys,
  type ContractRole,
  fetchContractDetail,
  fetchContractList,
} from "@/domains/contract";
import { ROUTES } from "@/shared/config";
import { Icon } from "@/shared/ui/icons";

import { ContractAccess } from "../contract-access";
import { HostSettlement } from "./host-settlement";
import { settlementBackLink, SettlementNoticeCard, SettlementShell } from "./settlement-layout";
import { StudentSettlement } from "./student-settlement";

interface SettlementManagementPageProps {
  role: ContractRole;
  contractId?: string;
  recordId?: string;
}

const settlementContractPriorities: Partial<Record<ContractPhase, number>> = {
  ACTIVE: 0,
  PREPARING_MOVE_IN: 1,
  AGREEMENT_IN_PROGRESS: 2,
  ENDED: 3,
  CANCELLED: 4,
};

async function fetchSettlementContracts(role: ContractRole, signal: AbortSignal) {
  const first = await fetchContractList({ role, page: 1, signal });
  const contracts = [...first.items];
  const totalPages = Math.ceil(first.total / first.size);
  for (let page = 2; page <= totalPages; page += 1) {
    const result = await fetchContractList({ role, page, signal });
    contracts.push(...result.items);
  }
  return [...new Map(contracts.map((contract) => [contract.id, contract])).values()]
    .filter((contract) => contract.phase in settlementContractPriorities)
    .sort(
      (a, b) =>
        (settlementContractPriorities[a.phase] ?? Infinity) -
          (settlementContractPriorities[b.phase] ?? Infinity) ||
        b.startDate.localeCompare(a.startDate),
    );
}

function SettlementContent({
  role,
  contractId,
  recordId,
  userId,
  viewerName,
}: SettlementManagementPageProps & { userId: string; viewerName: string }) {
  const router = useRouter();
  const list = useQuery({
    queryKey: [...contractQueryKeys.account(userId, role), "settlement-choices"],
    queryFn: ({ signal }) => fetchSettlementContracts(role, signal),
    enabled: !recordId,
  });
  const candidates = recordId ? [] : (list.data ?? []);
  // 서명 중인 계약과 서명 전에 취소된 계약에는 정산 조회 권한이 없다.
  const ambiguous = candidates.filter(
    ({ phase }) => phase === "AGREEMENT_IN_PROGRESS" || phase === "CANCELLED",
  );
  const checks = useQueries({
    queries: ambiguous.map(({ id }) => ({
      queryKey: contractQueryKeys.detail(userId, role, id),
      queryFn: ({ signal }) => fetchContractDetail(role, id, signal),
      staleTime: 15_000,
    })),
  });
  const canView = new Map(
    ambiguous.map(({ id }, index) => [
      id,
      checks[index].data?.allowedActions.includes("VIEW_BILLING"),
    ]),
  );
  const choices = candidates.filter(({ id }) => !canView.has(id) || canView.get(id));
  const checking = checks.some((check) => check.isPending);
  const failedChecks = checks.filter((check) => check.isError);
  const selected = contractId ?? (checking ? undefined : choices[0]?.id);
  const contract = useQuery({
    queryKey: contractQueryKeys.detail(userId, role, selected ?? ""),
    queryFn: selected ? ({ signal }) => fetchContractDetail(role, selected, signal) : skipToken,
  });
  const selector =
    selected && !recordId && choices.some((item) => item.id !== selected) ? (
      <label className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-xl border border-grayscale-200 bg-white px-3 text-label-1 font-semibold text-grayscale-800 focus-within:outline-2 focus-within:outline-primary-500">
        <Icon name="home" size={18} />
        <span className="shrink-0">매물 변경</span>
        <select
          aria-label="정산을 조회할 계약"
          value={selected}
          onChange={(event) =>
            router.push(ROUTES.settlements.forContract(role, event.currentTarget.value))
          }
          className="min-h-10 max-w-[220px] min-w-0 flex-1 bg-transparent outline-hidden"
        >
          {!choices.some((item) => item.id === selected) && (
            <option value={selected} disabled>
              현재 선택한 계약
            </option>
          )}
          {choices.map((item) => (
            <option key={item.id} value={item.id}>
              {item.listingName} ({item.startDate})
            </option>
          ))}
        </select>
      </label>
    ) : undefined;

  const retryChecks = () => {
    for (const check of failedChecks) void check.refetch();
  };
  const chooser =
    failedChecks.length && !recordId ? (
      <div className="space-y-2">
        {selector}
        <SettlementNoticeCard onRetry={retryChecks}>
          일부 계약의 정산 조회 권한을 확인하지 못했어요.
        </SettlementNoticeCard>
      </div>
    ) : (
      selector
    );

  if (contract.data?.allowedActions.includes("VIEW_BILLING")) {
    const props = { contract: contract.data, userId, viewerName, recordId, chooser };
    return role === "host" ? (
      <HostSettlement key={contract.data.id} {...props} />
    ) : (
      <StudentSettlement key={contract.data.id} {...props} />
    );
  }

  return (
    <SettlementShell role={role} action={selector}>
      {!selected && list.isError ? (
        <SettlementNoticeCard onRetry={() => void list.refetch()}>
          계약 목록을 불러오지 못했어요.
        </SettlementNoticeCard>
      ) : !selected && failedChecks.length ? (
        <SettlementNoticeCard onRetry={retryChecks}>
          계약의 정산 조회 권한을 확인하지 못했어요.
        </SettlementNoticeCard>
      ) : selected && contract.isError ? (
        <SettlementNoticeCard onRetry={() => void contract.refetch()}>
          계약 정보를 불러오지 못했어요.
        </SettlementNoticeCard>
      ) : contract.data ? (
        <SettlementNoticeCard>정산 정보를 조회할 수 없는 계약이에요.</SettlementNoticeCard>
      ) : !selected && list.isSuccess && !checking ? (
        <SettlementNoticeCard>정산 정보를 조회할 수 있는 계약이 없어요.</SettlementNoticeCard>
      ) : (
        <SettlementNoticeCard>계약 정보를 불러오고 있어요.</SettlementNoticeCard>
      )}
      <div className="mt-4">
        <Link
          href={
            contractId
              ? ROUTES.settlements[role]
              : role === "host"
                ? ROUTES.contracts.hostList
                : ROUTES.contracts.studentList
          }
          className={settlementBackLink}
        >
          {contractId ? "정산 관리로 돌아가기" : "계약서 관리로 가기"}
        </Link>
      </div>
    </SettlementShell>
  );
}

export function SettlementManagementPage(props: SettlementManagementPageProps) {
  const { role, contractId, recordId } = props;
  const href = ROUTES.settlements[role];
  return (
    <ContractAccess
      role={role}
      returnTo={contractId ? ROUTES.settlements.forContract(role, contractId, recordId) : href}
      section={{ title: "정산 관리", href }}
    >
      {(user) => (
        <SettlementContent
          {...props}
          key={`${role}:${user.id}`}
          userId={user.id}
          viewerName={user.name ?? "본인"}
        />
      )}
    </ContractAccess>
  );
}
