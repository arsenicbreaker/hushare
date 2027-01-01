import type { Metadata, Viewport } from "next";
import { Rubik } from "next/font/google";
import type { ReactNode } from "react";
import { InstallListener } from "@/components/install-listener";
import { AccountSync } from "@/components/account-sync";
import { SITE_URL } from "@/lib/config";
import "./globals.css";

const text = Rubik({ subsets: ["latin"], variable: "--rubik" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Hushare: gift stocks together, quietly",
  description: "Friends chip in for a stock gift. Nobody sees who gave how much, or what is inside.",
  // What a chat or a post on X shows for a shared link. It says nothing about the gift behind it.
  openGraph: { siteName: "Hushare", type: "website", images: [{ url: "/icon-1024.png", width: 1024, height: 1024 }] },
  twitter: { card: "summary" },
  appleWebApp: { title: "Hushare", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={text.variable}>
      <body>
        {children}
        <InstallListener />
        <AccountSync />
      </body>
    </html>
  );
}
