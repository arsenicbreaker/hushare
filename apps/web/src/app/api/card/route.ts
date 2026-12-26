import { isAddressEqual, recoverMessageAddress } from "viem";
import { giftAbi } from "@hushare/shared/abi";
import { CHAIN_ID, deployment } from "@/lib/config";
import { cardMessage, normalizeHandle } from "@hushare/shared/keys";
import { query } from "@/server/db";
import { HttpError, publicClient } from "@/server/env";
import { body, giftId, handle, hex } from "@/server/http";

/** Stores an encrypted card. Only the creator of the gift can attach one, and only once. */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    const { gift } = deployment();
    const id = giftId(input.id);
    const card = hex(input.card, 4_000);
    const name = input.handle == null ? null : normalizeHandle(String(input.handle));
    const ephemeral = input.ephemeral == null ? null : hex(input.ephemeral, 33);
    if ((input.handle != null && !name) || Boolean(name) !== Boolean(ephemeral)) throw new HttpError(400, "Bad request.");

    const message = cardMessage(CHAIN_ID, gift, String(id), { card, handle: name, ephemeral });
    const signer = await recoverMessageAddress({ message, signature: hex(input.signature, 65) });
    const { creator } = await publicClient.readContract({ address: gift, abi: giftAbi, functionName: "gifts", args: [id] });
    if (!isAddressEqual(signer, creator)) throw new HttpError(403, "Only the creator can add the card.");

    await query(
      "INSERT INTO cards (gift_contract, gift_id, card, handle, ephemeral) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING",
      [gift.toLowerCase(), String(id), card, name, ephemeral],
    );
    return { ok: true };
  });

/** Anyone can fetch the ciphertext; reading it takes the key in the gift link. */
export const GET = (request: Request) =>
  handle(async () => {
    const id = giftId(new URL(request.url).searchParams.get("id"));
    const [row] = await query("SELECT card FROM cards WHERE gift_contract = $1 AND gift_id = $2", [
      deployment().gift.toLowerCase(),
      String(id),
    ]);
    return { card: row?.card ?? null };
  });
