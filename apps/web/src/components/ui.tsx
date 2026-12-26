"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { STOCKS } from "@hushare/shared/deployment";
import { maybeDeployment } from "@/lib/config";
import { useProfile } from "./hooks";

export function Shell({ children }: { children: ReactNode }) {
  const profile = useProfile();
  return (
    <>
      <header className="top">
        <Link href="/" className="logo">
          <svg viewBox="0 0 24 24" aria-hidden>
            <rect x="2" y="9" width="20" height="13" rx="4" fill="var(--paper)" />
            <path d="M12 9C6 9 4 2 8.500 2S12 9 12 9zm0 0c6 0 8-7 3.500-7S12 9 12 9zM10 9h4v13h-4z" fill="var(--ribbon)" />
          </svg>
          Hushare
        </Link>
        <nav>
          <Link href="/me">{profile?.handle ? `@${profile.handle}` : "My gifts"}</Link>
        </nav>
      </header>
      {!maybeDeployment && (
        <p className="notice" role="status">
          Hushare is not deployed on this network yet, so gifts cannot be created.
        </p>
      )}
      <main>{children}</main>
      <footer>
        <p>
          BSC testnet demo. The stocks are mock tokens at fixed mock prices, not real shares, and nothing here has value.
          Contracts are unaudited.
        </p>
      </footer>
    </>
  );
}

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

export function CopyLink({ path, label, primary }: { path: string; label: string; primary?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const url = typeof window === "undefined" ? path : window.location.origin + path;
  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => setState("copied"),
      () => setState("manual"),
    );
  return (
    <div className="copy">
      <button type="button" className={primary ? "button" : "button quiet"} onClick={copy}>
        {state === "copied" ? "Copied" : label}
      </button>
      {state === "manual" && <input readOnly value={url} aria-label={label} onFocus={(e) => e.target.select()} />}
    </div>
  );
}

/** A letter instead of a company logo, because these are mock stocks. */
export const StockMark = ({ index }: { index: number }) => (
  <span className={`mark s${index}`} aria-hidden>
    {STOCKS[index].company[0]}
  </span>
);

/** The wrapped box. `open` lifts the lid. */
export function GiftBox({ open = false, children }: { open?: boolean; children?: ReactNode }) {
  return (
    <div className={open ? "box is-open" : "box"}>
      <div className="inside">{children}</div>
      <svg viewBox="0 0 320 300" role="img" aria-label={open ? "An open gift box" : "A wrapped gift box"}>
        <defs>
          <pattern id="paper" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
            <rect width="40" height="40" fill="var(--paper)" />
            <path d="M4 28 L14 16 L22 22 L36 8" fill="none" stroke="var(--paper-line)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </pattern>
        </defs>
        <ellipse cx="160" cy="284" rx="132" ry="12" fill="var(--shadow)" />
        <rect x="44" y="120" width="232" height="164" rx="6" fill="url(#paper)" />
        <path d="M208 120h62a6 6 0 0 1 6 6v152a6 6 0 0 1-6 6h-62z" fill="var(--shade)" />
        <rect x="140" y="120" width="40" height="164" fill="var(--ribbon)" />
        <g className="lid">
          <rect x="32" y="84" width="256" height="48" rx="6" fill="url(#paper)" />
          <path d="M208 84h74a6 6 0 0 1 6 6v36a6 6 0 0 1-6 6h-74z" fill="var(--shade)" />
          <rect x="140" y="84" width="40" height="48" fill="var(--ribbon)" />
          <path d="M160 84C120 88 74 76 82 42c6-26 58-14 78 42z" fill="var(--ribbon)" />
          <path d="M160 84c40 4 86-8 78-42-6-26-58-14-78 42z" fill="var(--ribbon)" />
          <path d="M160 84c-24-4-54-10-52-28 2-12 34-6 52 28zM160 84c24-4 54-10 52-28-2-12-34-6-52 28z" fill="var(--ribbon-dark)" />
          <rect x="146" y="70" width="28" height="24" rx="8" fill="var(--ribbon-dark)" />
        </g>
      </svg>
    </div>
  );
}

export function Missing() {
  return (
    <div className="narrow">
      <h1>No gift here</h1>
      <p>Check that you copied the whole link.</p>
    </div>
  );
}
