import { encodeAbiParameters, isAddressEqual, keccak256, recoverMessageAddress, zeroAddress, type Hex } from "viem";
import { giftAbi } from "@hushare/shared/abi";
import { CHAIN_ID, deployment } from "@/lib/config";
import { query } from "@/server/db";
import { HttpError, publicClient } from "@/server/env";
import { address, body, exactBytes, giftId, handle, LIGHT, sponsored } from "@/server/http";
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
    const signature = exactBytes(input.signature, 65);
    const { gift } = deployment();
    const recipient = to.toLowerCase();

    const { claimKey } = await publicClient.readContract({
      address: gift,
      abi: giftAbi,
      functionName: "gifts",
      args: [id],
    });
    if (isAddressEqual(claimKey, zeroAddress)) throw new HttpError(404, "Gift not found.");
    const digest = keccak256(
      encodeAbiParameters(
        [{ type: "uint256" }, { type: "address" }, { type: "uint256" }, { type: "address" }],
        [BigInt(CHAIN_ID), gift, id, to],
      ),
    );
    const signer = await recoverMessageAddress({ message: { raw: digest }, signature }).catch(() => null);
    if (!signer || !isAddressEqual(signer, claimKey)) throw new HttpError(403, "That key does not match.");

    const [earlier] = await query(
      "SELECT tx_hash FROM claims WHERE gift_contract = $1 AND gift_id = $2 AND recipient = $3",
      [gift, String(id), recipient],
    );
    if (earlier) {
      const hash = earlier.tx_hash as Hex;
      const receipt = await publicClient.getTransactionReceipt({ hash }).catch(() => null);
      if (receipt) {
        if (receipt.status !== "reverted") return { hash };
      } else {
        const tx = await publicClient.getTransaction({ hash }).catch(() => null);
        if (tx) return { hash };
      }
    }

    // The hash is stored before the transaction confirms. The browser waits for it.
    const claim = async (paid: () => void) => {
      const hash = await submit(gift, giftAbi, "claim", [id, to, signature]);
      paid();
      await query(
        `INSERT INTO claims (gift_contract, gift_id, recipient, tx_hash) VALUES ($1, $2, $3, $4)
         ON CONFLICT (gift_contract, gift_id) DO UPDATE SET recipient = excluded.recipient, tx_hash = excluded.tx_hash`,
        [gift, String(id), recipient, hash],
      );
      return { hash };
    };
    return sponsored(request, "claim", `${gift.toLowerCase()}:${id}`, claim, { ease: LIGHT });
  });
