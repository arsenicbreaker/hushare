import "server-only";
import type { Abi, Address, Hex } from "viem";
import { withRoom } from "@/lib/config";
import { publicClient, sponsor } from "./env";

/** Estimates first, so the sponsor never pays for a call that would revert, then waits for it. */
export async function send(address: Address, abi: Abi, functionName: string, args: unknown[]): Promise<Hex> {
  const wallet = sponsor();
  const call = { address, abi, functionName, args };
  const gas = withRoom(await publicClient.estimateContractGas({ ...call, account: wallet.account }));
  const hash = await wallet.writeContract({ ...call, gas });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`Transaction ${hash} failed`);
  return hash;
}
