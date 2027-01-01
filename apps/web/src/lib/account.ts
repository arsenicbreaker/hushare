import { isHex, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { maybeDeployment } from "./config";
import { clearActivity, loadActivity } from "./activity";
import { resetSession } from "./fhe";
import { isVault, seal, unseal, vaultKey, type VaultKey } from "./vault";

/**
 * The demo account lives in this browser: one key for the wallet and a separate one for the
 * @handle, so a handle never reveals a wallet address. Testnet only.
 */
export interface Profile {
  walletKey: Hex;
  handleKey: Hex;
  /** Earlier keys of the handle. They still open gifts that were sent before it got a new one. */
  pastHandleKeys?: Hex[];
  handle: string | null;
  /** Orders handle registration and rotation during encrypted sync. Older profiles start at zero. */
  handleUpdatedAt?: number;
  /** The keys come from a Google or email login, so the same login opens this account in any browser. */
  isEmail?: boolean;
  /** This person chose to use the app without a login. */
  isGuest?: boolean;
  /** The recovery code was copied at least once. */
  isBackedUp?: boolean;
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
/** Set once the password was typed or chosen on this page. */
let vault: VaultKey | null = null;

const parse = (text: string | null): unknown => (text === null ? null : JSON.parse(text));

/** What is on disk: the account itself, or a vault when it has a password. */
function save(profile: Profile): void {
  const text = JSON.stringify(profile);
  localStorage.setItem(KEY, vault ? JSON.stringify(seal(vault, text)) : text);
  cached = profile;
}

/** True while the account has a password that was not typed on this page yet. */
export function isLocked(): boolean {
  if (cached) return false;
  const saved = parse(localStorage.getItem(KEY));
  return isVault(saved) && saved.salt !== vault?.salt;
}

export const hasPassword = (): boolean => vault !== null;

export function loadProfile(): Profile {
  if (cached) return cached;
  if (isLocked()) throw new Error("Unlock your account first.");
  const saved = parse(localStorage.getItem(KEY));
  if (!isVault(saved)) vault = null; // The password was removed in another tab.
  const contract = maybeDeployment?.gift ?? null;
  let profile = (isVault(saved) ? JSON.parse(unseal(vault!, saved)) : saved) as Profile | null;
  const isNew = profile === null;
  profile ??= { walletKey: generatePrivateKey(), handleKey: generatePrivateKey(), handle: null, contract, ...EMPTY };
  const isMoved = contract !== null && profile.contract !== contract;
  if (isMoved) profile = { ...profile, handle: null, handleUpdatedAt: 0, pastHandleKeys: [], contract, ...EMPTY };
  if (isNew || isMoved) save(profile);
  return (cached = profile);
}

/** An account exists here and was used, or its owner logged in or chose to go on without a login. */
export type Session = "locked" | "out" | "in";

/** Never creates an account, so looking at the welcome screen leaves nothing behind. */
export function session(): Session {
  if (isLocked()) return "locked";
  if (!cached && localStorage.getItem(KEY) === null) return "out";
  const profile = loadProfile();
  return profile.isEmail || profile.isGuest || isUsed(profile) ? "in" : "out";
}

/** Holds something that would be lost with the account. */
export const isUsed = (profile: Profile): boolean => profile.funded || profile.handle !== null || profile.gifts.length > 0;

export const enterAsGuest = (): void => updateProfile({ isGuest: true });

/** Removes the account from this browser. Without a login or a recovery code, nobody can bring it back. */
export function logOut(): void {
  for (const key of Object.keys(localStorage)) {
    if (key === KEY || key.startsWith("hushare.opened.")) localStorage.removeItem(key);
  }
  clearActivity();
  sessionStorage.removeItem(RETURN);
  cached = null;
  vault = null;
  resetSession();
  window.location.assign("/");
}

const RETURN = "hushare.return";

/**
 * Remembers this page while someone logs in elsewhere. The part after # can hold the key to a gift,
 * so it waits in this tab and never goes to the login service.
 */
export const rememberPage = (): void =>
  sessionStorage.setItem(RETURN, window.location.pathname + window.location.hash);

export function rememberedPage(): string {
  const page = sessionStorage.getItem(RETURN);
  return page && /^\/(app|g|open|proof)(\/|$|#)/.test(page) ? page : "/app";
}

/** The rest of the app may hold on to old keys, so this loads the page anew. */
function startOver(): void {
  const page = rememberedPage();
  sessionStorage.removeItem(RETURN);
  window.location.assign(page);
}

const WRONG_PASSWORD = "That password does not match.";

export async function unlock(password: string): Promise<void> {
  const saved = parse(localStorage.getItem(KEY));
  if (isVault(saved)) {
    const key = await vaultKey(password, saved.salt);
    try {
      unseal(key, saved);
    } catch {
      throw new Error(WRONG_PASSWORD);
    }
    vault = key;
  }
  notify();
}

export const MIN_PASSWORD = 8;

/** Encrypts the account in this browser and its recovery code. Null goes back to no password. */
export async function setPassword(password: string | null): Promise<void> {
  if (password !== null && password.length < MIN_PASSWORD) throw new Error(`Use at least ${MIN_PASSWORD} characters.`);
  const key = password === null ? null : await vaultKey(password);
  const profile = loadProfile(); // Read after the wait, so nothing that changed meanwhile is lost.
  vault = key;
  save(profile);
  notify();
}

const PLAIN_CODE = "hushare1:";
const LOCKED_CODE = "hushare2:";

const encode = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
const decode = (code: string) => new TextDecoder().decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0)));

/** Everything needed to use this account in another browser. With a password, it is useless without it. */
export function recoveryCode(profile: Profile): string {
  const text = JSON.stringify(profile);
  return vault ? LOCKED_CODE + encode(JSON.stringify(seal(vault, text))) : PLAIN_CODE + encode(text);
}

export const needsPassword = (code: string): boolean => code.trim().startsWith(LOCKED_CODE);

export async function restoreProfile(code: string, password: string): Promise<void> {
  const text = code.trim();
  const incomplete = new Error("That is not a complete recovery code. Copy all of it and try again.");
  let profile: Profile;
  let key: VaultKey | null = null;
  try {
    if (needsPassword(text)) {
      const sealed: unknown = JSON.parse(decode(text.slice(LOCKED_CODE.length)));
      if (!isVault(sealed)) throw incomplete;
      key = await vaultKey(password, sealed.salt);
      try {
        profile = JSON.parse(unseal(key, sealed));
      } catch {
        throw new Error(WRONG_PASSWORD);
      }
    } else {
      if (!text.startsWith(PLAIN_CODE)) throw incomplete;
      profile = JSON.parse(decode(text.slice(PLAIN_CODE.length)));
    }
    // Throws unless both are usable keys.
    for (const k of [profile.walletKey, profile.handleKey]) privateKeyToAccount(isHex(k) ? k : "0x");
    if (!Array.isArray(profile.gifts) || !Array.isArray(profile.inbox.found)) throw incomplete;
  } catch (error) {
    throw error instanceof Error && error.message === WRONG_PASSWORD ? error : incomplete;
  }
  // The restored account keeps the password its code had, if any.
  resetSession();
  vault = key;
  save({ ...profile, isBackedUp: true, isGuest: !profile.isEmail });
  startOver();
}

/** Opens the account of a Google or email login and restores its encrypted backup. */
export async function openEmailAccount(keys: Pick<Profile, "walletKey" | "handleKey">): Promise<boolean> {
  // Already open here: keep it, with its gifts and its password.
  const previouslyOpen = !isLocked() && session() === "in" ? loadProfile() : null;
  if (previouslyOpen?.isEmail && previouslyOpen.walletKey !== keys.walletKey &&
      (isUsed(previouslyOpen) || loadActivity(walletAccount(previouslyOpen).address).length > 0)) {
    // Keep the original profile intact if its backup could not be written. The login screen
    // can retry this step using the already-derived keys, or return to the previous account.
    if (!(await (await import("./sync")).syncNow())) return false;
  }
  const isOpen = !isLocked() && loadProfile().walletKey === keys.walletKey;
  if (!isOpen) {
    resetSession();
    vault = null;
    save({ ...keys, handle: null, isEmail: true, contract: maybeDeployment?.gift ?? null, ...EMPTY });
  }
  // Restore encrypted state before showing an empty account on a new device.
  await (await import("./sync")).syncNow();
  startOver();
  return true;
}

const notify = () => listeners.forEach((listener) => listener());

export function updateProfile(change: Partial<Profile>): void {
  const profile = loadProfile();
  const changedHandle = (change.handle !== undefined && change.handle !== profile.handle) ||
    (change.handleKey !== undefined && change.handleKey !== profile.handleKey);
  const handleUpdatedAt = change.handleUpdatedAt ?? (changedHandle
    ? Math.max(Date.now(), (profile.handleUpdatedAt ?? 0) + 1)
    : profile.handleUpdatedAt);
  save({ ...profile, ...change, handleUpdatedAt });
  notify();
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
    resetSession();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const walletAccount = (profile: Profile): PrivateKeyAccount => privateKeyToAccount(profile.walletKey);
