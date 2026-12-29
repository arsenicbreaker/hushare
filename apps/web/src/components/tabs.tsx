"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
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
/** How closely the bubble trails the finger, in milliseconds. It evens out the uneven steps of a touch screen. */
const TRAIL_MS = 30;
/** After a slow frame the bubble catches up over the next ones and does not jump. */
const LONGEST_FRAME_MS = 34;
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
  /** The tab under the finger. Where exactly the bubble is only lives in `slide`: drawing React for every
      step of a finger is too slow on a phone. */
  const [held, setHeld] = useState<number | null>(null);
  const [isLifted, setLifted] = useState(false);
  /** The tab that was chosen, until its page is there. */
  const [next, setNext] = useState<{ tab: number; from: string } | null>(null);
  const press = useRef({ active: false, x: 0, at: 0, isDrag: false, doneAt: -Infinity });
  /** Where the bubble is and where it goes, counted in tabs, and the capsule as it was when pressed. The
      bubble follows `via`, which follows the finger: twice smoothed, it speeds up and slows down evenly. */
  const slide = useRef({ at: 0, via: 0, to: 0, left: 0, tab: 1, frame: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      cancelAnimationFrame(slide.current.frame);
    },
    [],
  );

  const current = TABS.findIndex(({ href, also }) => href === path || also?.test(path));
  const resting = next?.from === path ? next.tab : current;
  const shown = held ?? resting;

  const under = (x: number) => (x - slide.current.left) / slide.current.tab;
  const tabAt = (x: number) => clamp(Math.floor(under(x)), 0, TABS.length - 1);

  /** Moves the bubble once per frame, however many times the finger reports a move. */
  const follow = () => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    const place = () => (bubble.current!.style.translate = `${slide.current.at * 100}% 0`);
    // At once, because without its transition the bubble would first jump to where it was going.
    place();
    const step = (now: number) => {
      const s = slide.current;
      const passed = clamp(now - last, 0, LONGEST_FRAME_MS);
      last = now;
      const share = still ? 1 : 1 - Math.exp(-passed / TRAIL_MS);
      s.via += (s.to - s.via) * share;
      s.at += (s.via - s.at) * share;
      place();
      s.frame = requestAnimationFrame(step);
    };
    cancelAnimationFrame(slide.current.frame);
    slide.current.frame = requestAnimationFrame(step);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Other buttons and keys keep what they do on a link, such as opening a new tab.
    if (event.button !== 0 || !event.isPrimary || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    clearTimeout(timer.current);
    press.current = { active: true, x: event.clientX, at: event.timeStamp, isDrag: false, doneAt: -Infinity };
    const box = capsule.current!.getBoundingClientRect();
    const old = bubble.current!.getBoundingClientRect();
    Object.assign(slide.current, { left: box.left + PAD, tab: (box.width - 2 * PAD) / TABS.length });
    const tab = tabAt(event.clientX);
    slide.current.to = tab;
    slide.current.at = slide.current.via = old.width ? under(old.left + old.width / 2) - 0.5 : tab;
    follow();
    setHeld(tab);
    setLifted(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!press.current.active) return;
    if (Math.abs(event.clientX - press.current.x) > 6) press.current.isDrag = true;
    if (!press.current.isDrag) return;
    slide.current.to = clamp(under(event.clientX) - 0.5, -0.08, TABS.length - 0.92);
    setHeld(tabAt(event.clientX));
  };
  const letGo = (event: PointerEvent<HTMLDivElement>, isChoice: boolean) => {
    if (!press.current.active) return;
    press.current.active = false;
    press.current.doneAt = event.timeStamp;
    timer.current = setTimeout(() => setLifted(false), Math.max(0, LIFT_MS - (event.timeStamp - press.current.at)));
    cancelAnimationFrame(slide.current.frame);
    const box = event.currentTarget.getBoundingClientRect();
    const isAway = !isChoice || event.clientY < box.top - AWAY || event.clientY > box.bottom + AWAY;
    const tab = tabAt(event.clientX);
    const isNew = !isAway && TABS[tab].href !== path;
    // The style sheet takes over and brings the bubble to its tab. It has to know that tab before it does:
    // otherwise the bubble jumps back to the old one first.
    flushSync(() => {
      setHeld(null);
      if (isNew) setNext({ tab, from: path });
      else if (!isAway) setNext(null);
    });
    bubble.current!.style.translate = "";
    if (isNew) router.push(TABS[tab].href);
    else if (!isAway) window.scrollTo({ top: 0 });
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
      <nav className="tabs" aria-label="Main menu">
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
          <span ref={bubble} className={held === null ? "bubble" : "bubble held"} aria-hidden hidden={shown < 0} style={{ "--at": Math.max(resting, 0) } as CSSProperties}>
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
