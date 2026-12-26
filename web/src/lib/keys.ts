import { secp256k1 } from "@noble/curves/secp256k1";
import {
  bytesToHex,
  concat,
  encodeAbiParameters,
  hexToBytes,
  hexToBigInt,
  keccak256,
  numberToHex,
  stringToBytes,
  toHex,
  type Address,
  type Hex,
} from "viem";
import { generatePrivateKey, privateKeyToAccount, publicKeyToAddress } from "viem/accounts";

/**
 * Gift keys.
 *
 * Gifts to an @handle use one-time keys: the sender builds the claim address from the recipient's
 * public key, but only the recipient can compute the private key. Gifts by link use a random key
 * that travels in the link itself, so whoever holds the link can open the gift.
 */

const Point = secp256k1.ProjectivePoint;
const N = secp256k1.CURVE.n;

const tag = (secret: Hex, label: "claim" | "card"): Hex =>
  keccak256(concat([secret, toHex(stringToBytes(`hushare/v1/${label}`))]));

function scalar(value: Hex): bigint {
  const reduced = hexToBigInt(value) % N;
  if (reduced === 0n) throw new Error("Unusable key, try again.");
  return reduced;
}

const uncompressed = (point: InstanceType<typeof Point>): Hex => bytesToHex(point.toRawBytes(false));

function claimAddress(publicKey: Hex, claimSecret: Hex): Address {
  const point = Point.fromHex(hexToBytes(publicKey)).add(Point.BASE.multiply(scalar(claimSecret)));
  return publicKeyToAddress(uncompressed(point));
}

export function publicKeyToXY(publicKey: Hex): [Hex, Hex] {
  return [`0x${publicKey.slice(4, 68)}`, `0x${publicKey.slice(68)}`];
}

export const xyToPublicKey = (x: Hex, y: Hex): Hex => `0x04${x.slice(2)}${y.slice(2)}`;

export interface SealedGift {
  claimKey: Address;
  /** Public. The recipient needs it to derive the gift key. */
  ephemeral: Hex;
  /** Lets friends check who the gift is for. It cannot open the gift. */
  claimSecret: Hex;
  cardSecret: Hex;
}

export function sealToHandle(recipientPublicKey: Hex): SealedGift {
  const ephemeralKey = generatePrivateKey();
  const shared = bytesToHex(secp256k1.getSharedSecret(hexToBytes(ephemeralKey), hexToBytes(recipientPublicKey)));
  const claimSecret = tag(shared, "claim");
  return {
    claimKey: claimAddress(recipientPublicKey, claimSecret),
    ephemeral: bytesToHex(secp256k1.getPublicKey(hexToBytes(ephemeralKey), true)),
    claimSecret,
    cardSecret: tag(shared, "card"),
  };
}

export function isGiftFor(recipientPublicKey: Hex, claimSecret: Hex, claimKey: Address): boolean {
  try {
    return claimAddress(recipientPublicKey, claimSecret).toLowerCase() === claimKey.toLowerCase();
  } catch {
    return false;
  }
}

export interface GiftKey {
  privateKey: Hex;
  cardSecret: Hex;
}

export function openSealedGift(recipientPrivateKey: Hex, ephemeral: Hex): GiftKey {
  const shared = bytesToHex(secp256k1.getSharedSecret(hexToBytes(recipientPrivateKey), hexToBytes(ephemeral)));
  const key = (hexToBigInt(recipientPrivateKey) + scalar(tag(shared, "claim"))) % N;
  return { privateKey: numberToHex(key, { size: 32 }), cardSecret: tag(shared, "card") };
}

export const linkGiftKey = (secret: Hex): GiftKey => ({ privateKey: secret, cardSecret: tag(secret, "card") });

export function signClaim(key: Hex, chainId: number, gift: Address, id: bigint, to: Address): Promise<Hex> {
  const digest = keccak256(
    encodeAbiParameters(
      [{ type: "uint256" }, { type: "address" }, { type: "uint256" }, { type: "address" }],
      [BigInt(chainId), gift, id, to],
    ),
  );
  return privateKeyToAccount(key).signMessage({ message: { raw: digest } });
}

export function signHandle(key: Hex, chainId: number, registry: Address, handleHash: Hex): Promise<Hex> {
  const digest = keccak256(
    encodeAbiParameters(
      [{ type: "uint256" }, { type: "address" }, { type: "bytes32" }],
      [BigInt(chainId), registry, handleHash],
    ),
  );
  return privateKeyToAccount(key).signMessage({ message: { raw: digest } });
}

const HANDLE = /^[a-z0-9_]{3,20}$/;

export function normalizeHandle(input: string): string | null {
  const handle = input.trim().replace(/^@/, "").toLowerCase();
  return HANDLE.test(handle) ? handle : null;
}

export const handleHash = (handle: string): Hex => keccak256(stringToBytes(handle));

async function cardKey(secret: Hex): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", new Uint8Array(hexToBytes(secret)), "AES-GCM", false, ["encrypt", "decrypt"]);
}

/** Ties a card to its gift, so the server cannot show it on another one. */
export const cardContext = (chainId: number, gift: Address, id: string) => `${chainId}:${gift.toLowerCase()}:${id}`;

const cardCipher = (iv: Uint8Array<ArrayBuffer>, context: string) => ({
  name: "AES-GCM",
  iv,
  additionalData: new TextEncoder().encode(context),
});

export async function encryptCard(secret: Hex, context: string, text: string): Promise<Hex> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(cardCipher(iv, context), await cardKey(secret), new TextEncoder().encode(text));
  return concat([bytesToHex(iv), bytesToHex(new Uint8Array(data))]);
}

export async function decryptCard(secret: Hex, context: string, card: Hex): Promise<string> {
  const bytes = new Uint8Array(hexToBytes(card));
  const data = await crypto.subtle.decrypt(cardCipher(bytes.slice(0, 12), context), await cardKey(secret), bytes.slice(12));
  return new TextDecoder().decode(data);
}

/** What a creator signs to attach a card to their gift. */
export const cardMessage = (chainId: number, gift: Address, id: string, payload: object) =>
  `Hushare card\n${chainId}\n${gift.toLowerCase()}\n${id}\n${keccak256(stringToBytes(JSON.stringify(payload)))}`;

/** What a handle key signs to read its own inbox. */
export const inboxMessage = (chainId: number, registry: Address, handle: string, issuedAt: number) =>
  `Hushare inbox\n${chainId}\n${registry.toLowerCase()}\n${handle}\n${issuedAt}`;
