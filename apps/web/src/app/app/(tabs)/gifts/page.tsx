"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { GiftList, Waiting } from "@/components/gifts";
import { useFragment, useProfile } from "@/components/hooks";
import { PullRefresh } from "@/components/pull-refresh";
import { Skeleton } from "@/components/skeleton";
import { Toy } from "@/components/toy";
import type { MyGift } from "@/lib/account";
import { findMyGifts, readGift } from "@/lib/actions";

const FILTERS: { id: string; name: string; role?: MyGift["role"]; empty: string }[] = [
  { id: "all", name: "All", empty: "Gifts you wrap, chip in for or open show up here." },
  { id: "made", name: "Made by me", role: "creator", empty: "You have not wrapped a gift yet." },
  { id: "joined", name: "Chipped in", role: "giver", empty: "You have not chipped in for a gift yet. Ask a friend for their link." },
  { id: "opened", name: "Opened", role: "recipient", empty: "You have not opened a gift yet. Share your @handle to get one." },
];

function GiftsSkeleton() {
  return (
    <div className="tab" aria-busy="true">
      <h1>Gifts</h1>
      <div className="skeleton-chips" aria-hidden="true">
        <Skeleton width={56} height={44} radius={999} />
        <Skeleton width={116} height={44} radius={999} />
        <Skeleton width={104} height={44} radius={999} />
        <Skeleton width={88} height={44} radius={999} />
      </div>
      <section className="panel" aria-hidden="true">
        <div className="skeleton-rows">
          {[0, 1, 2].map((index) => (
            <div key={index} className="skeleton-row">
              <Skeleton width={48} height={48} radius={14} />
              <div className="skeleton-row-text">
                <Skeleton width="48%" height={16} radius={8} />
                <Skeleton width="72%" height={13} radius={7} />
              </div>
            </div>
          ))}
        </div>
      </section>
      <span className="hidden-label" role="status">
        Loading your gifts...
      </span>
    </div>
  );
}

export default function Gifts() {
  const profile = useProfile();
  const shown = useFragment()?.get("show");
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = useCallback(async () => {
    setRefreshKey((current) => current + 1);
    if (!profile) return;
    const giftIds = [...new Set(profile.gifts.map((g) => g.id))];
    await Promise.all([
      profile.handle ? findMyGifts().catch(() => []) : Promise.resolve([]),
      ...giftIds.map((id) => readGift(id).catch(() => null)),
    ]);
  }, [profile]);

  if (!profile) return <GiftsSkeleton />;
  const filter = FILTERS.find((f) => f.id === shown) ?? FILTERS[0];
  const ids = new Set(profile.gifts.filter((g) => !filter.role || g.role === filter.role).map((g) => g.id));
  return (
    <PullRefresh onRefresh={handleRefresh}>
      <div className="tab">
        <h1>Gifts</h1>
        {profile.handle && <Waiting refreshKey={refreshKey} />}
        <nav className="filters" aria-label="Show">
          {FILTERS.map(({ id, name }) => (
            <a key={id} href={`#show=${id}`} className="chip" aria-current={id === filter.id ? "true" : undefined}>
              {name}
            </a>
          ))}
        </nav>
        <section className="panel">
          {ids.size > 0 ? (
            <GiftList gifts={profile.gifts.filter((g) => ids.has(g.id))} refreshKey={refreshKey} />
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
    </PullRefresh>
  );
}
