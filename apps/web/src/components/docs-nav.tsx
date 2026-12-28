"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

export type DocsMenu = { title: string; pages: { name: string; href: string }[] }[];

/** All pages of the docs. It stands beside the text, and folds into one line on a phone. */
export function DocsNav({ menu }: { menu: DocsMenu }) {
  const path = usePathname();
  const fold = useRef<HTMLDetailsElement>(null);
  const current = menu.flatMap(({ pages }) => pages).find(({ href }) => href === path);

  useEffect(() => {
    if (fold.current) fold.current.open = false;
  }, [path]);

  const lists = menu.map(({ title, pages }) => (
    <div key={title}>
      <b>{title}</b>
      <ul>
        {pages.map(({ name, href }) => (
          <li key={href}>
            <Link href={href} aria-current={href === path ? "page" : undefined}>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  ));

  return (
    <>
      <nav className="docs-side" aria-label="Docs">
        {lists}
      </nav>
      <details className="docs-fold" ref={fold}>
        <summary>
          <span>
            <span className="soft">Docs</span> {current?.name}
          </span>
          <Icon name="down" size={20} />
        </summary>
        <nav aria-label="Docs">{lists}</nav>
      </details>
    </>
  );
}

export function CopyCode({ text }: { text: string }) {
  const [isCopied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1_600);
    }, console.error);
  return (
    <button type="button" onClick={copy}>
      {isCopied ? "Copied" : "Copy"}
    </button>
  );
}
