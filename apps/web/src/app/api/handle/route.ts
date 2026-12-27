import { randomBytes } from "node:crypto";
import { BaseError, ContractFunctionRevertedError, toHex } from "viem";
import { registryAbi } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { handleCommitment, handleHash, normalizeHandle } from "@hushare/shared/keys";
import { HttpError, publicClient } from "@/server/env";
import { body, handle, hex, sponsored } from "@/server/http";
import { send } from "@/server/send";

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
    const [x, y, signature] = [hex(input.x, 32), hex(input.y, 32), hex(input.signature, 65)];
    const address = deployment().registry;
    const kind = `handle:${address.toLowerCase()}`;
    if (input.newSignature !== undefined) {
      const newSignature = hex(input.newSignature, 65);
      return sponsored(request, kind, hash, async () => ({
        hash: await send(address, registryAbi, "rotate", [hash, x, y, signature, newSignature]),
      }));
    }

    const register = {
      address,
      abi: registryAbi,
      functionName: "register",
      args: [hash, x, y, toHex(randomBytes(32)), signature],
    } as const;
    return sponsored(request, kind, hash, async () => {
      // Everything but the first step must already be right, or it is not worth paying for.
      await publicClient.simulateContract(register).catch((error) => {
        if (!isWaiting(error)) throw error;
      });
      await send(address, registryAbi, "commit", [handleCommitment(hash, x, y, register.args[3])]);
      for (let attempt = 0; ; attempt++) {
        try {
          return { hash: await send(address, registryAbi, "register", [...register.args]) };
        } catch (error) {
          if (!isWaiting(error) || attempt >= 30) throw error;
          await new Promise((resolve) => setTimeout(resolve, 1_000));
        }
      }
    });
  });
