import test from "node:test";
import assert from "node:assert/strict";
import {
  appendArrangementBlock,
  applySongArrangement,
  buildSongArrangementSections,
  getDefaultArrangementOrder,
  moveArrangementBlock,
  removeArrangementBlockAt,
} from "./song-arrangement.ts";

test("buildSongArrangementSections groups labeled slides into reusable blocks", () => {
  const slides = [
    "[Verse 1]\nLine one",
    "[Chorus]\nPraise Him",
    "[Verse 2]\nLine two",
    "[Bridge]\nLift Him high",
  ];
  const sections = buildSongArrangementSections(slides);
  assert.equal(sections.length, 4);
  assert.equal(sections[0].shortLabel, "V1");
  assert.equal(sections[1].shortLabel, "C");
  assert.equal(sections[2].shortLabel, "V2");
  assert.equal(sections[3].shortLabel, "B");
});

test("arrangement helpers append, reorder, remove, and rebuild primary/secondary slides", () => {
  const slides = ["[Verse 1]\nV1 EN", "[Chorus]\nC EN", "[Bridge]\nB EN"];
  const secondary = ["V1 ML", "C ML", "B ML"];
  const sections = buildSongArrangementSections(slides, secondary);
  let order = getDefaultArrangementOrder(sections);

  // Repeat Chorus after Bridge: V1 -> C -> B -> C
  order = appendArrangementBlock(order, sections[1].id);
  assert.equal(order.length, 4);

  // Move Bridge before first Chorus: V1 -> B -> C -> C
  order = moveArrangementBlock(order, 2, -1);
  assert.equal(order[1], sections[2].id);

  // Remove trailing duplicate Chorus
  order = removeArrangementBlockAt(order, 3);
  assert.equal(order.length, 3);

  const rebuilt = applySongArrangement(sections, order, slides, secondary);
  assert.deepEqual(rebuilt.slides, [
    "[Verse 1]\nV1 EN",
    "[Bridge]\nB EN",
    "[Chorus]\nC EN",
  ]);
  assert.deepEqual(rebuilt.slidesSecondary, ["V1 ML", "B ML", "C ML"]);
});

test("removeArrangementBlockAt never deletes the last remaining block", () => {
  assert.deepEqual(removeArrangementBlockAt(["only"], 0), ["only"]);
});
