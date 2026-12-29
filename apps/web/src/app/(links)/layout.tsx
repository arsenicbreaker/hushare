import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LinkShell } from "@/components/shell";

export const metadata: Metadata = { title: "A gift on Hushare", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#fbfaf8" };

export default function Layout({ children }: { children: ReactNode }) {
  return <LinkShell>{children}</LinkShell>;
}
