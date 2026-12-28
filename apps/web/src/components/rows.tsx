import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, IconTile, type IconName } from "./icons";

/** A list of places to go, like the settings of a phone. */
export const Menu = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="panel settings">
    <h2>{title}</h2>
    <ul className="rows links">{children}</ul>
  </section>
);

type Row = { icon: IconName; name: string; note?: string; value?: string };

const RowBody = ({ icon, name, note, value }: Row) => (
  <>
    <IconTile name={icon} />
    <span className="name">
      <b>{name}</b>
      {note && <span className="small soft">{note}</span>}
    </span>
    {value && <span className="small soft value">{value}</span>}
    <span className="go">
      <Icon name="next" size={18} />
    </span>
  </>
);

export const MenuRow = ({ href, ...row }: Row & { href: string }) => (
  <li>
    <Link href={href}>
      <RowBody {...row} />
    </Link>
  </li>
);

/** Looks like a place to go, but does something here. */
export const MenuButton = ({ onClick, children, ...row }: Row & { onClick: () => void; children?: ReactNode }) => (
  <li>
    <button type="button" onClick={onClick}>
      <RowBody {...row} />
    </button>
    {children}
  </li>
);
