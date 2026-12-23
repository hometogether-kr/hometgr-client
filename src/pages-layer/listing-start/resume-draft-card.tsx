"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { type ListingDraftSummary } from "@/domains/listing-draft";
import { ROUTES } from "@/shared/config";

import { StartButtonCard } from "./start-card";

function toProgressDescription(draft: ListingDraftSummary): string {
  const savedSteps = draft.completedSteps.length;
  const expiryNotice = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(draft.expiresAt);

  return `${savedSteps}단계 완료 · ${expiryNotice} 만료 (생성 후 24시간)`;
}

export interface ResumeDraftCardProps {
  illustration: ReactNode;
  draft: ListingDraftSummary;
}

/**
 * 임시저장 이어쓰기
 *
 * 마지막으로 저장한 초안의 다음 단계로 바로 이동합니다. 각 단계 화면이 초안 ID로
 * 저장된 값을 불러오므로, 이동만 시키면 이어쓰기가 완성됩니다.
 */
export function ResumeDraftCard({ illustration, draft }: ResumeDraftCardProps) {
  const router = useRouter();
  const handleResume = () => {
    // 모든 단계를 채운 초안은 마지막 단계에서 확인 후 제출하도록 보냅니다.
    const targetStep = draft.nextStep ?? 10;
    router.push(ROUTES.listing.step(targetStep, draft.draftId));
  };

  return (
    <StartButtonCard
      title="임시저장 이어쓰기"
      description={toProgressDescription(draft)}
      actionLabel="이어서 작성하기"
      illustration={illustration}
      onClick={handleResume}
    />
  );
}
