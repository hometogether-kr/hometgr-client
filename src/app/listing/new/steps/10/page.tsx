"use client";

import { useSession, useUserProfile } from "@/domains/user";
import {
  draftFormSchemas,
  formatKoreanPhone,
  restoreDraftForm,
} from "@/features/save-listing-draft";
import { ListingStep10Page } from "@/pages-layer/listing-step-10-confirm";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

export default function Page() {
  const { draft, isSaving, onChange, goPrev, saveAndGoNext } = useListingDraftStep();
  const { account } = useSession({ mode: "always" });
  const profile = useUserProfile(account);
  const { values } = restoreDraftForm(draft, 11, draftFormSchemas[11]);
  return (
    <ListingStep10Page
      initialValues={{
        ...values,
        contactName: values.contactName || profile.data?.user.name || account?.name || "",
        contactPhone: values.contactPhone || profile.data?.user.phone || "",
      }}
      onChange={onChange}
      onPrev={goPrev}
      isSubmitting={isSaving}
      validatePhone={(phone) => formatKoreanPhone(phone) !== null}
      onSubmit={(values) =>
        void saveAndGoNext({ ...values, contactPhone: formatKoreanPhone(values.contactPhone) })
      }
    />
  );
}
