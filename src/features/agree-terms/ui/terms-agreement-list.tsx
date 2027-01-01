"use client";

import { useState } from "react";

import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnUnderline } from "@/shared/ui/btn-underline";
import { Checkbox } from "@/shared/ui/checkbox";
import { Divider } from "@/shared/ui/divider";

import type { TermId } from "../model/terms";
import { TERMS } from "../model/terms";
import { hasTermsDocument } from "../model/terms-document";
import type { TermsAgreement } from "../model/use-terms-agreement";
import { TermsDocumentModal } from "./terms-document-modal";

const currentDocumentUrls: Partial<Record<TermId, string>> = {
  service: ROUTES.terms,
  privacy: ROUTES.privacyPolicy,
};

export interface TermsAgreementListProps {
  agreement: TermsAgreement;
  className?: string;
}

/**
 * 약관 동의 목록 (Figma: 643:19267 데스크톱 · 749:17279 모바일)
 *
 * 선택 상태를 유지하도록 현행 약관과 처리방침은 새 창에서, 그 외 스캔 문서는 모달에서 엽니다.
 */
export function TermsAgreementList({ agreement, className }: TermsAgreementListProps) {
  const { isAgreed, toggle, allAgreed, partiallyAgreed, toggleAll } = agreement;
  const [openedTermId, setOpenedTermId] = useState<TermId | null>(null);

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-5 rounded-xl border border-grayscale-200 bg-white p-4 md:gap-5 md:rounded-none md:border-0 md:p-0",
        className,
      )}
    >
      <label className="flex cursor-pointer items-center gap-3">
        <Checkbox
          size="32"
          checked={allAgreed}
          indeterminate={partiallyAgreed}
          onChange={toggleAll}
        />
        <span className="text-body-2 font-medium text-grayscale-900">전체 동의하기</span>
      </label>

      <div className="flex w-full flex-col gap-4">
        {TERMS.map((term) => {
          const documentUrl = currentDocumentUrls[term.id];

          return (
            <div key={term.id} className="flex w-full flex-col gap-4">
              <Divider />
              <div className="flex w-full items-center justify-between gap-3">
                <label className="flex min-w-0 cursor-pointer items-center gap-3">
                  <Checkbox
                    size="24"
                    checked={isAgreed(term.id)}
                    onChange={() => toggle(term.id)}
                  />
                  <span className="flex min-w-0 items-center gap-3 text-label-1 font-medium">
                    <span className={term.required ? "text-primary-500" : "text-grayscale-700"}>
                      {term.required ? "[필수]" : "[선택]"}
                    </span>
                    <span className="truncate text-grayscale-900">{term.label}</span>
                  </span>
                </label>
                {documentUrl ? (
                  <a
                    href={documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${term.label} 보기 (새 창)`}
                    className="shrink-0 border-b border-grayscale-700 text-caption-1 font-medium whitespace-nowrap text-grayscale-700 hover:opacity-70"
                  >
                    약관 보기
                  </a>
                ) : (
                  hasTermsDocument(term.id) && (
                    <BtnUnderline size="12" onClick={() => setOpenedTermId(term.id)}>
                      약관 보기
                    </BtnUnderline>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>

      {openedTermId && (
        <TermsDocumentModal termId={openedTermId} onClose={() => setOpenedTermId(null)} />
      )}
    </div>
  );
}
