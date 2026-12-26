import "server-only";
import type { Abi, Address, Hex } from "viem";
import { publicClient, sponsor } from "./env";

/** Simulates first, so the sponsor never pays for a call that would revert, then waits for it. */
export async function send(address: Address, abi: Abi, functionName: string, args: unknown[]): Promise<Hex> {
  const wallet = sponsor();
  const { request } = await publicClient.simulateContract({ account: wallet.account, address, abi, functionName, args });
  const hash = await wallet.writeContract(request);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`Transaction ${hash} failed`);
  return hash;
}
