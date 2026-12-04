export interface CachedEnvelope<T> {
  value: T;
  expiresAt: number;
  updatedAt: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface PersistentAiCacheOptions {
  maxEntries?: number;
  ttlMs?: number;
  storage?: StorageLike | null;
}

function resolveDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
  return null;
}

export function createPersistentAiCache<T>(
  namespace: string,
  options: PersistentAiCacheOptions = {}
) {
  const maxEntries = options.maxEntries ?? 48;
  const ttlMs = options.ttlMs ?? 1000 * 60 * 60 * 24;
  const storageKey = `sbn_ai_cache_v1:${namespace}`;
  const mem = new Map<string, CachedEnvelope<T>>();
  let hydrated = false;

  function getStorage(): StorageLike | null {
    return options.storage !== undefined ? options.storage : resolveDefaultStorage();
  }

  function hydrateOnce() {
    if (hydrated) return;
    hydrated = true;
    const store = getStorage();
    if (!store) return;
    try {
      const raw = store.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, CachedEnvelope<T>>;
      if (!parsed || typeof parsed !== "object") return;
      const now = Date.now();
      for (const [k, env] of Object.entries(parsed)) {
        if (env && typeof env.expiresAt === "number" && env.expiresAt > now) {
          mem.set(k, env);
        }
      }
    } catch {
      // Ignore corrupt cache entries
    }
  }

  function persist() {
    const store = getStorage();
    if (!store) return;
    try {
      const serialized: Record<string, CachedEnvelope<T>> = {};
      for (const [k, env] of mem.entries()) {
        serialized[k] = env;
      }
      store.setItem(storageKey, JSON.stringify(serialized));
    } catch {
      // If quota exceeded, evict oldest half and retry once
      try {
        const keys = Array.from(mem.keys());
        const dropCount = Math.ceil(keys.length / 2);
        for (let i = 0; i < dropCount; i++) {
          mem.delete(keys[i]);
        }
        const serialized: Record<string, CachedEnvelope<T>> = {};
        for (const [k, env] of mem.entries()) {
          serialized[k] = env;
        }
        store.setItem(storageKey, JSON.stringify(serialized));
      } catch {
        // Ignore storage write failures
      }
    }
  }

  function get(key: string): T | null {
    hydrateOnce();
    const entry = mem.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      mem.delete(key);
      persist();
      return null;
    }
    // Refresh LRU order
    mem.delete(key);
    mem.set(key, entry);
    return entry.value;
  }

  function set(key: string, value: T): void {
    hydrateOnce();
    const now = Date.now();
    if (mem.has(key)) mem.delete(key);
    mem.set(key, {
      value,
      expiresAt: now + ttlMs,
      updatedAt: now,
    });
    while (mem.size > maxEntries) {
      const oldestKey = mem.keys().next().value;
      if (oldestKey === undefined) break;
      mem.delete(oldestKey);
    }
    persist();
  }

  function clear(): void {
    mem.clear();
    hydrated = true;
    const store = getStorage();
    try {
      store?.removeItem(storageKey);
    } catch {
      // Ignore
    }
  }

  return { get, set, clear };
}
