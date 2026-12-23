"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  isVisitStateError,
  reservationQueryKeys,
  useVisitRequestKey,
  visitCommandErrorMessage,
  type VisitReview,
} from "@/domains/reservation";
import { useToast } from "@/shared/ui/toast";

import { writeVisitReview } from "../api/write-visit-review.api";
import { type VisitReviewInput, visitReviewSchema } from "./visit-review.schema";

type FieldErrors = Partial<Record<keyof VisitReviewInput, string>>;
const emptyValues: VisitReviewInput = { hostRating: 0, roomMatchRating: 0, content: "" };

interface FormOptions {
  account: string;
  reservationId: string;
  visitId: string;
  onSaved: (review: VisitReview) => void;
  refresh: () => Promise<unknown>;
}

export function useVisitReviewForm({
  account,
  reservationId,
  visitId,
  onSaved,
  refresh,
}: FormOptions) {
  const client = useQueryClient();
  const { showToast } = useToast();
  const requestKey = useVisitRequestKey();
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState("");
  const mutation = useMutation({
    mutationFn: (input: VisitReviewInput) => {
      const body = { visitId, ...input };
      return writeVisitReview(reservationId, body, requestKey(body));
    },
    onSuccess: (review) => {
      client.setQueryData(reservationQueryKeys.review(account, reservationId, visitId), review);
      void client.invalidateQueries({
        queryKey: reservationQueryKeys.detail("student", account, reservationId),
      });
      void client.invalidateQueries({ queryKey: reservationQueryKeys.lists() });
    },
  });

  function setField<K extends keyof VisitReviewInput>(key: K, value: VisitReviewInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function submit() {
    if (mutation.isPending) return;
    setSubmitError("");
    const parsed = visitReviewSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof VisitReviewInput;
        fieldErrors[key] ??= issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    try {
      const review = await mutation.mutateAsync(parsed.data);
      onSaved(review);
      showToast("방문 후기를 등록했어요.", { variant: "success" });
    } catch (error) {
      setSubmitError(
        visitCommandErrorMessage(error, "방문 후기를 등록하지 못했어요. 다시 시도해 주세요."),
      );
      if (isVisitStateError(error)) await refresh();
    }
  }

  return { values, errors, setField, submit, submitError, isSubmitting: mutation.isPending };
}
