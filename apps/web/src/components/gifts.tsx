"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { GiftStatus } from "@hushare/shared/abi";
import type { MyGift } from "@/lib/account";
import { codeOf, findMyGifts, formatDeadline, readGift, type GiftView } from "@/lib/actions";
import { Icon, IconTile } from "./icons";
import { Skeleton } from "./skeleton";
import { GiftBox } from "./ui";

const people = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;

/** Gifts sent to this handle that are ready to open. */
export function Waiting({ refreshKey = 0 }: { refreshKey?: number }) {
  const [gifts, setGifts] = useState<GiftView[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    findMyGifts()
      .then((found) => Promise.all(found.map(readGift)))
      .then(
        (all) => {
          if (!active) return;
          setFailed(false);
          setGifts(all.filter((g) => g !== null && g.isOpenable && g.givers > 0) as GiftView[]);
        },
        () => active && setFailed(true),
      );
    return () => {
      active = false;
    };
  }, [refreshKey]);
  if (failed) return <p className="error">Could not check for new gifts. Reload to try again.</p>;
  return gifts.map((gift) => (
    <div key={gift.id} className="waiting" role="status">
      <GiftBox />
      <span>
        <b>You got a gift</b>
        <br />
        <span className="small">
          From {people(gift.givers)}, open by {formatDeadline(gift.deadline)}
        </span>
      </span>
      <Link className="button" href={`/open/${codeOf(gift)}`}>
        Open
      </Link>
    </div>
  ));
}

/** One row per gift, even when this account both made it and chipped in. */
export function GiftList({ gifts, refreshKey = 0 }: { gifts: MyGift[]; refreshKey?: number }) {
  const ids = [...new Set(gifts.map((g) => g.id))];
  return (
    <ul className="rows links">
      {ids.map((id) => (
        <GiftRow key={id} id={id} mine={gifts.filter((g) => g.id === id)} refreshKey={refreshKey} />
      ))}
    </ul>
  );
}

function stateOf(gift: GiftView | null | undefined, received: boolean, gave: boolean): string {
  if (gift === undefined) return "Loading";
  if (gift === null) return "Could not load, tap to try again";
  if (gift.status === GiftStatus.Claimed) return received ? `From ${people(gift.givers)}` : "Opened";
  if (gift.isRefundable && gave) return gift.isOwed ? "Money to take back" : "Refunded";
  if (gift.status === GiftStatus.Cancelled) return "Cancelled";
  return gift.isOpen ? `${gift.givers} chipped in, open until ${formatDeadline(gift.deadline)}` : "Not opened in time";
}

function GiftRow({ id, mine, refreshKey }: { id: string; mine: MyGift[]; refreshKey: number }) {
  /** Undefined while it loads, null when that failed. */
  const [gift, setGift] = useState<GiftView | null | undefined>(undefined);
  const load = useCallback(() => void readGift(id).then(setGift, () => setGift(null)), [id]);
  useEffect(() => {
    load();
  }, [load, refreshKey]);
  const received = mine.some((g) => g.role === "recipient");
  const gave = mine.some((g) => g.role === "giver");
  const row = (
    <>
      <IconTile name={gift?.status === GiftStatus.Claimed ? "check" : gift && !gift.isOpen ? "undo" : "gift"} />
      <span className="name">
        <b>{received ? "Gift you opened" : `For ${mine[0].forName}`}</b>
        {gift === undefined ? (
          <span className="small soft">
            <Skeleton width={156} height={14} radius={7} />
            <span className="hidden-label">Loading</span>
          </span>
        ) : (
          <span className="small soft">{stateOf(gift, received, gave)}</span>
        )}
      </span>
      <span className="go">
        <Icon name="next" size={18} />
      </span>
    </>
  );
  // The address of a gift needs its claim key, so there is nothing to link to before it was read.
  return (
    <li>
      {gift ? (
        <Link href={`/app/gift/${codeOf(gift)}`}>{row}</Link>
      ) : (
        <button type="button" onClick={load} disabled={gift === undefined}>
          {row}
        </button>
      )}
    </li>
  );
}
