import { maxUint256 } from "viem";
import { confidentialAbi, erc20Abi } from "@hushare/shared/abi";
import { DEMO_DOLLARS, deployment } from "@/lib/config";
import { publicClient, sponsor } from "@/server/env";
import { address, body, handle, sponsored } from "@/server/http";
import { send } from "@/server/send";

const AMOUNT = BigInt(DEMO_DOLLARS) * 1_000_000n;
/** Enough for about ten contributions. */
const GAS_UNITS = 20_000_000n;

/** Gives a new account a little gas and the same 500 confidential demo dollars as everyone else. */
export const POST = (request: Request) =>
  handle(async () => {
    const to = address((await body(request)).address);
    return sponsored(request, "faucet", to.toLowerCase(), async () => {
      const { usdc, cusdc } = deployment();
      const wallet = sponsor();
      const owner = wallet.account.address;
      const [balance, allowance] = await Promise.all([
        publicClient.readContract({ address: usdc, abi: erc20Abi, functionName: "balanceOf", args: [owner] }),
        publicClient.readContract({ address: usdc, abi: erc20Abi, functionName: "allowance", args: [owner, cusdc] }),
      ]);
      if (balance < AMOUNT) await send(usdc, erc20Abi, "mint", [owner, AMOUNT * 100n]);
      if (allowance < AMOUNT) await send(usdc, erc20Abi, "approve", [cusdc, maxUint256]);
      const hash = await send(cusdc, confidentialAbi, "wrap", [to, AMOUNT]);
      const value = (await publicClient.getGasPrice()) * GAS_UNITS;
      const gas = await wallet.sendTransaction({ to, value });
      await publicClient.waitForTransactionReceipt({ hash: gas });
      return { hash };
    });
  });
