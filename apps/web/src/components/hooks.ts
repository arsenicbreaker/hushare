"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { hasPassword, isLocked, isUsed, loadProfile, session, subscribe, type Profile, type Session } from "@/lib/account";
import { friendlyError, findGift, readSpendable, type GiftView } from "@/lib/actions";

/** Null while rendering on the server, during hydration, and while the account is locked. */
export const useProfile = (): Profile | null =>
  useSyncExternalStore(subscribe, () => (isLocked() ? null : loadProfile()), () => null);

/** Null while rendering on the server and during hydration. */
export const useSession = (): Session | null => useSyncExternalStore(subscribe, session, () => null);

/** True when this browser has an account that holds something, which another account would replace. */
export const useReplaces = (): boolean =>
  useSyncExternalStore(subscribe, () => session() === "locked" || (session() === "in" && isUsed(loadProfile())), () => false);

export const useHasPassword = (): boolean => useSyncExternalStore(subscribe, hasPassword, () => false);

/** Reads the part of the URL after #, which browsers never send to a server. */
export function useFragment(): URLSearchParams | null {
  const hash = useSyncExternalStore(
    (listener) => {
      window.addEventListener("hashchange", listener);
      return () => window.removeEventListener("hashchange", listener);
    },
    () => window.location.hash,
    () => null,
  );
  // The same object until the hash changes, so effects can depend on it.
  return useMemo(() => (hash === null ? null : new URLSearchParams(hash.slice(1))), [hash]);
}

/** `error` is only set while there is nothing to show. A later reload that fails keeps the gift on screen. */
export function useGift(code: string) {
  const [gift, setGift] = useState<GiftView | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const isLoaded = useRef(false);
  const reload = useCallback(async () => {
    try {
      setGift(await findGift(code));
      isLoaded.current = true;
      setError(null);
    } catch (e) {
      if (isLoaded.current) console.error(e);
      else setError(friendlyError(e));
    }
  }, [code]);
  useEffect(() => void reload(), [reload]);
  return { gift, error, reload };
}

/** What this account can spend: undefined while it is being read, null when it could not be read. */
export function useSpendable(): bigint | null | undefined {
  const [spendable, setSpendable] = useState<bigint | null | undefined>(undefined);
  useEffect(() => {
    let current = true;
    readSpendable().then(
      (value) => current && setSpendable(value),
      () => current && setSpendable(null), // The amount is checked again before anything is sent.
    );
    return () => {
      current = false;
    };
  }, []);
  return spendable;
}

/** Runs one slow action at a time and tracks what it is doing. */
export function useAction() {
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const run = useCallback(async (work: (onStep: (step: string) => void) => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    setStep("Starting");
    try {
      await work(setStep);
    } catch (e) {
      console.error(e);
      setError(friendlyError(e));
    } finally {
      busy.current = false;
      setStep(null);
    }
  }, []);
  const clear = useCallback(() => setError(null), []);
  return { step, error, run, clear, isBusy: step !== null };
}
