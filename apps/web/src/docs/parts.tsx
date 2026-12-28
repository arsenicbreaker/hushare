import Link from "next/link";
import type { ReactNode } from "react";
import { CopyCode } from "@/components/docs-nav";
import { SCAN } from "@/components/site";

/** One page of the docs. Its sections also make the "On this page" list. */
export interface DocPage {
  /** The end of the address. Empty for the first page. */
  slug: string;
  name: string;
  lead: string;
  sections: [title: string, body: ReactNode][];
}

export const docPath = (slug: string) => (slug ? `/docs/${slug}` : "/docs");

export const sectionId = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** A link to another page of the docs, or to one of its sections. */
export const To = ({ page, children }: { page: string; children: ReactNode }) => <Link href={docPath(page)}>{children}</Link>;

export const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

export const Address = ({ value }: { value: string }) => (
  <Out href={SCAN + value}>
    <code>{value}</code>
  </Out>
);

export const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => (
  <div className="doc-table" tabIndex={0} role="region" aria-label={head.join(", ")}>
    <table>
      <thead>
        <tr>
          {head.map((name) => (
            <th key={name} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const Note = ({ title, tone = "sun", children }: { title: string; tone?: "sun" | "mint" | "sky"; children: ReactNode }) => (
  <aside className={`doc-note ${tone}`}>
    <b>{title}</b>
    <p>{children}</p>
  </aside>
);

export const Code = ({ name, children }: { name: string; children: string }) => (
  <figure className="doc-code">
    <figcaption>
      {name}
      <CopyCode text={children.trim()} />
    </figcaption>
    <pre tabIndex={0}>
      <code>{children.trim()}</code>
    </pre>
  </figure>
);

/** Boxes in a row, or in a column on a phone, with an arrow between them. */
export const Flow = ({ items }: { items: [name: string, text: string][] }) => (
  <ol className="doc-flow">
    {items.map(([name, text]) => (
      <li key={name}>
        <b>{name}</b>
        {text}
      </li>
    ))}
  </ol>
);
