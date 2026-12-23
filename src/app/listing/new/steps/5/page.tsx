"use client";

import { draftFormSchemas, restoreDraftForm } from "@/features/save-listing-draft";
import {
  ListingStep5Page,
  type ListingStep5Values,
} from "@/pages-layer/listing-step-5-shared-space";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

export default function Page() {
  const { draft, isSaving, saveAndGoNext, goPrev, onChange } = useListingDraftStep();
  const { values } = restoreDraftForm(draft, 6, draftFormSchemas[6]);

  const handleNext = ({ bathroomDescription, ...values }: ListingStep5Values) =>
    saveAndGoNext({
      ...values,
      ...(bathroomDescription ? { bathroomDescription } : {}),
    });

  return (
    <ListingStep5Page
      initialValues={values}
      onChange={onChange}
      isSaving={isSaving}
      onPrev={goPrev}
      onNext={(values) => void handleNext(values)}
    />
  );
}
