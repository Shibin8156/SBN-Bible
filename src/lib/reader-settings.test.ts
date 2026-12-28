import test from "node:test";
import assert from "node:assert/strict";
import {
  BIBLE_READING_PROFILES,
  buildBibleSettingsExportPayload,
  clampBibleFontSize,
  clampBlueLightWarmth,
  DEFAULT_BIBLE_READER_SETTINGS,
  findMatchingReadingProfile,
  formatCopiedScripture,
  loadBibleReaderSettings,
  normalizeBibleReaderSettings,
  parseBibleReaderSettings,
  parseBibleSettingsImportPayload,
  resolveBibleTypographyTokens,
  saveBibleReaderSettings,
} from "./reader-settings";
import { DEFAULT_READER_APPEARANCE } from "./reader-appearance";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

test("clamps bible fontSize and blueLightWarmth safely", () => {
  assert.equal(clampBibleFontSize(8), 14);
  assert.equal(clampBibleFontSize(50), 32);
  assert.equal(clampBibleFontSize(22.4), 22);
  assert.equal(clampBibleFontSize(Number.NaN), DEFAULT_BIBLE_READER_SETTINGS.fontSize);

  assert.equal(clampBlueLightWarmth(-10), 0);
  assert.equal(clampBlueLightWarmth(99), 40);
  assert.equal(clampBlueLightWarmth(17), 15);
});

test("parseBibleReaderSettings and normalizeBibleReaderSettings handle corrupted and partial data", () => {
  assert.deepEqual(parseBibleReaderSettings(null), DEFAULT_BIBLE_READER_SETTINGS);
  assert.deepEqual(parseBibleReaderSettings("{bad json"), DEFAULT_BIBLE_READER_SETTINGS);

  const normalized = normalizeBibleReaderSettings({
    fontSize: 40,
    englishFont: "editorial",
    letterSpacing: "wide",
    readingFlow: "paragraph",
    columnMeasure: "wide",
    parallelLayout: "interleaved",
    verseNumbersStyle: "badge",
    blueLightWarmth: 24,
    showChapterProgress: false,
    keepScreenAwake: true,
    copyFormat: "inline",
  });

  assert.equal(normalized.fontSize, 32);
  assert.equal(normalized.englishFont, "editorial");
  assert.equal(normalized.letterSpacing, "wide");
  assert.equal(normalized.readingFlow, "paragraph");
  assert.equal(normalized.columnMeasure, "wide");
  assert.equal(normalized.parallelLayout, "interleaved");
  assert.equal(normalized.verseNumbersStyle, "badge");
  assert.equal(normalized.blueLightWarmth, 25);
  assert.equal(normalized.showChapterProgress, false);
  assert.equal(normalized.keepScreenAwake, true);
  assert.equal(normalized.copyFormat, "inline");
});

test("saveBibleReaderSettings and loadBibleReaderSettings round-trip cleanly", () => {
  const storage = createMemoryStorage();
  const saved = saveBibleReaderSettings(
    {
      ...DEFAULT_BIBLE_READER_SETTINGS,
      fontSize: 24,
      letterSpacing: "wide",
      readingFlow: "paragraph",
      chapterHeaderStyle: "minimal",
    },
    storage
  );
  assert.equal(saved.fontSize, 24);
  const loaded = loadBibleReaderSettings(storage);
  assert.equal(loaded.fontSize, 24);
  assert.equal(loaded.letterSpacing, "wide");
  assert.equal(loaded.readingFlow, "paragraph");
  assert.equal(loaded.chapterHeaderStyle, "minimal");
});

test("resolveBibleTypographyTokens maps reader layout and spacing accurately", () => {
  const tokens = resolveBibleTypographyTokens({
    ...DEFAULT_BIBLE_READER_SETTINGS,
    englishFont: "sans",
    fontWeight: "medium",
    lineSpacing: "relaxed",
    verseSpacing: "airy",
    letterSpacing: "wide",
    textAlign: "justify",
    columnMeasure: "narrow",
    blueLightWarmth: 30,
  });

  assert.match(tokens.englishFontFamily, /Plus Jakarta Sans/);
  assert.equal(tokens.lineHeightNumber, 2.12);
  assert.equal(tokens.fontWeightClass, "font-medium");
  assert.equal(tokens.textAlignClass, "text-justify");
  assert.equal(tokens.letterSpacingClass, "tracking-[0.025em]");
  assert.equal(tokens.verseListSpacingClass, "space-y-3");
  assert.equal(tokens.columnMaxWidthClass, "max-w-xl");
  assert.equal(tokens.warmOverlayOpacity, 0.3);
});

test("findMatchingReadingProfile recognizes curated reading profiles", () => {
  assert.equal(
    findMatchingReadingProfile(DEFAULT_BIBLE_READER_SETTINGS, DEFAULT_READER_APPEARANCE),
    "classic"
  );

  const sanctuary = BIBLE_READING_PROFILES.find((p) => p.id === "sanctuary")!;
  const matched = findMatchingReadingProfile(
    { ...DEFAULT_BIBLE_READER_SETTINGS, ...sanctuary.settingsPatch },
    { presetId: sanctuary.appearancePresetId, customBgColor: "#16120e", customTextColor: "#eadbc5" }
  );
  assert.equal(matched, "sanctuary");
});

test("formatCopiedScripture formats reference, inline quotation, and plain formats", () => {
  const verses = [
    { verse: 16, text: "For God so loved the world" },
    { verse: 17, text: "that he gave his one and only Son." },
  ];

  assert.equal(
    formatCopiedScripture({
      reference: "John 3:16–17",
      translationCode: "WEB",
      verses,
      format: "reference",
    }),
    "John 3:16–17 (WEB)\n16. For God so loved the world\n17. that he gave his one and only Son."
  );

  assert.equal(
    formatCopiedScripture({
      reference: "John 3:16–17",
      translationCode: "WEB",
      verses,
      format: "inline",
    }),
    "“For God so loved the world that he gave his one and only Son.” — John 3:16–17 (WEB)"
  );

  assert.equal(
    formatCopiedScripture({
      reference: "John 3:16–17",
      translationCode: "WEB",
      verses,
      format: "plain",
    }),
    "For God so loved the world that he gave his one and only Son."
  );
});

test("backup export and import payload preserves settings, appearance, and Malayalam font", () => {
  const payload = buildBibleSettingsExportPayload({
    settings: {
      ...DEFAULT_BIBLE_READER_SETTINGS,
      fontSize: 22,
      letterSpacing: "tight",
      readingFlow: "paragraph",
      parallelLayout: "interleaved",
    },
    appearance: {
      ...DEFAULT_READER_APPEARANCE,
      presetId: "parchment",
    },
    malayalamFontId: "gayathri",
  });

  const parsed = parseBibleSettingsImportPayload(JSON.stringify(payload));
  assert.ok(parsed);
  assert.equal(parsed.settings.fontSize, 22);
  assert.equal(parsed.settings.letterSpacing, "tight");
  assert.equal(parsed.settings.readingFlow, "paragraph");
  assert.equal(parsed.settings.parallelLayout, "interleaved");
  assert.equal(parsed.appearance.presetId, "parchment");
  assert.equal(parsed.malayalamFontId, "gayathri");
  assert.equal(parseBibleSettingsImportPayload("invalid json"), null);
});
