"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { askToInstall, closeOffer, device, installState, listenForInstall, subscribeInstall, type Device } from "@/lib/install";
import { useProfile } from "./hooks";
import { Icon } from "./icons";
import { MenuButton } from "./rows";

/** In the root layout, so the browser's offer is also heard on the landing page. */
export function InstallListener() {
  useEffect(listenForInstall, []);
  return null;
}

const useInstallState = () => useSyncExternalStore(subscribeInstall, installState, () => null);

const STEPS: Record<Device, ReactNode[]> = {
  ios: [
    <>Tap <b>Share</b> in your browser. In newer versions of Safari it is behind the <b>•••</b> button.</>,
    <>Scroll down and tap <b>Add to Home Screen</b>.</>,
    <>Keep <b>Open as Web App</b> on if you see it, and tap <b>Add</b>.</>,
  ],
  android: [
    <>Open the menu of your browser, usually <b>⋮</b> at the top.</>,
    <>Tap <b>Add to Home screen</b> or <b>Install app</b>.</>,
    <>Tap <b>Install</b>.</>,
  ],
  "mac-safari": [
    <>Open the <b>File</b> menu at the top of the screen.</>,
    <>Choose <b>Add to Dock</b>, then <b>Add</b>.</>,
  ],
  desktop: [
    <>Use Chrome or Edge, and look for the install icon at the right end of the address bar.</>,
    <>Click it, then <b>Install</b>.</>,
    <>For your phone, open this site there and tap <b>Install app</b>.</>,
  ],
};

/** Apple gives an installed app its own storage, so the account in the browser does not come along. */
function OwnStorage({ onLeave }: { onLeave: () => void }) {
  const profile = useProfile();
  if (!profile) return null;
  if (profile.isEmail) return <p className="install-note">The app asks you to log in once more. Use the same Google account or email.</p>;
  return (
    <p className="install-note">
      The app starts without your account. <Link href="/app/account/recovery" onClick={onLeave}>Copy your recovery code</Link> first, then enter it in the app.
    </p>
  );
}

/** Asks the browser to install, or shows how to do it by hand. */
function useInstaller() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<Device | null>(null);
  const install = async () => {
    if (await askToInstall()) return;
    setKind(device());
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  const sheet = (
    // A click on the dialog itself is a click beside the sheet.
    <dialog ref={dialog} className="sheet" aria-labelledby="install-title" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet-body">
        <img src="/icon-192.png" alt="" width="64" height="64" className="install-icon" />
        <h2 id="install-title">Put Hushare on your {kind === "desktop" || kind === "mac-safari" ? "computer" : "home screen"}</h2>
        {kind && (
          <ol className="install-steps">
            {STEPS[kind].map((step, i) => (
              <li key={i}>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        )}
        {(kind === "ios" || kind === "mac-safari") && <OwnStorage onLeave={close} />}
        <button type="button" className="button" onClick={close}>
          Got it
        </button>
      </div>
    </dialog>
  );
  return { install, sheet };
}

/** The strip above the app, until it is installed or closed. */
export function InstallBanner() {
  const state = useInstallState();
  const { install, sheet } = useInstaller();
  if (state !== "offer") return null;
  return (
    <aside className="install" aria-label="Install the app">
      <button type="button" className="install-close" onClick={closeOffer} aria-label="Close">
        <Icon name="close" size={20} />
      </button>
      <img src="/icon-192.png" alt="" width="44" height="44" className="install-icon" />
      <p>
        <b>Hushare</b>
        <span className="soft">Gift stocks, quietly</span>
      </p>
      <button type="button" className="button small" onClick={install}>
        Install app
      </button>
      {sheet}
    </aside>
  );
}

/** The way back to it for people who closed the strip. */
export function InstallRow() {
  const state = useInstallState();
  const { install, sheet } = useInstaller();
  if (state === null || state === "installed") return null;
  return (
    <MenuButton icon="install" name="Install app" note="Opens from your home screen, without the browser" onClick={install}>
      {sheet}
    </MenuButton>
  );
}
