import { isAddressEqual, recoverMessageAddress } from "viem";
import { publicKeyToAddress } from "viem/accounts";
import { registryAbi } from "@hushare/shared/abi";
import { CHAIN_ID, deployment } from "@/lib/config";
import { handleHash, inboxMessage, normalizeHandle, xyToPublicKey } from "@hushare/shared/keys";
import { query } from "@/server/db";
import { HttpError, publicClient } from "@/server/env";
import { body, handle, hex } from "@/server/http";

const MAX_AGE_MS = 5 * 60_000;

/** Lists gifts sent to a handle, for whoever holds that handle's key. */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    const { gift, registry } = deployment();
    const name = normalizeHandle(String(input.handle ?? ""));
    const issuedAt = Number(input.issuedAt);
    if (!name || !(Math.abs(Date.now() - issuedAt) < MAX_AGE_MS)) throw new HttpError(400, "Bad request.");

    const [x, y] = await publicClient.readContract({
      address: registry,
      abi: registryAbi,
      functionName: "keyOf",
      args: [handleHash(name)],
    });
    const signer = await recoverMessageAddress({
      message: inboxMessage(CHAIN_ID, registry, name, issuedAt),
      signature: hex(input.signature, 65),
    });
    if (!isAddressEqual(signer, publicKeyToAddress(xyToPublicKey(x, y)))) throw new HttpError(403, "That is not your inbox.");

    const rows = await query(
      `SELECT gift_id, card, ephemeral FROM cards WHERE gift_contract = $1 AND handle = $2
       ORDER BY created_at DESC LIMIT 100`,
      [gift.toLowerCase(), name],
    );
    return { gifts: rows.map((r) => ({ id: r.gift_id, card: r.card, ephemeral: r.ephemeral })) };
  });
