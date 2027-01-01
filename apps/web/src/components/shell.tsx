"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Session } from "@/lib/account";
import { Frame } from "./frame";
import { useSession } from "./hooks";
import { InstallBanner } from "./install";
import { Intro, Splash } from "./intro";
import { hasMenu, Tabs } from "./tabs";
import { Unlock } from "./unlock";
import { Welcome } from "./welcome";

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
    if (path === "/app/create") return <Frame isFlow>{children}</Frame>;
    const welcome = (
      <Frame isFlow>
        <Welcome />
      </Frame>
    );
    return path === "/app" ? <Intro>{welcome}</Intro> : welcome;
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
