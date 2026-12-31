import test from "node:test";
import assert from "node:assert/strict";
import {
  appendSongUsageLog,
  buildSundayServiceTemplate,
  exportSongUsageCsv,
  summarizeActivePlanSection,
} from "./service-plan.ts";

test("buildSundayServiceTemplate builds 4 ordered worship sections", () => {
  const items = buildSundayServiceTemplate();
  assert.equal(items.length, 4);
  assert.equal(items[0].sectionLabel, "Welcome");
  assert.equal(items[1].kind, "scripture");
  assert.equal(items[3].sectionId, "closing");
});

test("summarizeActivePlanSection reports stage header strip and total minutes", () => {
  const items = buildSundayServiceTemplate();
  const summary = summarizeActivePlanSection(items, items[1].id);
  assert.ok(summary);
  assert.equal(summary.sectionLabel, "SCRIPTURE READING");
  assert.equal(summary.positionLabel, "2 of 4");
  assert.equal(summary.nextSectionLabel, "Message");
  assert.equal(summary.totalMinutes, 45);
});

test("appendSongUsageLog and exportSongUsageCsv format valid CSV with deduplication", () => {
  let log = appendSongUsageLog(
    [],
    { songId: 101, title: "Amazing Grace", nativeTitle: "Amazing Grace", key: "G" },
    "2026-12-29T10:00:00.000Z"
  );
  // Repeating same song & key consecutively shouldn't duplicate
  log = appendSongUsageLog(
    log,
    { songId: 101, title: "Amazing Grace", nativeTitle: "Amazing Grace", key: "G" },
    "2026-12-29T10:01:00.000Z"
  );
  assert.equal(log.length, 1);

  const csv = exportSongUsageCsv(log);
  assert.ok(csv.includes("Projected At,Song ID,Title,Native Title,Key"));
  assert.ok(csv.includes('"Amazing Grace",101') === false);
  assert.ok(csv.includes(',101,"Amazing Grace","Amazing Grace","G"'));
});
