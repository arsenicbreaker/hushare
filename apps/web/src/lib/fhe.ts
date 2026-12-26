import { cleartext, ZamaSDK } from "@zama-fhe/sdk";
import { anvil, bscTestnet, type FheChain } from "@zama-fhe/sdk/chains";
import { createConfig } from "@zama-fhe/sdk/viem";
import { web } from "@zama-fhe/sdk/web";
import { createPublicClient, createWalletClient, http, type Address, type Hex } from "viem";
import { chain, CHAIN_ID, IS_LOCAL, RPC_URL } from "./config";
import { loadProfile, walletAccount } from "./account";

export const publicClient = createPublicClient({ chain, transport: http(RPC_URL), pollingInterval: 1_000 });

/** The gateway that Zama's local test stack (@fhevm/forge) signs for. */
const localChain: FheChain = {
  ...anvil,
  gatewayChainId: 100733346448153,
  verifyingContractAddressDecryption: "0xEaaA2FC6BC259dF015Aa7Dc8e59e0B67df622721",
  verifyingContractAddressInputVerification: "0x6189F6c0c3E40B4a3c72ec86262295D78d845297",
};

function connect() {
  const account = walletAccount(loadProfile());
  const wallet = createWalletClient({ account, chain, transport: http(RPC_URL) });
  const fheChain: FheChain = { ...(IS_LOCAL ? localChain : bscTestnet), network: RPC_URL };
  const config = createConfig({
    chains: [fheChain],
    publicClient,
    walletClient: wallet,
    relayers: { [CHAIN_ID]: IS_LOCAL ? cleartext() : web() },
  });
  return { account, wallet, sdk: new ZamaSDK(config) };
}

let session: ReturnType<typeof connect> | null = null;
export const getSession = () => (session ??= connect());

export async function encrypt(type: "euint8" | "euint64", value: bigint, contractAddress: Address) {
  const { sdk, account } = getSession();
  const { encryptedValues, inputProof } = await sdk.encrypt({
    values: [{ type, value }],
    contractAddress,
    userAddress: account.address,
  });
  return { handle: encryptedValues[0] as Hex, inputProof };
}

/**
 * Decrypts values this account may read. The network needs a few seconds to compute a fresh
 * value and see its permissions, so early refusals are retried for about a minute.
 */
export async function decrypt(items: { handle: Hex; contract: Address }[]): Promise<bigint[]> {
  const { sdk } = getSession();
  const inputs = items.map(({ handle, contract }) => ({ encryptedValue: handle, contractAddress: contract }));
  for (let attempt = 0; ; attempt++) {
    try {
      const values = await sdk.decryption.decryptValues(inputs);
      return items.map(({ handle }) => BigInt(values[handle] as bigint));
    } catch (error) {
      if (attempt >= 7) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2_000 + attempt * 1_500));
    }
  }
}
