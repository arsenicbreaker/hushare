import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Hex } from "viem";
import type { Profile } from "./account";

const mocks = vi.hoisted(() => ({
  syncNow: vi.fn(async () => false),
  loadActivity: vi.fn(() => [] as object[]),
  assign: vi.fn(),
}));
vi.mock("./config", () => ({ maybeDeployment: { gift: "0x" + "44".repeat(20) } }));
vi.mock("./fhe", () => ({ resetSession: vi.fn() }));
vi.mock("./activity", () => ({ clearActivity: vi.fn(), loadActivity: mocks.loadActivity }));
vi.mock("./sync", () => ({ syncNow: mocks.syncNow }));

const key = (digit: string) => ("0x" + digit.repeat(64)) as Hex;
const contract = ("0x" + "44".repeat(20)) as Hex;
const old: Profile = {
  walletKey: key("1"), handleKey: key("2"), handle: "old_handle", isEmail: true,
  funded: true, contract, gifts: [{ id: "1", role: "creator", forName: "Friend" }], inbox: { next: 1, found: [] },
};
const next = { walletKey: key("3"), handleKey: key("4") };
const storage = (entries: Record<string, string> = {}) => {
  const data = new Map(Object.entries(entries));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  };
};

describe("login with an unavailable encrypted backup", () => {
  beforeEach(() => {
    vi.resetModules();
    mocks.syncNow.mockReset();
    mocks.syncNow.mockResolvedValue(false);
    mocks.loadActivity.mockReturnValue([]);
    mocks.assign.mockClear();
    vi.stubGlobal("localStorage", storage({ "hushare.profile.97": JSON.stringify(old) }));
    vi.stubGlobal("sessionStorage", storage());
    vi.stubGlobal("window", { location: { assign: mocks.assign } });
    vi.stubEnv("NEXT_PUBLIC_CHAIN_ID", "97");
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("keeps previous account data intact when switching accounts cannot sync", async () => {
    const { openEmailAccount, loadProfile } = await import("./account");
    expect(await openEmailAccount(next)).toBe(false);
    expect(loadProfile()).toEqual(old);
    expect(mocks.assign).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem("hushare.profile.97")!)).toEqual(old);
  }, 20_000);
  it("lets users reopen the same account while sync is offline", async () => {
    const { openEmailAccount, loadProfile } = await import("./account");
    expect(await openEmailAccount({ walletKey: old.walletKey, handleKey: old.handleKey })).toBe(true);
    expect(loadProfile()).toEqual(old);
    expect(mocks.assign).toHaveBeenCalledWith("/app");
  });
  it("lets a blocked switch retry after the database comes back", async () => {
    const { openEmailAccount, loadProfile } = await import("./account");
    expect(await openEmailAccount(next)).toBe(false);
    mocks.syncNow.mockResolvedValue(true);
    expect(await openEmailAccount(next)).toBe(true);
    expect(loadProfile().walletKey).toBe(next.walletKey);
    expect(mocks.assign).toHaveBeenCalledWith("/app");
  });
  it("does not block switching away from a completely empty account", async () => {
    localStorage.setItem("hushare.profile.97", JSON.stringify({ ...old, handle: null, gifts: [], funded: false }));
    const { openEmailAccount, loadProfile } = await import("./account");
    expect(await openEmailAccount(next)).toBe(true);
    expect(loadProfile().walletKey).toBe(next.walletKey);
  });
});