"use client";

import { useEffect, useSyncExternalStore } from "react";
import { subscribe } from "@/lib/account";
import { subscribeActivity } from "@/lib/activity";
import { subscribeSync, syncNow, syncStatus, syncFailure, type SyncStatus } from "@/lib/sync";

/** Sync on the same site after login, local edits, returning to the tab, and periodically. */
export function AccountSync() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { void syncNow(); }, 350);
    };
    const visible = () => { if (document.visibilityState === "visible") schedule(); };
    const offProfile = subscribe(schedule);
    const offActivity = subscribeActivity(schedule);
    const interval = setInterval(visible, 30_000);
    window.addEventListener("focus", visible);
    window.addEventListener("online", schedule);
    document.addEventListener("visibilitychange", visible);
    schedule();
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      offProfile(); offActivity();
      window.removeEventListener("focus", visible);
      window.removeEventListener("online", schedule);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  return null;
}

export function SyncPanel() {
  const status = useSyncExternalStore(subscribeSync, syncStatus, (): SyncStatus => "idle");
  return (
    <section className="panel">
      <h2>Encrypted sync</h2>
      <p className="soft" aria-live="polite">
        {status === "synced" ? "Up to date. Your handle, gifts and activity sync with the same login."
          : status === "error" ? "Not synced. Your changes are safe in this browser; keep it open and try again."
          : status === "syncing" ? "Syncing your account…" : "Your handle, gifts and activity sync with the same login."}
      </p>
      {status === "error" && syncFailure() && <p className="error">{syncFailure()}</p>}
      <button type="button" className="button quiet" disabled={status === "syncing"} onClick={() => void syncNow()}>
        {status === "syncing" ? "Syncing…" : "Sync now"}
      </button>
    </section>
  );
}