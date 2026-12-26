import test from "node:test";
import assert from "node:assert/strict";
import {
  buildBundleVersion,
  computeCombinedProgress,
  formatBytes,
  getOfflineStatusSummary,
  isCoreOfflineTranslation,
  isGzipBytes,
  isLikelyJsonBytes,
  shouldRefreshBundle,
} from "./offline-helpers.ts";

test("isGzipBytes and isLikelyJsonBytes accurately distinguish payload formats", () => {
  assert.equal(isGzipBytes(new Uint8Array([0x1f, 0x8b, 0x08, 0x00])), true);
  assert.equal(isGzipBytes(new Uint8Array([0x7b, 0x22])), false);
  assert.equal(isGzipBytes(new Uint8Array([0x1f])), false);

  assert.equal(isLikelyJsonBytes(new Uint8Array([0x7b, 0x22, 0x61])), true);
  assert.equal(isLikelyJsonBytes(new Uint8Array([0x20, 0x0a, 0x5b, 0x22])), true);
  assert.equal(isLikelyJsonBytes(new Uint8Array([0xef, 0xbb, 0xbf, 0x7b])), true);
  assert.equal(isLikelyJsonBytes(new Uint8Array([0x1f, 0x8b, 0x08])), false);
});

test("formatBytes and computeCombinedProgress handle edge cases cleanly", () => {
  assert.equal(formatBytes(0), "0 KB");
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(45 * 1024), "45 KB");
  assert.equal(formatBytes(3.3 * 1024 * 1024), "3.3 MB");

  assert.equal(computeCombinedProgress(0, 0, 0, 0), 0);
  assert.equal(computeCombinedProgress(100, 200, 0, 200), 25);
  assert.equal(computeCombinedProgress(200, 200, 200, 200), 100);
  assert.equal(computeCombinedProgress(999, 200, 999, 200), 100);
});

test("shouldRefreshBundle and buildBundleVersion respect force and version mismatches", () => {
  const v1 = buildBundleVersion(3400123, 1700000000.9);
  assert.equal(v1, "3400123-1700000000");

  assert.equal(shouldRefreshBundle(false, v1, v1, false), true);
  assert.equal(shouldRefreshBundle(true, v1, v1, false), false);
  assert.equal(shouldRefreshBundle(true, v1, "9999-1700000001", false), true);
  assert.equal(shouldRefreshBundle(true, v1, v1, true), true);
  assert.equal(shouldRefreshBundle(true, undefined, v1, false), false);
});

test("isCoreOfflineTranslation identifies bundled parallel translations", () => {
  assert.equal(isCoreOfflineTranslation("en-web"), true);
  assert.equal(isCoreOfflineTranslation("ml-irvmal"), true);
  assert.equal(isCoreOfflineTranslation("en-kjv"), false);
  assert.equal(isCoreOfflineTranslation("ml-mcb"), false);
});

test("getOfflineStatusSummary produces clear EN/ML messages", () => {
  assert.equal(
    getOfflineStatusSummary({ bibleReady: true, songsReady: true, downloading: false, progress: 100 }, "en"),
    "Offline Mode — Full Bible & Songs ready"
  );
  assert.equal(
    getOfflineStatusSummary({ bibleReady: true, songsReady: false, downloading: false, progress: 50 }, "en"),
    "Offline Mode — Full Bible ready"
  );
  assert.equal(
    getOfflineStatusSummary({ bibleReady: false, songsReady: false, downloading: true, progress: 42 }, "en"),
    "Syncing Bible & Songs for offline (42%)"
  );
  assert.equal(
    getOfflineStatusSummary({ bibleReady: false, songsReady: false, downloading: false, progress: 0 }, "ml"),
    "ഓഫ്‌ലൈൻ മോഡ് — കാഷ് ചെയ്ത തിരുവചനം ലഭ്യമാണ്"
  );
});
