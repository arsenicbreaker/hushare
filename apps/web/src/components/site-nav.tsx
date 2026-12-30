"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./icons";

export type NavItem = { name: string; text: string; href: string };

const isOutside = (href: string) => href.startsWith("https://");

/** Where a row stands: `--i` in the whole menu, for a phone, and `--n` in its own list. */
const place = (i: number, n: number) => ({ "--i": i, "--n": n }) as CSSProperties;

/** Words that rise out of their line when the menu opens. */
const Rise = ({ children }: { children: ReactNode }) => (
  <span className="rise">
    <span>{children}</span>
  </span>
);

/**
 * The menu of the public pages. A wide window shows two lists that drop down and a link. A phone
 * shows one button, which opens all of it as a full page with the main buttons at the bottom.
 */
export function SiteNav({ docs, menus, share, children }: { docs?: NavItem; menus: { name: string; items: NavItem[] }[]; share: string; children: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);
  const hovered = useRef<string | null>(null);
  const close = () => {
    hovered.current = null;
    setOpen(null);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    const onPress = (event: PointerEvent) => !nav.current?.contains(event.target as Node) && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  let row = 0;
  const line = ({ name, text, href }: NavItem, n = 0) => (
    <Link href={href} className="nav-row" style={place(row++, n)} onClick={close} {...(isOutside(href) && { target: "_blank", rel: "noopener noreferrer" })}>
      <b>
        <Rise>{name}</Rise>
      </b>{" "}
      <small>
        <Rise>{text}</Rise>
      </small>
    </Link>
  );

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
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" && open !== "all") {
                hovered.current = name;
                setOpen(name);
              }
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse" && open !== "all") {
                hovered.current = null;
                setOpen(null);
              }
            }}
          >
            <button
              type="button"
              style={place(row, 0)}
              aria-expanded={open === name}
              onClick={() => {
                if (hovered.current === name) {
                  hovered.current = null;
                  return;
                }
                setOpen(open === name ? null : name);
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                hovered.current = null;
                setOpen(open === name ? null : name);
              }}
            >
              <Rise>{name}</Rise>
              <Icon name="down" size={18} />
            </button>
            <ul>
              {items.map((item, n) => (
                <li key={item.name}>{line(item, n)}</li>
              ))}
            </ul>
          </div>
        ))}
        {docs && <div className="nav-docs">{line(docs)}</div>}
        <div className="nav-social">
          <a href={share} className="nav-row" style={place(row++, 0)} target="_blank" rel="noopener noreferrer" onClick={close}>
            <b>
              <Rise>X (Twitter)</Rise>
            </b>{" "}
            <small>
              <Rise>@hushare_gift</Rise>
            </small>
          </a>
        </div>
        <div className="nav-foot" onClick={close}>
          {children}
        </div>
      </div>
    </nav>
  );
}

export const ShareOnX = ({ href, children }: { href: string; children?: ReactNode }) => (
  <a href={href} className="nav-x" target="_blank" rel="noopener noreferrer" aria-label="Hushare on X">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
    {children}
  </a>
);
