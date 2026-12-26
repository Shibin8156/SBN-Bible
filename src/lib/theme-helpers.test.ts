import test from "node:test";
import assert from "node:assert/strict";
import {
  getThemeColorHex,
  getToggledThemePreference,
  parseThemePreference,
  resolveEffectiveTheme,
} from "./theme-helpers";

test("parseThemePreference defaults unknown/missing values to system", () => {
  assert.equal(parseThemePreference(null), "system");
  assert.equal(parseThemePreference(undefined), "system");
  assert.equal(parseThemePreference(""), "system");
  assert.equal(parseThemePreference("sepia"), "system");
  assert.equal(parseThemePreference("light"), "light");
  assert.equal(parseThemePreference("dark"), "dark");
  assert.equal(parseThemePreference("system"), "system");
});

test("resolveEffectiveTheme follows device color scheme when preference is system", () => {
  assert.equal(resolveEffectiveTheme("system", true), "dark");
  assert.equal(resolveEffectiveTheme("system", false), "light");
  assert.equal(resolveEffectiveTheme("light", true), "light");
  assert.equal(resolveEffectiveTheme("dark", false), "dark");
});

test("getToggledThemePreference flips theme and returns to system when matching OS", () => {
  // OS is dark, currently dark -> switch to explicit light override
  assert.equal(getToggledThemePreference("dark", true), "light");
  // OS is dark, currently light override -> switch back to dark -> resumes system
  assert.equal(getToggledThemePreference("light", true), "system");
  // OS is light, currently light -> switch to explicit dark override
  assert.equal(getToggledThemePreference("light", false), "dark");
  // OS is light, currently dark override -> switch back to light -> resumes system
  assert.equal(getToggledThemePreference("dark", false), "system");
});

test("getThemeColorHex uses pure black/white on Bible tab and pillar tints elsewhere", () => {
  assert.equal(getThemeColorHex("dark", "bible"), "#000000");
  assert.equal(getThemeColorHex("light", "bible"), "#ffffff");
  assert.equal(getThemeColorHex("dark", "songs"), "#09111e");
  assert.equal(getThemeColorHex("light", "songs"), "#f2f6fc");
  assert.equal(getThemeColorHex("dark", "home"), "#12100e");
  assert.equal(getThemeColorHex("light", "home"), "#f3efe8");
});
