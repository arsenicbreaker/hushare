import { type Hex } from "viem";
import { giftAbi } from "@hushare/shared/abi";
import { deployment } from "@/lib/config";
import { query } from "@/server/db";
import { publicClient } from "@/server/env";
import { address, body, giftId, handle, hex, LIGHT, sponsored } from "@/server/http";
import { submit } from "@/server/send";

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
    const recipient = to.toLowerCase();

    const [earlier] = await query(
      "SELECT tx_hash FROM claims WHERE gift_contract = $1 AND gift_id = $2 AND recipient = $3",
      [gift, String(id), recipient],
    );
    if (earlier) {
      const hash = earlier.tx_hash as Hex;
      const receipt = await publicClient.getTransactionReceipt({ hash }).catch(() => null);
      if (receipt?.status !== "reverted") return { hash };
    }

    // The hash is stored before the transaction confirms. The browser waits for it.
    const claim = async () => {
      const hash = await submit(gift, giftAbi, "claim", [id, to, signature]);
      await query(
        `INSERT INTO claims (gift_contract, gift_id, recipient, tx_hash) VALUES ($1, $2, $3, $4)
         ON CONFLICT (gift_contract, gift_id) DO UPDATE SET recipient = excluded.recipient, tx_hash = excluded.tx_hash`,
        [gift, String(id), recipient, hash],
      );
      return { hash };
    };
    return sponsored(request, "claim", `${gift.toLowerCase()}:${id}`, claim, { ease: LIGHT });
  });
