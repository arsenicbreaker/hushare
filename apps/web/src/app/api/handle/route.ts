import { randomBytes } from "node:crypto";
import { BaseError, ContractFunctionRevertedError, toHex, type Address, type Hex } from "viem";
import { registryAbi } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { handleCommitment, handleHash, normalizeHandle } from "@hushare/shared/keys";
import { HttpError, publicClient } from "@/server/env";
import { body, exactBytes, handle, sponsored } from "@/server/http";
import { send } from "@/server/send";

export const maxDuration = 60;

const isWaiting = (error: unknown) => {
  const revert = error instanceof BaseError ? error.walk((e) => e instanceof ContractFunctionRevertedError) : null;
  return revert instanceof ContractFunctionRevertedError && revert.data?.errorName === "CommitFirst";
};

/**
 * Pays gas for registering a handle or giving it a new key. The handle's own key signs, so we
 * cannot swap it. The first step onchain hides the handle, so nobody can take it in between.
 */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    const name = normalizeHandle(String(input.handle ?? ""));
    if (!name) throw new HttpError(400, "Use 3 to 20 letters, numbers or underscores.");
    const hash = handleHash(name);
    const [x, y, signature] = [exactBytes(input.x, 32), exactBytes(input.y, 32), exactBytes(input.signature, 65)];
    const address = deployment().registry;
    const kind = `handle:${address.toLowerCase()}`;
    if (input.newSignature !== undefined) {
      const newSignature = exactBytes(input.newSignature, 65);
      return sponsored(request, kind, hash, async (paid) => {
        const tx = await send(address, registryAbi, "rotate", [hash, x, y, signature, newSignature]);
        paid();
        return { hash: tx };
      });
    }

    const register = {
      address,
      abi: registryAbi,
      functionName: "register",
      args: [hash, x, y, toHex(randomBytes(32)), signature],
    } as const;
    return sponsored(request, kind, hash, async (paid) => {
      // Everything but the first step must already be right, or it is not worth paying for.
      await publicClient.simulateContract(register).catch((error) => {
        if (!isWaiting(error)) throw error;
      });
      const commitment = handleCommitment(hash, x, y, register.args[3]);
      await send(address, registryAbi, "commit", [commitment]);
      paid();
      await revealable(address, commitment);
      return { hash: await send(address, registryAbi, "register", [...register.args]) };
    });
  });

/**
 * Waits until a block is old enough for the second step. A node may estimate against a later time
 * than the block that takes the transaction, so a passing estimate alone does not prove it.
 */
async function revealable(address: Address, commitment: Hex) {
  const registry = { address, abi: registryAbi } as const;
  const delay = await publicClient.readContract({ ...registry, functionName: "REVEAL_DELAY" });
  for (let attempt = 0; attempt < 40; attempt++) {
    const [at, block] = await Promise.all([
      publicClient.readContract({ ...registry, functionName: "committedAt", args: [commitment] }),
      publicClient.getBlock(),
    ]);
    if (at > 0n && block.timestamp >= at + delay) return;
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new HttpError(503, "Registering took too long. Try again.");
}
