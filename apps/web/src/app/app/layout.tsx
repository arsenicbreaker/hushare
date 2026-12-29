import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell";

export const metadata: Metadata = { title: "Hushare app", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#fbfaf8" };

export default function Layout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
