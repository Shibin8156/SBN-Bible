export interface MapsGroundingLink {
  title: string;
  uri: string;
  placeId?: string;
  reviewSnippets?: string[];
}

export interface MapsGroundingResult {
  summary: string;
  mapsLinks: MapsGroundingLink[];
  fallback?: boolean;
}

const DEFAULT_TOOL_COOLDOWN_MS = 10 * 60 * 1000;

/**
 * Returns true when an error message indicates that the Gemini API rejected
 * a call due to rate-limiting, quota exhaustion, or a 429 status.
 */
export function isQuotaOrRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /RESOURCE_EXHAUSTED|"code":\s*429|\bstatus[^0-9]*429\b|\b429\b|rate[- ]limit|rate exceeded|limit exceeded|quota/i.test(
    msg
  );
}

/**
 * Returns true only for Google Maps JS Platform quota errors,
 * deliberately ignoring unrelated browser storage QuotaExceededError messages.
 */
export function isGoogleMapsJsQuotaErrorMessage(message: string): boolean {
  return message.includes("OverQuotaMapError");
}

/**
 * Builds a direct Google Maps search link from a place name and optional coordinates
 * so Atlas fallback responses still provide a working Google Maps link.
 */
export function buildFallbackMapsLink(params: {
  placeName?: string;
  query?: string;
  lat?: number;
  lng?: number;
}): MapsGroundingLink | null {
  const label = (params.placeName || params.query || "").trim();
  const hasCoords =
    typeof params.lat === "number" &&
    Number.isFinite(params.lat) &&
    typeof params.lng === "number" &&
    Number.isFinite(params.lng);

  if (!label && !hasCoords) return null;

  const queryValue = hasCoords
    ? `${params.lat!.toFixed(5)},${params.lng!.toFixed(5)}`
    : label;

  return {
    title: label || `Location (${params.lat!.toFixed(3)}, ${params.lng!.toFixed(3)})`,
    uri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryValue)}`,
  };
}

/**
 * Lightweight cooldown tracker for optional Gemini grounding tools whose
 * free-tier quota may be unavailable or temporarily exhausted.
 */
export function createToolCooldown(defaultMs = DEFAULT_TOOL_COOLDOWN_MS) {
  let cooldownUntil = 0;

  return {
    isCoolingDown(now = Date.now()): boolean {
      if (cooldownUntil <= 0) return false;
      if (now >= cooldownUntil) {
        cooldownUntil = 0;
        return false;
      }
      return true;
    },
    mark(durationMs = defaultMs, now = Date.now()): void {
      cooldownUntil = Math.max(cooldownUntil, now + Math.max(1000, durationMs));
    },
    reset(): void {
      cooldownUntil = 0;
    },
  };
}
