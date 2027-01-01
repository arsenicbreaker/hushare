import { gcm } from "@noble/ciphers/aes";
import { hkdf } from "@noble/hashes/hkdf";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes, type Hex } from "viem";
import type { Profile, MyGift } from "./account";
import type { ActivityEntry } from "./activity";

const encoder = new TextEncoder();
export const MAX_SYNC_BYTES = 256_000;
export const MAX_SYNC_BODY = MAX_SYNC_BYTES * 2 + 1024;
export const MAX_SYNC_ACTIVITY = 50;

export interface SyncSnapshot {
  schema: 1;
  handle: string | null;
  handleKey: Hex;
  pastHandleKeys: Hex[];
  handleUpdatedAt: number;
  funded: boolean;
  gifts: MyGift[];
  activity: ActivityEntry[];
}
export interface SealedSnapshot { iv: Hex; data: Hex; }
export interface SyncKeys { token: Hex; encryption: Uint8Array; scope: string; }

// Independent keys for authentication and encryption. Neither the wallet address nor a private
// key is sent to the sync endpoint. The deployment scope prevents mixing gift IDs between contracts.
export function syncKeys(walletKey: Hex, chainId: number, contract: string): SyncKeys {
  const scope = "hushare/account-sync/v1/" + chainId + "/" + contract.toLowerCase();
  const derive = (purpose: string) =>
    hkdf(sha256, hexToBytes(walletKey), undefined, encoder.encode(scope + "/" + purpose), 32);
  return { token: bytesToHex(derive("access")), encryption: derive("encryption"), scope };
}

const aad = (keys: SyncKeys, revision: number) => encoder.encode(keys.scope + "/revision/" + revision);
export function encryptSnapshot(keys: SyncKeys, revision: number, snapshot: SyncSnapshot): SealedSnapshot {
  const plaintext = encoder.encode(JSON.stringify(snapshot));
  if (plaintext.length + 16 > MAX_SYNC_BYTES) throw new Error("The encrypted backup is too large.");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv: bytesToHex(iv), data: bytesToHex(gcm(keys.encryption, iv, aad(keys, revision)).encrypt(plaintext)) };
}

const keyPattern = /^0x[0-9a-f]{64}$/i;
const validKey = (value: unknown): value is Hex => typeof value === "string" && keyPattern.test(value);
const validGift = (g: MyGift) =>
  !!g && typeof g.id === "string" && /^[1-9]\d{0,17}$/.test(g.id) &&
  ["creator", "giver", "recipient"].includes(g.role) && typeof g.forName === "string" &&
  (g.linkSecret === undefined || validKey(g.linkSecret)) &&
  (g.claimSecret === undefined || validKey(g.claimSecret));
const validActivity = (a: ActivityEntry) =>
  !!a && typeof a.id === "string" && typeof a.label === "string" &&
  ["faucet", "refill", "wrap", "chip_in", "claim", "refund", "send"].includes(a.kind) &&
  Number.isFinite(a.at) && (a.amount === undefined || typeof a.amount === "string") &&
  (a.hash === undefined || typeof a.hash === "string");

export function decryptSnapshot(keys: SyncKeys, revision: number, sealed: SealedSnapshot): SyncSnapshot {
  const plaintext = gcm(keys.encryption, hexToBytes(sealed.iv), aad(keys, revision)).decrypt(hexToBytes(sealed.data));
  const s: SyncSnapshot = JSON.parse(new TextDecoder().decode(plaintext));
  if (!s || s.schema !== 1 || !validKey(s.handleKey) ||
      !Array.isArray(s.pastHandleKeys) || !s.pastHandleKeys.every(validKey) ||
      !(s.handle === null || (typeof s.handle === "string" && /^[a-z0-9_]{3,20}$/.test(s.handle))) ||
      !Number.isSafeInteger(s.handleUpdatedAt) || s.handleUpdatedAt < 0 ||
      typeof s.funded !== "boolean" || !Array.isArray(s.gifts) || !s.gifts.every(validGift) ||
      !Array.isArray(s.activity) || !s.activity.every(validActivity)) {
    throw new Error("Invalid encrypted backup.");
  }
  return s;
}

function mergeGifts(local: MyGift[], remote: MyGift[]): MyGift[] {
  const all = new Map<string, MyGift>();
  for (const g of [...local, ...remote]) {
    const id = g.id + ":" + g.role;
    const previous = all.get(id);
    all.set(id, {
      id: g.id, role: g.role, forName: g.forName || previous?.forName || "",
      ...((g.linkSecret ?? previous?.linkSecret) ? { linkSecret: g.linkSecret ?? previous?.linkSecret } : {}),
      ...((g.claimSecret ?? previous?.claimSecret) ? { claimSecret: g.claimSecret ?? previous?.claimSecret } : {}),
    });
  }
  return [...all.values()].sort((a, b) => {
    const difference = BigInt(b.id) - BigInt(a.id);
    return difference === 0n ? a.role.localeCompare(b.role) : difference > 0n ? 1 : -1;
  });
}

export function mergeActivity(local: ActivityEntry[], remote: ActivityEntry[]): ActivityEntry[] {
  const all = new Map<string, ActivityEntry>();
  for (const a of [...local, ...remote]) {
    // Multiple devices may observe the same on-chain operation.
    const id = a.hash ? a.kind + ":" + a.hash.toLowerCase() : a.id;
    const previous = all.get(id);
    all.set(id, {
      id: previous && (previous.at < a.at || (previous.at === a.at && previous.id < a.id)) ? previous.id : a.id,
      kind: a.kind, label: a.label, at: Math.min(previous?.at ?? a.at, a.at),
      ...((a.amount ?? previous?.amount) ? { amount: a.amount ?? previous?.amount } : {}),
      ...((a.hash ?? previous?.hash) ? { hash: a.hash ?? previous?.hash } : {}),
    });
  }
  return [...all.values()].sort((a, b) => b.at - a.at || a.id.localeCompare(b.id)).slice(0, MAX_SYNC_ACTIVITY);
}

export function snapshotOf(profile: Profile, activity: ActivityEntry[]): SyncSnapshot {
  return {
    schema: 1, handle: profile.handle, handleKey: profile.handleKey,
    pastHandleKeys: [...new Set(profile.pastHandleKeys ?? [])].filter(k => k !== profile.handleKey).sort(),
    handleUpdatedAt: profile.handleUpdatedAt ?? 0, funded: profile.funded,
    gifts: mergeGifts(profile.gifts, []), activity: mergeActivity(activity, []),
  };
}

// Never replace a populated browser with an empty one. A newer handle rotation wins and older
// keys remain available for gifts sealed before that rotation. Gift and activity entries are unions.
export function mergeSnapshots(local: SyncSnapshot, remote: SyncSnapshot | null): SyncSnapshot {
  if (!remote) return local;
  const winner = !remote.handle && local.handle ? local
    : !local.handle && remote.handle ? remote
    : local.handleUpdatedAt > remote.handleUpdatedAt ? local
    : local.handleUpdatedAt === remote.handleUpdatedAt &&
      local.pastHandleKeys.includes(remote.handleKey) && !remote.pastHandleKeys.includes(local.handleKey) ? local : remote;
  return {
    schema: 1, handle: winner.handle, handleKey: winner.handleKey,
    pastHandleKeys: [...new Set([local.handleKey, remote.handleKey, ...local.pastHandleKeys, ...remote.pastHandleKeys])]
      .filter(k => k !== winner.handleKey).sort(),
    handleUpdatedAt: winner.handleUpdatedAt, funded: local.funded || remote.funded,
    gifts: mergeGifts(local.gifts, remote.gifts), activity: mergeActivity(local.activity, remote.activity),
  };
}