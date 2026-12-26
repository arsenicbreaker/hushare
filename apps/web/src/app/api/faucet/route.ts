import { maxUint256, zeroHash } from "viem";
import { confidentialAbi, erc20Abi } from "@hushare/shared/abi";
import { DEMO_DOLLARS, deployment } from "@/lib/config";
import { HttpError, publicClient, sponsor } from "@/server/env";
import { address, body, handle, sponsored } from "@/server/http";
import { send, sendGas } from "@/server/send";

const AMOUNT = BigInt(DEMO_DOLLARS) * 1_000_000n;
/** Enough for about ten contributions. */
const GAS_UNITS = 20_000_000n;
/** New accounts stop when the sponsor has less than this left, so gifts can still be opened and refunded. */
const RESERVE_UNITS = 200_000_000n;

/**
 * Gives a new account a little gas and the same 500 confidential demo dollars as everyone else.
 * Each half is skipped when it already arrived, so a retry never pays twice.
 */
export const POST = (request: Request) =>
  handle(async () => {
    const to = address((await body(request)).address);
    const work = async () => {
      const { usdc, cusdc } = deployment();
      const owner = sponsor().account.address;
      const [balance, allowance, wrapped, gas, reserve, gasPrice] = await Promise.all([
        publicClient.readContract({ address: usdc, abi: erc20Abi, functionName: "balanceOf", args: [owner] }),
        publicClient.readContract({ address: usdc, abi: erc20Abi, functionName: "allowance", args: [owner, cusdc] }),
        publicClient.readContract({ address: cusdc, abi: confidentialAbi, functionName: "confidentialBalanceOf", args: [to] }),
        publicClient.getBalance({ address: to }),
        publicClient.getBalance({ address: owner }),
        publicClient.getGasPrice(),
      ]);
      if (reserve < gasPrice * RESERVE_UNITS) throw new HttpError(503, "The demo is low on test gas, so it cannot take new accounts right now.");
      if (wrapped === zeroHash) {
        if (balance < AMOUNT) await send(usdc, erc20Abi, "mint", [owner, AMOUNT * 100n]);
        if (allowance < AMOUNT) await send(usdc, erc20Abi, "approve", [cusdc, maxUint256]);
        await send(cusdc, confidentialAbi, "wrap", [to, AMOUNT]);
      }
      if (gas === 0n) await sendGas(to, gasPrice * GAS_UNITS);
      return { ok: true };
    };
    return sponsored(request, "faucet", to.toLowerCase(), work, { once: true });
  });
