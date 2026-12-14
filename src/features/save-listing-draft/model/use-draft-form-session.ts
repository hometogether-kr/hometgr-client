"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type MouseEvent, useEffect, useRef, useState } from "react";

import {
  type ApiStep,
  type ListingDraft,
  listingDraftQueryKeys,
  toScreenStep,
  useListingDraft,
} from "@/domains/listing-draft";
import { ApiError } from "@/shared/api";
import { ROUTES } from "@/shared/config";

import { saveDraftSnapshot } from "../api/draft-autosave.api";
import { saveListingDraftStep } from "../api/draft-command.api";
import { type SaveStepCommand, STEP_DATA_SCHEMA } from "./step-command.schema";
import { useSubmitDraft } from "./use-submit-draft";

export function useDraftFormSession(step: ApiStep, draftId: string | null) {
  const { draft, isLoading, error: loadError } = useListingDraft(draftId);
  const queryClient = useQueryClient();
  const { submitDraft } = useSubmitDraft(draftId ?? "");
  const router = useRouter();
  const pending = useRef<unknown>(undefined);
  const editVersion = useRef<number | null>(null);
  const locked = useRef(false);
  const conflict = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState("페이지 이동 시 저장");
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const warnUnsaved = (event: BeforeUnloadEvent) => {
      if (pending.current !== undefined || locked.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warnUnsaved);
    return () => window.removeEventListener("beforeunload", warnUnsaved);
  }, []);

  function onChange(values: unknown) {
    if (locked.current) return;
    if (pending.current === undefined) editVersion.current = draft?.version ?? null;
    pending.current = values;
    setStatus("저장 전 변경 사항");
  }

  async function navigate(
    href: string,
    save: (current: ListingDraft) => Promise<ListingDraft> | ListingDraft,
    submit = false,
  ) {
    if (locked.current || conflict.current || !draft) return;
    locked.current = true;
    setIsSaving(true);
    setSaveError(null);
    try {
      if (draft.expiresAt.getTime() <= Date.now())
        throw new Error("생성 후 24시간이 지나 만료된 초안입니다. 새 등록을 시작해주세요.");
      if (step !== 9 && editVersion.current !== null && draft.version !== editVersion.current)
        throw new ApiError("초안 버전이 변경되었습니다.", { status: 409, kind: "conflict" });
      const saved = await save(draft);
      if (saved !== draft) {
        queryClient.setQueryData(listingDraftQueryKeys.detail(saved.draftId), saved);
        void queryClient.invalidateQueries({ queryKey: listingDraftQueryKeys.lists() });
      }
      pending.current = undefined;
      editVersion.current = null;
      setStatus("저장 완료");
      if (submit) await submitDraft(saved.version);
      router.push(href);
    } catch (error) {
      conflict.current = error instanceof ApiError && error.kind === "conflict";
      setSaveError(
        conflict.current
          ? "초안이 변경되었거나 만료되었습니다. 입력을 확인한 뒤 새로고침해 주세요."
          : error instanceof Error
            ? error.message
            : "저장하지 못했습니다. 다시 시도해 주세요.",
      );
      setStatus("이동하지 않았습니다");
      locked.current = false;
      setIsSaving(false);
    }
  }

  function leavePage(href: string) {
    return navigate(href, (current) => {
      if (pending.current === undefined) return current;
      return saveDraftSnapshot(current, step, pending.current);
    });
  }

  function saveAndGoNext(input: unknown) {
    const parsed = STEP_DATA_SCHEMA[step].safeParse(input);
    if (!parsed.success) {
      setSaveError(parsed.error.issues.map((issue) => issue.message).join(" "));
      return;
    }
    const final = step === 11;
    const href = final
      ? ROUTES.listing.complete
      : ROUTES.listing.step(toScreenStep(step) + 1, draftId ?? undefined);
    return navigate(
      href,
      (current) => {
        // The discriminant and data were validated together by the step's schema above.
        const command = {
          step,
          expectedVersion: current.version,
          data: parsed.data,
        } as SaveStepCommand;
        return saveListingDraftStep(current.draftId, command);
      },
      final,
    );
  }

  function followLink(event: MouseEvent<HTMLElement>) {
    if (pending.current === undefined && !locked.current) return;
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute("download"))
      return;
    const target = new URL(anchor.href);
    if (
      target.origin !== window.location.origin ||
      (target.pathname === window.location.pathname && target.search === window.location.search)
    )
      return;
    event.preventDefault();
    void leavePage(target.pathname + target.search + target.hash);
  }

  const goPrev = () =>
    void leavePage(
      step === 2
        ? ROUTES.listing.checklist
        : ROUTES.listing.step(toScreenStep(step) - 1, draftId ?? undefined),
    );
  const saveAndExit = () => void leavePage(ROUTES.listing.start);
  return {
    draft,
    isLoading,
    loadError,
    isSaving,
    status,
    saveError,
    onChange,
    saveAndGoNext,
    goPrev,
    saveAndExit,
    followLink,
  };
}
