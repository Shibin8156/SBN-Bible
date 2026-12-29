import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canTriggerAutoChunkReload,
  CHUNK_RELOAD_COOLDOWN_MS,
  isDynamicImportError,
  retryDynamicImport,
} from "./lazy-import.ts";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe("lazy-import recovery helpers", () => {
  it("detects dynamic module & Vite optimize dep errors cleanly", () => {
    assert.equal(
      isDynamicImportError(
        new TypeError(
          "Failed to fetch dynamically imported module: https://example.com/src/components/BibleReaderView.tsx"
        )
      ),
      true
    );
    assert.equal(
      isDynamicImportError(new Error("Importing a module script failed.")),
      true
    );
    assert.equal(isDynamicImportError(new Error("Outdated Optimize Dep")), true);
    assert.equal(isDynamicImportError(new Error("Syntax error in JSON")), false);
  });

  it("retries transient dynamic import failures before succeeding", async () => {
    let calls = 0;
    const result = await retryDynamicImport(
      async () => {
        calls += 1;
        if (calls < 3) {
          throw new TypeError("Failed to fetch dynamically imported module: .../BibleReaderView.tsx");
        }
        return { ok: true };
      },
      {
        retryDelaysMs: [1, 1],
        waitFn: async () => {},
        onPermanentDynamicError: () => false,
      }
    );
    assert.equal(calls, 3);
    assert.deepEqual(result, { ok: true });
  });

  it("does not retry non-import runtime errors", async () => {
    let calls = 0;
    await assert.rejects(
      () =>
        retryDynamicImport(
          async () => {
            calls += 1;
            throw new Error("ReferenceError inside module");
          },
          {
            retryDelaysMs: [1, 1],
            waitFn: async () => {},
            onPermanentDynamicError: () => false,
          }
        ),
      /ReferenceError inside module/
    );
    assert.equal(calls, 1);
  });

  it("triggers permanent stale-chunk reload callback at most once per cooldown window", async () => {
    const storage = createMemoryStorage();
    assert.equal(canTriggerAutoChunkReload(10_000, storage), true);
    assert.equal(canTriggerAutoChunkReload(15_000, storage), false);
    assert.equal(canTriggerAutoChunkReload(10_000 + CHUNK_RELOAD_COOLDOWN_MS, storage), true);

    let triggered = false;
    await assert.rejects(() =>
      retryDynamicImport(
        async () => {
          throw new TypeError("Failed to fetch dynamically imported module: .../BibleReaderView.tsx");
        },
        {
          retryDelaysMs: [1],
          waitFn: async () => {},
          onPermanentDynamicError: () => {
            triggered = true;
            return false;
          },
        }
      )
    );
    assert.equal(triggered, true);
  });
});
