import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHARACTERS_DATA, PLACES_DATA, TOPICS_CUSTOMS_DATA } from "./encyclopedia.ts";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

test("CHARACTERS_DATA expansion has unique IDs, bilingual copy, and valid local images", () => {
  assert.ok(CHARACTERS_DATA.length >= 68, `Expected >= 68 characters, got ${CHARACTERS_DATA.length}`);
  const ids = new Set<string>();
  for (const c of CHARACTERS_DATA) {
    assert.ok(!ids.has(c.id), `Duplicate character id: ${c.id}`);
    ids.add(c.id);
    assert.ok(c.nameEn.trim() && c.nameMl.trim(), `Missing bilingual name on ${c.id}`);
    assert.ok(c.bioEn.trim() && c.bioMl.trim(), `Missing bilingual bio on ${c.id}`);
    assert.ok(c.keyRefs.length > 0, `Missing keyRefs on ${c.id}`);
    if (c.imageUrl.startsWith("/src/")) {
      const fullPath = path.resolve(ROOT_DIR, c.imageUrl.slice(1));
      assert.ok(fs.existsSync(fullPath), `Missing image asset ${c.imageUrl} for character ${c.id}`);
    }
  }
});

test("PLACES_DATA expansion has unique IDs, valid lat/lon coordinates, and existing images", () => {
  assert.ok(PLACES_DATA.length >= 56, `Expected >= 56 places, got ${PLACES_DATA.length}`);
  const ids = new Set<string>();
  for (const p of PLACES_DATA) {
    assert.ok(!ids.has(p.id), `Duplicate place id: ${p.id}`);
    ids.add(p.id);
    assert.ok(p.ancientNameEn.trim() && p.ancientNameMl.trim(), `Missing bilingual name on ${p.id}`);
    assert.ok(Number.isFinite(p.lat) && p.lat >= -90 && p.lat <= 90, `Invalid lat on ${p.id}`);
    assert.ok(Number.isFinite(p.lon) && p.lon >= -180 && p.lon <= 180, `Invalid lon on ${p.id}`);
    if (p.imageUrl.startsWith("/src/")) {
      const fullPath = path.resolve(ROOT_DIR, p.imageUrl.slice(1));
      assert.ok(fs.existsSync(fullPath), `Missing image asset ${p.imageUrl} for place ${p.id}`);
    }
  }
});

test("TOPICS_CUSTOMS_DATA expansion has unique IDs and bilingual summaries", () => {
  assert.ok(TOPICS_CUSTOMS_DATA.length >= 28, `Expected >= 28 topics/customs, got ${TOPICS_CUSTOMS_DATA.length}`);
  const ids = new Set<string>();
  for (const t of TOPICS_CUSTOMS_DATA) {
    assert.ok(!ids.has(t.id), `Duplicate topic id: ${t.id}`);
    ids.add(t.id);
    assert.ok(t.titleEn.trim() && t.titleMl.trim(), `Missing bilingual title on ${t.id}`);
    assert.ok(t.summaryEn.trim() && t.summaryMl.trim(), `Missing bilingual summary on ${t.id}`);
    assert.ok(t.keyVerses.length > 0, `Missing keyVerses on ${t.id}`);
  }
});
