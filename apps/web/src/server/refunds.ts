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
export async function refundEveryone(id: bigint): Promise<void> {
  const { gift } = deployment();
  const left = () => publicClient.readContract({ address: gift, abi: giftAbi, functionName: "refundsLeft", args: [id] });
  for (let round = 0; round < ROUNDS && (await left()) > 0n; round++) await send(gift, giftAbi, "refundMany", [id, BATCH]);
}

/** Gifts that need nothing more. Every gift up to `closed` is one of them. */
const done = new Set<number>();
let closed = 0;
let running: Promise<number> | null = null;

async function sweep(): Promise<number> {
  const { gift } = deployment();
  const read = { address: gift, abi: giftAbi } as const;
  const [count, { timestamp }] = await Promise.all([
    publicClient.readContract({ ...read, functionName: "giftCount" }),
    publicClient.getBlock(),
  ]);
  let refunded = 0;
  for (let first = closed + 1; first <= Number(count); first += PAGE) {
    const page = await publicClient.readContract({ ...read, functionName: "giftsFrom", args: [BigInt(first), BigInt(PAGE)] });
    for (const [i, { status, deadline, givers }] of page.entries()) {
      const id = first + i;
      if (done.has(id) || (status === GiftStatus.Open && deadline >= timestamp)) continue;
      if (status !== GiftStatus.Claimed && givers > 0) {
        try {
          await refundEveryone(BigInt(id));
          refunded++;
        } catch (error) {
          console.error(`Refunding gift ${id} failed`, (error as { shortMessage?: string }).shortMessage ?? error);
          continue; // Tried again next time.
        }
      }
      done.add(id);
    }
  }
  while (done.delete(closed + 1)) closed++;
  return refunded;
}

/** Refunds every gift whose time ran out. One round at a time. Returns how many gifts it handled. */
export const refundExpired = (): Promise<number> => (running ??= sweep().finally(() => (running = null)));
