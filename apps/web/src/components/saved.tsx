"use client";
import Link from "next/link";
import { PRIVY_APP_ID } from "@/lib/config";
import { useProfile, useReplaces } from "./hooks";
import { useDetour } from "./login";

/** For people who came through a link: logging in afterwards would open a different, empty account. */
export function LoginFirst({ reason }: { reason: string }) {
  const detour = useDetour();
  const profile = useProfile();
  const hasAccount = useReplaces();
  if (!PRIVY_APP_ID || hasAccount || profile?.isEmail) return null;
  return (
    <p className="small soft">
      Have an account, or want one?{" "}
      <button type="button" className="inline-link" onClick={() => detour("/app/login")}>
        Log in first
      </button>
      , {reason}
    </p>
  );
}

/** Reminds people without a login that this browser is the only place that holds their account. */
export function SaveReminder() {
  const profile = useProfile();
  if (!profile || profile.isEmail || profile.isBackedUp) return null;
  return (
    <p className="small">
      This account is in this browser only.{" "}
      <Link href="/app/account/recovery">Copy your recovery code</Link> so you cannot lose it.
    </p>
  );
}
