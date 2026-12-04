import test from "node:test";
import assert from "node:assert/strict";
import { createPersistentAiCache, type StorageLike } from "./ai-study-cache";

function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
    removeItem: (k) => {
      data.delete(k);
    },
  };
}

test("createPersistentAiCache stores, retrieves, and persists across instances", () => {
  const storage = createMemoryStorage();
  const cacheA = createPersistentAiCache<{ title: string }>("study", { storage, maxEntries: 3 });
  cacheA.set("jhn.4.14", { title: "Living Water" });

  const cacheB = createPersistentAiCache<{ title: string }>("study", { storage, maxEntries: 3 });
  assert.deepEqual(cacheB.get("jhn.4.14"), { title: "Living Water" });
});

test("createPersistentAiCache evicts oldest entry beyond maxEntries", () => {
  const storage = createMemoryStorage();
  const cache = createPersistentAiCache<number>("nums", { storage, maxEntries: 2 });
  cache.set("a", 1);
  cache.set("b", 2);
  // Touch "a" so "b" becomes least recently used
  assert.equal(cache.get("a"), 1);
  cache.set("c", 3);

  assert.equal(cache.get("b"), null);
  assert.equal(cache.get("a"), 1);
  assert.equal(cache.get("c"), 3);
});

test("createPersistentAiCache expires stale entries past TTL", () => {
  const storage = createMemoryStorage();
  const cache = createPersistentAiCache<string>("ttl", { storage, ttlMs: -10 });
  cache.set("expired", "value");
  assert.equal(cache.get("expired"), null);
});
