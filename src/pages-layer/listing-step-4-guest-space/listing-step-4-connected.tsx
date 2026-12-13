"use client";

import {
  DraftFormNotice,
  privateSpaceFormSchema,
  restoreDraftForm,
} from "@/features/save-listing-draft";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

import { ListingStep4Page } from "./listing-step-4-page";

export function ListingStep4Connected() {
  const session = useListingDraftStep();
  const { values, warnings } = restoreDraftForm(session.draft, 5, privateSpaceFormSchema);
  return (
    <ListingStep4Page
      key={session.draft.draftId}
      initialValues={values}
      onChange={session.onChange}
      isSaving={session.isSaving}
      onPrev={() => void session.goPrev()}
      onNext={({ rentalSpaceTypeOther, ...input }) =>
        void session.saveAndGoNext({
          ...input,
          ...(input.rentalSpaceType === "other" ? { rentalSpaceTypeOther } : {}),
        })
      }
      notice={<DraftFormNotice warnings={warnings} />}
    />
  );
}
