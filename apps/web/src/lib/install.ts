/** Putting the app on the home screen. Chrome and Edge ask by themselves, other browsers need a few taps in their own menu. */
type InstallPrompt = Event & { prompt(): Promise<{ outcome: "accepted" | "dismissed" }> };

const CLOSED = "hushare.install";

export type InstallState = "offer" | "closed" | "installed";
export type Device = "ios" | "android" | "mac-safari" | "desktop";

let saved: InstallPrompt | null = null;
let isDone = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

/** The browser makes its offer once per page load, often on the landing page, so this runs on every page. */
export function listenForInstall(): () => void {
  const keep = (event: Event) => {
    event.preventDefault();
    saved = event as InstallPrompt;
  };
  const done = () => {
    isDone = true;
    changed();
  };
  window.addEventListener("beforeinstallprompt", keep);
  window.addEventListener("appinstalled", done);
  return () => {
    window.removeEventListener("beforeinstallprompt", keep);
    window.removeEventListener("appinstalled", done);
  };
}

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

export function installState(): InstallState {
  if (isDone || isStandalone()) return "installed";
  return localStorage.getItem(CLOSED) ? "closed" : "offer";
}

export function closeOffer(): void {
  localStorage.setItem(CLOSED, "1");
  changed();
}

/** False when this browser cannot ask, so the person needs the steps instead. */
export async function askToInstall(): Promise<boolean> {
  if (!saved) return false;
  const prompt = saved;
  saved = null; // It works once.
  try {
    await prompt.prompt();
    return true;
  } catch {
    return false;
  }
}

export function device(): Device {
  const { userAgent, maxTouchPoints } = navigator;
  // An iPad says it is a Mac, but no Mac has a touch screen.
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return "ios";
  if (/Android/.test(userAgent)) return "android";
  return /Macintosh/.test(userAgent) && /Safari/.test(userAgent) && !/Chrome|Chromium|Edg/.test(userAgent) ? "mac-safari" : "desktop";
}
