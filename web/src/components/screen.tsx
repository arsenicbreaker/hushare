"use client";
import { useEffect, useRef, type FormEvent, type ReactNode } from "react";

/** One question or answer, with one main button at the bottom. */
export function Screen({
  title,
  count,
  onBack,
  onSubmit,
  action,
  children,
}: {
  title: ReactNode;
  count?: string;
  onBack?: () => void;
  onSubmit?: () => void;
  action: ReactNode;
  children?: ReactNode;
}) {
  const body = (
    <>
      {(onBack || count) && (
        <div className="screen-top">
          {onBack && (
            <button type="button" className="back" onClick={onBack}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
                <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Back
            </button>
          )}
          {count && <span className="small soft">{count}</span>}
        </div>
      )}
      <h1>{title}</h1>
      <div className="screen-body">{children}</div>
      <div className="screen-action">{action}</div>
    </>
  );
  if (!onSubmit) return <section className="screen">{body}</section>;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form className="screen" onSubmit={submit}>
      {body}
    </form>
  );
}

/** Moves focus to the new heading, so keyboard and screen reader users follow along. */
export function useStepFocus(step: unknown) {
  const last = useRef(step);
  useEffect(() => {
    if (last.current === step) return;
    last.current = step;
    const heading = document.querySelector<HTMLElement>(".screen h1");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
    window.scrollTo(0, 0);
  }, [step]);
}

export function AmountField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <>
      <label className={value.length > 5 ? "amount long" : "amount"}>
        <span className="hidden-label">Your part, in demo dollars</span>
        <span aria-hidden>$</span>
        <input
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          maxLength={9}
          style={{ width: `${Math.max(value.length, 1) + 0.4}ch` }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
      </label>
      <div className="chips">
        {["10", "25", "50", "100"].map((amount) => (
          <button key={amount} type="button" className="chip" onClick={() => onChange(amount)} disabled={disabled}>
            ${amount}
          </button>
        ))}
      </div>
    </>
  );
}

export const Tick = () => (
  <svg className="tick" viewBox="0 0 72 72" aria-hidden>
    <circle cx="36" cy="36" r="36" fill="var(--ribbon)" />
    <path d="M22 37l10 10 19-21" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
