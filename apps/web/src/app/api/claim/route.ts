import { giftAbi } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { query } from "@/server/db";
import { address, body, giftId, handle, hex, LIGHT, sponsored } from "@/server/http";
import { send } from "@/server/send";

/**
 * Pays gas for opening a gift. The signature already fixes who receives it. Asking again returns
 * the first transaction, so a recipient who lost the connection still finds their gift.
 */
export const POST = (request: Request) =>
  handle(async () => {
    const input = await body(request);
    const id = giftId(input.id);
    const to = address(input.to);
    const signature = hex(input.signature, 65);
    const { gift } = deployment();

    const [earlier] = await query(
      "SELECT tx_hash FROM claims WHERE gift_contract = $1 AND gift_id = $2 AND recipient = $3",
      [gift, String(id), to.toLowerCase()],
    );
    if (earlier) return { hash: earlier.tx_hash };

    const claim = () => send(gift, giftAbi, "claim", [id, to, signature]);
    const hash = await sponsored(request, "claim", `${gift.toLowerCase()}:${id}`, claim, LIGHT);
    await query(
      "INSERT INTO claims (gift_contract, gift_id, recipient, tx_hash) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
      [gift, String(id), to.toLowerCase(), hash],
    );
    return { hash };
  });
