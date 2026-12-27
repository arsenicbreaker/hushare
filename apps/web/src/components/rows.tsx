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

export function MenuRow({ href, icon, name, note, value }: { href: string; icon: IconName; name: string; note?: string; value?: string }) {
  return (
    <li>
      <Link href={href}>
        <IconTile name={icon} />
        <span className="name">
          <b>{name}</b>
          {note && <span className="small soft">{note}</span>}
        </span>
        {value && <span className="small soft value">{value}</span>}
        <span className="go">
          <Icon name="next" size={18} />
        </span>
      </Link>
    </li>
  );
}
