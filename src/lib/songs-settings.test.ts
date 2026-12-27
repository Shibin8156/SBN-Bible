import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SONGS_PREFERENCES,
  buildSongsBackupJson,
  computeCapoShapeKey,
  formatSongLyricsForCopy,
  getLineHeightForSpacing,
  parseSongsBackupJson,
  parseSongsPreferences,
  resolveSongsThemeTokens,
  transposeMusicalKey,
} from "./songs-settings";

test("parseSongsPreferences falls back cleanly on invalid JSON and clamps bounds", () => {
  assert.deepEqual(parseSongsPreferences(null), DEFAULT_SONGS_PREFERENCES);
  assert.deepEqual(parseSongsPreferences("{bad json"), DEFAULT_SONGS_PREFERENCES);

  const parsed = parseSongsPreferences(
    JSON.stringify({
      fontSize: 99,
      autoScrollSpeed: 0.1,
      readerTheme: "amber",
      textAlign: "center",
      lineSpacing: "relaxed",
      fontWeight: "semibold",
      cardStyle: "minimal",
      focusHeader: true,
      showStanzaNumbers: false,
      showVerseJumpBar: true,
    })
  );

  assert.equal(parsed.fontSize, 40);
  assert.equal(parsed.autoScrollSpeed, 0.4);
  assert.equal(parsed.readerTheme, "amber");
  assert.equal(parsed.textAlign, "center");
  assert.equal(parsed.lineSpacing, "relaxed");
  assert.equal(parsed.fontWeight, "semibold");
  assert.equal(parsed.cardStyle, "minimal");
  assert.equal(parsed.focusHeader, true);
  assert.equal(parsed.showStanzaNumbers, false);
  assert.equal(parsed.showVerseJumpBar, true);
});

test("resolveSongsThemeTokens distinguishes auto vs forced themes", () => {
  const autoDark = resolveSongsThemeTokens("auto", "dark");
  assert.equal(autoDark.isForcedTheme, false);
  assert.equal(autoDark.isDarkSurface, true);

  const ivory = resolveSongsThemeTokens("ivory", "dark");
  assert.equal(ivory.isForcedTheme, true);
  assert.equal(ivory.isDarkSurface, false);
  assert.equal(ivory.primaryTextColor, "#241C14");

  const oled = resolveSongsThemeTokens("oled", "light");
  assert.equal(oled.isForcedTheme, true);
  assert.equal(oled.isDarkSurface, true);
  assert.equal(oled.articleStyle?.backgroundColor, "#000000");
});

test("transposeMusicalKey handles major, minor, flats, sharps, and wrap-around", () => {
  assert.equal(transposeMusicalKey("G", 2), "A");
  assert.equal(transposeMusicalKey("G", -2), "F");
  assert.equal(transposeMusicalKey("Am", -3), "F#m");
  assert.equal(transposeMusicalKey("Bb Major", 2), "C Major");
  assert.equal(transposeMusicalKey("C", -1), "B");
  assert.equal(transposeMusicalKey("F#m", 1), "Gm");
});

test("computeCapoShapeKey returns shape chord relative to capo fret", () => {
  assert.equal(computeCapoShapeKey("A", 0), "A");
  assert.equal(computeCapoShapeKey("A", 2), "G");
  assert.equal(computeCapoShapeKey("F#m", 2), "Em");
  assert.equal(computeCapoShapeKey("Bb", 3), "G");
});

test("formatSongLyricsForCopy supports plain, slides, and bilingual modes", () => {
  const song = {
    title: "Enikkoru Nalla",
    nativeTitle: "എനിക്കൊരു നല്ല",
    key: "G",
    author: "Traditional",
    slides: ["Line 1", "Line 2"],
    slidesSecondary: ["Manglish 1", "Manglish 2"],
  };

  const slidesOut = formatSongLyricsForCopy(song, {
    scriptMode: "primary",
    copyFormat: "slides",
    hasDualScript: true,
    effectiveKey: "A",
  });
  assert.match(slidesOut, /Key: A/);
  assert.match(slidesOut, /\[Slide 1\]\nLine 1/);
  assert.match(slidesOut, /\[Slide 2\]\nLine 2/);

  const bilingualOut = formatSongLyricsForCopy(song, {
    scriptMode: "primary",
    copyFormat: "bilingual",
    hasDualScript: true,
  });
  assert.match(bilingualOut, /Line 1\nManglish 1/);
});

test("backup JSON export and import validates savedIds and ignores duplicates", () => {
  const raw = buildSongsBackupJson([12, 45, 12], {
    ...DEFAULT_SONGS_PREFERENCES,
    readerTheme: "slate",
  });
  const restored = parseSongsBackupJson(raw);
  assert.ok(restored);
  assert.deepEqual(restored.savedIds, [12, 45]);
  assert.equal(restored.preferences?.readerTheme, "slate");

  assert.equal(parseSongsBackupJson("not json"), null);
  assert.equal(getLineHeightForSpacing("compact"), 1.44);
  assert.equal(getLineHeightForSpacing("relaxed"), 1.88);
});
