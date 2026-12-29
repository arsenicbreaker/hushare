import { expect, it } from "vitest";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { giftCode, giftIdIn } from "./links";

const place = { chainId: 97, contract: privateKeyToAccount(generatePrivateKey()).address };
const claimKey = privateKeyToAccount(generatePrivateKey()).address;

it("finds the number of a gift in its code", () => {
  for (const id of [1n, 26n, 999_999_999_999_999_999n]) {
    const code = giftCode(place, id, claimKey);
    expect(code).toMatch(/^[0-9a-v]{32}$/);
    expect(giftIdIn(code)).toBe(id);
  }
});

it("gives each gift, contract and chain a code of its own", () => {
  const other = privateKeyToAccount(generatePrivateKey()).address;
  const codes = [
    giftCode(place, 26n, claimKey),
    giftCode(place, 27n, claimKey),
    giftCode(place, 26n, other),
    giftCode({ ...place, contract: other }, 26n, claimKey),
    giftCode({ ...place, chainId: 56 }, 26n, claimKey),
  ];
  expect(new Set(codes).size).toBe(codes.length);
});

it("never changes, or links that were already shared would break", () => {
  const contract = "0x354273727043c67907Db7F614C2203bF066aB939";
  expect(giftCode({ chainId: 97, contract }, 26n, "0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6")).toMatchInlineSnapshot(`"j2clj476avo3d92hfg2jhticohmdj84p"`);
});

it("refuses a plain number and anything else that is not a code", () => {
  const code = giftCode(place, 26n, claimKey);
  for (const bad of ["26", "", code.toUpperCase() + "0", code.slice(1), `${code}0`, `${code.slice(1)}w`, `${code.slice(1)}\n`]) {
    expect(giftIdIn(bad)).toBeNull();
  }
});
