import { describe, expect, it } from "vitest";
import { keccak256, numberToHex, size, stringToBytes } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import {
  decoyEphemeral,
  decryptCard,
  EMAIL_ACCOUNT_MESSAGE,
  emailAccountKeys,
  encryptCard,
  isGiftFor,
  joinEphemeral,
  linkGiftKey,
  normalizeHandle,
  openSealedGift,
  publicKeyToXY,
  sealToHandle,
  splitEphemeral,
  xyToPublicKey,
} from "./keys";

describe("gifts to a handle", () => {
  const maya = privateKeyToAccount(generatePrivateKey());
  const mayaKey = generatePrivateKey();
  const mayaPublic = privateKeyToAccount(mayaKey).publicKey;

  it("only the recipient can derive the key behind the claim address", () => {
    const sealed = sealToHandle(mayaPublic);
    const opened = openSealedGift(mayaKey, sealed.ephemeral);
    expect(privateKeyToAccount(opened.privateKey).address).toBe(sealed.claimKey);
    expect(opened.cardSecret).toBe(sealed.cardSecret);

    const stranger = openSealedGift(generatePrivateKey(), sealed.ephemeral);
    expect(privateKeyToAccount(stranger.privateKey).address).not.toBe(sealed.claimKey);
    // What the sender and friends hold is not the key.
    expect(privateKeyToAccount(sealed.claimSecret).address).not.toBe(sealed.claimKey);
  });

  it("friends can check who a gift is for", () => {
    const sealed = sealToHandle(mayaPublic);
    expect(isGiftFor(mayaPublic, sealed.claimSecret, sealed.claimKey)).toBe(true);
    expect(isGiftFor(maya.publicKey, sealed.claimSecret, sealed.claimKey)).toBe(false);
    expect(isGiftFor(mayaPublic, "0x", sealed.claimKey)).toBe(false);
  });

  it("keeps deriving the same keys, so gifts already onchain stay openable", () => {
    const seed = (text: string) => keccak256(stringToBytes(text));
    const ephemeral = privateKeyToAccount(seed("hushare test sender")).publicKey;
    const { privateKey, cardSecret } = openSealedGift(seed("hushare test recipient"), ephemeral);
    expect({ claimKey: privateKeyToAccount(privateKey).address, cardSecret }).toMatchInlineSnapshot(`
      {
        "cardSecret": "0x34466836f2162e0e66cb4e37d6ee11d6c1b000a0cf9ea273dd6a532b061fe018",
        "claimKey": "0x5D5b1828155c56c6c4355C276c8985e4933bf567",
      }
    `);
  });

  it("refuses a registered key that is not on the curve", () => {
    const broken = xyToPublicKey(numberToHex(1, { size: 32 }), numberToHex(1, { size: 32 }));
    expect(() => sealToHandle(broken)).toThrow();
  });

  it("round-trips the ephemeral key through its onchain form", () => {
    for (const key of [sealToHandle(mayaPublic).ephemeral, decoyEphemeral()]) {
      expect(joinEphemeral(...splitEphemeral(key))).toBe(key);
    }
  });

  it("round-trips a public key through its coordinates", () => {
    expect(xyToPublicKey(...publicKeyToXY(mayaPublic))).toBe(mayaPublic);
  });
});

describe("cards", () => {
  it("decrypts with the gift key and nothing else", async () => {
    const { cardSecret } = linkGiftKey(generatePrivateKey());
    const card = await encryptCard(cardSecret, "gift 1", "Happy birthday, Maya 🎂");
    expect(await decryptCard(cardSecret, "gift 1", card)).toBe("Happy birthday, Maya 🎂");
    await expect(decryptCard(linkGiftKey(generatePrivateKey()).cardSecret, "gift 1", card)).rejects.toThrow();
    await expect(decryptCard(cardSecret, "gift 2", card)).rejects.toThrow();
  });

  it("does not show how long the note is", async () => {
    const { cardSecret } = linkGiftKey(generatePrivateKey());
    const [short, long] = await Promise.all(["Hi", "x".repeat(250)].map((text) => encryptCard(cardSecret, "", text)));
    expect(short.length).toBe(long.length);
    const longest = await encryptCard(cardSecret, "", "é".repeat(1_279));
    expect(size(longest)).toBeLessThanOrEqual(2_600); // HushareGift.MAX_CARD
    expect(await decryptCard(cardSecret, "", longest)).toBe("é".repeat(1_279));
    await expect(encryptCard(cardSecret, "", "é".repeat(1_280))).rejects.toThrow("too long");
  });
});

it("keeps giving an email login the same account", async () => {
  const wallet = privateKeyToAccount(keccak256(stringToBytes("hushare test email wallet")));
  const { walletKey, handleKey } = emailAccountKeys(await wallet.signMessage({ message: EMAIL_ACCOUNT_MESSAGE }));
  expect(walletKey).not.toBe(handleKey);
  expect({
    wallet: privateKeyToAccount(walletKey).address,
    handle: privateKeyToAccount(handleKey).address,
  }).toMatchInlineSnapshot(`
    {
      "handle": "0x5ada7175F90A3E2B5A4518dddA8A202Ee2f458E7",
      "wallet": "0xfAde7F7e421642FF5c8a759EF01302C76eD59ebd",
    }
  `);
});

it("normalizes handles", () => {
  expect(normalizeHandle(" @Maya_1 ")).toBe("maya_1");
  expect(normalizeHandle("ma")).toBeNull();
  expect(normalizeHandle("maya!")).toBeNull();
});
