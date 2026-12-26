import { giftAbi } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { address, body, giftId, handle, LIGHT, sponsored } from "@/server/http";
import { send } from "@/server/send";

/** Pays gas for a refund. The contract only ever pays the giver back. */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    const id = giftId(input.id);
    const giver = address(input.giver);
    const { gift } = deployment();
    const refund = () => send(gift, giftAbi, "refund", [id, giver]);
    return { hash: await sponsored(request, "refund", `${gift}:${id}:${giver}`.toLowerCase(), refund, LIGHT) };
  });
