import { cleartext, memoryStorage, ZamaSDK } from "@zama-fhe/sdk";
import { anvil, bscTestnet, type FheChain } from "@zama-fhe/sdk/chains";
import { createConfig } from "@zama-fhe/sdk/viem";
import { web } from "@zama-fhe/sdk/web";
import { createPublicClient, createWalletClient, http, type Address, type Hex } from "viem";
import { chain, CHAIN_ID, IS_LOCAL, NODES, transport } from "./config";
import { loadProfile, walletAccount } from "./account";
import { DecryptionCache, type Ciphertext } from "./fhe-cache";

export const publicClient = createPublicClient({ chain, transport, pollingInterval: 1_000 });

/** The gateway that Zama's local test stack (@fhevm/forge) signs for. */
const localChain: FheChain = {
  ...anvil,
  gatewayChainId: 100733346448153,
  verifyingContractAddressDecryption: "0xEaaA2FC6BC259dF015Aa7Dc8e59e0B67df622721",
  verifyingContractAddressInputVerification: "0x6189F6c0c3E40B4a3c72ec86262295D78d845297",
};

function connect() {
  const account = walletAccount(loadProfile());
  const wallet = createWalletClient({ account, chain, transport });
  return { account, wallet };
}

let session: ReturnType<typeof connect> | null = null;
export const getSession = () => (session ??= connect());

/** Zama's library takes one node address, so this finds the first node that answers. */
async function workingNode(): Promise<string> {
  for (const node of NODES.slice(0, -1)) {
    const probe = createPublicClient({ chain, transport: http(node, { retryCount: 0, timeout: 4_000 }) });
    if (await probe.getBlockNumber().then(() => true, () => false)) return node;
  }
  return NODES[NODES.length - 1];
}

async function connectZama(): Promise<ZamaSDK> {
  const wallet = getSession().wallet;
  const fheChain: FheChain = { ...(IS_LOCAL ? localChain : bscTestnet), network: await workingNode() };
  return new ZamaSDK(
    createConfig({
      chains: [fheChain],
      publicClient,
      walletClient: wallet,
      relayers: { [CHAIN_ID]: IS_LOCAL ? cleartext() : web() },
      // Permission to decrypt lasts until the page closes. On disk it would get around the password.
      storage: memoryStorage,
    }),
  );
}

let zama: Promise<ZamaSDK> | null = null;

export function resetSession(): void {
  session = null;
  zama = null;
  decoder.reset();
}

/** Reuse initialized relayer and permission state during transient decryption retries. */
async function withZama<T>(
  work: (sdk: ZamaSDK) => Promise<T>,
  resetOnFailure = true,
  isCurrent = () => true,
): Promise<T> {
  if (!isCurrent()) throw new Error("The account changed.");
  const connection = zama ??= connectZama();
  let sdk: ZamaSDK;
  try {
    sdk = await connection;
  } catch (error) {
    if (zama === connection) zama = null;
    throw error;
  }
  if (!isCurrent()) throw new Error("The account changed.");
  try {
    return await work(sdk);
  } catch (error) {
    if (resetOnFailure && zama === connection) zama = null;
    throw error;
  }
}

export async function encrypt(type: "euint8" | "euint64", value: bigint, contractAddress: Address) {
  const userAddress = getSession().account.address;
  const { encryptedValues, inputProof } = await withZama((sdk) =>
    sdk.encrypt({ values: [{ type, value }], contractAddress, userAddress }),
  );
  return { handle: encryptedValues[0] as Hex, inputProof };
}

/** FHE handles and permissions can take a few seconds to become ready after confirmation. */
async function decryptBatch(items: Ciphertext[], isCurrent: () => boolean): Promise<bigint[]> {
  const inputs = items.map(({ handle, contract }) => ({ encryptedValue: handle, contractAddress: contract }));
  for (let attempt = 0; ; attempt++) {
    if (!isCurrent()) throw new Error("The account changed.");
    try {
      const values = await withZama((sdk) => sdk.decryption.decryptValues(inputs), attempt === 2 || attempt === 5, isCurrent);
      if (!isCurrent()) throw new Error("The account changed.");
      return items.map(({ handle }) => BigInt(values[handle] as bigint));
    } catch (error) {
      if (!isCurrent() || attempt >= 7) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2_000 + attempt * 1_500));
    }
  }
}

const decoder = new DecryptionCache(decryptBatch);

export function decrypt(items: Ciphertext[]): Promise<bigint[]> {
  if (items.length === 0) return Promise.resolve([]);
  getSession();
  return decoder.read(items);
}
