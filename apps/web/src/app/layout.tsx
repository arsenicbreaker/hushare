import type { Metadata, Viewport } from "next";
import { Rubik } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const text = Rubik({ subsets: ["latin"], variable: "--rubik" });

export const metadata: Metadata = {
  title: "Hushare: gift stocks together, quietly",
  description: "Friends chip in for a stock gift. Nobody sees who gave how much, or what is inside.",
  appleWebApp: { title: "Hushare", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#e2d9ff", viewportFit: "cover" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={text.variable}>
      <body>{children}</body>
    </html>
  );
}
