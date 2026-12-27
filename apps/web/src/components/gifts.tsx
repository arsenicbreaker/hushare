"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GiftStatus } from "@hushare/shared/abi";
import type { MyGift } from "@/lib/account";
import { findMyGifts, formatDeadline, readGift, type GiftView } from "@/lib/actions";
import { Icon, IconTile } from "./icons";
import { GiftBox } from "./ui";

const people = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;

/** Gifts sent to this handle that are ready to open. */
export function Waiting() {
  const [gifts, setGifts] = useState<GiftView[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    findMyGifts()
      .then((found) => Promise.all(found.map(readGift)))
      .then(
        (all) => setGifts(all.filter((g) => g !== null && g.isOpenable && g.givers > 0) as GiftView[]),
        () => setFailed(true),
      );
  }, []);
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
      <Link className="button" href={`/open/${gift.id}`}>
        Open
      </Link>
    </div>
  ));
}

/** One row per gift, even when this account both made it and chipped in. */
export function GiftList({ gifts }: { gifts: MyGift[] }) {
  const ids = [...new Set(gifts.map((g) => g.id))];
  return (
    <ul className="rows links">
      {ids.map((id) => (
        <GiftRow key={id} id={id} mine={gifts.filter((g) => g.id === id)} />
      ))}
    </ul>
  );
}

function stateOf(gift: GiftView | null | undefined, received: boolean, gave: boolean): string {
  if (gift === undefined) return "Loading";
  if (gift === null) return "Could not load, open it to try again";
  if (gift.status === GiftStatus.Claimed) return received ? `From ${people(gift.givers)}` : "Opened";
  if (gift.isRefundable && gave) return gift.isOwed ? "Money to take back" : "Refunded";
  if (gift.status === GiftStatus.Cancelled) return "Cancelled";
  return gift.isOpen ? `${gift.givers} chipped in, open until ${formatDeadline(gift.deadline)}` : "Not opened in time";
}

function GiftRow({ id, mine }: { id: string; mine: MyGift[] }) {
  /** Undefined while it loads, null when that failed. */
  const [gift, setGift] = useState<GiftView | null | undefined>(undefined);
  useEffect(() => void readGift(id).then(setGift, () => setGift(null)), [id]);
  const received = mine.some((g) => g.role === "recipient");
  const gave = mine.some((g) => g.role === "giver");
  return (
    <li>
      <Link href={`/app/gift/${id}`}>
        <IconTile name={gift?.status === GiftStatus.Claimed ? "check" : gift && !gift.isOpen ? "undo" : "gift"} />
        <span className="name">
          <b>{received ? "Gift you opened" : `For ${mine[0].forName}`}</b>
          <span className="small soft">{stateOf(gift, received, gave)}</span>
        </span>
        <span className="go">
          <Icon name="next" size={18} />
        </span>
      </Link>
    </li>
  );
}
