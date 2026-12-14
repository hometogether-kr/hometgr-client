"use client";

import { useSearchParams, useSelectedLayoutSegment } from "next/navigation";
import { createContext, type ReactNode, useContext } from "react";
import { z } from "zod";

import { type ApiStep, isScreenStep, type ListingDraft, toApiStep } from "@/domains/listing-draft";
import { useDraftFormSession } from "@/features/save-listing-draft";

import { ListingDraftState } from "./listing-draft-state";

type LoadedSession = ReturnType<typeof useDraftFormSession> & { draft: ListingDraft };
export const ListingDraftContext = createContext<LoadedSession | null>(null);

export function useListingDraftStep() {
  const session = useContext(ListingDraftContext);
  if (!session) throw new Error("등록 단계는 초안 화면 안에서 열어주세요.");
  return session;
}

function DraftPage({
  step,
  draftId,
  children,
}: {
  step: ApiStep;
  draftId: string;
  children: ReactNode;
}) {
  const session = useDraftFormSession(step, draftId);
  if (session.isLoading) return <ListingDraftState status="loading" />;
  if (!session.draft) return <ListingDraftState status="error" />;
  return (
    <ListingDraftContext.Provider value={{ ...session, draft: session.draft }}>
      {children}
    </ListingDraftContext.Provider>
  );
}

export function ListingDraftFlow({ children }: { children: ReactNode }) {
  const step = Number(useSelectedLayoutSegment());
  const id = z.uuid().safeParse(useSearchParams().get("draftId"));
  if (!isScreenStep(step) || !id.success) return <ListingDraftState status="error" />;
  return (
    <DraftPage key={id.data + "/" + step} step={toApiStep(step)} draftId={id.data}>
      {children}
    </DraftPage>
  );
}
