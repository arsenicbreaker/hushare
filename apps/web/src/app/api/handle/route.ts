import { registryAbi } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { handleHash, normalizeHandle } from "@hushare/shared/keys";
import { HttpError } from "@/server/env";
import { body, handle, hex, sponsored } from "@/server/http";
import { send } from "@/server/send";

/** Pays gas for registering a handle. The handle's own key signs, so we cannot swap it. */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    const name = normalizeHandle(String(input.handle ?? ""));
    if (!name) throw new HttpError(400, "Use 3 to 20 letters, numbers or underscores.");
    const hash = handleHash(name);
    const args = [hash, hex(input.x, 32), hex(input.y, 32), hex(input.signature, 65)];
    const { registry } = deployment();
    return sponsored(request, `handle:${registry.toLowerCase()}`, hash, async () => ({
      hash: await send(registry, registryAbi, "register", args),
    }));
  });
