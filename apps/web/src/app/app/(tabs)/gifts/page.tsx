"use client";
import Link from "next/link";
import { GiftList, Waiting } from "@/components/gifts";
import { useFragment, useProfile } from "@/components/hooks";
import { Toy } from "@/components/toy";
import { Loading } from "@/components/ui";
import type { MyGift } from "@/lib/account";

const FILTERS: { id: string; name: string; role?: MyGift["role"]; empty: string }[] = [
  { id: "all", name: "All", empty: "Gifts you wrap, chip in for or open show up here." },
  { id: "made", name: "Made by me", role: "creator", empty: "You have not wrapped a gift yet." },
  { id: "joined", name: "Chipped in", role: "giver", empty: "You have not chipped in for a gift yet. Ask a friend for their link." },
  { id: "opened", name: "Opened", role: "recipient", empty: "You have not opened a gift yet. Share your @handle to get one." },
];

export default function Gifts() {
  const profile = useProfile();
  const shown = useFragment()?.get("show");
  if (!profile) return <Loading>Loading your gifts</Loading>;
  const filter = FILTERS.find((f) => f.id === shown) ?? FILTERS[0];
  const ids = new Set(profile.gifts.filter((g) => !filter.role || g.role === filter.role).map((g) => g.id));
  return (
    <div className="tab">
      <h1>Gifts</h1>
      {profile.handle && <Waiting />}
      <nav className="filters" aria-label="Show">
        {FILTERS.map(({ id, name }) => (
          <a key={id} href={`#show=${id}`} className="chip" aria-current={id === filter.id ? "true" : undefined}>
            {name}
          </a>
        ))}
      </nav>
      <section className="panel">
        {ids.size > 0 ? (
          <GiftList gifts={profile.gifts.filter((g) => ids.has(g.id))} />
        ) : (
          <>
            <Toy name="hush-look" className="empty" />
            <p className="soft centered">{filter.empty}</p>
            <Link className="button" href="/app/create">
              Wrap a gift
            </Link>
          </>
        )}
      </section>
    </div>
  );
}
