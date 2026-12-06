"use client";

import { useQuery } from "@tanstack/react-query";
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
import {
  type ContractCommand,
  type ContractProposal,
  useContractCommand,
} from "@/features/manage-contract";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Icon } from "@/shared/ui/icons";
import { Modal } from "@/shared/ui/modal";
import { useToast } from "@/shared/ui/toast";

import { ContractAccess } from "./contract-access";
import { ContractActions } from "./contract-actions";
import { ContractConditions, ContractSignature } from "./contract-document";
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
}

export function ContractDetailPage({ role, contractId }: ContractDetailPageProps) {
  const detailHref = role === "host" ? ROUTES.contracts.hostDetail : ROUTES.contracts.studentDetail;
  return (
    <ContractAccess role={role} returnTo={detailHref(contractId)}>
      {(user) => (
        <ContractDetailContent
          key={`${user.id}:${contractId}`}
          role={role}
          contractId={contractId}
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
}: ContractDetailContentProps) {
  const { showToast } = useToast();
  const command = useContractCommand(userId, role);
  const [editProposal, setEditProposal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [documentOpen, setDocumentOpen] = useState(false);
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
  const canViewDocument = contract?.allowedActions.includes("VIEW_DOCUMENT") ?? false;
  const canResubmit = contract?.allowedActions.includes("RESUBMIT") ?? false;
  const canViewBilling = contract?.allowedActions.includes("VIEW_BILLING") ?? false;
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
  const application = useContractApplication(
    contract?.listingId ?? "",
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
        {application.data && (
          <ContractProposalForm
            defaults={application.data.defaults}
            name={contract.listingName}
            terms={contract.terms}
            isPending={command.isPending}
            error={actionError}
            onSubmit={resubmit}
            onCancel={() => setEditProposal(false)}
          />
        )}
      </ContractLayout>
    );
  }

  const title = isPaymentPending
    ? "최초 결제 대기중입니다"
    : role === "student" && contract.phase === "AGREEMENT_IN_PROGRESS"
      ? "계약 조건을 다시 확인해주세요"
      : "계약서를 확인해주세요";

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
            isLoading={billing.isLoading}
            isError={billing.isError}
            onRetry={() => void billing.refetch()}
            onShowDocument={() => setDocumentOpen(true)}
          />
        ) : (
          <>
            <article className={`${contractCardClass} space-y-7`}>
              <section>
                <h2 className="mb-4 text-heading-2 font-semibold">계약 매물</h2>
                <ContractRoom
                  listingId={contract.listingId}
                  name={contract.listingName}
                  userId={userId}
                />
              </section>
              <ContractParties
                role={role}
                viewerName={viewerName}
                counterpartyName={contract.counterpartyName}
              />
              <div className="flex flex-wrap items-center gap-3 border-t border-dashed border-grayscale-300 pt-6">
                <ContractStatus phase={contract.phase} />
                {contract.responseDueAt && (
                  <span className="text-label-1 text-grayscale-700">
                    응답 기한 {formatContractTime(contract.responseDueAt)}
                  </span>
                )}
                {contract.latestReason?.reason && (
                  <p className="w-full text-body-2 break-words">{contract.latestReason.reason}</p>
                )}
                {!contract.latestReason?.reason && contract.cancellationReason && (
                  <p className="text-body-2 text-grayscale-700">
                    {cancellationReasonText[contract.cancellationReason] ?? "계약이 취소됐어요."}
                  </p>
                )}
              </div>
              <ContractConditions terms={document.data?.terms ?? contract.terms} />
            </article>
            {canViewDocument && document.isPending && (
              <ContractNotice>계약서를 불러오고 있어요.</ContractNotice>
            )}
            {canViewDocument && document.isError && (
              <div className={`${contractCardClass} flex items-center gap-3`}>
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
          </>
        )}

        {role === "student" && contract.allowedActions.includes("VIEW_ADDRESS") && (
          <ContractAddress userId={userId} contractId={contractId} />
        )}
        <ContractActions
          contract={contract}
          isPending={command.isPending}
          onChange={run}
          onResubmit={() => {
            setActionError(null);
            setEditProposal(true);
          }}
        />
      </div>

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
          {document.data && !document.isError && <ContractConditions terms={document.data.terms} />}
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

function ContractParties({
  role,
  viewerName,
  counterpartyName,
}: {
  role: ContractRole;
  viewerName: string;
  counterpartyName: string;
}) {
  return (
    <section>
      <h2 className="mb-4 text-heading-2 font-semibold">계약인</h2>
      <dl className="grid gap-4 sm:grid-cols-2">
        {(
          [
            ["임대인", role === "host" ? viewerName : counterpartyName],
            ["임차인", role === "student" ? viewerName : counterpartyName],
          ] as const
        ).map(([label, name]) => (
          <div key={label} className="flex min-w-0 items-center gap-4">
            <span className="grid size-[60px] shrink-0 place-items-center rounded-full bg-grayscale-100 text-grayscale-600 md:size-[72px]">
              <Icon name="person" size={28} />
            </span>
            <div className="min-w-0">
              <dt className="text-label-1 font-semibold text-primary-600">{label}</dt>
              <dd className="text-heading-2 font-semibold break-words">{name}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ContractAddress({ userId, contractId }: { userId: string; contractId: string }) {
  const [show, setShow] = useState(false);
  const address = useQuery({
    queryKey: contractQueryKeys.address(userId, contractId),
    queryFn: ({ signal }) => fetchContractAddress(contractId, signal),
    enabled: show,
    gcTime: 0,
    refetchOnMount: "always",
  });
  const location = address.data;
  const addressLines = location
    ? [
        location.addressRoad ?? location.addressJibun,
        location.addressDetail,
        [location.buildingDong, location.unitNumber].filter(Boolean).join(" "),
      ].filter(Boolean)
    : [];

  return (
    <section className={contractCardClass}>
      <h2 className="mb-3 text-heading-2 font-semibold">상세 주소</h2>
      {address.isError && show && (
        <ContractNotice error>상세 주소를 확인할 수 없어요.</ContractNotice>
      )}
      {show &&
        !address.isError &&
        address.isSuccess &&
        (addressLines.length > 0 ? (
          <address className="mb-2 text-body-2 [overflow-wrap:anywhere] not-italic">
            {addressLines.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </address>
        ) : (
          <ContractNotice>표시할 상세 주소가 없어요.</ContractNotice>
        ))}
      <BtnCta
        size="xs"
        variant="stroke"
        loading={show && address.isFetching}
        onClick={() => {
          if (show && address.isError) void address.refetch();
          else setShow((previous) => !previous);
        }}
      >
        {show && address.isError ? "다시 시도" : show ? "상세 주소 닫기" : "상세 주소 보기"}
      </BtnCta>
    </section>
  );
}
