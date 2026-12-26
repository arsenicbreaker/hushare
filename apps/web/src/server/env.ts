import "server-only";
import { createPublicClient, createWalletClient, http, nonceManager, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { chain, RPC_URL } from "@/lib/config";

export const publicClient = createPublicClient({ chain, transport: http(process.env.RPC_URL || RPC_URL) });

/** The wallet that pays gas. It never holds gifts and cannot open or redirect them. */
export function sponsor() {
  const key = process.env.SPONSOR_PRIVATE_KEY;
  if (!key) throw new HttpError(503, "Gas sponsorship is not set up on this server.");
  const account = privateKeyToAccount(key as Hex, { nonceManager });
  return createWalletClient({ account, chain, transport: http(process.env.RPC_URL || RPC_URL) });
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
