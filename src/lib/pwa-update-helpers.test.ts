import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canTriggerAutoUpdateReload,
  extractProdEntryScriptFromHtml,
  hasBuildRevisionChanged,
  isAppShellCacheName,
  isServerBuildNewer,
  shouldAllowAutoReload,
} from "./pwa-update-helpers.ts";

describe("pwa-update-helpers", () => {
  it("identifies app-shell precache names while preserving offline Bible & songs caches", () => {
    assert.equal(isAppShellCacheName("workbox-precache-v2-https://example.app/"), true);
    assert.equal(isAppShellCacheName("sbn-precache-v1"), true);
    assert.equal(isAppShellCacheName("sbn-dev-shell-fallback-v1"), true);
    assert.equal(isAppShellCacheName("sbn-offline-bundles-v1"), false);
    assert.equal(isAppShellCacheName("sbn-scripture-chapters-v1"), false);
    assert.equal(isAppShellCacheName("sbn-songs-api-v1"), false);
    assert.equal(isAppShellCacheName("sbn-media-assets-v1"), false);
  });

  it("extracts hashed entry script src from production index.html", () => {
    const html = '<script type="module" crossorigin src="/assets/index-CexP0wp5.js"></script>';
    assert.equal(extractProdEntryScriptFromHtml(html), "/assets/index-CexP0wp5.js");
    assert.equal(extractProdEntryScriptFromHtml('<script src="/src/main.tsx"></script>'), null);
  });

  it("detects newer production server build only when running mismatched hashed production bundles", () => {
    assert.equal(
      isServerBuildNewer({
        mode: "production",
        clientEntryScript: "/assets/index-OLD111.js",
        serverEntryScript: "/assets/index-NEW222.js",
      }),
      true
    );
    assert.equal(
      isServerBuildNewer({
        mode: "production",
        clientEntryScript: "/assets/index-SAME.js",
        serverEntryScript: "/assets/index-SAME.js",
      }),
      false
    );
    assert.equal(
      isServerBuildNewer({
        mode: "development",
        clientEntryScript: "/assets/index-OLD111.js",
        serverEntryScript: "/assets/index-NEW222.js",
      }),
      false
    );
    assert.equal(
      isServerBuildNewer({
        mode: "production",
        clientEntryScript: "/src/main.tsx",
        serverEntryScript: "/assets/index-NEW222.js",
      }),
      false
    );
  });

  it("detects buildRevision changes in both development and production", () => {
    assert.equal(hasBuildRevisionChanged("dev-100-50-1000", "dev-100-50-2000"), true);
    assert.equal(hasBuildRevisionChanged("dev-100-50-1000", "dev-100-50-1000"), false);
    assert.equal(hasBuildRevisionChanged(null, "dev-100-50-2000"), false);
    assert.equal(hasBuildRevisionChanged("dev-100-50-1000", null), false);
  });

  it("throttles auto-reload to prevent refresh loops", () => {
    assert.equal(canTriggerAutoUpdateReload(null, 100_000), true);
    assert.equal(canTriggerAutoUpdateReload(90_000, 100_000, 30_000), false);
    assert.equal(canTriggerAutoUpdateReload(50_000, 100_000, 30_000), true);
  });

  it("blocks automatic background reloads in dev mode and embedded preview iframes", () => {
    assert.equal(shouldAllowAutoReload({ isDev: true, isEmbeddedIframe: false, manual: false }), false);
    assert.equal(shouldAllowAutoReload({ isDev: false, isEmbeddedIframe: true, manual: false }), false);
    assert.equal(shouldAllowAutoReload({ isDev: false, isEmbeddedIframe: false, manual: false }), true);
    assert.equal(shouldAllowAutoReload({ isDev: true, isEmbeddedIframe: true, manual: true }), true);
  });
});
