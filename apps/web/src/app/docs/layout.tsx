import type { Viewport } from "next";
import type { ReactNode } from "react";
import { DocsNav } from "@/components/docs-nav";
import { SiteFooter, SiteHeader } from "@/components/site";
import { GROUPS } from "@/docs";
import { docPath } from "@/docs/parts";
import "../landing.css";
import "./docs.css";

export const viewport: Viewport = { themeColor: "#ffffff" };

const MENU = GROUPS.map(({ title, pages }) => ({ title, pages: pages.map(({ name, slug }) => ({ name, href: docPath(slug) })) }));

/** The docs are public pages too: they never make an account or a wallet. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <SiteHeader />
      <div className="wide docs">
        <DocsNav menu={MENU} />
        {children}
      </div>
      <SiteFooter />
    </div>
  );
}
