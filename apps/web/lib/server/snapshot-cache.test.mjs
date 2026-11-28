import assert from "node:assert/strict";
import test from "node:test";
import { createSnapshotCache } from "./snapshot-cache.ts";

function deferred() {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

test("invalidate during an inflight load does not cache the stale snapshot", async () => {
  const gate = deferred();
  const values = ["stale", "fresh"];
  let calls = 0;
  const cache = createSnapshotCache(3000, async () => {
    const value = values[calls++];
    if (value === "stale") await gate.promise;
    return value;
  });

  const first = cache.get();
  cache.invalidate(); // a payment was submitted while the load was running
  gate.resolve();
  assert.equal(await first, "stale");

  assert.equal(await cache.get(), "fresh");
  assert.equal(calls, 2);
});

test("callers after invalidate do not share the pre-invalidate inflight load", async () => {
  const gate = deferred();
  let calls = 0;
  const cache = createSnapshotCache(3000, async () => {
    const n = ++calls;
    if (n === 1) await gate.promise;
    return `v${n}`;
  });
  const first = cache.get();
  cache.invalidate();
  const second = cache.get();
  gate.resolve();
  assert.equal(await first, "v1");
  assert.equal(await second, "v2");
});

test("serves cache within ttl, single-flights concurrent loads, expires after ttl", async () => {
  let clock = 0;
  let calls = 0;
  const cache = createSnapshotCache(
    3000,
    async () => ++calls,
    () => clock,
  );
  const [a, b] = await Promise.all([cache.get(), cache.get()]);
  assert.equal(a, 1);
  assert.equal(b, 1);
  clock = 2999;
  assert.equal(await cache.get(), 1);
  clock = 3000;
  assert.equal(await cache.get(), 2);
});

test("a failed load is not cached", async () => {
  let calls = 0;
  const cache = createSnapshotCache(3000, async () => {
    calls += 1;
    if (calls === 1) throw new Error("rpc down");
    return "ok";
  });
  await assert.rejects(cache.get(), /rpc down/);
  assert.equal(await cache.get(), "ok");
});
