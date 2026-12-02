import type { InputHTMLAttributes } from "react";

import { BtnCta } from "@/shared/ui/btn-cta";
import { TextField } from "@/shared/ui/text-field";

import styles from "./room-registration.module.css";

interface RegistrationFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  id: string;
  error?: string;
}

export function RegistrationField({ label, id, error, ...props }: RegistrationFieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <TextField id={id} size="m" error={error} className={styles.input} {...props} />
    </div>
  );
}

interface RoomCountFieldProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
  error?: string;
}

export function RoomCountField({
  label,
  value,
  unit,
  min,
  max,
  onChange,
  error,
}: RoomCountFieldProps) {
  return (
    <fieldset className={styles.countField}>
      <legend className={styles.label}>{label}</legend>
      <div className={styles.counter}>
        <BtnCta
          variant="stroke"
          className={styles.countButton}
          aria-label={`${label} 줄이기`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          −
        </BtnCta>
        <output aria-label={label} aria-live="polite">
          {value}
          {unit}
        </output>
        <BtnCta
          variant="stroke"
          className={styles.countButton}
          aria-label={`${label} 늘리기`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          +
        </BtnCta>
      </div>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
