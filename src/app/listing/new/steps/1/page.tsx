"use client";

import { draftFormSchemas, restoreDraftForm } from "@/features/save-listing-draft";
import { ListingStep1Page } from "@/pages-layer/listing-step-1-registrant";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

export default function Page() {
  const { draft, isSaving, saveAndGoNext, goPrev, onChange } = useListingDraftStep();
  const { values } = restoreDraftForm(draft, 2, draftFormSchemas[2]);

  return (
    <ListingStep1Page
      initialRelationship={values.registrantRelationship}
      onChange={(registrantRelationship) => onChange({ registrantRelationship })}
      isSaving={isSaving}
      onPrev={goPrev}
      onNext={(registrantRelationship) => void saveAndGoNext({ registrantRelationship })}
    />
  );
}
