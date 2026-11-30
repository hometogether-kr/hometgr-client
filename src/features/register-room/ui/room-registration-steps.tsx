import { formatKoreanPhoneInput } from "@/shared/lib/korean-phone";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Radio } from "@/shared/ui/radio";
import { SelectTile } from "@/shared/ui/select-tile";

import {
  guestOptions,
  type RegistrationErrors,
  type RoomRegistrationValues,
} from "../model/room-intake.types";
import type { useRoomRegistration } from "../model/use-room-registration";
import { RegistrationField, RoomCountField } from "./room-registration-fields";

import styles from "./room-registration.module.css";

type RegistrationModel = ReturnType<typeof useRoomRegistration>;
interface RegistrationStepProps {
  model: RegistrationModel;
}

interface ChoiceGroupProps {
  label: string;
  value: string | null;
  choices: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string) => void;
  error?: string;
}

function ChoiceGroup({ label, value, choices, onChange, error }: ChoiceGroupProps) {
  return (
    <fieldset className={styles.choiceGroup}>
      <legend className={styles.label}>{label}</legend>
      <div className={styles.choices}>
        {choices.map((choice) => (
          <SelectTile
            key={choice.value}
            selected={value === choice.value}
            onClick={() => onChange(choice.value)}
            className={styles.tile}
          >
            {choice.label}
          </SelectTile>
        ))}
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

const facilityChoices = [
  { value: "available", label: "사용 가능" },
  { value: "negotiable", label: "협의 필요" },
  { value: "unavailable", label: "사용 불가" },
];

function PricingFields({ model }: RegistrationStepProps) {
  const { values, errors, updateValue, decideAfterConsultation } = model;
  return (
    <div className={styles.pricing}>
      <p className={styles.rentGuide}>평균 월세 40~50만 원</p>
      <RegistrationField
        id="monthlyRent"
        label="월세 · 만 원"
        inputMode="decimal"
        maxLength={14}
        value={values.monthlyRent}
        onChange={(event) => updateValue("monthlyRent", event.target.value)}
        error={errors.monthlyRent}
      />
      <div className={styles.twoColumns}>
        <RegistrationField
          id="deposit"
          label="보증금 · 만 원"
          inputMode="decimal"
          maxLength={14}
          value={values.noDeposit ? "" : values.deposit}
          disabled={values.noDeposit}
          onChange={(event) => updateValue("deposit", event.target.value)}
          error={errors.deposit}
        />
        <RegistrationField
          id="maintenanceFee"
          label="관리비 · 만 원"
          inputMode="decimal"
          maxLength={14}
          value={values.noMaintenanceFee ? "" : values.maintenanceFee}
          disabled={values.noMaintenanceFee}
          onChange={(event) => updateValue("maintenanceFee", event.target.value)}
          error={errors.maintenanceFee}
        />
      </div>
      <div className={styles.twoColumns}>
        <SelectTile
          className={styles.tile}
          selected={values.noDeposit}
          onClick={() => updateValue("noDeposit", !values.noDeposit)}
        >
          보증금 없음
        </SelectTile>
        <SelectTile
          className={styles.tile}
          selected={values.noMaintenanceFee}
          onClick={() => updateValue("noMaintenanceFee", !values.noMaintenanceFee)}
        >
          관리비 없음
        </SelectTile>
      </div>
      <BtnCta variant="stroke" className={styles.secondary} onClick={decideAfterConsultation}>
        상담 후 결정할게요
      </BtnCta>
    </div>
  );
}

export function RoomRegistrationStep({ model }: RegistrationStepProps) {
  const { step, values, errors, updateValue, toggleOption } = model;
  if (step === 0)
    return (
      <fieldset aria-label="등록자" className={styles.registrants}>
        {(
          [
            { value: "owner", label: "집주인 본인" },
            { value: "familyProxy", label: "가족·대리인" },
          ] as const
        ).map((choice) => (
          <div className={styles.registrantCard} key={choice.value}>
            <Radio
              id={`registrant-${choice.value}`}
              name="registrantRelationship"
              value={choice.value}
              size="32"
              checked={values.registrantRelationship === choice.value}
              onChange={() => updateValue("registrantRelationship", choice.value)}
            />
            <label htmlFor={`registrant-${choice.value}`}>{choice.label}</label>
          </div>
        ))}
      </fieldset>
    );
  if (step === 1)
    return (
      <div className={styles.stack}>
        <RegistrationField
          id="areaName"
          label="구 또는 동 이름"
          autoComplete="address-level3"
          maxLength={160}
          placeholder="노원구 공릉동"
          value={values.areaName}
          onChange={(event) => updateValue("areaName", event.target.value)}
          error={errors.areaName}
        />
        <RegistrationField
          id="apartmentName"
          label="아파트 이름 (필수)"
          autoComplete="off"
          maxLength={160}
          placeholder="공릉 ○○아파트"
          value={values.apartmentName}
          onChange={(event) => updateValue("apartmentName", event.target.value)}
          error={errors.apartmentName}
        />
      </div>
    );
  if (step === 2)
    return (
      <div className={styles.counters}>
        <RoomCountField
          label="집 전체 방 개수"
          value={values.totalRoomCount}
          unit="개"
          min={1}
          max={100}
          onChange={(value) => updateValue("totalRoomCount", value)}
        />
        <RoomCountField
          label="현재 거주 인원"
          value={values.residentCount}
          unit="명"
          min={0}
          max={100}
          onChange={(value) => updateValue("residentCount", value)}
        />
      </div>
    );
  if (step === 3)
    return (
      <div className={styles.counters}>
        <RoomCountField
          label="제공할 방 개수"
          value={values.offeredRoomCount}
          unit="개"
          min={1}
          max={values.totalRoomCount}
          onChange={(value) => updateValue("offeredRoomCount", value)}
          error={errors.offeredRoomCount}
        />
        <fieldset className={styles.optionGroup}>
          <legend className={styles.label}>방에 있는 것</legend>
          <div className={styles.options}>
            {guestOptions.map((option) => (
              <SelectTile
                key={option.value}
                className={styles.tile}
                selected={values.options.includes(option.value)}
                onClick={() => toggleOption(option.value)}
              >
                {option.label}
              </SelectTile>
            ))}
          </div>
          {errors.options && (
            <p className={styles.error} role="alert">
              {errors.options}
            </p>
          )}
        </fieldset>
      </div>
    );
  if (step === 4)
    return (
      <div className={styles.facilities}>
        <ChoiceGroup
          label="주방"
          value={values.kitchenUsage}
          choices={facilityChoices}
          onChange={(value) => {
            if (value === "available" || value === "negotiable" || value === "unavailable")
              updateValue("kitchenUsage", value);
          }}
          error={errors.kitchenUsage}
        />
        <ChoiceGroup
          label="세탁기"
          value={values.washingMachineUsage}
          choices={facilityChoices}
          onChange={(value) => {
            if (value === "available" || value === "negotiable" || value === "unavailable")
              updateValue("washingMachineUsage", value);
          }}
          error={errors.washingMachineUsage}
        />
        <ChoiceGroup
          label="화장실"
          value={values.bathroomUsage}
          choices={[
            { value: "private", label: "게스트 전용" },
            { value: "shared", label: "함께 사용" },
          ]}
          onChange={(value) => {
            if (value === "private" || value === "shared") updateValue("bathroomUsage", value);
          }}
          error={errors.bathroomUsage}
        />
      </div>
    );
  if (step === 5) return <PricingFields model={model} />;
  return <ContactFields values={values} errors={errors} updateValue={updateValue} />;
}

interface ContactFieldsProps {
  values: RoomRegistrationValues;
  errors: RegistrationErrors;
  updateValue: RegistrationModel["updateValue"];
}

function ContactFields({ values, errors, updateValue }: ContactFieldsProps) {
  return (
    <div className={styles.stack}>
      <RegistrationField
        id="contactName"
        label="이름"
        autoComplete="name"
        maxLength={100}
        placeholder="김홈투"
        value={values.contactName}
        onChange={(event) => updateValue("contactName", event.target.value)}
        error={errors.contactName}
      />
      <RegistrationField
        id="contactPhone"
        label="연락처"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={16}
        placeholder="010-1234-5678"
        value={values.contactPhone}
        onChange={(event) =>
          updateValue("contactPhone", formatKoreanPhoneInput(event.target.value))
        }
        error={errors.contactPhone}
      />
    </div>
  );
}
