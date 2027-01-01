"use client";
import Link from "next/link";
import { enterAsGuest } from "@/lib/account";
import { PRIVY_APP_ID } from "@/lib/config";
import { useDetour } from "./login";
import { Screen } from "./screen";
import { Door } from "./toy";

/** The door of the app, for people without an account in this browser. */
export function Welcome() {
  const detour = useDetour();
  return (
    <Screen
      title="Welcome to Hushare"
      action={
        <>
          {PRIVY_APP_ID && (
            <button type="button" className="button" onClick={() => detour("/app/login")}>
              Continue with Google or email
            </button>
          )}
          <button type="button" className={PRIVY_APP_ID ? "button quiet" : "button"} onClick={enterAsGuest}>
            Try it without logging in
          </button>
          <Link href="/app/create" className="button plain">
            Wrap a gift right away
          </Link>
          <button type="button" className="button plain" onClick={() => detour("/app/restore")}>
            I have a recovery code
          </button>
        </>
      }
    >
      <p>
        {PRIVY_APP_ID
          ? "Log in to send gifts, chip in and keep your stocks. We make a private wallet for you, so you do not need one."
          : "Send gifts, chip in and keep your stocks. We make a private wallet for you, so you do not need one."}
      </p>
      <p className="small soft">You start with $500 of demo dollars. Without a login, your account stays in this browser only.</p>
      <Door name="trio" />
    </Screen>
  );
}
