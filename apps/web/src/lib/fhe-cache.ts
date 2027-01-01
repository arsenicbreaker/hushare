import { zeroHash, type Address, type Hex } from "viem";

export type Ciphertext = { handle: Hex; contract: Address };
type Pending = {
  key: string;
  item: Ciphertext;
  promise: Promise<bigint>;
  resolve: (value: bigint) => void;
  reject: (error: unknown) => void;
};
const keyOf = (item: Ciphertext) => item.contract.toLowerCase() + ":" + item.handle.toLowerCase();
const resetError = () => new Error("The account changed. Open your balance again.");

/**
 * One account, one page lifetime. Ciphertext handles are immutable; a changed balance has a
 * different handle. Never persist plaintext or cache the chain's mutable balance pointers.
 * Concurrent callers share missing decryptions, and a microtask combines them into small batches.
 */
export class DecryptionCache {
  private values = new Map<string, bigint>();
  private pending = new Map<string, Pending>();
  private queue: Pending[] = [];
  private generation = 0;
  private running = false;

  constructor(
    private readonly fetchBatch: (items: Ciphertext[], isCurrent: () => boolean) => Promise<bigint[]>,
    private readonly batchSize = 8,
    private readonly capacity = 256,
  ) {}

  read(items: Ciphertext[]): Promise<bigint[]> {
    return Promise.all(items.map((item) => this.readOne(item)));
  }

  private readOne(item: Ciphertext): Promise<bigint> {
    if (item.handle === zeroHash) return Promise.resolve(0n);
    const key = keyOf(item);
    const cached = this.values.get(key);
    if (cached !== undefined) {
      this.values.delete(key);
      this.values.set(key, cached);
      return Promise.resolve(cached);
    }
    const existing = this.pending.get(key);
    if (existing) return existing.promise;
    let resolve!: Pending["resolve"];
    let reject!: Pending["reject"];
    const promise = new Promise<bigint>((yes, no) => { resolve = yes; reject = no; });
    const entry = { key, item, promise, resolve, reject };
    this.pending.set(key, entry);
    this.queue.push(entry);
    if (!this.running) {
      this.running = true;
      const generation = this.generation;
      queueMicrotask(() => { void this.flush(generation); });
    }
    return promise;
  }

  private async flush(generation: number) {
    const isCurrent = () => generation === this.generation;
    while (isCurrent() && this.queue.length) {
      const batch = this.queue.splice(0, this.batchSize);
      try {
        const amounts = await this.fetchBatch(batch.map((entry) => entry.item), isCurrent);
        if (!isCurrent()) return;
        if (amounts.length !== batch.length) throw new Error("Incomplete decrypt response.");
        for (let i = 0; i < batch.length; i++) {
          const entry = batch[i];
          this.pending.delete(entry.key);
          this.values.set(entry.key, amounts[i]);
          entry.resolve(amounts[i]);
        }
        while (this.values.size > this.capacity) this.values.delete(this.values.keys().next().value!);
      } catch (error) {
        if (!isCurrent()) return;
        for (const entry of batch) {
          this.pending.delete(entry.key);
          entry.reject(error);
        }
      }
    }
    if (isCurrent()) this.running = false;
  }

  reset() {
    this.generation++;
    for (const entry of this.pending.values()) entry.reject(resetError());
    this.pending.clear();
    this.values.clear();
    this.queue = [];
    this.running = false;
  }
}