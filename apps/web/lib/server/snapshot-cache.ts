/**
 * Single-flight TTL cache with generation-guarded invalidation.
 *
 * A load that started BEFORE `invalidate()` never populates the cache nor is it
 * shared with callers that arrive AFTER the invalidation (it may be stale).
 */
export interface SnapshotCache<T> {
  get(): Promise<T>;
  invalidate(): void;
}

export function createSnapshotCache<T>(
  ttlMs: number,
  load: () => Promise<T>,
  now: () => number = Date.now,
): SnapshotCache<T> {
  let entry: { value: T; expiresAt: number } | null = null;
  let inflight: Promise<T> | null = null;
  let inflightGen = -1;
  let generation = 0;

  return {
    get() {
      if (entry && now() < entry.expiresAt) return Promise.resolve(entry.value);
      if (inflight) return inflight;

      const startedAt = generation;
      const promise: Promise<T> = (async () => {
        try {
          const value = await load();
          if (startedAt === generation) {
            entry = { value, expiresAt: now() + ttlMs };
          }
          return value;
        } finally {
          if (inflightGen === startedAt) inflight = null;
        }
      })();
      inflight = promise;
      inflightGen = startedAt;
      return promise;
    },
    invalidate() {
      generation += 1;
      entry = null;
      inflight = null;
    },
  };
}
