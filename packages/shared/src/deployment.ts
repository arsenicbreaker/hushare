import type { Address } from "viem";

/** What the deploy script writes to packages/contracts/deployments/<chainId>.json. */
export interface Deployment {
  chainId: number;
  gift: Address;
  registry: Address;
  usdc: Address;
  cusdc: Address;
  stocks: Address[];
}

/** Same order as the stock list in packages/contracts/script/Deploy.s.sol. Prices are fixed mock prices. */
export const STOCKS = [
  { symbol: "mAAPL", company: "Apple", price: 250 },
  { symbol: "mNVDA", company: "Nvidia", price: 200 },
  { symbol: "mTSLA", company: "Tesla", price: 400 },
  { symbol: "mMSFT", company: "Microsoft", price: 500 },
] as const;
