"use client";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { isHex, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { useAction, useFragment, useGift, useProfile } from "@/components/hooks";
import { CardView } from "@/components/card";
import { Screen, useStepFocus } from "@/components/screen";
import { GiftBox, Missing, Progress } from "@/components/ui";
import { GiftStatus } from "@hushare/shared/abi";
import { formatDeadline, formatUnits6, openGift, readCard, readInbox, wasOpenedHere, type OpenedGift } from "@/lib/actions";
import type { Card } from "@hushare/shared/card";
import { STOCKS } from "@hushare/shared/deployment";
import { linkGiftKey, type GiftKey } from "@hushare/shared/keys";

/** Opens a gift with the key in the link, or with the key derived from this browser's handle. */
export default function Open({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const profile = useProfile();
  const fragment = useFragment();
  const { gift, error: loadError, reload } = useGift(id);
  const linkSecret = fragment?.get("k");
  const [inboxKey, setInboxKey] = useState<GiftKey | null | undefined>(undefined);
  const [card, setCard] = useState<Card | null>(null);
  const [opened, setOpened] = useState<OpenedGift | null>(null);
  const { step, error, run, isBusy } = useAction();

  const linkKey = useMemo(
    () => (linkSecret && isHex(linkSecret) && linkSecret.length === 66 ? linkGiftKey(linkSecret as Hex) : null),
    [linkSecret],
  );

  useEffect(() => {
    if (!fragment || linkSecret) return;
    readInbox().then(
      (gifts) => setInboxKey(gifts.find((g) => g.id === id)?.key ?? null),
      () => setInboxKey(null),
    );
  }, [fragment, linkSecret, id]);

  const key = linkSecret ? linkKey : inboxKey;
  const fits = useMemo(() => {
    if (!key || !gift) return false;
    try {
      return privateKeyToAccount(key.privateKey).address === gift.claimKey;
    } catch {
      return false;
    }
  }, [key, gift]);

  useEffect(() => {
    if (key && fits) readCard(id, key.cardSecret).then(setCard, () => setCard(null));
  }, [id, key, fits]);

  useStepFocus(opened !== null);

  if (loadError) return <p className="error">{loadError}</p>;
  if (gift === undefined || !profile || !fragment || key === undefined) return <p>Finding your gift…</p>;
  if (gift === null) return <Missing />;
  if (!key || !fits) {
    return (
      <div className="narrow">
        <h1>This gift needs its own key</h1>
        <p>
          Open it with the full gift link, or in the browser where you registered the handle it was sent to.
        </p>
      </div>
    );
  }

  const openedHere = wasOpenedHere(id);
  const canOpen = (gift.isOpen && gift.givers > 0) || openedHere;
  const unwrap = () =>
    run(async (onStep) => {
      setOpened(await openGift(id, key, profile.handle ? `@${profile.handle}` : "you", onStep));
      await reload();
    });

  if (opened) {
    const { company, symbol, price } = STOCKS[opened.stock];
    return (
      <Screen
        title="It is yours"
        action={
          <>
            <Link className="button" href="/">
              Go to my gifts
            </Link>
            <Link className="button quiet" href={`/proof/${id}`}>
              See what the public sees
            </Link>
          </>
        }
      >
        <GiftBox open>
          <p className="shares">{formatUnits6(opened.shares, 4)}</p>
          <h2>{company}</h2>
          <p className="small">{symbol}, mock shares</p>
        </GiftBox>
        <p>
          You own {formatUnits6(opened.shares, 6)} mock shares of {company}, worth $
          {formatUnits6(opened.shares * BigInt(price))} at the demo price. Only you can see that.
        </p>
        {card && <CardView card={card} />}
      </Screen>
    );
  }

  if (!canOpen) {
    return (
      <Screen
        title={gift.status === GiftStatus.Claimed ? "Already opened" : gift.isOpen ? "Almost ready" : "This gift went back"}
        action={
          <Link className="button" href="/">
            Go to my gifts
          </Link>
        }
      >
        <p>
          {gift.status === GiftStatus.Claimed
            ? "This gift has already been opened. If that was you, use the same browser as before."
            : gift.isOpen
              ? "Nobody has chipped in yet. Come back a little later."
              : "It was cancelled or not opened in time, so everyone can take their money back."}
        </p>
      </Screen>
    );
  }

  return (
    <Screen
      title="You got a gift"
      action={
        <>
          <Progress step={step} error={error} />
          <button className="button" onClick={unwrap} disabled={isBusy}>
            {openedHere ? "Look inside again" : "Unwrap"}
          </button>
        </>
      }
    >
      <p>
        {gift.givers === 1 ? "One person put this together." : `${gift.givers} people put this together.`}
        {!openedHere && ` Open it by ${formatDeadline(gift.deadline)}.`}
      </p>
      {card ? <CardView card={card} /> : <GiftBox />}
      <p className="small soft">No wallet needed, and we pay the gas. Only you will see what is inside.</p>
    </Screen>
  );
}
