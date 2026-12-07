"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import {
  type ContractDetail,
  contractQueryKeys,
  type ContractRole,
  fetchContractAddress,
  fetchContractBilling,
  fetchContractDetail,
  fetchContractDocument,
  useContractApplication,
} from "@/domains/contract";
import { fetchHostRoom, hostRoomQueryKeys } from "@/domains/listing-draft";
import {
  type ContractCommand,
  type ContractProposal,
  useContractCommand,
} from "@/features/manage-contract";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";
import { useToast } from "@/shared/ui/toast";

import { ContractAccess } from "./contract-access";
import { ContractActions } from "./contract-actions";
import { ContractConditions, ContractOverview, ContractSignature } from "./contract-document";
import {
  contractCardClass,
  ContractLayout,
  ContractNotice,
  ContractRoom,
  ContractStatus,
  formatContractTime,
} from "./contract-layout";
import { ContractPayment } from "./contract-payment";
import { ContractProposalForm } from "./contract-proposal-form";

interface ContractDetailPageProps {
  role: ContractRole;
  contractId: string;
  initialView?: "edit" | "document";
}

export function ContractDetailPage({ role, contractId, initialView }: ContractDetailPageProps) {
  const detailHref = role === "host" ? ROUTES.contracts.hostDetail : ROUTES.contracts.studentDetail;
  return (
    <ContractAccess role={role} returnTo={detailHref(contractId)}>
      {(user) => (
        <ContractDetailContent
          key={`${user.id}:${contractId}`}
          role={role}
          contractId={contractId}
          initialView={initialView}
          userId={user.id}
          viewerName={user.name ?? "본인"}
        />
      )}
    </ContractAccess>
  );
}

interface ContractDetailContentProps extends ContractDetailPageProps {
  userId: string;
  viewerName: string;
}

function ContractDetailContent({
  role,
  contractId,
  userId,
  viewerName,
  initialView,
}: ContractDetailContentProps) {
  const { showToast } = useToast();
  const command = useContractCommand(userId, role);
  const [editProposal, setEditProposal] = useState(initialView === "edit");
  const [actionError, setActionError] = useState<string | null>(null);
  const [documentOpen, setDocumentOpen] = useState(initialView === "document");
  const [addressOpen, setAddressOpen] = useState(false);
  const listHref = role === "host" ? ROUTES.contracts.hostList : ROUTES.contracts.studentList;
  const back = { href: listHref, text: "계약서 관리로 돌아가기" };
  const details = useQuery({
    queryKey: contractQueryKeys.detail(userId, role, contractId),
    queryFn: ({ signal }) => fetchContractDetail(role, contractId, signal),
    refetchOnWindowFocus: "always",
    refetchInterval: ({ state }) => {
      const current = state.data;
      const agreement = current?.agreement;
      return current?.phase === "AGREEMENT_IN_PROGRESS" &&
        agreement?.[role].submitted &&
        !agreement.formedAt
        ? 15_000
        : false;
    },
  });
  const contract = details.data;
  const listingId = contract?.listingId ?? "";
  const canViewDocument = contract?.allowedActions.includes("VIEW_DOCUMENT") ?? false;
  const canResubmit = contract?.allowedActions.includes("RESUBMIT") ?? false;
  const canViewBilling = contract?.allowedActions.includes("VIEW_BILLING") ?? false;
  const canViewAddress = role === "student" && contract?.allowedActions.includes("VIEW_ADDRESS");
  const isPaymentPending =
    contract?.phase === "AGREEMENT_IN_PROGRESS" && !!contract.agreement?.formedAt;

  const document = useQuery({
    queryKey: contractQueryKeys.document(userId, role, contractId),
    queryFn: ({ signal }) => fetchContractDocument(contractId, signal),
    enabled: canViewDocument && (!isPaymentPending || documentOpen),
    refetchOnWindowFocus: "always",
  });
  const billing = useQuery({
    queryKey: contractQueryKeys.billing(userId, role, contractId),
    queryFn: ({ signal }) => fetchContractBilling(contractId, signal),
    enabled: isPaymentPending && canViewBilling,
  });
  const address = useQuery({
    queryKey: contractQueryKeys.address(userId, contractId),
    queryFn: ({ signal }) => fetchContractAddress(contractId, signal),
    enabled: addressOpen && canViewAddress,
    gcTime: 0,
    refetchOnMount: "always",
  });
  const hostRoom = useQuery({
    queryKey: [...hostRoomQueryKeys.detail(listingId), userId],
    queryFn: ({ signal }) => fetchHostRoom(listingId, signal),
    enabled: role === "host" && isPaymentPending && !!listingId,
  });
  const application = useContractApplication(
    listingId,
    editProposal && canResubmit ? userId : undefined,
  );

  async function run(nextCommand: ContractCommand) {
    setActionError(null);
    try {
      const result = await command.submit(nextCommand);
      if (!result) return false;
      return true;
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "계약 요청을 처리하지 못했어요.";
      setActionError(message);
      if (nextCommand.kind !== "resubmit" && nextCommand.kind !== "sign")
        showToast(message, { variant: "error" });
      return false;
    }
  }

  async function resubmit(proposal: ContractProposal) {
    if (application.data?.defaults.listingTermsVersion !== proposal.listingTermsVersion) {
      setActionError("매물 조건이 바뀌었어요. 신청서를 다시 확인해 주세요.");
      return;
    }
    if (await run({ kind: "resubmit", id: contractId, proposal })) setEditProposal(false);
  }

  if (!contract || details.isError) {
    return (
      <ContractLayout title="계약서 확인" back={back} listHref={listHref}>
        <div className={`${contractCardClass} flex flex-wrap content-center items-center gap-3`}>
          <ContractNotice error={details.isError}>
            {details.isPending ? "계약서를 불러오고 있어요." : "계약서를 불러오지 못했어요."}
          </ContractNotice>
          {details.isError && (
            <BtnCta
              size="xs"
              variant="stroke"
              loading={details.isFetching}
              onClick={() => void details.refetch()}
            >
              다시 시도
            </BtnCta>
          )}
        </div>
      </ContractLayout>
    );
  }

  if (editProposal && canResubmit && application.data) {
    return (
      <ContractProposalForm
        defaults={application.data.defaults}
        listingId={contract.listingId}
        listingName={contract.listingName}
        userId={userId}
        tenantName={viewerName}
        listHref={listHref}
        terms={contract.terms}
        returnReason={contract.latestReason?.reason}
        isPending={command.isPending}
        error={actionError}
        onSubmit={resubmit}
        onCancel={() => setEditProposal(false)}
      />
    );
  }

  if (editProposal && canResubmit) {
    return (
      <ContractLayout title="계약 요청사항을 확인해주세요" back={back} listHref={listHref}>
        <div className={`${contractCardClass} mb-5`}>
          <ContractRoom
            listingId={contract.listingId}
            name={contract.listingName}
            userId={userId}
          />
          {contract.latestReason?.reason && (
            <p className="mt-4 text-body-2">반려 사유 {contract.latestReason.reason}</p>
          )}
        </div>
        {application.isPending && (
          <ContractNotice>최신 매물 조건을 불러오고 있어요.</ContractNotice>
        )}
        {application.isError && !application.data && (
          <div className={`${contractCardClass} flex flex-wrap items-center gap-3`}>
            <ContractNotice error>최신 매물 조건을 불러오지 못했어요.</ContractNotice>
            <BtnCta variant="stroke" size="xs" onClick={() => void application.refetch()}>
              다시 시도
            </BtnCta>
            <BtnCta variant="stroke" size="xs" onClick={() => setEditProposal(false)}>
              돌아가기
            </BtnCta>
          </div>
        )}
      </ContractLayout>
    );
  }

  const title = isPaymentPending
    ? role === "host"
      ? "최초 결제 대기중입니다"
      : "계약금을 결제하겠습니다"
    : role === "student" &&
        (contract.phase === "AGREEMENT_IN_PROGRESS" || contract.phase === "REQUESTED")
      ? "계약 조건을 다시 확인해주세요"
      : "계약서를 확인해주세요";

  const showStatus = contract.phase !== "REQUESTED" && contract.phase !== "AGREEMENT_IN_PROGRESS";
  const terms = document.data?.terms ?? contract.terms;
  const visibleAddress = canViewAddress && address.isSuccess ? address.data : undefined;
  const roomLocation = role === "host" ? hostRoom.data?.data.location : visibleAddress;
  const roomUnit = [roomLocation?.buildingDong, roomLocation?.unitNumber].filter(Boolean).join(" ");
  const addressLines = visibleAddress
    ? [
        visibleAddress.addressRoad ?? visibleAddress.addressJibun,
        visibleAddress.addressDetail,
        roomUnit,
      ].filter(Boolean)
    : [];
  const selectedRoom = canViewAddress && (
    <button
      type="button"
      onClick={() => setAddressOpen(true)}
      className="text-left font-semibold underline-offset-4 hover:underline focus-visible:underline"
    >
      {roomUnit || "상세 주소 보기"}
    </button>
  );
  const actions = (
    <ContractActions
      contract={contract}
      isPending={command.isPending}
      paymentPending={isPaymentPending}
      onChange={run}
      onResubmit={() => {
        setActionError(null);
        setEditProposal(true);
      }}
    />
  );

  return (
    <ContractLayout title={title} back={back} listHref={listHref} step={progressStep(contract)}>
      <div className="space-y-5">
        {isPaymentPending ? (
          <ContractPayment
            contract={contract}
            role={role}
            userId={userId}
            viewerName={viewerName}
            billing={billing.data}
            selectedRoom={role === "host" ? roomUnit || contract.listingName : selectedRoom}
            actions={actions}
            isLoading={billing.isLoading}
            isError={billing.isError}
            onRetry={() => void billing.refetch()}
            onShowDocument={() => setDocumentOpen(true)}
          />
        ) : (
          <>
            <ContractOverview
              listingId={contract.listingId}
              listingName={contract.listingName}
              userId={userId}
              landlordName={role === "host" ? viewerName : contract.counterpartyName}
              tenantName={role === "student" ? viewerName : contract.counterpartyName}
              agreement={document.data?.agreement ?? contract.agreement}
              changed={terms.termsVersion > 1}
              terms={{ ...terms, monthlyRentKrw: terms.settlementPricing?.rentKrw }}
              selectedRoom={selectedRoom}
            >
              {canViewDocument && document.isPending && (
                <ContractNotice>계약서를 불러오고 있어요.</ContractNotice>
              )}
              {canViewDocument && document.isError && (
                <div className="flex flex-wrap items-center gap-3">
                  <ContractNotice error>공통 계약서를 불러오지 못했어요.</ContractNotice>
                  <BtnCta size="xs" variant="stroke" onClick={() => void document.refetch()}>
                    다시 시도
                  </BtnCta>
                </div>
              )}
              {canViewDocument && document.data && !document.isError && (
                <ContractSignature
                  key={document.data.agreement.documentVersion}
                  document={document.data}
                  role={role}
                  canSubmit={contract.allowedActions.includes("SUBMIT_CONSENT")}
                  isPending={command.isPending}
                  error={actionError}
                  onSubmit={(documentVersion, consentItemIds) =>
                    void run({ kind: "sign", id: contractId, documentVersion, consentItemIds })
                  }
                />
              )}
            </ContractOverview>
            {(showStatus ||
              contract.latestReason?.reason ||
              contract.cancellationReason ||
              contract.responseDueAt) && (
              <div className="space-y-2 px-3 text-label-1 text-grayscale-700">
                {showStatus && <ContractStatus phase={contract.phase} />}
                {contract.latestReason?.reason && (
                  <p className="break-words">{contract.latestReason.reason}</p>
                )}
                {!contract.latestReason?.reason && contract.cancellationReason && (
                  <p>
                    {cancellationReasonText[contract.cancellationReason] ?? "계약이 취소됐어요."}
                  </p>
                )}
                {contract.responseDueAt && (
                  <p>응답 기한 {formatContractTime(contract.responseDueAt)}</p>
                )}
              </div>
            )}
            {role === "student" && contract.phase === "REQUESTED" && (
              <div className="px-3">
                <ContractNotice>계약서가 전송되어 집주인께서 검토중입니다</ContractNotice>
              </div>
            )}
            {actions}
          </>
        )}
        {canViewBilling && (
          <div className="flex justify-end px-3">
            <Link
              href={ROUTES.settlements.forContract(role, contract.id)}
              className="inline-flex min-h-11 items-center rounded-xl border border-primary-200 px-5 text-label-1 font-semibold text-primary-600 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-primary-500"
            >
              정산 관리
            </Link>
          </div>
        )}
      </div>

      {addressOpen && canViewAddress && (
        <Modal open title="상세 주소" onClose={() => setAddressOpen(false)}>
          {address.isFetching && <ContractNotice>상세 주소를 불러오고 있어요.</ContractNotice>}
          {address.isError && (
            <>
              <ContractNotice error>상세 주소를 확인할 수 없어요.</ContractNotice>
              <BtnCta size="xs" variant="stroke" onClick={() => void address.refetch()}>
                다시 시도
              </BtnCta>
            </>
          )}
          {address.isSuccess &&
            (addressLines.length > 0 ? (
              <address className="space-y-1 text-body-1 [overflow-wrap:anywhere] not-italic">
                {addressLines.map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
              </address>
            ) : (
              <ContractNotice>표시할 상세 주소가 없어요.</ContractNotice>
            ))}
        </Modal>
      )}
      {documentOpen && canViewDocument && (
        <Modal open title="계약서 전체 보기" onClose={() => setDocumentOpen(false)}>
          {document.isPending && <ContractNotice>계약서를 불러오고 있어요.</ContractNotice>}
          {document.isError && (
            <>
              <ContractNotice error>계약서를 불러오지 못했어요.</ContractNotice>
              <BtnCta size="xs" variant="stroke" onClick={() => void document.refetch()}>
                다시 시도
              </BtnCta>
            </>
          )}
          {document.data && !document.isError && (
            <ContractConditions
              terms={{
                ...document.data.terms,
                monthlyRentKrw: document.data.terms.settlementPricing?.rentKrw,
              }}
              selectedRoom={selectedRoom && roomUnit}
            />
          )}
        </Modal>
      )}
    </ContractLayout>
  );
}

function progressStep(contract: ContractDetail) {
  if (contract.phase === "CANCELLED" || contract.phase === "RETURNED") return undefined;
  if (contract.phase === "ACTIVE" || contract.phase === "ENDED") return 3;
  if (contract.phase === "PREPARING_MOVE_IN") return 2;
  return contract.agreement?.formedAt ? 1 : 0;
}

const cancellationReasonText: Readonly<Record<string, string>> = {
  RESPONSE_EXPIRED: "호스트 응답 기한이 지났어요.",
  MOVE_IN_INCOMPLETE: "입주 전까지 필요한 절차가 완료되지 않았어요.",
  HOST_REJECTED: "호스트가 계약 요청을 거절했어요.",
  STUDENT_WITHDRAWN: "게스트가 계약 요청을 철회했어요.",
  OVERLAP_ACCEPTED: "계약 기간이 겹치는 다른 요청이 수락됐어요.",
  PARTICIPANT_CANCELLED: "계약 당사자가 입주 전에 취소했어요.",
};
