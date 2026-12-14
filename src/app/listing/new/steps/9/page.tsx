"use client";

import { draftFormSchemas, restoreDraftForm } from "@/features/save-listing-draft";
import {
  ListingStep9Page,
  type ListingStep9Values,
} from "@/pages-layer/listing-step-9-description";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

export default function Page() {
  const { draft, isSaving, saveAndGoNext, goPrev, onChange } = useListingDraftStep();
  const { values } = restoreDraftForm(draft, 10, draftFormSchemas[10]);

  // 모두 선택 입력이라, 비어 있으면 키를 빼서 "입력 안 함"으로 저장합니다.
  const handleNext = (values: ListingStep9Values) =>
    saveAndGoNext({
      ...(values.roomDescription ? { roomDescription: values.roomDescription } : {}),
      ...(values.currentResidentsDescription
        ? { currentResidentsDescription: values.currentResidentsDescription }
        : {}),
      ...(values.precautions ? { precautions: values.precautions } : {}),
    });

  return (
    <ListingStep9Page
      initialValues={values}
      onChange={onChange}
      isSaving={isSaving}
      onPrev={goPrev}
      onNext={(values) => void handleNext(values)}
    />
  );
}
