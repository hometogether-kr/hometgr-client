"use client";

import { draftFormSchemas, restoreDraftForm } from "@/features/save-listing-draft";
import {
  ListingStep6Page,
  type ListingStep6Values,
} from "@/pages-layer/listing-step-6-house-rules";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

export default function Page() {
  const { draft, isSaving, saveAndGoNext, goPrev, onChange } = useListingDraftStep();
  const { values } = restoreDraftForm(draft, 7, draftFormSchemas[7]);

  const handleNext = ({ additionalGuidance, ...values }: ListingStep6Values) =>
    saveAndGoNext({
      ...values,
      ...(additionalGuidance ? { additionalGuidance } : {}),
    });

  return (
    <ListingStep6Page
      initialValues={values}
      onChange={onChange}
      isSaving={isSaving}
      onPrev={goPrev}
      onNext={(values) => void handleNext(values)}
    />
  );
}
