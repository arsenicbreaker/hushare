"use client";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";

const THRESHOLD = 64;
const MAX_PULL = 112;

/** Touch-only pull-to-refresh wrapper that only engages at the top of the page. */
export function PullRefresh({
  onRefresh,
  children,
}: {
  onRefresh: () => Promise<void> | void;
  children: ReactNode;
}) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const startY = useRef<number | null>(null);
  const pulling = useRef(false);
  const busyRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const canStart = () => {
    if (busyRef.current || typeof window === "undefined") return false;
    if (window.scrollY > 0) return false;
    if (document.querySelector("dialog[open]")) return false;
    return true;
  };

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1 || !canStart()) {
      startY.current = null;
      pulling.current = false;
      return;
    }
    startY.current = event.touches[0].clientY;
    pulling.current = false;
  };

  const onTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    if (startY.current === null || event.touches.length !== 1 || busyRef.current) return;
    if (window.scrollY > 0) {
      startY.current = null;
      pulling.current = false;
      if (pull !== 0) setPull(0);
      return;
    }
    const delta = event.touches[0].clientY - startY.current;
    if (delta <= 0) {
      if (pulling.current) {
        pulling.current = false;
        setPull(0);
      }
      return;
    }
    pulling.current = true;
    const clamped = Math.min(MAX_PULL, delta);
    setPull(clamped);
  };

  const finishTouch = async () => {
    if (!pulling.current) {
      startY.current = null;
      return;
    }
    const ready = pull >= THRESHOLD;
    startY.current = null;
    pulling.current = false;
    if (!ready) {
      setPull(0);
      return;
    }
    busyRef.current = true;
    setRefreshing(true);
    setPull(THRESHOLD);
    try {
      await onRefresh();
    } finally {
      busyRef.current = false;
      setRefreshing(false);
      setPull(0);
    }
  };

  const visible = refreshing || pull > 12;
  const ready = pull >= THRESHOLD;
  const offset = reducedMotion ? 0 : Math.min(48, Math.round(pull * 0.42));

  return (
    <div
      className="pull-refresh"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={finishTouch}
      onTouchCancel={finishTouch}
    >
      <div className={visible ? "pull-indicator is-visible" : "pull-indicator"} role="status" aria-live="polite">
        {visible && (
          <>
            <span className={refreshing ? "spinner pull-spinner" : "pull-dot"} aria-hidden="true" />
            <span>{refreshing ? "Refreshing..." : ready ? "Release to refresh" : "Pull to refresh"}</span>
          </>
        )}
      </div>
      <div
        className="pull-content"
        style={offset > 0 ? { transform: `translate3d(0, ${offset}px, 0)` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
