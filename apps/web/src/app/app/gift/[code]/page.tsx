"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { useAction, useGift, useProfile } from "@/components/hooks";
import { Screen } from "@/components/screen";
import { ShareQr } from "@/components/share-qr";
import { CopyLink, LoadFailed, Loading, Missing, Progress } from "@/components/ui";
import { GiftStatus } from "@hushare/shared/abi";
import { cancelGift, formatDeadline, giftPaths, refundMe } from "@/lib/actions";
import { formatUnits6 } from "@/lib/money";

/** Everything this browser can do with one of its gifts. Only the most useful step gets the main button. */
export default function Gift({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const profile = useProfile();
  const { gift, error: loadError, reload } = useGift(code);
  const [confirming, setConfirming] = useState(false);
  const [returned, setReturned] = useState<bigint | null>(null);
  const { step, error, run, isBusy } = useAction();

  if (loadError) return <LoadFailed error={loadError} onRetry={reload} />;
  if (gift === undefined || !profile) return <Loading>Finding the gift</Loading>;
  const mine = profile.gifts.filter((g) => g.id === gift?.id);
  if (gift === null || mine.length === 0) return <Missing />;

  const created = mine.find((g) => g.role === "creator");
  const gave = mine.find((g) => g.role === "giver");
  const received = mine.some((g) => g.role === "recipient");
  const forName = (created ?? gave ?? mine[0]).forName;
  const paths = created && giftPaths(code, created);
  const canRefund = gift.isOwed;

  const refund = () => run(async (onStep) => {
      setReturned(await refundMe(gift.id, onStep));
      await reload();
    });
  const cancel = () =>
    run(async (onStep) => {
      onStep("Cancelling and sending everyone their money back");
      await cancelGift(gift.id);
      setConfirming(false);
      await reload();
    });

  const state =
    gift.status === GiftStatus.Claimed
      ? "It has been opened."
      : gift.status === GiftStatus.Cancelled
        ? "It was cancelled."
        : gift.isOpen
          ? `Open until ${formatDeadline(gift.deadline)}.`
          : "It was not opened in time.";
  const canGive = gift.isOpen && gift.givers > 0 && paths?.openPath;

  return (
    <Screen
      onBack={() => router.push("/app/gifts")}
      title={received ? "A gift you opened" : `Gift for ${forName}`}
      action={
        <>
          <Progress step={step} error={error} />
          {confirming ? (
            <>
              <p>Cancel this gift? It can no longer be opened, and everyone gets their money back.</p>
              <button className="button danger" onClick={cancel} disabled={isBusy}>
                Yes, cancel it
              </button>
              <button className="button quiet" onClick={() => setConfirming(false)} disabled={isBusy}>
                Keep the gift
              </button>
            </>
          ) : (
            <>
              {canRefund && (
                <button className="button" onClick={refund} disabled={isBusy}>
                  Take my money back
                </button>
              )}
              {gift.isOpen && paths && (
                <>
                  <CopyLink path={paths.contributePath} label="Copy link for friends" primary={!canGive} />
                  <ShareQr
                    url={paths.contributePath}
                    title={`Chip in for ${forName}`}
                    text={`Join me in gifting stock to ${forName} on Hushare.`}
                    label={`Contribute link for ${forName}`}
                  />
                </>
              )}
              {gift.isOpen && created && (
                <button className="button plain" onClick={() => setConfirming(true)}>
                  Cancel gift
                </button>
              )}
            </>
          )}
        </>
      }
    >
      <p>
        {gift.givers === 1 ? "1 person" : `${gift.givers} people`} chipped in. {state}
      </p>
      {received && <p>What was inside is in your wallet.</p>}
      {canGive && !confirming && (
        <div className="give">
          <h2>Everyone in? Give it to {forName}</h2>
          <p>This link is the key. Whoever holds it can open the gift, so send it only to {forName}, like cash.</p>
          <CopyLink path={paths.openPath!} label="Copy the gift link" primary />
          <ShareQr
            url={paths.openPath!}
            title={`Gift for ${forName}`}
            text={`Open your stock gift on Hushare.`}
            label={`Gift link for ${forName}`}
          />
        </div>
      )}
      {gift.isOpen && created?.claimSecret && gift.givers > 0 && <p>It is waiting on the home screen of {forName}.</p>}
      {gave && gift.isRefundable && !gift.isOwed && (
        <p role="status">{returned ? `$${formatUnits6(returned)} is back in your balance.` : "Your money is back in your balance."}</p>
      )}
      <Link className="text-link" href={`/proof/${code}`}>See what the public sees</Link>
    </Screen>
  );
}
