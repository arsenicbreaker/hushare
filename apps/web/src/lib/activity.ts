import { CHAIN_ID } from "./config";

export type ActivityKind = "faucet" | "refill" | "wrap" | "chip_in" | "claim" | "refund" | "send";

export interface ActivityEntry {
  id: string;
  kind: ActivityKind;
  label: string;
  amount?: string;
  hash?: string;
  at: number;
}

export type NewActivityEntry = Omit<ActivityEntry, "id" | "at"> & {
  id?: string;
  at?: number;
};

const PREFIX = "hushare.activity.";
const MAX_ENTRIES = 50;
const listeners = new Set<() => void>();

const keyFor = (address: string) => `${PREFIX}${CHAIN_ID}.${address.toLowerCase()}`;

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function isValidEntry(value: unknown): value is ActivityEntry {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<ActivityEntry>;
  return (
    typeof item.id === "string" &&
    typeof item.kind === "string" &&
    typeof item.label === "string" &&
    typeof item.at === "number" &&
    Number.isFinite(item.at)
  );
}

const notify = () => {
  for (const listener of listeners) listener();
};

/** Loads locally stored activity for an address on the current chain. Only encrypted backups leave the browser for accounts with login. */
export function loadActivity(address: string): ActivityEntry[] {
  if (typeof window === "undefined" || !address) return [];
  try {
    const raw = window.localStorage.getItem(keyFor(address));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEntry).slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

/** Prepends an activity entry locally (capped at 50 items) with safe quota/parse handling. */
export function recordActivity(address: string, entry: NewActivityEntry): ActivityEntry[] {
  if (typeof window === "undefined" || !address) return [];
  const nextItem: ActivityEntry = {
    id: entry.id ?? makeId(),
    kind: entry.kind,
    label: entry.label,
    ...(entry.amount ? { amount: entry.amount } : {}),
    ...(entry.hash ? { hash: entry.hash } : {}),
    at: entry.at ?? Date.now(),
  };
  const updated = [nextItem, ...loadActivity(address).filter((item) => item.id !== nextItem.id)].slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(keyFor(address), JSON.stringify(updated));
  } catch {
    try {
      window.localStorage.setItem(keyFor(address), JSON.stringify(updated.slice(0, 20)));
    } catch {
      return updated;
    }
  }
  notify();
  return updated;
}

/** Applies an already merged encrypted backup, and notifies the wallet activity feed. */
export function replaceActivity(address: string, entries: ActivityEntry[]): void {
  const next = entries.slice(0, MAX_ENTRIES);
  if (JSON.stringify(loadActivity(address)) === JSON.stringify(next)) return;
  window.localStorage.setItem(keyFor(address), JSON.stringify(next));
  notify();
}

/** Removes all local activity logs stored in this browser. */
export function clearActivity(): void {
  if (typeof window === "undefined") return;
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(PREFIX)) window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors during logout cleanup.
  }
  notify();
}

export function subscribeActivity(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") return () => listeners.delete(listener);
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith(PREFIX)) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
