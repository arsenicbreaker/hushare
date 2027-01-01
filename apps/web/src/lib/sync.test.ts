import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Hex } from "viem";
import type { Profile } from "./account";
import type { ActivityEntry } from "./activity";
import { syncNow, syncStatus } from "./sync";
import { decryptSnapshot, encryptSnapshot, snapshotOf, syncKeys, type SealedSnapshot } from "./sync-data";

const device = vi.hoisted(() => ({ profile: null as Profile | null, activity: [] as ActivityEntry[] }));
vi.mock("./account", () => ({
  session: () => device.profile ? "in" : "out",
  loadProfile: () => device.profile!,
  walletAccount: () => ({ address: "0x" + "12".repeat(20) }),
  updateProfile: (change: Partial<Profile>) => { device.profile = { ...device.profile!, ...change }; },
}));
vi.mock("./activity", () => ({
  loadActivity: () => device.activity,
  replaceActivity: (_: string, next: ActivityEntry[]) => { device.activity = next; },
}));
vi.mock("./config", () => ({ CHAIN_ID: 97 }));

const walletKey = ("0x" + "11".repeat(32)) as Hex;
const handleKey = ("0x" + "22".repeat(32)) as Hex;
const contract = ("0x" + "33".repeat(20)) as Hex;
const empty = (): Profile => ({ walletKey, handleKey, contract, isEmail: true, handle: null, gifts: [], funded: false, inbox: { next: 1, found: [] } });
const activity = (id: string, at: number): ActivityEntry => ({ id, at, kind: "wrap", label: "Wrapped gift" });
type Stored = { revision: number } & SealedSnapshot;

describe("two-browser encrypted synchronization", () => {
  let db: Map<string, Stored>;
  let beforeWrite: (() => void) | null;
  beforeEach(() => {
    db = new Map();
    beforeWrite = null;
    device.profile = empty();
    device.activity = [];
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => {
      const input = JSON.parse(init.body as string);
      if (input.op === "read") return Response.json(db.get(input.token) ?? { revision: 0 });
      beforeWrite?.();
      const revision = db.get(input.token)?.revision ?? 0;
      if (revision !== input.revision) return Response.json({ conflict: true });
      db.set(input.token, { revision: revision + 1, iv: input.iv, data: input.data });
      return Response.json({ revision: revision + 1 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("uploads existing Brave data, restores it in Chrome and merges a new gift back into Brave", async () => {
    device.profile = { ...empty(), handle: "maya", funded: true, gifts: [{ id: "1", role: "creator", forName: "Friend" }] };
    device.activity = [activity("first", 1)];
    expect(await syncNow()).toBe(true);
    const brave = device.profile;
    const braveActivity = device.activity;
    expect(db.size).toBe(1);
    const stored = [...db.values()][0];
    expect(JSON.stringify(stored)).not.toContain("maya");
    device.profile = empty();
    device.activity = [];
    expect(await syncNow()).toBe(true);
    expect(device.profile.handle).toBe("maya");
    expect(device.profile.gifts).toEqual(brave.gifts);
    expect(device.activity).toEqual(braveActivity);
    device.profile.gifts = [...device.profile.gifts, { id: "2", role: "giver", forName: "Other" }];
    device.activity = [activity("second", 2), ...device.activity];
    expect(await syncNow()).toBe(true);
    device.profile = brave;
    device.activity = braveActivity;
    expect(await syncNow()).toBe(true);
    expect(device.profile.gifts.map(g => g.id)).toEqual(["2", "1"]);
    expect(device.activity.map(a => a.id)).toEqual(["second", "first"]);
    expect(syncStatus()).toBe("synced");
  });

  it("retries a conflicting revision instead of overwriting the other browser's gift", async () => {
    device.profile = { ...empty(), handle: "maya", gifts: [{ id: "1", role: "creator", forName: "Friend" }] };
    const keys = syncKeys(walletKey, 97, contract);
    beforeWrite = () => {
      beforeWrite = null;
      const remote = snapshotOf({ ...empty(), handle: "maya", gifts: [{ id: "2", role: "giver", forName: "Other" }] }, []);
      db.set(keys.token, { revision: 1, ...encryptSnapshot(keys, 1, remote) });
    };
    expect(await syncNow()).toBe(true);
    const stored = db.get(keys.token)!;
    expect(stored.revision).toBe(2);
    expect(decryptSnapshot(keys, stored.revision, stored).gifts.map(g => g.id)).toEqual(["2", "1"]);
  });

  it("keeps local state when offline and never writes over a corrupt backup", async () => {
    device.profile = { ...empty(), handle: "maya", gifts: [{ id: "1", role: "creator", forName: "Friend" }] };
    const before = device.profile;
    const keys = syncKeys(walletKey, 97, contract);
    const corrupt = { revision: 1, iv: ("0x" + "00".repeat(12)) as Hex, data: ("0x" + "ff".repeat(16)) as Hex };
    db.set(keys.token, corrupt);
    expect(await syncNow()).toBe(false);
    expect(db.get(keys.token)).toEqual(corrupt);
    expect(device.profile).toEqual(before);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await syncNow()).toBe(false);
    expect(device.profile).toEqual(before);
    expect(syncStatus()).toBe("error");
  });

  it("never uploads a guest profile", async () => {
    device.profile = { ...empty(), isEmail: false, isGuest: true, handle: "maya" };
    expect(await syncNow()).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    expect(db.size).toBe(0);
  });
});