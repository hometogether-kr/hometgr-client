"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useContractApplication } from "@/domains/contract";
import { type ContractProposal, useContractCommand } from "@/features/manage-contract";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";

import { ContractAccess } from "./contract-access";
import { contractCardClass, ContractLayout, ContractNotice, ContractRoom } from "./contract-layout";
import { ContractProposalForm } from "./contract-proposal-form";

export function ContractApplicationPage({ listingId }: { listingId: string }) {
  return (
    <ContractAccess role="student" returnTo={ROUTES.contracts.application(listingId)}>
      {(user) => (
        <ApplicationContent
          key={user.id}
          listingId={listingId}
          userId={user.id}
          tenantName={user.name ?? "본인"}
        />
      )}
    </ContractAccess>
  );
}

function ApplicationContent({
  listingId,
  userId,
  tenantName,
}: {
  listingId: string;
  userId: string;
  tenantName: string;
}) {
  const router = useRouter();
  const application = useContractApplication(listingId, userId);
  const { submit, isPending } = useContractCommand(userId, "student");
  const [error, setError] = useState<string | null>(null);
  const listingHref = ROUTES.roomDetail(listingId);

  async function submitProposal(proposal: ContractProposal) {
    setError(null);
    if (application.data?.defaults.listingTermsVersion !== proposal.listingTermsVersion) {
      setError("매물 조건이 바뀌었어요. 신청서를 다시 확인해 주세요.");
      return;
    }
    try {
      const result = await submit({ kind: "request", listingId, proposal });
      if (result) router.replace(ROUTES.contracts.studentDetail(result.id));
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "계약 요청을 보내지 못했어요.");
    }
  }

  const data = application.data;
  if (data?.canRequest) {
    return (
      <ContractProposalForm
        defaults={data.defaults}
        listingId={data.listingId}
        listingName={data.listingName}
        userId={userId}
        tenantName={tenantName}
        listHref={ROUTES.contracts.studentList}
        isPending={isPending}
        error={error}
        onSubmit={submitProposal}
        onCancel={() => router.push(listingHref)}
      />
    );
  }

  return (
    <ContractLayout
      title="계약 요청사항을 확인해주세요"
      listHref={ROUTES.contracts.studentList}
      back={{ href: listingHref, text: "매물 상세로 돌아가기" }}
    >
      {application.isPending && (
        <div className={contractCardClass}>
          <ContractNotice>신청서를 불러오고 있어요.</ContractNotice>
        </div>
      )}

      {application.isError && !data && (
        <div className={`${contractCardClass} flex flex-wrap items-center gap-3`}>
          <ContractNotice error>
            {application.error instanceof ApiError && application.error.status === 404
              ? "현재 이 매물에는 계약을 요청할 수 없어요."
              : "계약 신청서를 불러오지 못했어요."}
          </ContractNotice>
          <BtnCta
            variant="stroke"
            size="xs"
            loading={application.isFetching}
            onClick={() => void application.refetch()}
          >
            다시 시도
          </BtnCta>
        </div>
      )}

      {data && (
        <>
          <div className={`${contractCardClass} mb-5`}>
            <ContractRoom listingId={data.listingId} name={data.listingName} userId={userId} />
          </div>
          <div className={contractCardClass}>
            <ContractNotice>이 매물에 진행 중인 계약이 있어요.</ContractNotice>
            {data.existingContractSource === "MANAGEMENT" && data.existingContractId && (
              <Link
                href={ROUTES.contracts.studentDetail(data.existingContractId)}
                className="mt-3 inline-block text-primary-600 underline"
              >
                진행 중인 계약 보기
              </Link>
            )}
          </div>
        </>
      )}
    </ContractLayout>
  );
}
