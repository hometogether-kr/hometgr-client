"use client";

import { useMutation } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useState } from "react";

import { requestConsultation } from "../api/request-consultation.api";
import type { ConsultationDraft } from "./host-consultation.schema";

function useConsultationState() {
  const [draft, setDraft] = useState<ConsultationDraft>({
    regionName: "",
    phone: "",
    consent: false,
  });
  const submission = useMutation({ mutationFn: requestConsultation, retry: false, gcTime: 0 });
  return { draft, setDraft, submission };
}

const ConsultationContext = createContext<ReturnType<typeof useConsultationState> | null>(null);

// Keep answers only in this tab's shared layout while moving between steps.
export function ConsultationProvider({ children }: { children: ReactNode }) {
  const state = useConsultationState();
  return <ConsultationContext.Provider value={state}>{children}</ConsultationContext.Provider>;
}
export function useConsultation() {
  const state = useContext(ConsultationContext);
  if (!state) throw new Error("ConsultationProvider is required");
  return state;
}
