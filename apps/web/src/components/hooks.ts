"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { loadProfile, subscribe, type Profile } from "@/lib/account";
import { friendlyError, readGift, type GiftView } from "@/lib/actions";

/** Null while rendering on the server and during hydration. */
export const useProfile = (): Profile | null => useSyncExternalStore(subscribe, loadProfile, () => null);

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

export function useGift(id: string) {
  const [gift, setGift] = useState<GiftView | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setGift(await readGift(id));
      setError(null);
    } catch (e) {
      setError(friendlyError(e));
    }
  }, [id]);
  useEffect(() => void reload(), [reload]);
  return { gift, error, reload };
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
