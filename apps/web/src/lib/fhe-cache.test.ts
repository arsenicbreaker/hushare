import { describe, expect, it, vi } from "vitest";
import type { Address, Hex } from "viem";
import { DecryptionCache, type Ciphertext } from "./fhe-cache";

const item = (value: number, contract = "1"): Ciphertext => ({
  handle: `0x${value.toString(16).padStart(64, "0")}` as Hex,
  contract: `0x${contract.repeat(40)}` as Address,
});
const fetchValues = () => vi.fn(async (items: Ciphertext[]) => items.map(({ handle }) => BigInt(handle)));

describe("session-only FHE decryption cache", () => {
  it("combines simultaneous calls, deduplicates handles and reuses unchanged values", async () => {
    const fetch = fetchValues();
    const cache = new DecryptionCache(fetch);
    const first = cache.read([item(1), item(2)]);
    const second = cache.read([item(2), item(3)]);
    expect(await Promise.all([first, second])).toEqual([[1n, 2n], [2n, 3n]]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toEqual([item(1), item(2), item(3)]);
    expect(await cache.read([item(3), item(1), item(0)])).toEqual([3n, 1n, 0n]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(await cache.read([item(4), item(2, "2")])).toEqual([4n, 2n]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][0]).toEqual([item(4), item(2, "2")]);
  });

  it("bounds batch size and the number of cached values", async () => {
    const fetch = fetchValues();
    const cache = new DecryptionCache(fetch, 2, 3);
    expect(await cache.read([item(1), item(2), item(3), item(4)])).toEqual([1n, 2n, 3n, 4n]);
    expect(fetch.mock.calls.map(([batch]) => batch.length)).toEqual([2, 2]);
    await cache.read([item(2), item(3), item(4)]);
    expect(fetch).toHaveBeenCalledTimes(2);
    await cache.read([item(1)]);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("does not cache errors or incomplete responses", async () => {
    const fetch = fetchValues();
    const cache = new DecryptionCache(fetch);
    fetch.mockRejectedValueOnce(new Error("Relayer unavailable"));
    await expect(cache.read([item(1)])).rejects.toThrow("Relayer unavailable");
    fetch.mockResolvedValueOnce([]);
    await expect(cache.read([item(1)])).rejects.toThrow("Incomplete");
    expect(await cache.read([item(1)])).toEqual([1n]);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("invalidates old plaintext and prevents in-flight results surviving account switches", async () => {
    const fetch = fetchValues();
    const cache = new DecryptionCache(fetch);
    await cache.read([item(1)]);
    let resolveOld!: (amount: bigint[]) => void;
    fetch.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }));
    const old = cache.read([item(2)]);
    const rejected = expect(old).rejects.toThrow("account changed");
    await Promise.resolve(); // The old SDK request is now in flight.
    cache.reset();
    await rejected;
    expect(await cache.read([item(1), item(2)])).toEqual([1n, 2n]);
    resolveOld([999n]);
    await Promise.resolve();
    expect(await cache.read([item(1), item(2)])).toEqual([1n, 2n]);
    expect(fetch.mock.calls.map(([batch]) => batch.length)).toEqual([1, 1, 2]);
  });
});
