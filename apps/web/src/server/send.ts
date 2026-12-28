import "server-only";
import type { Abi, Address, Hex } from "viem";
import { withRoom } from "@/lib/config";
import { locked } from "./db";
import { publicClient, sponsor } from "./env";

/** New accounts stop when the sponsor has less gas than this left, so gifts can still be opened and refunded. */
export const RESERVE_UNITS = 200_000_000n;

/**
 * Hands out the sponsor's nonces one at a time, also when several servers run at once. Public nodes
 * can lag behind, so a nonce used in the last minute counts even when the node does not show it yet.
 */
async function broadcast(submit: (nonce: number) => Promise<Hex>): Promise<Hex> {
  const address = sponsor().account.address;
  return locked(async (query) => {
    const pending = await publicClient.getTransactionCount({ address, blockTag: "pending" });
    const [recent] = await query(
      "SELECT nonce FROM nonces WHERE address = $1 AND used_at > now() - interval '1 minute'",
      [address],
    );
    const nonce = Math.max(pending, recent ? Number(recent.nonce) + 1 : 0);
    const hash = await submit(nonce);
    await query(
      `INSERT INTO nonces (address, nonce) VALUES ($1, $2)
       ON CONFLICT (address) DO UPDATE SET nonce = excluded.nonce, used_at = now()`,
      [address, nonce],
    );
    return hash;
  });
}

/** Estimates first, so the sponsor never pays for a call that would revert. Does not wait for it. */
export async function submit(address: Address, abi: Abi, functionName: string, args: unknown[]): Promise<Hex> {
  const wallet = sponsor();
  const call = { address, abi, functionName, args };
  const gas = withRoom(await publicClient.estimateContractGas({ ...call, account: wallet.account }));
  return broadcast((nonce) => wallet.writeContract({ ...call, gas, nonce }));
}

export async function settled(hash: Hex): Promise<Hex> {
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`Transaction ${hash} failed`);
  return hash;
}

export const send = async (address: Address, abi: Abi, functionName: string, args: unknown[]) =>
  settled(await submit(address, abi, functionName, args));

export const sendGas = async (to: Address, value: bigint) =>
  settled(await broadcast((nonce) => sponsor().sendTransaction({ to, value, nonce })));
