"use client";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { isHex, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { useAction, useFragment, useGift, useProfile } from "@/components/hooks";
import { CardView } from "@/components/card";
import { LoginFirst, SaveReminder } from "@/components/saved";
import { Screen, useStepFocus } from "@/components/screen";
import { GiftBox, LoadFailed, Loading, Missing, Notice, Progress, StockMark } from "@/components/ui";
import { Confetti, Door } from "@/components/toy";
import { TxSteps } from "@/components/tx-steps";
import { GiftStatus } from "@hushare/shared/abi";
import { formatDeadline, handleKeyFor, openGift, readCard, wasOpenedHere, type OpenedGift } from "@/lib/actions";
import { formatUnits6 } from "@/lib/money";
import type { Card } from "@hushare/shared/card";
import { STOCKS, worth } from "@hushare/shared/stocks";
import { linkGiftKey, type GiftKey } from "@hushare/shared/keys";

/** Opens a gift with the key in the link, or with the key derived from this browser's handle. */
export default function Open({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const profile = useProfile();
  const fragment = useFragment();
  const { gift, error: loadError, reload } = useGift(code);
  const linkSecret = fragment?.get("k");
  const [card, setCard] = useState<Card | null>(null);
  const [opened, setOpened] = useState<OpenedGift | null>(null);
  const { step, error, run, isBusy } = useAction();

  const key = useMemo<GiftKey | null>(() => {
    if (!linkSecret) return gift && fragment ? handleKeyFor(gift) : null;
    return isHex(linkSecret) && linkSecret.length === 66 ? linkGiftKey(linkSecret as Hex) : null;
  }, [gift, fragment, linkSecret]);
  const fits = useMemo(() => {
    if (!key || !gift) return false;
    try {
      return privateKeyToAccount(key.privateKey).address === gift.claimKey;
    } catch {
      return false;
    }
  }, [key, gift]);

  useEffect(() => {
    if (gift && key && fits) void readCard(gift, key.cardSecret).then(setCard);
  }, [gift, key, fits]);

  useStepFocus(opened !== null);

  if (loadError) return <LoadFailed error={loadError} onRetry={reload} />;
  if (gift === undefined || !profile || !fragment) return <Loading>Finding your gift</Loading>;
  if (gift === null) return <Missing />;
  if (!key || !fits) {
    return (
      <Notice title="This gift needs its own key">
        Open it with the full gift link, or in the browser where you registered the handle it was sent to.
      </Notice>
    );
  }

  // Asking for it is not enough: the server may have refused, and then the gift is still wrapped.
  const openedHere = gift.status === GiftStatus.Claimed && wasOpenedHere(gift.id);
  const canOpen = (gift.isOpenable && gift.givers > 0) || openedHere;
  const unwrap = () =>
    run(async (onStep) => {
      setOpened(await openGift(gift, key, profile.handle ? `@${profile.handle}` : "you", onStep));
      await reload();
    });

  if (opened) {
    const stock = opened.stock === null ? null : STOCKS[opened.stock];
    return (
      <Screen
        isParty
        title="It is yours"
        action={
          <>
            <Link className="button" href="/app/wallet">
              See it in my wallet
            </Link>
            <Link className="button quiet" href={`/proof/${code}`}>
              See what the public sees
            </Link>
          </>
        }
      >
        <Confetti />
        <GiftBox open>
          {opened.stock !== null && <StockMark index={opened.stock} />}
          <p className="shares">{stock ? formatUnits6(opened.shares, 4) : `$${formatUnits6(opened.dollars)}`}</p>
          <h2>{stock ? stock.company : "Demo dollars"}</h2>
          <p className="small">{stock ? `${stock.symbol}, mock shares` : "cUSDCMock"}</p>
        </GiftBox>
        {stock ? (
          <p>
            You own {formatUnits6(opened.shares, 6)} mock shares of {stock.company}, worth $
            {formatUnits6(worth(opened.shares, stock))} at the demo price. Only you can see that.
          </p>
        ) : (
          <p>
            {opened.dollars > 0n
              ? "We could not turn this gift into stock, so you got the full amount in dollars. Only you can see that."
              : "Nobody's money arrived in this gift, so there is nothing inside."}
          </p>
        )}
        <SaveReminder />
        {card && <CardView card={card} />}
      </Screen>
    );
  }

  if (!canOpen) {
    return (
      <Screen
        title={gift.status === GiftStatus.Claimed ? "Already opened" : gift.isOpenable ? "Almost ready" : "This gift went back"}
        action={
          <Link className="button" href="/app/gifts">
            Go to my gifts
          </Link>
        }
      >
        <p>
          {gift.status === GiftStatus.Claimed
            ? "This gift has already been opened. If that was you, use the same browser as before."
            : gift.isOpenable
              ? "Nobody has chipped in yet. Come back a little later."
              : "It was cancelled or not opened in time, so everyone can take their money back."}
        </p>
      </Screen>
    );
  }

  return (
    <Screen
      isParty
      title="You got a gift"
      action={
        <>
          {step && <TxSteps step={step} />}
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
      {card && <CardView card={card} />}
      <Door name="givers" />
      <p className="small soft">No wallet needed, and we pay the gas. Only you will see what is inside.</p>
      {!openedHere && <LoginFirst reason="so the gift lands in that account." />}
    </Screen>
  );
}
