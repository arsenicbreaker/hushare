import "server-only";
import { createPublicClient, createWalletClient, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { chain, transport } from "@/lib/config";

/** `RPC_URL` can hold a private endpoint that the browser never sees. */
const server = process.env.RPC_URL ? http(process.env.RPC_URL) : transport;

export const publicClient = createPublicClient({ chain, transport: server });

/** The wallet that pays gas. It never holds gifts and cannot open or redirect them. */
export function sponsor() {
  const key = process.env.SPONSOR_PRIVATE_KEY;
  if (!key) throw new HttpError(503, "Gas sponsorship is not set up on this server.");
  let account;
  try {
    account = privateKeyToAccount((key.startsWith("0x") ? key : `0x${key}`) as Hex);
  } catch {
    // The library's own message could repeat part of the key.
    console.error("SPONSOR_PRIVATE_KEY is not a private key. It needs 64 hexadecimal characters.");
    throw new HttpError(503, "Gas sponsorship is not set up on this server.");
  }
  return createWalletClient({ account, chain, transport: server });
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
