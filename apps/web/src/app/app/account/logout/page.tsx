"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useHasPassword, useProfile } from "@/components/hooks";
import { Screen } from "@/components/screen";
import { Loading } from "@/components/ui";
import { logOut, recoveryCode, updateProfile } from "@/lib/account";
import { syncNow } from "@/lib/sync";

export default function LogOut() {
  const router = useRouter();
  const profile = useProfile();
  const hasPassword = useHasPassword();
  const [isSure, setSure] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncFailed, setSyncFailed] = useState(false);
  const [copied, setCopied] = useState<"idle" | "copied" | "manual">("idle");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (copied !== "copied") return;
    const timer = setTimeout(() => setCopied("idle"), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!profile) return <Loading>Loading</Loading>;

  const isGuest = !profile.isEmail;
  const code = isGuest && !hasPassword ? recoveryCode(profile) : "";

  const submitLogout = async () => {
    if (syncing) return;
    if (isGuest) {
      dialog.current?.showModal();
      return;
    }
    setSyncing(true);
    setSyncFailed(false);
    if (await syncNow()) logOut();
    else {
      setSyncFailed(true);
      setSyncing(false);
    }
  };

  const closeGuard = () => dialog.current?.close();

  const copyRecovery = () => {
    if (!code) return;
    navigator.clipboard.writeText(code).then(
      () => {
        updateProfile({ isBackedUp: true });
        setCopied("copied");
      },
      () => setCopied("manual"),
    );
  };

  return (
    <Screen
      onBack={() => router.push("/app/account")}
      title="Log out?"
      onSubmit={submitLogout}
      action={
        <>
          <button className="button danger" disabled={!isSure || syncing}>
            {syncing ? "Syncing before logout…" : "Log out"}
          </button>
          {syncFailed && (
            <button type="button" className="button quiet" onClick={logOut}>
              Log out anyway
            </button>
          )}
          <Link className="button quiet" href="/app/account/recovery">
            Get my recovery code first
          </Link>
        </>
      }
    >
      <p>This removes the account from this browser.</p>
      {profile.isEmail ? (
        <p>
          Log in the same way to get your balance and synced handle, gifts and activity back. We sync changes before logging out.
        </p>
      ) : (
        <p className="error">You use Hushare without a login. Without the recovery code, everything in this account is lost.</p>
      )}
      {syncFailed && <p className="error" role="alert">Sync failed. Keep this browser open and retry, or save a recovery code before logging out. Unsynced activity may be lost.</p>}
      <label className="consent">
        <input type="checkbox" checked={isSure} onChange={(e) => setSure(e.target.checked)} />
        <span>{profile.isEmail ? "I understand" : "I saved my recovery code, or I do not need this account"}</span>
      </label>
      <dialog
        ref={dialog}
        className="sheet"
        aria-labelledby="logout-guard-title"
        onClick={(e) => e.target === e.currentTarget && closeGuard()}
      >
        <div className="sheet-body">
          <h2 id="logout-guard-title">Save your recovery code first</h2>
          <p className="soft">
            This account lives only in this browser. Without your recovery code, you cannot get it back after logging out.
          </p>
          {hasPassword ? (
            <Link className="button" href="/app/account/recovery" onClick={closeGuard}>
              Copy recovery code
            </Link>
          ) : (
            <button type="button" className="button" onClick={copyRecovery}>
              {copied === "copied" ? "Recovery code copied" : "Copy recovery code"}
            </button>
          )}
          {copied === "manual" && code && (
            <input readOnly value={code} aria-label="Recovery code" onFocus={(e) => e.target.select()} />
          )}
          <button type="button" className="button danger" onClick={logOut}>
            Log out anyway
          </button>
          <button type="button" className="button quiet" onClick={closeGuard}>
            Cancel
          </button>
        </div>
      </dialog>
    </Screen>
  );
}
