"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { STOCKS } from "@hushare/shared/deployment";
import { maybeDeployment } from "@/lib/config";
import { useLocked, useProfile } from "./hooks";
import { Icon, type IconName } from "./icons";
import { Screen } from "./screen";
import { Unlock } from "./unlock";

const TABS: { href: string; name: string; icon: IconName }[] = [
  { href: "/", name: "Home", icon: "home" },
  { href: "/handle", name: "My handle", icon: "at" },
];

/** The menu: a capsule at the bottom on phones, and at the top on wider screens. */
function Tabs({ path }: { path: string }) {
  const current = TABS.findIndex(({ href }) => href === (path === "/me" ? "/" : path));
  return (
    <nav className="tabs" aria-label="Main menu">
      <div className="capsule">
        <span className="bubble" aria-hidden hidden={current < 0} style={{ translate: `${Math.max(current, 0) * 100}%` }} />
        {TABS.map(({ href, name, icon }, i) => (
          <Link key={href} href={href} aria-current={i === current ? "page" : undefined}>
            <Icon name={icon} size={22} />
            {name}
          </Link>
        ))}
      </div>
      <Link href="/create" className="new-gift" aria-label="New gift">
        <Icon name="plus" size={26} />
      </Link>
    </nav>
  );
}

/** Pages with their own button at the bottom keep the menu away on phones. */
const isFlow = (path: string) => /^\/(create|g|gift|open|account)(\/|$)/.test(path);

export function Shell({ children }: { children: ReactNode }) {
  const profile = useProfile();
  const locked = useLocked();
  const path = usePathname();
  return (
    <div className={locked || isFlow(path) ? "app flow" : "app"}>
      <header className="top">
        <Link href="/" className="logo">
          <img src="/icon.svg" alt="" width="34" height="34" />
          Hushare
        </Link>
        <Link href="/me" className="who">
          <span>{profile?.handle ? `@${profile.handle}` : "My gifts"}</span>
        </Link>
      </header>
      {!locked && <Tabs path={path} />}
      {!maybeDeployment && (
        <p className="notice" role="status">
          Hushare is not deployed on this network yet, so gifts cannot be created.
        </p>
      )}
      <main>{locked ? <Unlock /> : children}</main>
      <footer>
        {locked || isFlow(path) ? (
          <p>Testnet demo with mock stocks. Nothing here has value.</p>
        ) : (
          <>
            <p>
              BSC testnet demo. The stocks are mock tokens at fixed mock prices, not real shares, and nothing here has
              value. Contracts are unaudited.
            </p>
            <p>
              Hushare is not affiliated with or endorsed by Apple, Nvidia, Tesla or Microsoft. Their names and logos are
              trademarks of their owners.
            </p>
          </>
        )}
      </footer>
    </div>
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

export function CopyLink({ path, ...rest }: { path: string; label: string; primary?: boolean }) {
  return <CopyButton text={typeof window === "undefined" ? path : window.location.origin + path} {...rest} />;
}

export function CopyButton({ text, label, primary }: { text: string; label: string; primary?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setState("copied"),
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

/** A coin per stock. They share one file, so loading it does not tell the host which stock was picked. */
export const StockMark = ({ index }: { index: number }) => (
  <span className="coin" style={{ backgroundPositionX: `${(index / (STOCKS.length - 1)) * 100}%` }} aria-hidden />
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
          <Link className={onRetry ? "button quiet" : "button"} href="/">
            Go to my gifts
          </Link>
        </>
      }
    >
      <p>{children}</p>
    </Screen>
  );
}

export const Missing = () => <Notice title="No gift here">Check that you copied the whole link.</Notice>;

export const LoadFailed = ({ error, onRetry }: { error: string; onRetry: () => void }) => (
  <Notice title="Could not load this gift" onRetry={onRetry}>
    {error}
  </Notice>
);
