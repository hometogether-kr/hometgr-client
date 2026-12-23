"use client";

import {
  DraftFormNotice,
  householdFormSchema,
  restoreDraftForm,
} from "@/features/save-listing-draft";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

import { ListingStep3Page } from "./listing-step-3-page";

export function ListingStep3Connected() {
  const session = useListingDraftStep();
  const { values, warnings } = restoreDraftForm(session.draft, 4, householdFormSchema);
  return (
    <ListingStep3Page
      key={session.draft.draftId}
      initialValues={values}
      onChange={session.onChange}
      isSaving={session.isSaving}
      onPrev={() => void session.goPrev()}
      onNext={({ parkingType, parkingDescription, ...input }) =>
        void session.saveAndGoNext({
          ...input,
          ...(input.parkingAvailable && parkingType ? { parkingType } : {}),
          ...(input.parkingAvailable && parkingDescription ? { parkingDescription } : {}),
        })
      }
      notice={<DraftFormNotice warnings={warnings} />}
    />
  );
}
