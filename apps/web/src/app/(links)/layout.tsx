import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LinkShell } from "@/components/shell";

export const metadata: Metadata = { title: "A gift on Hushare", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return <LinkShell>{children}</LinkShell>;
}
