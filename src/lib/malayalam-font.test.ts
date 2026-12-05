import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MALAYALAM_FONT_ID,
  MALAYALAM_FONT_PRESETS,
  MALAYALAM_FONT_STORAGE_KEY,
  applyMalayalamFontToDocument,
  getMalayalamFontPreset,
  isValidMalayalamFontId,
  readStoredMalayalamFontId,
} from "./malayalam-font";

test("preset validation accepts defined Malayalam fonts and rejects unknown ids", () => {
  for (const preset of MALAYALAM_FONT_PRESETS) {
    assert.equal(isValidMalayalamFontId(preset.id), true);
  }
  assert.equal(isValidMalayalamFontId("anek"), false);
  assert.equal(isValidMalayalamFontId(""), false);
  assert.equal(isValidMalayalamFontId(null), false);
});

test("getMalayalamFontPreset falls back to Noto Sans Malayalam default for invalid input", () => {
  const fallback = getMalayalamFontPreset("unknown-font");
  assert.equal(fallback.id, DEFAULT_MALAYALAM_FONT_ID);
  assert.equal(fallback.id, "noto-sans");
  assert.match(fallback.sansStack, /Noto Sans Malayalam/);
  assert.match(fallback.serifStack, /Noto Sans Malayalam/);
});

test("readStoredMalayalamFontId reads valid stored font and falls back cleanly", () => {
  const store = {
    data: new Map<string, string>([[MALAYALAM_FONT_STORAGE_KEY, "gayathri"]]),
    getItem(key: string) {
      return this.data.get(key) ?? null;
    },
  };
  assert.equal(readStoredMalayalamFontId(store), "gayathri");

  store.data.set(MALAYALAM_FONT_STORAGE_KEY, "bad-value");
  assert.equal(readStoredMalayalamFontId(store), "noto-sans");
});

test("applyMalayalamFontToDocument sets dataset and CSS font variables", () => {
  const props = new Map<string, string>();
  const fakeDoc = {
    documentElement: {
      dataset: {} as Record<string, string>,
      style: {
        setProperty(name: string, value: string) {
          props.set(name, value);
        },
      },
    },
  } as unknown as Document;

  const preset = applyMalayalamFontToDocument("meera", fakeDoc);
  assert.equal(preset.id, "meera");
  assert.equal(fakeDoc.documentElement.dataset.mlFont, "meera");
  assert.match(props.get("--font-sans-ml") ?? "", /RIT Meera New/);
  assert.match(props.get("--font-serif-ml") ?? "", /RIT Meera New/);
});
