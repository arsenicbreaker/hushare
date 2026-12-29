import { after } from "next/server";
import { zeroHash } from "viem";
import { giftAbi } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { HttpError, publicClient } from "@/server/env";
import { address, body, giftId, handle, LIGHT, sponsored } from "@/server/http";
import { refundEveryone } from "@/server/refunds";
import { send } from "@/server/send";

/**
 * Pays gas for refunds. The contract only ever pays givers back. A giver who asks is served first,
 * and everyone else in the gift gets their money back right after, without asking.
 */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    const id = giftId(input.id);
    const { gift } = deployment();
    const giver = input.giver == null ? null : address(input.giver);
    return sponsored(
      request,
      "refund",
      `${gift}:${id}`.toLowerCase(),
      async (paid) => {
        if (!giver) {
          const left = await publicClient.readContract({ address: gift, abi: giftAbi, functionName: "refundsLeft", args: [id] });
          if (left === 0n) throw new HttpError(409, "There is nothing left to refund.");
          await refundEveryone(id, paid);
          return { ok: true };
        }
        const owed = await publicClient.readContract({ address: gift, abi: giftAbi, functionName: "paidBy", args: [id, giver] });
        if (owed === zeroHash) throw new HttpError(409, "There is nothing left to refund.");
        await send(gift, giftAbi, "refund", [id, giver]);
        paid();
        after(() => refundEveryone(id).catch((error) => console.error("Refunding the other givers failed", error.shortMessage)));
        return { ok: true };
      },
      { ease: LIGHT },
    );
  });
