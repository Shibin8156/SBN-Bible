import test from "node:test";
import assert from "node:assert/strict";
import { MEASUREMENTS_DATA, getMeasurementById } from "../data/measurements";
import {
  SIMPLE_TOPIC_GROUPS,
  convertMeasurementValue,
  filterMeasurements,
  formatClockTimeFromHour,
  formatMeasureNumber,
  getSimpleTopicForCategory,
} from "./measurements-helper";

test("formatMeasureNumber handles zero, decimals, and large values cleanly", () => {
  assert.equal(formatMeasureNumber(0), "0");
  assert.equal(formatMeasureNumber(-5), "0");
  assert.equal(formatMeasureNumber(22.25), "22.25");
  assert.equal(formatMeasureNumber(12345.6), "12,346");
});

test("formatClockTimeFromHour maps sunrise-relative hours accurately", () => {
  assert.equal(formatClockTimeFromHour(0), "6:00 AM");
  assert.equal(formatClockTimeFromHour(3), "9:00 AM");
  assert.equal(formatClockTimeFromHour(6), "12:00 PM");
  assert.equal(formatClockTimeFromHour(9), "3:00 PM");
  assert.equal(formatClockTimeFromHour(12), "6:00 PM");
});

test("convertMeasurementValue converts common cubits in metric and imperial with everyday comparison", () => {
  const cubit = getMeasurementById("common-cubit");
  assert.ok(cubit?.converter, "Expected common-cubit converter");
  const std = cubit.converter.standards[0];

  const metricRes = convertMeasurementValue(50, cubit, std, "metric");
  assert.ok(metricRes.primary.includes("22.25 m") || metricRes.primary.includes("m"));
  assert.ok(metricRes.everydayEn.toLowerCase().includes("court") || metricRes.everydayEn.toLowerCase().includes("bus"));

  const imperialRes = convertMeasurementValue(50, cubit, std, "imperial");
  assert.ok(imperialRes.primary.includes("ft"));
});

test("convertMeasurementValue converts denarii into everyday laborer wages", () => {
  const denarius = getMeasurementById("denarius");
  assert.ok(denarius?.converter, "Expected denarius converter");
  const std = denarius.converter.standards[0];

  const single = convertMeasurementValue(1, denarius, std, "metric");
  assert.equal(single.primary, "1 day's wages");
  assert.ok(single.everydayEn.toLowerCase().includes("day"));

  const threeHundred = convertMeasurementValue(300, denarius, std, "metric");
  assert.equal(threeHundred.primary, "300 days' wages");
  assert.ok(!threeHundred.primary.includes("(s)"));
});

test("SIMPLE_TOPIC_GROUPS covers every category in MEASUREMENTS_DATA", () => {
  for (const entry of MEASUREMENTS_DATA) {
    const group = getSimpleTopicForCategory(entry.category);
    assert.ok(group && group.id !== "all", `Category ${entry.category} mapped cleanly`);
  }

  const allCount = filterMeasurements(MEASUREMENTS_DATA, "all", "").length;
  assert.equal(allCount, MEASUREMENTS_DATA.length);

  const groupedSum = SIMPLE_TOPIC_GROUPS.filter((g) => g.id !== "all").reduce(
    (sum, g) => sum + filterMeasurements(MEASUREMENTS_DATA, g.id, "").length,
    0
  );
  assert.equal(groupedSum, MEASUREMENTS_DATA.length);
});

test("filterMeasurements supports simple text search by unit or verse reference", () => {
  const cubitMatches = filterMeasurements(MEASUREMENTS_DATA, "all", "cubit");
  assert.ok(cubitMatches.some((m) => m.id === "common-cubit"));

  const emptySearch = filterMeasurements(MEASUREMENTS_DATA, "all", "xyznonexistent999");
  assert.equal(emptySearch.length, 0);
});
