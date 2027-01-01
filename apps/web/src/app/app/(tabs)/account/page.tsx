"use client";
import { useHasPassword, useProfile } from "@/components/hooks";
import { InstallRow } from "@/components/install";
import { SyncPanel } from "@/components/account-sync";
import { Menu, MenuRow } from "@/components/rows";
import { Loading } from "@/components/ui";
import { PRIVY_APP_ID } from "@/lib/config";
import { useDetour } from "@/components/login";

export default function Account() {
  const profile = useProfile();
  const hasPassword = useHasPassword();
  const detour = useDetour();
  if (!profile) return <Loading>Loading</Loading>;
  const { handle, isEmail, isBackedUp } = profile;
  return (
    <div className="tab">
      <h1>Account</h1>
      <div className="column">
        <Menu title="You">
          <MenuRow
            href="/app/handle"
            icon="at"
            name="Your handle"
            note="Friends use it to send you gifts"
            value={handle ? `@${handle}` : "Not picked"}
          />
        </Menu>
        {isEmail && <SyncPanel />}
        {!isEmail && (
          <section className="panel">
            <h2>You are not logged in</h2>
            <p className="soft">This account is in this browser only. Copy the recovery code, or you lose it when the browser data is cleared.</p>
            {PRIVY_APP_ID && (
              <button type="button" className="button quiet" onClick={() => detour("/app/login")}>
                Switch to a Google or email account
              </button>
            )}
          </section>
        )}
        <Menu title="Safety">
          <MenuRow
            href="/app/account/recovery"
            icon="key"
            name="Recovery code"
            note="Brings your account to another browser"
            value={isBackedUp ? "Copied" : undefined}
          />
          <MenuRow
            href="/app/account/password"
            icon="lock"
            name="Password"
            note="Locks the app in this browser"
            value={hasPassword ? "On" : "Off"}
          />
          {handle && (
            <MenuRow href="/app/account/key" icon="undo" name="New handle key" note="If someone saw your recovery code" />
          )}
        </Menu>
      </div>
      <div className="column">
        <Menu title="More">
          <InstallRow />
          <MenuRow href="/app/help" icon="help" name="Help" note="How gifts, refunds and privacy work" />
          <MenuRow href="/app/restore" icon="wallet" name="Use another account" note="With its recovery code" />
          <MenuRow href="/" icon="globe" name="About Hushare" note="The public website" />
          <MenuRow href="/app/account/logout" icon="exit" name="Log out" note="Removes the account from this browser" />
        </Menu>
      </div>
    </div>
  );
}
