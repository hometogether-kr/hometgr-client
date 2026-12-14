"use client";

import {
  draftFormSchemas,
  parseKrwAmount,
  parseStayMonths,
  restoreDraftForm,
  toDateInputValue,
  toKstIsoString,
} from "@/features/save-listing-draft";
import { ListingStep7Page, type ListingStep7Values } from "@/pages-layer/listing-step-7-contract";
import { useToast } from "@/shared/ui/toast";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

export default function Page() {
  const { draft, isSaving, saveAndGoNext, goPrev, onChange } = useListingDraftStep();
  const { values } = restoreDraftForm(draft, 8, draftFormSchemas[8]);
  const { showToast } = useToast();

  const handleNext = ({ moveInAvailableOn, ...values }: ListingStep7Values) => {
    // API가 시간대 suffix를 요구해 날짜를 한국 시간 기준 ISO로 바꿔 보냅니다.
    const moveInAvailableAt = toKstIsoString(moveInAvailableOn);

    if (!moveInAvailableAt) {
      showToast("입주 가능일을 다시 선택해주세요.", { variant: "error" });
      return;
    }

    return saveAndGoNext({ ...values, moveInAvailableAt });
  };

  return (
    <ListingStep7Page
      initialValues={{
        monthlyRent: values.monthlyRentKrw,
        deposit: values.depositKrw ?? "",
        depositMode:
          values.depositKrw === null ? null : values.depositKrw === "0" ? "none" : "custom",
        maintenanceFee: values.maintenanceFeeKrw ?? "",
        maintenanceMode:
          values.maintenanceFeeKrw === null
            ? null
            : values.maintenanceFeeKrw === "0"
              ? "none"
              : "custom",
        moveInAvailableOn: toDateInputValue(values.moveInAvailableAt),
        minStay: values.minStayMonths,
      }}
      onChange={(form) =>
        onChange({
          monthlyRentKrw: form.monthlyRent,
          depositKrw: form.depositMode === null ? null : form.deposit,
          maintenanceFeeKrw: form.maintenanceMode === null ? null : form.maintenanceFee,
          moveInAvailableAt: form.moveInAvailableOn,
          minStayMonths: form.minStay,
        })
      }
      isSaving={isSaving}
      parseAmount={parseKrwAmount}
      parsePeriod={parseStayMonths}
      onPrev={goPrev}
      onNext={(values) => void handleNext(values)}
    />
  );
}
