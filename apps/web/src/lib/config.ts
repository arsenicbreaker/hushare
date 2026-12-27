import type { Deployment } from "@hushare/shared/deployment";
import { defineChain, fallback, http } from "viem";
import { bscTestnet as viemBscTestnet } from "viem/chains";

export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? "97");
export const IS_LOCAL = CHAIN_ID === 31337;
export const RPC_URL =
  process.env.NEXT_PUBLIC_RPC_URL || (IS_LOCAL ? "http://127.0.0.1:8545" : "https://bsc-testnet-rpc.publicnode.com");

export const chain = IS_LOCAL
  ? defineChain({
      id: 31337,
      name: "Local",
      nativeCurrency: { name: "Test BNB", symbol: "tBNB", decimals: 18 },
      rpcUrls: { default: { http: [RPC_URL] } },
    })
  : viemBscTestnet;

/** A second public node takes over when the first one fails. */
export const NODES = IS_LOCAL ? [RPC_URL] : [RPC_URL, "https://bsc-testnet.drpc.org"];
export const transport = fallback(NODES.map((node) => http(node)));

const raw = process.env.NEXT_PUBLIC_DEPLOYMENT;
export const maybeDeployment: Deployment | null = raw ? JSON.parse(raw) : null;

export function deployment(): Deployment {
  if (!maybeDeployment) throw new Error("Hushare is not deployed on this network yet.");
  return maybeDeployment;
}

export const DEMO_DOLLARS = 500;
export const GIFT_CAP = 10_000;

export const explorer = (kind: "tx" | "address", value: string) =>
  IS_LOCAL ? null : `https://testnet.bscscan.com/${kind}/${value}`;

/** Extra gas on top of an estimate, because someone else's transaction can land first and change the cost. */
export const withRoom = (gas: bigint) => (gas * 13n) / 10n;

/** The public address, for links that leave the site. */
export const SITE_URL = "https://hushare.web.id";

/** Public by design. Without it the app works as before, only without Google and email login. */
export const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || null;
