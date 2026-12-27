export interface AppVersionPayload {
  mode: "development" | "production" | string;
  entryScript: string | null;
  swRevision?: string | null;
  buildRevision?: string | null;
}

export function isAppShellCacheName(cacheName: string): boolean {
  const normalized = cacheName.toLowerCase();
  return (
    normalized.startsWith("workbox-precache") ||
    normalized.includes("precache") ||
    normalized.startsWith("sbn-dev-shell")
  );
}

export function extractProdEntryScriptFromHtml(html: string): string | null {
  const match = html.match(/src=["'](\/assets\/index-[^"']+\.js)["']/i);
  return match?.[1] ?? null;
}

export function isServerBuildNewer(params: {
  clientEntryScript: string | null;
  serverEntryScript: string | null;
  mode: string;
}): boolean {
  if (params.mode !== "production") return false;
  if (!params.clientEntryScript || !params.serverEntryScript) return false;
  if (!params.clientEntryScript.startsWith("/assets/") || !params.serverEntryScript.startsWith("/assets/")) {
    return false;
  }
  return params.clientEntryScript !== params.serverEntryScript;
}

export function hasBuildRevisionChanged(
  baselineRevision: string | null | undefined,
  latestRevision: string | null | undefined
): boolean {
  if (!baselineRevision || !latestRevision) return false;
  return baselineRevision !== latestRevision;
}

export function canTriggerAutoUpdateReload(
  lastReloadTimestampMs: number | null,
  nowMs: number,
  cooldownMs = 30_000
): boolean {
  if (lastReloadTimestampMs === null || !Number.isFinite(lastReloadTimestampMs)) {
    return true;
  }
  return nowMs - lastReloadTimestampMs >= cooldownMs;
}

export function shouldAllowAutoReload(params: {
  isDev: boolean;
  isEmbeddedIframe: boolean;
  manual: boolean;
}): boolean {
  if (params.manual) return true;
  if (params.isDev) return false;
  if (params.isEmbeddedIframe) return false;
  return true;
}

