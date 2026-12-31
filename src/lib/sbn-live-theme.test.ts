import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseSbnLiveTheme,
  resolveInitialSbnLiveTheme,
  toggleSbnLiveTheme,
} from "./sbn-live-theme.ts";

describe("sbn-live-theme helpers", () => {
  it("parses valid theme modes and ignores invalid values", () => {
    assert.equal(parseSbnLiveTheme("light"), "light");
    assert.equal(parseSbnLiveTheme("dark"), "dark");
    assert.equal(parseSbnLiveTheme("system"), null);
    assert.equal(parseSbnLiveTheme(undefined), null);
    assert.equal(parseSbnLiveTheme(null), null);
  });

  it("prefers stored SBN Live theme when present, otherwise falls back to app theme or dark", () => {
    assert.equal(resolveInitialSbnLiveTheme("dark", "light"), "light");
    assert.equal(resolveInitialSbnLiveTheme("light", "dark"), "dark");
    assert.equal(resolveInitialSbnLiveTheme("light", null), "light");
    assert.equal(resolveInitialSbnLiveTheme("dark", null), "dark");
    assert.equal(resolveInitialSbnLiveTheme(undefined, null), "dark");
  });

  it("toggles cleanly between light and dark", () => {
    assert.equal(toggleSbnLiveTheme("dark"), "light");
    assert.equal(toggleSbnLiveTheme("light"), "dark");
  });
});
