import { concat, encodeAbiParameters, hexToBigInt, keccak256, numberToHex, slice, type Address, type Hex } from "viem";

/**
 * Gift codes.
 *
 * Gift numbers count up, so a link with a number in it lets anyone walk through every gift on the
 * site. A code replaces the number: a 96-bit seal made from the one-time claim key of the gift, then
 * the number, masked with the seal. Nobody can guess the code of the next gift, and no server has to
 * keep a list. A code is not a secret: whoever reads the gift contract itself can work it out.
 */

const LENGTH = 32;
const CODE = /^[0-9a-v]{32}$/;
const SEAL_BYTES = 12;
const ID_BYTES = 8;

interface Place {
  chainId: number;
  contract: Address;
}

function sealOf({ chainId, contract }: Place, id: bigint, claimKey: Address): Hex {
  const types = [{ type: "string" }, { type: "uint256" }, { type: "address" }, { type: "uint256" }, { type: "address" }] as const;
  return slice(keccak256(encodeAbiParameters(types, ["hushare/v1/link", BigInt(chainId), contract, id, claimKey])), 0, SEAL_BYTES);
}

const mask = (seal: Hex): bigint => hexToBigInt(slice(keccak256(seal), 0, ID_BYTES));

export function giftCode(place: Place, id: bigint, claimKey: Address): string {
  const seal = sealOf(place, id, claimKey);
  const code = concat([seal, numberToHex(id ^ mask(seal), { size: ID_BYTES })]);
  return hexToBigInt(code).toString(LENGTH).padStart(LENGTH, "0");
}

/** The number a code claims to stand for, or null. Only `giftCode` on the gift itself proves it. */
export function giftIdIn(code: string): bigint | null {
  if (!CODE.test(code)) return null;
  const value = [...code].reduce((sum, digit) => sum * BigInt(LENGTH) + BigInt(parseInt(digit, LENGTH)), 0n);
  const bytes = numberToHex(value, { size: SEAL_BYTES + ID_BYTES });
  return hexToBigInt(slice(bytes, SEAL_BYTES)) ^ mask(slice(bytes, 0, SEAL_BYTES));
}
