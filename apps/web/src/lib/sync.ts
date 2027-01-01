import { loadProfile, session, updateProfile, walletAccount, type Profile } from "./account";
import { loadActivity, replaceActivity } from "./activity";
import { CHAIN_ID } from "./config";
import { decryptSnapshot, encryptSnapshot, mergeSnapshots, snapshotOf, syncKeys, type SealedSnapshot } from "./sync-data";
import type { Hex } from "viem";

export type SyncStatus = "idle" | "syncing" | "synced" | "error";
let status: SyncStatus = "idle";
let failure = "";
export const syncFailure = () => failure;
const listeners = new Set<() => void>();
export const syncStatus = () => status;
export const subscribeSync = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
function setStatus(next: SyncStatus, reason = "") {
  if (next === status && reason === failure) return;
  status = next;
  failure = reason;
  listeners.forEach(listener => listener());
}

function currentProfile(): Profile | null {
  if (typeof window === "undefined" || session() !== "in") return null;
  const profile = loadProfile();
  return profile.isEmail && profile.contract ? profile : null;
}

function stillCurrent(profile: Profile): boolean {
  const current = currentProfile();
  return !!current && current.walletKey === profile.walletKey && current.contract === profile.contract;
}

type SyncResponse = { revision: number; iv?: Hex; data?: Hex; conflict?: boolean };
class SyncRequestError extends Error {}
async function request(input: object): Promise<SyncResponse> {
  const result = await fetch("/api/account-sync", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input), cache: "no-store", signal: AbortSignal.timeout(8_000),
  });
  if (!result.ok) {
    const message = result.status === 503 ? "The server database is unavailable."
      : result.status === 429 ? "The sync request limit was reached. Wait a moment and retry."
      : result.status === 404 ? "The server has not deployed encrypted sync yet."
      : "The encrypted backup could not sync.";
    throw new SyncRequestError(message);
  }
  return result.json();
}

async function syncOnce(): Promise<boolean> {
  const initial = currentProfile();
  if (!initial) { setStatus("idle"); return true; }
  setStatus("syncing");
  try {
    const address = walletAccount(initial).address;
    const keys = syncKeys(initial.walletKey, CHAIN_ID, initial.contract!);
    for (let attempt = 0; attempt < 4; attempt++) {
      const remote = await request({ op: "read", token: keys.token });
      if (!stillCurrent(initial)) return false;
      if (!Number.isInteger(remote.revision) || remote.revision < 0) throw new Error("Bad sync revision.");
      const stored = remote.revision === 0 ? null : decryptSnapshot(keys, remote.revision, remote as SealedSnapshot);
      // Read again after the network wait, since the user may have made a gift meanwhile.
      const profile = loadProfile();
      const local = snapshotOf(profile, loadActivity(address));
      const merged = mergeSnapshots(local, stored);
      const { activity, schema: _schema, ...fields } = merged;
      const { activity: _oldActivity, schema: _oldSchema, ...oldFields } = local;
      if (JSON.stringify(fields) !== JSON.stringify(oldFields)) {
        const changedKeys = merged.handle !== profile.handle || merged.handleKey !== profile.handleKey ||
          JSON.stringify(merged.pastHandleKeys) !== JSON.stringify(local.pastHandleKeys);
        updateProfile({ ...fields, ...(changedKeys ? { inbox: { next: 1, found: [] } } : {}) });
      }
      replaceActivity(address, activity);
      if (stored && JSON.stringify(merged) === JSON.stringify(stored)) {
        setStatus("synced");
        return true;
      }
      if (!stored && !merged.handle && !merged.funded && !merged.gifts.length && !activity.length && !merged.pastHandleKeys.length) {
        setStatus("synced");
        return true;
      }
      const sealed = encryptSnapshot(keys, remote.revision + 1, merged);
      const written = await request({ op: "write", token: keys.token, revision: remote.revision, ...sealed });
      if (!stillCurrent(initial)) return false;
      if (written.conflict) continue;
      if (written.revision !== remote.revision + 1) throw new Error("Bad sync revision.");
      if (JSON.stringify(snapshotOf(loadProfile(), loadActivity(address))) !== JSON.stringify(merged)) continue;
      setStatus("synced");
      return true;
    }
    throw new Error("The backup changed on another device. Try again.");
  } catch (error) {
    // Keep local records when offline. Never overwrite a backup we could not decrypt.
    const reason = error instanceof SyncRequestError ? error.message : "The encrypted backup could not sync. Check your connection and retry.";
    if (stillCurrent(initial)) setStatus("error", reason);
    return false;
  }
}

let running: Promise<boolean> | null = null;
let pending = false;

/** One sync at a time. Changes during a request are merged before sending a newer revision. */
export function syncNow(): Promise<boolean> {
  if (running) { pending = true; return running; }
  running = (async () => {
    let result = false;
    do {
      pending = false;
      result = await syncOnce();
    } while (pending);
    return result;
  })().catch(() => { setStatus("error"); return false; }).finally(() => { running = null; });
  return running;
}