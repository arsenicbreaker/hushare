import { gcm } from "@noble/ciphers/aes";
import { scryptAsync } from "@noble/hashes/scrypt";
import { bytesToHex, hexToBytes, type Hex } from "viem";

/** Text encrypted with a password. */
export interface Vault {
  salt: Hex;
  iv: Hex;
  data: Hex;
}

/** A password turned into a key. It stays in memory until the page closes. */
export interface VaultKey {
  key: Uint8Array;
  salt: Hex;
}

/** About a second and 128 MB per try, which makes guessing a stolen copy slow. */
const COST = { N: 2 ** 17, r: 8, p: 1, dkLen: 32, asyncTick: 20 };

export async function vaultKey(
  password: string,
  salt: Hex = bytesToHex(crypto.getRandomValues(new Uint8Array(16))),
): Promise<VaultKey> {
  return { key: await scryptAsync(password.normalize("NFKC"), hexToBytes(salt), COST), salt };
}

export function seal({ key, salt }: VaultKey, text: string): Vault {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { salt, iv: bytesToHex(iv), data: bytesToHex(gcm(key, iv).encrypt(new TextEncoder().encode(text))) };
}

/** Throws when the key is wrong or the data was changed. */
export const unseal = ({ key }: VaultKey, { iv, data }: Vault): string =>
  new TextDecoder().decode(gcm(key, hexToBytes(iv)).decrypt(hexToBytes(data)));

export function isVault(value: unknown): value is Vault {
  const vault = value as Vault | null;
  return typeof vault?.salt === "string" && typeof vault.iv === "string" && typeof vault.data === "string";
}
