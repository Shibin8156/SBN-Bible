import test from "node:test";
import assert from "node:assert/strict";
import {
  CURATED_STUDY_PATHWAYS,
  STUDY_MODE_LIST,
  STUDY_MODE_THEMES,
  STUDY_SECTION_PALETTES,
} from "./study-themes";

test("STUDY_MODE_THEMES covers all 5 study modes with distinct active styling", () => {
  assert.equal(STUDY_MODE_LIST.length, 5);
  for (const mode of STUDY_MODE_LIST) {
    assert.equal(STUDY_MODE_THEMES[mode.id].id, mode.id);
    assert.ok(mode.activeTabClass.length > 0);
    assert.ok(mode.ambientGlow.includes("radial-gradient"));
    assert.ok(mode.labelEn.length > 0 && mode.labelMl.length > 0);
  }
});

test("CURATED_STUDY_PATHWAYS contains 6 bilingual pathways with valid entry types", () => {
  assert.equal(CURATED_STUDY_PATHWAYS.length, 6);
  const ids = new Set<string>();
  for (const p of CURATED_STUDY_PATHWAYS) {
    assert.ok(!ids.has(p.id), `Duplicate pathway id: ${p.id}`);
    ids.add(p.id);
    assert.ok(p.entryType in STUDY_MODE_THEMES);
    assert.ok(p.titleEn.length > 0 && p.titleMl.length > 0);
    assert.ok(p.cardClass.includes("bg-gradient-to-br"));
  }
});

test("STUDY_SECTION_PALETTES covers inductive sections A through H", () => {
  const letters = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;
  for (const l of letters) {
    const pal = STUDY_SECTION_PALETTES[l];
    assert.equal(pal.letter, l);
    assert.ok(pal.headingClass.includes("dark:"));
    assert.ok(pal.badgeClass.includes("dark:"));
    assert.ok(pal.washCardClass.includes("dark:"));
  }
});
