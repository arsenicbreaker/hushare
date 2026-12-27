"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

type Item = { name: string; text: string; href: string };

const isOutside = (href: string) => href.startsWith("https://");

/** The menu of the public page: two lists that drop down, and one button for all of it on a phone. */
export function SiteNav({ menus, share }: { menus: { name: string; items: Item[] }[]; share: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(null);
    const onPress = (event: PointerEvent) => !nav.current?.contains(event.target as Node) && setOpen(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  return (
    <nav ref={nav} aria-label="Main menu" className={open === "all" ? "site-nav shows" : "site-nav"}>
      <button type="button" className="nav-all" aria-expanded={open === "all"} aria-label="Menu" onClick={() => setOpen(open === "all" ? null : "all")}>
        <i />
        <i />
      </button>
      <div className="nav-items">
        {menus.map(({ name, items }) => (
          <div
            key={name}
            className={open === name ? "drop shows" : "drop"}
            onPointerEnter={(event) => event.pointerType === "mouse" && open !== "all" && setOpen(name)}
            onPointerLeave={(event) => event.pointerType === "mouse" && open !== "all" && setOpen(null)}
          >
            {/* A mouse has already opened the list when it gets to the button, so its click must not close it. */}
            <button
              type="button"
              aria-expanded={open === name}
              onPointerDown={(event) => event.pointerType !== "mouse" && setOpen(open === name ? null : name)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                setOpen(open === name ? null : name);
              }}
            >
              {name}
              <Icon name="down" size={18} />
            </button>
            <ul>
              {items.map((item) => (
                <li key={item.name}>
                  <Link href={item.href} onClick={() => setOpen(null)} {...(isOutside(item.href) && { target: "_blank", rel: "noreferrer" })}>
                    <b>{item.name}</b>
                    {item.text}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <a href={share} className="nav-x" target="_blank" rel="noreferrer" aria-label="Share Hushare on X">
          <XMark />
          <span>Share on X</span>
        </a>
      </div>
    </nav>
  );
}

export const XMark = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);
