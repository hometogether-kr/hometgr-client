"use client";

import {
  DraftFormNotice,
  locationFormSchema,
  restoreDraftForm,
  toLocationInput,
} from "@/features/save-listing-draft";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

import { ListingStep2Page } from "./listing-step-2-page";

export function ListingStep2Connected() {
  const session = useListingDraftStep();
  const { values, warnings } = restoreDraftForm(session.draft, 3, locationFormSchema);
  return (
    <ListingStep2Page
      key={session.draft.draftId}
      initialValues={values}
      onChange={session.onChange}
      isSaving={session.isSaving}
      onPrev={() => void session.goPrev()}
      onNext={(input) => void session.saveAndGoNext(toLocationInput(input))}
      notice={<DraftFormNotice warnings={warnings} />}
    />
  );
}
