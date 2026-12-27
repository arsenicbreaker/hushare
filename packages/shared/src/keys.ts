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

/** A valid public key that nobody holds the secret of, so gifts by link look like gifts to a handle. */
export const decoyEphemeral = (): Hex => bytesToHex(secp256k1.getPublicKey(hexToBytes(generatePrivateKey()), true));

/** A compressed public key as the contract stores it: one byte for the sign and 32 for x. */
export const splitEphemeral = (key: Hex): [number, Hex] => [Number(key.slice(0, 4)), `0x${key.slice(4)}`];
export const joinEphemeral = (prefix: number, x: Hex): Hex => `0x0${prefix}${x.slice(2)}`;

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

/** Hides which handle is about to be registered until it is too late to take it first. */
export const handleCommitment = (handleHash: Hex, x: Hex, y: Hex, salt: Hex): Hex => keccak256(concat([handleHash, x, y, salt]));

/** Hands a handle over to a new key. The current key and the new one both have to sign this. */
export function signRotation(
  key: Hex,
  chainId: number,
  registry: Address,
  handleHash: Hex,
  [x, y]: [Hex, Hex],
  rotations: bigint,
): Promise<Hex> {
  const digest = keccak256(
    encodeAbiParameters(
      [{ type: "uint256" }, { type: "address" }, { type: "bytes32" }, { type: "bytes32" }, { type: "bytes32" }, { type: "uint256" }],
      [BigInt(chainId), registry, handleHash, x, y, rotations],
    ),
  );
  return privateKeyToAccount(key).signMessage({ message: { raw: digest } });
}

/** What the email wallet signs. Changing one letter gives everyone with an email login a new, empty account. */
export const EMAIL_ACCOUNT_MESSAGE =
  "Hushare account v1\n\nThis signature is the key to your Hushare account. Only sign it on Hushare, and never share it.";

/** The two account keys of an email login. The same wallet always gives the same keys, in any browser. */
export function emailAccountKeys(signature: Hex): { walletKey: Hex; handleKey: Hex } {
  const derive = (label: string) =>
    numberToHex(scalar(keccak256(concat([signature, toHex(stringToBytes(`hushare/v1/email/${label}`))]))), { size: 32 });
  return { walletKey: derive("wallet"), handleKey: derive("handle") };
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

/** Ties a card to its gift through the one-time claim key, so it cannot be shown on another one. */
export const cardContext = (chainId: number, gift: Address, claimKey: Address) =>
  `${chainId}:${gift.toLowerCase()}:${claimKey.toLowerCase()}`;

/** Cards are public ciphertext, so they are padded to one of these sizes to hide how long the note is. */
const CARD_SIZES = [256, 1_024, 2_560];

function pad(text: string): Uint8Array<ArrayBuffer> {
  const bytes = new TextEncoder().encode(text);
  const size = CARD_SIZES.find((s) => bytes.length + 2 <= s);
  if (!size) throw new Error("That note is too long.");
  const padded = new Uint8Array(size);
  new DataView(padded.buffer).setUint16(0, bytes.length);
  padded.set(bytes, 2);
  return padded;
}

const unpad = (padded: Uint8Array) =>
  new TextDecoder().decode(padded.slice(2, 2 + new DataView(padded.buffer, padded.byteOffset).getUint16(0)));

const cardCipher = (iv: Uint8Array<ArrayBuffer>, context: string) => ({
  name: "AES-GCM",
  iv,
  additionalData: new TextEncoder().encode(context),
});

export async function encryptCard(secret: Hex, context: string, text: string): Promise<Hex> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(cardCipher(iv, context), await cardKey(secret), pad(text));
  return concat([bytesToHex(iv), bytesToHex(new Uint8Array(data))]);
}

export async function decryptCard(secret: Hex, context: string, card: Hex): Promise<string> {
  const bytes = new Uint8Array(hexToBytes(card));
  const data = await crypto.subtle.decrypt(cardCipher(bytes.slice(0, 12), context), await cardKey(secret), bytes.slice(12));
  return unpad(new Uint8Array(data));
}
