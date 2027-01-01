import { describe, expect, it, vi } from "vitest";
import { readContiguousPages, SingleFlight } from "./read-queue";

describe("single-flight reads", () => {
  it("shares pending data, but always reads fresh data after completion", async () => {
    const queue = new SingleFlight<string, number>();
    const read = vi.fn(async () => 1);
    const first = queue.run("gift:1", read);
    expect(queue.run("gift:1", read)).toBe(first);
    expect(await first).toBe(1);
    expect(read).toHaveBeenCalledTimes(1);
    read.mockResolvedValueOnce(2);
    expect(await queue.run("gift:1", read)).toBe(2);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("allows a failed read to be retried", async () => {
    const queue = new SingleFlight<string, number>();
    const read = vi.fn(async () => 1);
    read.mockRejectedValueOnce(new Error("RPC unavailable"));
    await expect(queue.run("gift:1", read)).rejects.toThrow("RPC unavailable");
    expect(await queue.run("gift:1", read)).toBe(1);
  });
});

describe("bounded parallel inbox scans", () => {
  it("starts the three pages together and preserves order despite response timing", async () => {
    const resolvers = new Map<number, (values: number[]) => void>();
    const read = vi.fn((start: number, _count: number) => new Promise<number[]>((resolve) => resolvers.set(start, resolve)));
    const pending = readContiguousPages(1, 5, 2, 3, read);
    expect(read.mock.calls).toEqual([[1, 2], [3, 2], [5, 1]]);
    resolvers.get(5)!([5]);
    resolvers.get(3)!([3, 4]);
    resolvers.get(1)!([1, 2]);
    expect(await pending).toEqual({ items: [1, 2, 3, 4, 5], next: 6, incomplete: false });
  });

  it("does not skip an item when a lagging RPC returns a short page", async () => {
    const read = vi.fn(async (start: number) => start === 1 ? [1, 2] : start === 3 ? [3] : [5, 6]);
    expect(await readContiguousPages(1, 6, 2, 3, read)).toEqual({ items: [1, 2, 3], next: 4, incomplete: true });
  });

  it("does not skip a failed page even if later pages answer", async () => {
    const error = new Error("RPC unavailable");
    const read = vi.fn(async (start: number) => {
      if (start === 3) throw error;
      return [start, start + 1];
    });
    expect(await readContiguousPages(1, 6, 2, 3, read)).toEqual({ items: [1, 2], next: 3, incomplete: true, error });
  });
});
