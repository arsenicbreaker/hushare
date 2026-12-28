"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Icon } from "./icons";
import { Screen } from "./screen";
import { Door } from "./toy";

export function Progress({ step, error }: { step: string | null; error: string | null }) {
  return (
    <div aria-live="polite" className="progress">
      {step && (
        <p className="step">
          <span className="spinner" aria-hidden /> {step}…
        </p>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function CopyLink({ path, ...rest }: { path: string; label: string; primary?: boolean }) {
  return <CopyButton text={typeof window === "undefined" ? path : window.location.origin + path} {...rest} />;
}

export function CopyButton({
  text,
  label,
  primary,
  onCopy,
}: {
  text: string;
  label: string;
  primary?: boolean;
  onCopy?: () => void;
}) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => {
        setState("copied");
        onCopy?.();
      },
      () => setState("manual"),
    );
  return (
    <div className="copy">
      <button type="button" className={primary ? "button" : "button quiet"} onClick={copy}>
        <Icon name={state === "copied" ? "check" : "link"} size={21} />
        {state === "copied" ? "Copied" : label}
      </button>
      {state === "manual" && <input readOnly value={text} aria-label={label} onFocus={(e) => e.target.select()} />}
    </div>
  );
}

const PER_FILE = 4;

/**
 * The glass coin of a stock. The four coins of a shelf share one file. Which shelf a gift is from is public,
 * so loading the file does not tell the host which stock was picked.
 */
export const StockMark = ({ index }: { index: number }) => (
  <span className="coin" style={{
      backgroundImage: `url(/coins/${Math.floor(index / PER_FILE)}.webp)`,
      backgroundPositionX: `${((index % PER_FILE) / (PER_FILE - 1)) * 100}%`,
    }} aria-hidden />
);

/** The wrapped box, in two pictures so the lid can lift. What is inside shows once it is open. */
export function GiftBox({ open = false, children }: { open?: boolean; children?: ReactNode }) {
  return (
    <div className={`box${open ? " is-open" : ""}${open && children ? " reveals" : ""}`}>
      <img src="/gift-base.webp" alt={open ? "An open gift box" : "A wrapped gift box"} width="800" height="843" />
      <img src="/gift-lid.webp" alt="" className="lid" width="800" height="843" />
      {children && <div className="inside">{children}</div>}
    </div>
  );
}

export const Loading = ({ children }: { children: ReactNode }) => (
  <p className="loading" role="status">
    <span className="spinner" aria-hidden /> {children}…
  </p>
);

/** A page that has nothing to show, with a way on. */
export function Notice({ title, children, onRetry }: { title: string; children: ReactNode; onRetry?: () => void }) {
  return (
    <Screen
      title={title}
      action={
        <>
          {onRetry && (
            <button type="button" className="button" onClick={onRetry}>
              Try again
            </button>
          )}
          <Link className={onRetry ? "button quiet" : "button"} href="/app">
            Go to the app
          </Link>
        </>
      }
    >
      <p>{children}</p>
      <Door name="hush-look" />
    </Screen>
  );
}

export const Missing = () => <Notice title="No gift here">Check that you copied the whole link.</Notice>;

export const LoadFailed = ({ error, onRetry }: { error: string; onRetry: () => void }) => (
  <Notice title="Could not load this gift" onRetry={onRetry}>
    {error}
  </Notice>
);
