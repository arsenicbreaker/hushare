import "server-only";
import { giftAbi, GiftStatus } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { publicClient } from "./env";
import { send } from "./send";

/** Bigger batches could pass Zama's compute limit per transaction. */
const BATCH = 5n;
/**
 * Batches the sponsor pays for in one round, so spam cannot drain it. The contract pays the first
 * givers first, and anyone further back can still ask for their own refund.
 */
const ROUNDS = 4;
const PAGE = 100;

/** Sends everyone in a cancelled or expired gift their money back. */
export async function refundEveryone(id: bigint, onPaid?: () => void): Promise<boolean> {
  const { gift } = deployment();
  const left = () => publicClient.readContract({ address: gift, abi: giftAbi, functionName: "refundsLeft", args: [id] });
  for (let round = 0; round < ROUNDS && (await left()) > 0n; round++) {
    await send(gift, giftAbi, "refundMany", [id, BATCH]);
    onPaid?.();
  }
  return (await left()) === 0n;
}

/** Gifts that may still need a refund, with their deadlines. Every gift up to `seen` was looked at. */
const open = new Map<number, bigint>();
let seen = 0;
let rereadAt = 0;
let running: Promise<number> | null = null;
/**
 * With many open gifts, reading them all again every minute would be too much for the node. Then only
 * new and expired gifts are read each minute, and cancelled ones are found in the slower full round.
 */
const FEW = 500;
const REREAD_EVERY = 30 * 60_000;

async function sweep(): Promise<number> {
  const { gift } = deployment();
  const read = { address: gift, abi: giftAbi } as const;
  const [count, { timestamp }] = await Promise.all([
    publicClient.readContract({ ...read, functionName: "giftCount" }),
    publicClient.getBlock(),
  ]);
  const look = async (first: number, size: number) => {
    const page = await publicClient.readContract({ ...read, functionName: "giftsFrom", args: [BigInt(first), BigInt(size)] });
    let refunded = 0;
    for (const [i, { status, deadline, givers }] of page.entries()) {
      const id = first + i;
      if (id <= seen && !open.has(id)) continue; // Finished, and only here because it lies between two others.
      if (status === GiftStatus.Open && deadline >= timestamp) {
        open.set(id, deadline);
        continue;
      }
      if (status !== GiftStatus.Claimed && givers > 0) {
        try {
          const finished = await refundEveryone(BigInt(id));
          refunded++;
          if (!finished) {
            open.set(id, 0n); // Tried again next time.
            continue;
          }
        } catch (error) {
          console.error(`Refunding gift ${id} failed`, (error as { shortMessage?: string }).shortMessage ?? error);
          open.set(id, 0n); // Tried again next time.
          continue;
        }
      }
      open.delete(id);
    }
    return { refunded, read: page.length };
  };

  let refunded = 0;
  const isFull = open.size <= FEW || Date.now() - rereadAt > REREAD_EVERY;
  if (isFull) rereadAt = Date.now();
  // Neighbours go in one call.
  const ids = [...open].filter(([, deadline]) => isFull || deadline < timestamp).map(([id]) => id).sort((x, y) => x - y);
  for (let i = 0; i < ids.length; ) {
    const first = ids[i];
    let last = first;
    while (i < ids.length && ids[i] < first + PAGE) last = ids[i++];
    refunded += (await look(first, last - first + 1)).refunded;
  }
  while (seen < Number(count)) {
    const page = await look(seen + 1, PAGE);
    if (page.read === 0) break; // This node has not seen the newest gifts yet.
    seen += page.read;
    refunded += page.refunded;
  }
  return refunded;
}

/** Refunds every gift whose time ran out. One round at a time. Returns how many gifts it handled. */
export const refundExpired = (): Promise<number> => (running ??= sweep().finally(() => (running = null)));
