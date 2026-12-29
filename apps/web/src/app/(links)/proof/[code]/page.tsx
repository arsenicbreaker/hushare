"use client";
import { use, useEffect, useState } from "react";
import type { Hex } from "viem";
import { useAction, useGift, useProfile } from "@/components/hooks";
import { LoadFailed, Loading, Missing, Progress } from "@/components/ui";
import { giftAbi, GiftStatus } from "@hushare/shared/abi";
import { walletAccount } from "@/lib/account";
import { formatUnits6 } from "@/lib/money";
import { onShelf } from "@hushare/shared/stocks";
import { deployment, explorer } from "@/lib/config";
import { decrypt, publicClient } from "@/lib/fhe";

/** Puts what anyone can read onchain beside what this account can decrypt. */
export default function Proof({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const profile = useProfile();
  const { gift, error: loadError, reload } = useGift(code);
  const id = gift?.id;
  const [paid, setPaid] = useState<Hex | null>(null);
  const [mine, setMine] = useState<{ pick?: string; paid?: string } | null>(null);
  const { step, error, run, isBusy } = useAction();
  const me = profile ? walletAccount(profile).address : null;

  useEffect(() => {
    if (!me || !id) return;
    publicClient
      .readContract({ address: deployment().gift, abi: giftAbi, functionName: "paidBy", args: [BigInt(id), me] })
      .then((handle) => setPaid(/^0x0+$/.test(handle) ? null : handle), () => setPaid(null));
  }, [id, me]);

  if (loadError) return <LoadFailed error={loadError} onRetry={reload} />;
  if (gift === undefined || !me) return <Loading>Reading the chain</Loading>;
  if (gift === null) return <Missing />;

  const isCreator = gift.creator === me;
  const reveal = () =>
    run(async (onStep) => {
      onStep("Asking the network to decrypt what you may read");
      const contract = deployment().gift;
      const [pick, amount] = await Promise.all([
        isCreator ? decrypt([{ handle: gift.pick, contract }]) : null,
        paid ? decrypt([{ handle: paid, contract }]) : null,
      ]);
      setMine({
        pick: pick ? onShelf(gift.shelf)[Number(pick[0])].company : undefined,
        paid: amount ? `$${formatUnits6(amount[0])}` : undefined,
      });
    });

  const link = explorer("address", deployment().gift);
  const rows: { name: string; chain: string; you: string; sealed: boolean }[] = [
    { name: "One of these four", chain: onShelf(gift.shelf).map((s) => s.company).join(", "), you: "Public", sealed: false },
    { name: "Stock inside", chain: gift.pick, you: mine?.pick ?? (isCreator ? "You can read this" : "Hidden from you"), sealed: true },
    { name: "Total", chain: gift.total, you: "Hidden from everyone", sealed: true },
    ...(paid ? [{ name: "Your part", chain: paid, you: mine?.paid ?? "You can read this", sealed: true }] : []),
    { name: "Number of givers", chain: String(gift.givers), you: "Public", sealed: false },
    { name: "Creator", chain: gift.creator, you: "Public", sealed: false },
    { name: "Status", chain: GiftStatus[gift.status], you: "Public", sealed: false },
  ];

  return (
    <div className="narrow">
      <h1>What the public sees</h1>
      <p>
        This is what the chain stores for this gift. The long codes stand for encrypted values. In bold is what your own
        account can read.
      </p>
      <div className="panel">
        <table className="compare">
          <thead>
            <tr>
              <th>Detail</th>
              <th>On the chain</th>
              <th>For you</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td>{row.sealed ? <code>{row.chain}</code> : row.chain}</td>
                <td>{row.you}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(isCreator || paid) && !mine && (
          <button className="button" onClick={reveal} disabled={isBusy}>
            Decrypt what I can read
          </button>
        )}
        <Progress step={step} error={error} />
      </div>
      <h2>What Hushare does not hide</h2>
      <p>
        Wallet addresses of givers, how many there are, and when they gave. The recipient&apos;s address becomes public when
        they open the gift. Moving money into or out of encrypted tokens shows that amount too.
      </p>
      {link && (
        <p>
          <a className="text-link" href={link} target="_blank" rel="noreferrer">
            Check the contract on BscScan
          </a>
        </p>
      )}
    </div>
  );
}
