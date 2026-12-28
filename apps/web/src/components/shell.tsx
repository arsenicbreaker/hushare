"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Session } from "@/lib/account";
import { maybeDeployment } from "@/lib/config";
import { useSession } from "./hooks";
import { Icon, type IconName } from "./icons";
import { InstallBanner } from "./install";
import { Intro, Splash } from "./intro";
import { Logo } from "./logo";
import { Unlock } from "./unlock";
import { Welcome } from "./welcome";

const TABS: { href: string; name: string; icon: IconName; also?: RegExp }[] = [
  { href: "/app", name: "Home", icon: "home" },
  { href: "/app/gifts", name: "Gifts", icon: "gift", also: /^\/app\/gift\// },
  { href: "/app/wallet", name: "Wallet", icon: "wallet" },
  { href: "/app/account", name: "Account", icon: "person", also: /^\/app\/(account\/|handle)/ },
];

/** The menu: a capsule with a round button beside it. At the bottom on every screen, as in a phone app. */
function Tabs({ path }: { path: string }) {
  const current = TABS.findIndex(({ href, also }) => href === path || also?.test(path));
  return (
    <nav className="tabs" aria-label="Main menu">
      <div className="capsule">
        <span className="bubble" aria-hidden hidden={current < 0} style={{ translate: `${Math.max(current, 0) * 100}%` }} />
        {TABS.map(({ href, name, icon }, i) => (
          <Link key={href} href={href} aria-current={i === current ? "page" : undefined}>
            <Icon name={icon} size={24} />
            {name}
          </Link>
        ))}
      </div>
      <Link href="/app/create" className="new-gift" aria-label="Wrap a new gift">
        <Icon name="plus" size={28} />
      </Link>
    </nav>
  );
}

/** Pages with their own button at the bottom keep the menu away. */
const hasMenu = (path: string) => path === "/app/help" || TABS.some(({ href }) => href === path);

export function Frame({ isFlow, tabs, help, banner, children }: { isFlow?: boolean; tabs?: ReactNode; help?: boolean; banner?: ReactNode; children: ReactNode }) {
  return (
    <div className={isFlow ? "app flow" : "app"}>
      {banner}
      <header className="top">
        <Logo href="/app" />
        {help && (
          <Link href="/app/help" className="back" aria-label="Help">
            <Icon name="help" size={24} />
          </Link>
        )}
      </header>
      {tabs}
      {!maybeDeployment && (
        <p className="notice" role="status">
          Hushare is not deployed on this network yet, so gifts cannot be created.
        </p>
      )}
      <main>{children}</main>
      <footer>
        <p>Testnet demo with mock stocks. Nothing here has value.</p>
      </footer>
    </div>
  );
}

/** The app itself. Only people with an account get past the welcome screen. */
export function AppShell({ children }: { children: ReactNode }) {
  const session = useSession();
  return (
    <>
      <Splash isReady={session !== null} />
      <Inside session={session}>{children}</Inside>
    </>
  );
}

function Inside({ session, children }: { session: Session | null; children: ReactNode }) {
  const path = usePathname();
  if (session === null) return <Frame isFlow>{null}</Frame>;
  if (path === "/app/login" || path === "/app/restore") return <Frame isFlow>{children}</Frame>;
  if (session === "locked") {
    return (
      <Frame isFlow>
        <Unlock />
      </Frame>
    );
  }
  if (session === "out") {
    return (
      <Intro>
        <Frame isFlow>
          <Welcome />
        </Frame>
      </Intro>
    );
  }
  return (
    <Frame isFlow={!hasMenu(path)} tabs={<Tabs path={path} />} help banner={hasMenu(path) && <InstallBanner />}>
      {children}
    </Frame>
  );
}

/** Pages behind a shared link. They open for everyone, with or without an account. */
export function LinkShell({ children }: { children: ReactNode }) {
  return <Frame isFlow>{useSession() === "locked" ? <Unlock /> : children}</Frame>;
}
