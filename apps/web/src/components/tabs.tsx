"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { Bend } from "./glass";
import { Icon, type IconName } from "./icons";

const TABS: { href: string; name: string; icon: IconName; also?: RegExp }[] = [
  { href: "/app", name: "Home", icon: "home" },
  { href: "/app/gifts", name: "Gifts", icon: "gift", also: /^\/app\/gift\// },
  { href: "/app/wallet", name: "Wallet", icon: "wallet" },
  { href: "/app/account", name: "Account", icon: "person", also: /^\/app\/(account\/|handle)/ },
];

/** Pages with their own button at the bottom keep the menu away. */
export const hasMenu = (path: string) => path === "/app/help" || TABS.some(({ href }) => href === path);

/** The space between the edge of the capsule and its tabs, as in globals.css. */
const PAD = 5;
/** The bubble stays large at least this long, so a quick tap shows it too. */
const LIFT_MS = 300;
/** Letting go this far above or below the menu changes nothing. */
const AWAY = 90;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/**
 * The menu: a capsule of glass with a round button beside it. At the bottom on every screen, as in a
 * phone app. A press makes the bubble grow out of the capsule, and it slides along with the finger.
 */
export function Tabs({ path }: { path: string }) {
  const router = useRouter();
  const capsule = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  /** Where the finger holds the bubble, counted in tabs. */
  const [held, setHeld] = useState<number | null>(null);
  const [isLifted, setLifted] = useState(false);
  /** The tab that was chosen, until its page is there. */
  const [next, setNext] = useState<{ tab: number; from: string } | null>(null);
  const press = useRef({ x: 0, at: 0, isDrag: false, doneAt: -Infinity });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // The reflections move over the glass while the page scrolls, as if the phone were tilted.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onScroll = () => nav.current?.style.setProperty("--tilt", String(Math.sin(window.scrollY / 160)));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const current = TABS.findIndex(({ href, also }) => href === path || also?.test(path));
  const resting = next?.from === path ? next.tab : current;
  const at = held ?? resting;
  const shown = Math.round(at);

  const under = (x: number) => {
    const box = capsule.current!.getBoundingClientRect();
    return (x - box.left - PAD) / ((box.width - 2 * PAD) / TABS.length);
  };
  const tabAt = (x: number) => clamp(Math.floor(under(x)), 0, TABS.length - 1);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Other buttons and keys keep what they do on a link, such as opening a new tab.
    if (event.button !== 0 || !event.isPrimary || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    clearTimeout(timer.current);
    press.current = { x: event.clientX, at: event.timeStamp, isDrag: false, doneAt: -Infinity };
    setHeld(tabAt(event.clientX));
    setLifted(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (held === null) return;
    if (Math.abs(event.clientX - press.current.x) > 6) press.current.isDrag = true;
    if (press.current.isDrag) setHeld(clamp(under(event.clientX) - 0.5, -0.08, TABS.length - 0.92));
  };
  const letGo = (event: PointerEvent<HTMLDivElement>, isChoice: boolean) => {
    if (held === null) return;
    press.current.doneAt = event.timeStamp;
    timer.current = setTimeout(() => setLifted(false), Math.max(0, LIFT_MS - (event.timeStamp - press.current.at)));
    setHeld(null);
    const box = event.currentTarget.getBoundingClientRect();
    if (!isChoice || event.clientY < box.top - AWAY || event.clientY > box.bottom + AWAY) return;
    const tab = tabAt(event.clientX);
    if (TABS[tab].href === path) return void window.scrollTo({ top: 0 });
    setNext({ tab, from: path });
    router.push(TABS[tab].href);
  };
  /** The click that follows a press was already answered. A click from a keyboard has no press. */
  const onClick = (event: MouseEvent) => {
    if (event.timeStamp - press.current.doneAt < 700) event.preventDefault();
    press.current.doneAt = -Infinity;
  };

  return (
    <>
      <div className="tabs-blur" aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <nav ref={nav} className="tabs" aria-label="Main menu">
        <div
          ref={capsule}
          className={isLifted ? "capsule lifted" : "capsule"}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => letGo(event, true)}
          onPointerCancel={(event) => letGo(event, false)}
          onClickCapture={onClick}
          onContextMenu={(event) => held !== null && event.preventDefault()}
        >
          <Bend id="capsule-bend" of={capsule} />
          <span ref={bubble} className={held === null ? "bubble" : "bubble held"} aria-hidden hidden={at < 0 && held === null} style={{ "--at": held === null ? Math.max(at, 0) : at } as CSSProperties}>
            <Bend id="bubble-bend" of={bubble} />
          </span>
          {TABS.map(({ href, name, icon }, i) => (
            <Link key={href} href={href} draggable={false} className={i === shown ? "on" : undefined} aria-current={i === current ? "page" : undefined}>
              <Icon name={icon} size={24} />
              {name}
            </Link>
          ))}
        </div>
        <Link href="/app/create" className="new-gift" aria-label="Wrap a new gift">
          <Icon name="plus" size={28} />
        </Link>
      </nav>
    </>
  );
}
