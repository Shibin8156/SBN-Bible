import test from "node:test";
import assert from "node:assert/strict";
import {
  applyCustomBackgroundColor,
  applyCustomFontColor,
  DEFAULT_READER_APPEARANCE,
  getContrastRatio,
  isLowContrastPair,
  normalizeHexColor,
  parseReaderAppearance,
  resolveReaderColors,
} from "./reader-appearance";

test("parseReaderAppearance handles invalid, missing, and valid JSON cleanly", () => {
  assert.deepEqual(parseReaderAppearance(null), DEFAULT_READER_APPEARANCE);
  assert.deepEqual(parseReaderAppearance("not-json"), DEFAULT_READER_APPEARANCE);
  assert.deepEqual(
    parseReaderAppearance(
      JSON.stringify({ presetId: "cream", customBgColor: "#ABC", customTextColor: "#123456" })
    ),
    {
      presetId: "cream",
      customBgColor: "#aabbcc",
      customTextColor: "#123456",
    }
  );
  assert.equal(normalizeHexColor("#FFF"), "#ffffff");
});

test("resolveReaderColors follows deviceTheme in auto mode and applies presets accurately", () => {
  assert.equal(resolveReaderColors(DEFAULT_READER_APPEARANCE, "dark").backgroundColor, "#000000");
  assert.equal(resolveReaderColors(DEFAULT_READER_APPEARANCE, "dark").textColor, "#ffffff");
  assert.equal(resolveReaderColors(DEFAULT_READER_APPEARANCE, "light").backgroundColor, "#ffffff");
  assert.equal(resolveReaderColors(DEFAULT_READER_APPEARANCE, "light").textColor, "#000000");

  const cream = resolveReaderColors({ ...DEFAULT_READER_APPEARANCE, presetId: "cream" }, "dark");
  assert.equal(cream.backgroundColor, "#f8f1e3");
  assert.equal(cream.textColor, "#241c14");
  assert.equal(cream.isDarkSurface, false);

  const slate = resolveReaderColors({ ...DEFAULT_READER_APPEARANCE, presetId: "slate" }, "light");
  assert.equal(slate.backgroundColor, "#181c22");
  assert.equal(slate.textColor, "#eef2f7");
  assert.equal(slate.isDarkSurface, true);
});

test("applyCustomBackgroundColor prevents invisible text when switching from light to dark background", () => {
  const next = applyCustomBackgroundColor(DEFAULT_READER_APPEARANCE, "#000000", "light");
  assert.equal(next.presetId, "custom");
  assert.equal(next.customBgColor, "#000000");
  assert.equal(next.customTextColor, "#ffffff");
});

test("applyCustomFontColor keeps current background and updates font color cleanly", () => {
  const next = applyCustomFontColor(DEFAULT_READER_APPEARANCE, "#1e3a5f", "light");
  assert.equal(next.presetId, "custom");
  assert.equal(next.customBgColor, "#ffffff");
  assert.equal(next.customTextColor, "#1e3a5f");
});

test("contrast helpers accurately flag unreadable pairs and pass black/white", () => {
  assert.ok(getContrastRatio("#ffffff", "#000000") > 20);
  assert.equal(isLowContrastPair("#ffffff", "#000000"), false);
  assert.equal(isLowContrastPair("#ffffff", "#eeeeee"), true);
});
