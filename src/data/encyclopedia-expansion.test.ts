import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHARACTERS_DATA, PLACES_DATA, TIMELINE_EVENTS, TOPICS_CUSTOMS_DATA } from "./encyclopedia.ts";
import { ALL_PATTERN_STUDIES } from "./patterns-data.ts";
import { CROSS_REFERENCES_DATA } from "./cross-references.ts";
import { CANON_66 } from "./canon.ts";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

test("CHARACTERS_DATA expansion has unique IDs, bilingual copy, and valid local images", () => {
  assert.ok(CHARACTERS_DATA.length >= 100, `Expected >= 100 characters, got ${CHARACTERS_DATA.length}`);
  const ids = new Set<string>();
  const placeIds = new Set(PLACES_DATA.map((p) => p.id));
  for (const c of CHARACTERS_DATA) {
    assert.ok(!ids.has(c.id), `Duplicate character id: ${c.id}`);
    ids.add(c.id);
    assert.ok(c.nameEn.trim() && c.nameMl.trim(), `Missing bilingual name on ${c.id}`);
    assert.ok(c.bioEn.trim() && c.bioMl.trim(), `Missing bilingual bio on ${c.id}`);
    assert.ok(c.keyRefs.length > 0, `Missing keyRefs on ${c.id}`);
    if (c.birthplace.placeId) {
      assert.ok(placeIds.has(c.birthplace.placeId), `Invalid birthplace placeId ${c.birthplace.placeId} on ${c.id}`);
    }
    for (const loc of c.keyLocations) {
      if (loc.placeId) {
        assert.ok(placeIds.has(loc.placeId), `Invalid keyLocation placeId ${loc.placeId} on ${c.id}`);
      }
    }
    if (c.imageUrl.startsWith("/src/")) {
      const fullPath = path.resolve(ROOT_DIR, c.imageUrl.slice(1));
      assert.ok(fs.existsSync(fullPath), `Missing image asset ${c.imageUrl} for character ${c.id}`);
    }
  }
  for (const c of CHARACTERS_DATA) {
    for (const rel of c.relations ?? []) {
      assert.ok(ids.has(rel.targetId), `Invalid relation targetId ${rel.targetId} on ${c.id}`);
    }
  }
});

test("PLACES_DATA expansion has unique IDs, valid lat/lon coordinates, and existing images", () => {
  assert.equal(PLACES_DATA.length, 100, `Expected 100 places, got ${PLACES_DATA.length}`);
  const ids = new Set<string>();
  const characterIds = new Set(CHARACTERS_DATA.map((c) => c.id));
  for (const p of PLACES_DATA) {
    assert.ok(!ids.has(p.id), `Duplicate place id: ${p.id}`);
    ids.add(p.id);
    assert.ok(p.ancientNameEn.trim() && p.ancientNameMl.trim(), `Missing bilingual name on ${p.id}`);
    assert.ok(p.contextEn.trim() && p.contextMl.trim(), `Missing bilingual context on ${p.id}`);
    assert.ok(p.significanceEn.trim() && p.significanceMl.trim(), `Missing bilingual significance on ${p.id}`);
    assert.ok(p.keyEvents.length > 0, `Missing keyEvents on ${p.id}`);
    assert.ok(p.keyVerses.length > 0, `Missing keyVerses on ${p.id}`);
    assert.ok(Number.isFinite(p.lat) && p.lat >= -90 && p.lat <= 90, `Invalid lat on ${p.id}`);
    assert.ok(Number.isFinite(p.lon) && p.lon >= -180 && p.lon <= 180, `Invalid lon on ${p.id}`);
    for (const person of p.associatedPeople) {
      if (person.characterId) {
        assert.ok(characterIds.has(person.characterId), `Unknown characterId ${person.characterId} on place ${p.id}`);
      }
    }
    if (p.imageUrl.startsWith("/src/")) {
      const fullPath = path.resolve(ROOT_DIR, p.imageUrl.slice(1));
      assert.ok(fs.existsSync(fullPath), `Missing image asset ${p.imageUrl} for place ${p.id}`);
    }
  }
});

test("TOPICS_CUSTOMS_DATA expansion has unique IDs and bilingual summaries", () => {
  assert.equal(TOPICS_CUSTOMS_DATA.length, 100, `Expected exactly 100 topics/customs, got ${TOPICS_CUSTOMS_DATA.length}`);
  const ids = new Set<string>();
  for (const t of TOPICS_CUSTOMS_DATA) {
    assert.ok(!ids.has(t.id), `Duplicate topic id: ${t.id}`);
    ids.add(t.id);
    assert.ok(t.titleEn.trim() && t.titleMl.trim(), `Missing bilingual title on ${t.id}`);
    assert.ok(t.summaryEn.trim() && t.summaryMl.trim(), `Missing bilingual summary on ${t.id}`);
    assert.ok(t.keyVerses.length > 0, `Missing keyVerses on ${t.id}`);
  }
});

test("ALL_PATTERN_STUDIES expansion has 100 unique bilingual studies balanced across 10 categories", () => {
  assert.equal(ALL_PATTERN_STUDIES.length, 100, `Expected exactly 100 pattern studies, got ${ALL_PATTERN_STUDIES.length}`);
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const validBooks = new Set(CANON_66.map((b) => b.slug));
  const byCat: Record<string, number> = {};
  for (const s of ALL_PATTERN_STUDIES) {
    assert.ok(!ids.has(s.id), `Duplicate pattern id: ${s.id}`);
    assert.ok(!slugs.has(s.slug), `Duplicate pattern slug: ${s.slug}`);
    ids.add(s.id);
    slugs.add(s.slug);
    assert.ok(s.introduction.titleEn.trim() && s.introduction.titleMl.trim(), `Missing bilingual title on ${s.id}`);
    assert.ok(s.introduction.shortIntroEn.trim() && s.introduction.shortIntroMl.trim(), `Missing bilingual intro on ${s.id}`);
    assert.ok(validBooks.has(s.introduction.mainPassageBookSlug), `Invalid mainPassageBookSlug ${s.introduction.mainPassageBookSlug} on ${s.id}`);
    assert.ok(s.bibleReferences.length >= 2, `Expected >=2 bibleReferences on ${s.id}`);
    for (const r of s.bibleReferences) {
      assert.ok(validBooks.has(r.bookSlug), `Invalid bookSlug ${r.bookSlug} on ${s.id}`);
    }
    byCat[s.categoryId] = (byCat[s.categoryId] ?? 0) + 1;
  }
  assert.equal(Object.keys(byCat).length, 10, `Expected 10 categories, got ${Object.keys(byCat).length}`);
  for (const [cat, count] of Object.entries(byCat)) {
    assert.equal(count, 10, `Expected 10 studies in category ${cat}, got ${count}`);
  }
});

test("TIMELINE_EVENTS expansion has 100 unique chronologically ordered bilingual events", () => {
  assert.equal(TIMELINE_EVENTS.length, 100, `Expected exactly 100 timeline events, got ${TIMELINE_EVENTS.length}`);
  const ids = new Set<string>();
  let prevSort = -Infinity;
  for (const ev of TIMELINE_EVENTS) {
    assert.ok(!ids.has(ev.id), `Duplicate timeline id: ${ev.id}`);
    ids.add(ev.id);
    assert.ok(ev.titleEn.trim() && ev.titleMl.trim(), `Missing bilingual title on ${ev.id}`);
    assert.ok(ev.descriptionEn.trim() && ev.descriptionMl.trim(), `Missing bilingual description on ${ev.id}`);
    assert.ok(ev.dateSort >= prevSort, `Timeline event ${ev.id} (${ev.dateSort}) is out of order after ${prevSort}`);
    prevSort = ev.dateSort;
    assert.ok(ev.verseRefs.length >= 2, `Expected >=2 verseRefs on ${ev.id}`);
    for (const ref of ev.verseRefs) {
      assert.match(ref, /^[1-3]?[A-Z]{2,3}\.\d+\.\d+$/, `Invalid verseRef ${ref} on ${ev.id}`);
    }
  }
});

test("CROSS_REFERENCES_DATA expansion has 100 unique bilingual entries with valid book slugs", () => {
  assert.equal(CROSS_REFERENCES_DATA.length, 100, `Expected exactly 100 cross-references, got ${CROSS_REFERENCES_DATA.length}`);
  const ids = new Set<string>();
  const validBooks = new Set(CANON_66.map((b) => b.slug));
  for (const xr of CROSS_REFERENCES_DATA) {
    assert.ok(!ids.has(xr.id), `Duplicate cross-reference id: ${xr.id}`);
    ids.add(xr.id);
    assert.match(xr.fromVerseKey, /^[1-3]?[A-Z]{2,3}\.\d+\.\d+$/, `Invalid fromVerseKey ${xr.fromVerseKey} on ${xr.id}`);
    assert.match(xr.toVerseKey, /^[1-3]?[A-Z]{2,3}\.\d+\.\d+$/, `Invalid toVerseKey ${xr.toVerseKey} on ${xr.id}`);
    assert.ok(validBooks.has(xr.toBookSlug), `Invalid toBookSlug ${xr.toBookSlug} on ${xr.id}`);
    assert.ok(xr.toRefLabelEn.trim() && xr.toRefLabelMl.trim(), `Missing bilingual ref label on ${xr.id}`);
    assert.ok(xr.explanationEn.trim() && xr.explanationMl.trim(), `Missing bilingual explanation on ${xr.id}`);
    assert.ok(xr.sourceName.trim(), `Missing sourceName on ${xr.id}`);
  }
});
