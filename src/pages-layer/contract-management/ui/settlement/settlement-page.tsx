"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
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
  ENDED: 2,
  CANCELLED: 3,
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
  const contracts = useQuery({
    queryKey: [...contractQueryKeys.account(userId, role), "settlement-choices"],
    queryFn: ({ signal }) => fetchSettlementContracts(role, signal),
  });
  const selected = contractId ?? contracts.data?.[0]?.id;
  const contract = useQuery({
    queryKey: contractQueryKeys.detail(userId, role, selected ?? ""),
    queryFn: selected ? ({ signal }) => fetchContractDetail(role, selected, signal) : skipToken,
  });
  const selector =
    selected && contracts.data && contracts.data.length > 1 && !recordId ? (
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
          {!contracts.data.some((item) => item.id === selected) && (
            <option value={selected} disabled>
              현재 선택한 계약
            </option>
          )}
          {contracts.data.map((item) => (
            <option key={item.id} value={item.id}>
              {item.listingName} ({item.startDate})
            </option>
          ))}
        </select>
      </label>
    ) : undefined;

  if (contract.data?.allowedActions.includes("VIEW_BILLING")) {
    const props = { contract: contract.data, userId, viewerName, recordId, chooser: selector };
    return role === "host" ? (
      <HostSettlement key={contract.data.id} {...props} />
    ) : (
      <StudentSettlement key={contract.data.id} {...props} />
    );
  }

  return (
    <SettlementShell role={role} action={selector}>
      {!selected && contracts.isError ? (
        <SettlementNoticeCard onRetry={() => void contracts.refetch()}>
          계약 목록을 불러오지 못했어요.
        </SettlementNoticeCard>
      ) : selected && contract.isError ? (
        <SettlementNoticeCard onRetry={() => void contract.refetch()}>
          계약 정보를 불러오지 못했어요.
        </SettlementNoticeCard>
      ) : contract.data ? (
        <SettlementNoticeCard>정산 정보를 조회할 수 없는 계약이에요.</SettlementNoticeCard>
      ) : !selected && contracts.isSuccess ? (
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
