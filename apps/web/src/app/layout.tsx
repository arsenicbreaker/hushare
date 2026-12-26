import type { Metadata, Viewport } from "next";
import { Figtree, Gabarito } from "next/font/google";
import type { ReactNode } from "react";
import { Shell } from "@/components/ui";
import "./globals.css";

const display = Gabarito({ subsets: ["latin"], variable: "--display" });
const text = Figtree({ subsets: ["latin"], variable: "--text" });

export const metadata: Metadata = {
  title: "Hushare: gift stocks together, quietly",
  description: "Friends chip in for a stock gift. Nobody sees who gave how much, or what is inside.",
};

export const viewport: Viewport = { themeColor: "#ffc93c" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
