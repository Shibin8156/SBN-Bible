import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildFallbackMapsLink,
  createToolCooldown,
  isGoogleMapsJsQuotaErrorMessage,
  isQuotaOrRateLimitError,
} from "./maps-grounding";

describe("maps-grounding helpers", () => {
  it("detects Gemini 429 / quota / rate-limit errors", () => {
    assert.equal(isQuotaOrRateLimitError(new Error("429 RESOURCE_EXHAUSTED: You exceeded your current quota")), true);
    assert.equal(isQuotaOrRateLimitError(new Error("Rate exceeded, try again")), true);
    assert.equal(isQuotaOrRateLimitError(new Error("API_KEY_INVALID")), false);
    assert.equal(isQuotaOrRateLimitError(new Error("Network timeout")), false);
  });

  it("matches only Google Maps OverQuotaMapError, not storage QuotaExceededError", () => {
    assert.equal(isGoogleMapsJsQuotaErrorMessage("Google Maps JavaScript API error: OverQuotaMapError"), true);
    assert.equal(isGoogleMapsJsQuotaErrorMessage("QuotaExceededError: localStorage is full"), false);
  });

  it("builds valid Google Maps search links with coordinates or place name", () => {
    const withCoords = buildFallbackMapsLink({
      placeName: "Jerusalem (Old City)",
      lat: 31.7767,
      lng: 35.2345,
    });
    assert.ok(withCoords);
    assert.equal(withCoords.title, "Jerusalem (Old City)");
    assert.equal(
      withCoords.uri,
      "https://www.google.com/maps/search/?api=1&query=31.77670%2C35.23450"
    );

    const byName = buildFallbackMapsLink({ query: "Capernaum Galilee" });
    assert.ok(byName);
    assert.equal(
      byName.uri,
      "https://www.google.com/maps/search/?api=1&query=Capernaum%20Galilee"
    );

    assert.equal(buildFallbackMapsLink({}), null);
  });

  it("tracks cooldown window accurately", () => {
    const cooldown = createToolCooldown(60_000);
    assert.equal(cooldown.isCoolingDown(1000), false);
    cooldown.mark(60_000, 1000);
    assert.equal(cooldown.isCoolingDown(30_000), true);
    assert.equal(cooldown.isCoolingDown(61_000), false);
    cooldown.mark(60_000, 100_000);
    assert.equal(cooldown.isCoolingDown(110_000), true);
    cooldown.reset();
    assert.equal(cooldown.isCoolingDown(110_000), false);
  });
});
