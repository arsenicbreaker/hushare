import type { Address } from "viem";

/** What the deploy script writes to packages/contracts/deployments/<chainId>.json. */
export interface Deployment {
  chainId: number;
  gift: Address;
  registry: Address;
  usdc: Address;
  cusdc: Address;
  /** Every stock, four to a shelf. */
  shelves: Address;
}
