import { giftAbi } from "@/lib/abi";
import { deployment } from "@/lib/config";
import { address, body, giftId, handle } from "@/server/http";
import { send } from "@/server/send";

/** Pays gas for a refund. The contract only ever pays the giver back. */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    return { hash: await send(deployment().gift, giftAbi, "refund", [giftId(input.id), address(input.giver)]) };
  });
