"use client";

import Image from "next/image";
import { type InputHTMLAttributes, type ReactNode, useId } from "react";

import { BtnCta } from "@/shared/ui/btn-cta";
import { Checkbox } from "@/shared/ui/checkbox";

import styles from "./lease.module.css";

const steps = [
  "주택 정보",
  "임대할 공간",
  "집주인 정보",
  "지급 계좌",
  "계약서 확인",
  "인증·계약 체결",
];
export function Screen({
  step,
  title,
  description,
  children,
  back,
  action,
  onAction,
  busy,
  disabled,
  tag,
  error,
}: {
  step?: number;
  title: string;
  description?: string;
  children?: ReactNode;
  back?: () => void;
  action?: string;
  onAction?: () => void;
  busy?: boolean;
  disabled?: boolean;
  tag?: string;
  error?: string;
}) {
  return (
    <form
      className={styles.screen}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && !disabled) onAction?.();
      }}
    >
      <main className={styles.body}>
        {step && (
          <div
            className={styles.progress}
            aria-label={steps[step - 1] + ", 6단계 중 " + step + "단계"}
          >
            <div className={styles.spread}>
              <span>{steps[step - 1]}</span>
              <span>{step}/6</span>
            </div>
            <div className={styles.bars} aria-hidden="true">
              {steps.map((name, i) => (
                <span key={name} className={i < step ? styles.filled : undefined} />
              ))}
            </div>
          </div>
        )}
        {tag && <p className={styles.noticeTitle}>{tag}</p>}
        <div className={styles.heading}>
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {children}
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </main>
      {(action || back) && (
        <footer className={styles.footer}>
          {back && (
            <BtnCta
              variant="stroke"
              className={[styles.cta, styles.secondary, styles.previous].join(" ")}
              disabled={busy}
              onClick={back}
            >
              이전
            </BtnCta>
          )}
          {action && (
            <BtnCta type="submit" className={styles.cta} loading={busy} disabled={disabled}>
              {action}
            </BtnCta>
          )}
        </footer>
      )}
    </form>
  );
}
export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Image
          src="/images/logos/logo-m.svg"
          alt="Home Together"
          width={155}
          height={28}
          unoptimized
        />
        <span>온라인 계약</span>
      </header>
      <div className={styles.stage}>{children}</div>
    </div>
  );
}
export function Note({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}
export const supportUrl = "https://pf.kakao.com/_BKlhX/chat";
export function SupportLink({ children = "담당자에게 문의" }: { children?: ReactNode }) {
  return (
    <a className={styles.link} target="_blank" rel="noopener noreferrer" href={supportUrl}>
      {children}
    </a>
  );
}
export function Secondary({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <BtnCta
      className={styles.cta + " " + styles.secondary}
      variant="stroke"
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </BtnCta>
  );
}
interface FieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value" | "id"
> {
  label: string;
  name: string;
  value: string;
  change?: (v: string) => void;
  error?: string;
}
export function Field({ label, name, value, change, error, ...props }: FieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={name}>{label}</label>
      <input
        className={styles.input}
        autoComplete="off"
        {...props}
        id={name}
        name={name}
        value={value}
        onChange={(e) => change?.(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? name + "-error" : undefined}
      />
      {error && (
        <small className={styles.error} id={name + "-error"} role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
export function Check({
  label,
  checked,
  change,
  consent = false,
}: {
  label: string;
  checked: boolean;
  change: (v: boolean) => void;
  consent?: boolean;
}) {
  const id = useId(),
    size = consent ? 16 : 14;
  return (
    <div className={consent ? styles.consent : styles.choice} data-checked={checked}>
      <Checkbox
        id={id}
        size={consent ? "24" : "20"}
        checked={checked}
        onChange={(e) => change(e.target.checked)}
        checkIcon={
          <Image
            alt=""
            width={size}
            height={size}
            unoptimized
            src={consent ? "/images/online-lease/consent.svg" : "/images/online-lease/choice.svg"}
          />
        }
      />
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
