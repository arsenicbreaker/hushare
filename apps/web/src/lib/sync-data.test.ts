import { describe, expect, it } from "vitest";
import type { Hex } from "viem";
import { decryptSnapshot, encryptSnapshot, mergeActivity, mergeSnapshots, syncKeys, type SyncSnapshot } from "./sync-data";
import type { ActivityEntry } from "./activity";

const wallet = ("0x" + "11".repeat(32)) as Hex;
const handleKey = ("0x" + "22".repeat(32)) as Hex;
const rotated = ("0x" + "33".repeat(32)) as Hex;
const contract = "0x" + "55".repeat(20);
const keys = syncKeys(wallet, 97, contract);
const blank: SyncSnapshot = { schema: 1, handle: null, handleKey, pastHandleKeys: [], handleUpdatedAt: 0, funded: false, gifts: [], activity: [] };
const entry = (id: string, at: number): ActivityEntry => ({ id, at, kind: "send", label: "Sent gift", amount: "$10" });
const brave: SyncSnapshot = {
  ...blank, handle: "maya", handleUpdatedAt: 10, funded: true,
  gifts: [{ id: "1", role: "creator", forName: "Friend", linkSecret: rotated }],
  activity: [entry("brave", 1)],
};

describe("encrypted cross-device sync", () => {
  it("derives stable independent access and encryption keys scoped to deployment", () => {
    expect(syncKeys(wallet, 97, contract)).toEqual(keys);
    expect(syncKeys(wallet, 31337, contract).token).not.toBe(keys.token);
    expect(syncKeys(wallet, 97, "0x" + "66".repeat(20)).token).not.toBe(keys.token);
    expect(keys.token.slice(2)).not.toBe(Buffer.from(keys.encryption).toString("hex"));
    expect(keys.token).not.toBe(wallet);
  });
  it("encrypts with a fresh nonce and authenticates scope and revision", () => {
    const one = encryptSnapshot(keys, 1, brave);
    const two = encryptSnapshot(keys, 1, brave);
    expect(one.iv).not.toBe(two.iv);
    expect(one.data).not.toContain("maya");
    expect(decryptSnapshot(keys, 1, one)).toEqual(brave);
    expect(() => decryptSnapshot(keys, 2, one)).toThrow();
    expect(() => decryptSnapshot(syncKeys(rotated, 97, contract), 1, one)).toThrow();
    const corrupt = { ...one, data: (one.data.slice(0, -2) + (one.data.endsWith("00") ? "ff" : "00")) as Hex };
    expect(() => decryptSnapshot(keys, 1, corrupt)).toThrow();
  });
  it("restores the old browser data without allowing a fresh browser to erase it", () => {
    expect(mergeSnapshots(blank, brave)).toEqual(brave);
    expect(mergeSnapshots(brave, blank)).toEqual(brave);
  });
  it("merges gifts, preserves secrets and handles simultaneous activity", () => {
    const chrome: SyncSnapshot = { ...blank, handle: "maya", handleUpdatedAt: 10,
      gifts: [{ id: "1", role: "creator", forName: "Friend" }, { id: "2", role: "giver", forName: "Other" }],
      activity: [entry("chrome", 2)] };
    const merged = mergeSnapshots(chrome, brave);
    expect(merged.gifts.map(g => g.id)).toEqual(["2", "1"]);
    expect(merged.gifts[1].linkSecret).toBe(rotated);
    expect(merged.activity.map(a => a.id)).toEqual(["chrome", "brave"]);
    expect(mergeSnapshots(merged, brave)).toEqual(merged);
  });
  it("preserves old keys after a rotation and keeps the latest active key", () => {
    const next: SyncSnapshot = { ...brave, handleKey: rotated, pastHandleKeys: [handleKey], handleUpdatedAt: 20 };
    expect(mergeSnapshots(brave, next)).toEqual(next);
    expect(mergeSnapshots(next, brave)).toEqual(next);
  });
  it("deduplicates activity by transaction and preserves the newest 50 entries", () => {
    const all = Array.from({ length: 52 }, (_, i) => entry(String(i), i));
    expect(mergeActivity(all, []).map(a => a.at)).toEqual(Array.from({ length: 50 }, (_, i) => 51 - i));
    const tx = "0x" + "a".repeat(64);
    expect(mergeActivity([{ ...entry("a", 1), hash: tx }], [{ ...entry("b", 2), hash: tx }])).toHaveLength(1);
  });
});