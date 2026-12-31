import test from "node:test";
import assert from "node:assert/strict";
import { ALL_PAD_KEYS, musicalKeyToRootHz, normalizePadKey } from "./ambient-pad.ts";

test("ALL_PAD_KEYS exposes all 12 chromatic keys", () => {
  assert.equal(ALL_PAD_KEYS.length, 12);
});

test("normalizePadKey canonicalizes flats, sharps, minor keys, and messy labels", () => {
  assert.equal(normalizePadKey("Db"), "C#");
  assert.equal(normalizePadKey("D#m"), "Eb");
  assert.equal(normalizePadKey("G major"), "G");
  assert.equal(normalizePadKey("F♯m7"), "F#");
  assert.equal(normalizePadKey("Bb"), "Bb");
  assert.equal(normalizePadKey(""), "C");
  assert.equal(normalizePadKey(null), "C");
});

test("musicalKeyToRootHz returns warm sanctuary pad frequencies in bass/low-mid octave", () => {
  for (const key of ALL_PAD_KEYS) {
    const hz = musicalKeyToRootHz(key);
    assert.ok(hz >= 90 && hz <= 180, `Expected ${key} frequency ${hz} within warm pad band`);
  }
});
