import type { Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";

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
}

export interface MyGift {
  id: string;
  role: "creator" | "giver" | "recipient";
  forName: string;
  /** Only for gifts by link that this browser created: lets the creator copy the link again. */
  linkSecret?: Hex;
  /** Only for gifts to a handle: lets friends check the recipient. */
  claimSecret?: Hex;
  /** Only for givers: this browser already took the money back. */
  refunded?: boolean;
}

const KEY = `hushare.profile.${process.env.NEXT_PUBLIC_CHAIN_ID ?? "97"}`;
const listeners = new Set<() => void>();
let cached: Profile | null = null;

export function loadProfile(): Profile {
  if (cached) return cached;
  const saved = localStorage.getItem(KEY);
  cached = saved
    ? (JSON.parse(saved) as Profile)
    : { walletKey: generatePrivateKey(), handleKey: generatePrivateKey(), handle: null, funded: false, gifts: [] };
  if (!saved) localStorage.setItem(KEY, JSON.stringify(cached));
  return cached;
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
