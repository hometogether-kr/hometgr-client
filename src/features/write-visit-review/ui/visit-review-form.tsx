"use client";

import Link from "next/link";

import type { VisitReview } from "@/domains/reservation";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { TextArea } from "@/shared/ui/text-area";

import { useVisitReviewForm } from "../model/use-visit-review-form";
import { REVIEW_MAX_LENGTH } from "../model/visit-review.schema";
import { StarRatingField } from "./star-rating-field";

export interface VisitReviewFormProps {
  account: string;
  reservationId: string;
  visitId: string;
  hostName: string;
  onSaved: (review: VisitReview) => void;
  refresh: () => Promise<unknown>;
}

function maskName(name: string): string {
  if (name.length <= 2) return name;
  return `${name[0]}${"*".repeat(name.length - 2)}${name[name.length - 1]}`;
}

export function VisitReviewForm({ hostName, ...options }: VisitReviewFormProps) {
  const { values, errors, setField, submit, submitError, isSubmitting } =
    useVisitReviewForm(options);

  return (
    <form
      className="flex flex-col gap-7 md:gap-12"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <fieldset
        disabled={isSubmitting}
        className="flex min-w-0 flex-col gap-9 rounded-[20px] border border-grayscale-300/70 p-5 md:gap-[68px] md:px-9 md:py-8"
      >
        <legend className="sr-only">방문 후기</legend>
        <StarRatingField
          name="host-rating"
          label={
            hostName
              ? `집주인 ${maskName(hostName)}님과의 소통은 어떠셨나요?`
              : "집주인과의 소통은 어떠셨나요?"
          }
          value={values.hostRating}
          onChange={(value) => setField("hostRating", value)}
          error={errors.hostRating}
        />
        <StarRatingField
          name="room-match-rating"
          label="매물은 설명과 일치했나요?"
          value={values.roomMatchRating}
          onChange={(value) => setField("roomMatchRating", value)}
          error={errors.roomMatchRating}
        />
        <TextArea
          label="상세 후기"
          size="l"
          placeholder="방문 경험을 10자 이상 남겨주세요."
          value={values.content}
          onChange={(event) => setField("content", event.target.value)}
          maxLength={REVIEW_MAX_LENGTH}
          error={errors.content}
        />
      </fieldset>
      {submitError && (
        <p role="alert" className="text-body-2 text-system-error">
          {submitError}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Link
          href={ROUTES.reservationDetail(options.reservationId)}
          className="rounded-xl border border-grayscale-300 px-6 py-3 font-semibold text-grayscale-700 hover:bg-grayscale-70"
        >
          취소
        </Link>
        <BtnCta type="submit" size="l" loading={isSubmitting}>
          후기 등록하기
        </BtnCta>
      </div>
    </form>
  );
}
