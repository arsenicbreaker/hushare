/** Concurrent callers share one read; completed mutable data is never cached. */
export class SingleFlight<K, V> {
  private readonly pending = new Map<K, Promise<V>>();
  run(key: K, read: () => Promise<V>): Promise<V> {
    const active = this.pending.get(key);
    if (active) return active;
    const request = Promise.resolve().then(read);
    this.pending.set(key, request);
    const clear = () => { if (this.pending.get(key) === request) this.pending.delete(key); };
    void request.then(clear, clear);
    return request;
  }
}

/** Read several pages concurrently, but never advance a cursor past a lagging/missing page. */
export async function readContiguousPages<T>(
  start: number,
  end: number,
  size: number,
  concurrency: number,
  read: (first: number, count: number) => Promise<readonly T[]>,
): Promise<{ items: T[]; next: number; incomplete: boolean; error?: unknown }> {
  const offsets = Array.from({ length: Math.min(concurrency, Math.ceil((end - start + 1) / size)) }, (_, i) => start + i * size);
  const counts = offsets.map(first => Math.min(size, end - first + 1));
  const pages = await Promise.allSettled(offsets.map((first, i) => read(first, counts[i])));
  const items: T[] = [];
  let next = start;
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (page.status === "rejected") return { items, next, incomplete: true, error: page.reason };
    const available = page.value.slice(0, counts[i]);
    items.push(...available);
    next += available.length;
    if (available.length < counts[i]) return { items, next, incomplete: true };
  }
  return { items, next, incomplete: false };
}