"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icons";
import { Logo } from "./logo";

/** Read here and not from lib/config, because the error pages use this and every page loads those. */
const isDeployed = Boolean(process.env.NEXT_PUBLIC_DEPLOYMENT);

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
      {!isDeployed && (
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
