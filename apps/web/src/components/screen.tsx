"use client";
import { formatUnits6, parseDollars } from "@/lib/actions";
import { Icon } from "./icons";
import { Toy } from "./toy";
import { useEffect, useRef, type FormEvent, type ReactNode } from "react";

/** One question or answer, with one main button at the bottom. */
export function Screen({
  title,
  step,
  onBack,
  onSubmit,
  action,
  children,
  isParty,
}: {
  title: ReactNode;
  step?: { now: number; of: number };
  onBack?: () => void;
  onSubmit?: () => void;
  action: ReactNode;
  children?: ReactNode;
  /** Turns the whole page violet, for the moments around opening a gift. */
  isParty?: boolean;
}) {
  const className = isParty ? "screen party" : "screen";
  const body = (
    <>
      {(onBack || step) && (
        <div className="screen-top">
          {onBack && (
            <button type="button" className="back" onClick={onBack} aria-label="Back">
              <Icon name="back" size={22} />
            </button>
          )}
          {step && (
            <span className="steps-done" role="img" aria-label={`Step ${step.now} of ${step.of}`}>
              {Array.from({ length: step.of }, (_, i) => (
                <i key={i} className={i < step.now ? "done" : undefined} />
              ))}
            </span>
          )}
        </div>
      )}
      <h1>{title}</h1>
      <div className="screen-body">{children}</div>
      <div className="screen-action">{action}</div>
    </>
  );
  if (!onSubmit) return <section className={className}>{body}</section>;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form className={className} onSubmit={submit}>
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

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"];

/** False while an amount is more than the account has, or while that is not known yet. */
const isAffordable = (value: string, spendable: bigint | null | undefined): boolean =>
  spendable === null || (spendable !== undefined && (parseDollars(value) ?? 0n) <= spendable);

/** A complete amount that this account can pay. */
export const isPayable = (value: string, spendable: bigint | null | undefined): boolean =>
  parseDollars(value) !== null && isAffordable(value, spendable);

function Funds({ value, spendable }: { value: string; spendable: bigint | null | undefined }) {
  if (spendable === undefined) return <p className="soft centered">Checking your balance…</p>;
  if (spendable === null) return <p className="soft centered">Your balance could not be read right now.</p>;
  const balance = `you have $${formatUnits6(spendable)}`;
  return isAffordable(value, spendable) ? (
    <p className="soft centered">Y{balance.slice(1)}</p>
  ) : (
    <p className="error centered">Too much, {balance}</p>
  );
}

/** A big number with its own keypad. Typing works too, but phones do not open their keyboard over it. */
export function AmountField({
  value,
  spendable,
  onChange,
  disabled,
}: {
  value: string;
  spendable: bigint | null | undefined;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const press = (key: string) => {
    const next = value === "0" && key !== "." ? key : value + key;
    // Dollars with at most two decimals. Anything else is ignored, as on a calculator.
    if (/^\d{0,6}(\.\d{0,2})?$/.test(next)) onChange(next.startsWith(".") ? `0${next}` : next);
  };
  return (
    <>
      <label className={value.length > 5 ? "amount long" : "amount"}>
        <span className="hidden-label">Your part, in demo dollars</span>
        <span aria-hidden>$</span>
        <input
          inputMode="none"
          autoComplete="off"
          placeholder="0"
          maxLength={9}
          style={{ width: `calc(${Math.max(value.length, 1)} * (1ch - 0.055em) + 0.08em)` }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        />
      </label>
      <div aria-live="polite">
        <Funds value={value} spendable={spendable} />
      </div>
      <div className="chips">
        {["10", "25", "50", "100"].map((amount) => (
          <button key={amount} type="button" className="chip" onClick={() => onChange(amount)} disabled={disabled}>
            ${amount}
          </button>
        ))}
      </div>
      <div className="keys" role="group" aria-label="Keypad">
        {KEYS.map((key) => (
          <button key={key} type="button" className="key" onClick={() => press(key)} disabled={disabled}>
            {key === "." ? <span aria-label="Decimal point">.</span> : key}
          </button>
        ))}
        <button type="button" className="key" aria-label="Delete" onClick={() => onChange(value.slice(0, -1))} disabled={disabled}>
          <Icon name="erase" size={28} />
        </button>
      </div>
    </>
  );
}

/** It worked. */
export const Tick = () => (
  <Toy name="hush-yay" className="tick" />
);
