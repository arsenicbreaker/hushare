import { isHex, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { maybeDeployment } from "./config";

/**
 * The demo account lives in this browser: one key for the wallet and a separate one for the
 * @handle, so a handle never reveals a wallet address. Testnet only.
 */
export interface Profile {
  walletKey: Hex;
  handleKey: Hex;
  handle: string | null;
  funded: boolean;
  gifts: MyGift[];
  /** Gift numbers and funding belong to one deployment. A new one starts them over. */
  contract: Address | null;
  inbox: Inbox;
}

/** Where the search for gifts to this handle stopped, and what it found. */
export interface Inbox {
  next: number;
  found: string[];
}

export interface MyGift {
  id: string;
  role: "creator" | "giver" | "recipient";
  forName: string;
  /** Only for gifts by link that this browser created: lets the creator copy the link again. */
  linkSecret?: Hex;
  /** Only for gifts to a handle: lets friends check the recipient. */
  claimSecret?: Hex;
}

const KEY = `hushare.profile.${process.env.NEXT_PUBLIC_CHAIN_ID ?? "97"}`;
const EMPTY = { gifts: [], funded: false, inbox: { next: 1, found: [] } };
const listeners = new Set<() => void>();
let cached: Profile | null = null;

export function loadProfile(): Profile {
  if (cached) return cached;
  const saved = localStorage.getItem(KEY);
  const contract = maybeDeployment?.gift ?? null;
  cached = saved
    ? (JSON.parse(saved) as Profile)
    : { walletKey: generatePrivateKey(), handleKey: generatePrivateKey(), handle: null, contract, ...EMPTY };
  const isMoved = contract !== null && cached.contract !== contract;
  if (isMoved) cached = { ...cached, handle: null, contract, ...EMPTY };
  if (!saved || isMoved) localStorage.setItem(KEY, JSON.stringify(cached));
  return cached;
}

const CODE = "hushare1:";

/** Everything needed to use this account in another browser. Whoever has it controls the account. */
export const recoveryCode = (profile: Profile): string =>
  CODE + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(profile))));

export function restoreProfile(code: string): void {
  let profile: Profile;
  try {
    const text = code.trim();
    if (!text.startsWith(CODE)) throw new Error();
    profile = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.slice(CODE.length)), (c) => c.charCodeAt(0))));
    // Throws unless both are usable keys.
    for (const key of [profile.walletKey, profile.handleKey]) privateKeyToAccount(isHex(key) ? key : "0x");
    if (!Array.isArray(profile.gifts) || !Array.isArray(profile.inbox.found)) throw new Error();
  } catch {
    throw new Error("That is not a complete recovery code. Copy all of it and try again.");
  }
  localStorage.setItem(KEY, JSON.stringify(profile));
  // The rest of the app may hold on to the old keys, so start it over.
  window.location.assign("/");
}

export function updateProfile(change: Partial<Profile>): void {
  cached = { ...loadProfile(), ...change };
  localStorage.setItem(KEY, JSON.stringify(cached));
  listeners.forEach((listener) => listener());
}

export function rememberGift(gift: MyGift): void {
  const others = loadProfile().gifts.filter((g) => !(g.id === gift.id && g.role === gift.role));
  updateProfile({ gifts: [gift, ...others] });
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cached = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const walletAccount = (profile: Profile): PrivateKeyAccount => privateKeyToAccount(profile.walletKey);
