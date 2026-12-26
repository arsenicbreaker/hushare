import { defineChain, type Address } from "viem";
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

export interface Deployment {
  chainId: number;
  gift: Address;
  registry: Address;
  usdc: Address;
  cusdc: Address;
  stocks: Address[];
}

const raw = process.env.NEXT_PUBLIC_DEPLOYMENT;
export const maybeDeployment: Deployment | null = raw ? JSON.parse(raw) : null;

export function deployment(): Deployment {
  if (!maybeDeployment) throw new Error("Hushare is not deployed on this network yet.");
  return maybeDeployment;
}

/** Same order as the stock list in contracts/script/Deploy.s.sol. Prices are fixed mock prices. */
export const STOCKS = [
  { symbol: "mAAPL", company: "Apple", price: 250 },
  { symbol: "mNVDA", company: "Nvidia", price: 200 },
  { symbol: "mTSLA", company: "Tesla", price: 400 },
  { symbol: "mMSFT", company: "Microsoft", price: 500 },
] as const;

export const DEMO_DOLLARS = 500;
export const GIFT_CAP = 10_000;

export const explorer = (kind: "tx" | "address", value: string) =>
  IS_LOCAL ? null : `https://testnet.bscscan.com/${kind}/${value}`;
