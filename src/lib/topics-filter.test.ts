import test from "node:test";
import assert from "node:assert/strict";
import { TOPICS_CUSTOMS_DATA } from "../data/encyclopedia";
import { filterTopicsAndCustoms, getTopicKindCounts } from "./topics-filter";

test("TOPICS_CUSTOMS_DATA contains expanded curated topics and customs with bilingual fields", () => {
  assert.ok(TOPICS_CUSTOMS_DATA.length >= 14, `Expected at least 14 items, got ${TOPICS_CUSTOMS_DATA.length}`);

  const ids = new Set<string>();
  for (const item of TOPICS_CUSTOMS_DATA) {
    assert.ok(!ids.has(item.id), `Duplicate topic/custom id: ${item.id}`);
    ids.add(item.id);
    assert.ok(item.titleEn.trim().length > 0);
    assert.ok(item.titleMl.trim().length > 0);
    assert.ok(item.summaryEn.trim().length > 0);
    assert.ok(item.summaryMl.trim().length > 0);
    assert.ok(item.traditionsNoteEn.trim().length > 0);
    assert.ok(item.traditionsNoteMl.trim().length > 0);
    assert.ok(item.keyVerses.length >= 2, `Expected >=2 keyVerses on ${item.id}`);
  }
});

test("getTopicKindCounts accurately tallies topic vs custom items", () => {
  const counts = getTopicKindCounts(TOPICS_CUSTOMS_DATA);
  assert.equal(counts.all, TOPICS_CUSTOMS_DATA.length);
  assert.equal(counts.topic + counts.custom, counts.all);
  assert.ok(counts.topic >= 6);
  assert.ok(counts.custom >= 6);
});

test("filterTopicsAndCustoms filters by kind and bilingual or verse queries", () => {
  const onlyTopics = filterTopicsAndCustoms(TOPICS_CUSTOMS_DATA, "topic", "");
  assert.ok(onlyTopics.every((item) => item.kind === "topic"));

  const onlyCustoms = filterTopicsAndCustoms(TOPICS_CUSTOMS_DATA, "custom", "");
  assert.ok(onlyCustoms.every((item) => item.kind === "custom"));

  const sabbathMatch = filterTopicsAndCustoms(TOPICS_CUSTOMS_DATA, "ALL", "Shabbat");
  assert.equal(sabbathMatch.length, 1);
  assert.equal(sabbathMatch[0]?.id, "sabbath");

  const verseMatch = filterTopicsAndCustoms(TOPICS_CUSTOMS_DATA, "custom", "JHN.7.37");
  assert.equal(verseMatch.length, 1);
  assert.equal(verseMatch[0]?.id, "tabernacles");

  const malayalamMatch = filterTopicsAndCustoms(TOPICS_CUSTOMS_DATA, "ALL", "മിക്വെ");
  assert.equal(malayalamMatch.length, 1);
  assert.equal(malayalamMatch[0]?.id, "baptism");

  const emptyMatch = filterTopicsAndCustoms(TOPICS_CUSTOMS_DATA, "topic", "Mikveh");
  assert.equal(emptyMatch.length, 0);
});
