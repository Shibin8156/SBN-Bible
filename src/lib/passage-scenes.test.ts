import test from "node:test";
import assert from "node:assert/strict";
import {
  getAdjacentSceneInChapter,
  getChapterScenes,
  getSceneAnchoredBeforeVerse,
  getSceneForVerse,
  hasChapterScenes,
} from "./passage-scenes";

test("hasChapterScenes is true for Jude 1 and false for other books/chapters", () => {
  assert.equal(hasChapterScenes("JUD", 1), true);
  assert.equal(hasChapterScenes("jud", 1), true);
  assert.equal(hasChapterScenes("JUD", 2), false);
  assert.equal(hasChapterScenes("JHN", 1), false);
});

test("Jude 1 scenes are ordered 1..5 and cover every verse 1..25 without gaps or overlaps", () => {
  const scenes = getChapterScenes("JUD", 1);
  assert.equal(scenes.length, 5);

  const coveredVerses = new Set<number>();
  let expectedStart = 1;
  scenes.forEach((scene, idx) => {
    assert.equal(scene.sceneNumber, idx + 1);
    assert.equal(scene.startVerse, expectedStart);
    assert.ok(scene.endVerse >= scene.startVerse);
    assert.equal(scene.anchorVerse, scene.startVerse);
    for (let v = scene.startVerse; v <= scene.endVerse; v++) {
      assert.equal(coveredVerses.has(v), false, `Duplicate coverage at verse ${v}`);
      coveredVerses.add(v);
    }
    expectedStart = scene.endVerse + 1;

    // Bilingual metadata must be populated
    assert.ok(scene.titleEn.trim().length > 0);
    assert.ok(scene.titleMl.trim().length > 0);
    assert.ok(scene.situationSummaryEn.trim().length > 20);
    assert.ok(scene.situationSummaryMl.trim().length > 15);
    assert.ok(scene.meaningDetailEn.trim().length > 20);
    assert.ok(scene.meaningDetailMl.trim().length > 15);
    assert.ok(scene.visualSymbolsEn.length >= 2);
    assert.ok(scene.visualSymbolsMl.length >= 2);
  });

  assert.equal(expectedStart, 26);
  assert.equal(coveredVerses.size, 25);
});

test("getSceneAnchoredBeforeVerse matches opening verse of each Jude 1 passage section", () => {
  assert.equal(getSceneAnchoredBeforeVerse("JUD", 1, 1)?.sceneNumber, 1);
  assert.equal(getSceneAnchoredBeforeVerse("JUD", 1, 5)?.sceneNumber, 2);
  assert.equal(getSceneAnchoredBeforeVerse("JUD", 1, 8)?.sceneNumber, 3);
  assert.equal(getSceneAnchoredBeforeVerse("JUD", 1, 14)?.sceneNumber, 4);
  assert.equal(getSceneAnchoredBeforeVerse("JUD", 1, 20)?.sceneNumber, 5);
  assert.equal(getSceneAnchoredBeforeVerse("JUD", 1, 12), null);
  assert.equal(getSceneAnchoredBeforeVerse("JHN", 1, 1), null);
});

test("getSceneForVerse resolves every verse in Jude 1 to its thematic scene", () => {
  assert.equal(getSceneForVerse("JUD", 1, 3)?.imageKey, "jude-1-contend-faith");
  assert.equal(getSceneForVerse("JUD", 1, 7)?.imageKey, "jude-1-ancient-warnings");
  assert.equal(getSceneForVerse("JUD", 1, 13)?.imageKey, "jude-1-wandering-stars");
  assert.equal(getSceneForVerse("JUD", 1, 15)?.imageKey, "jude-1-enoch-glory");
  assert.equal(getSceneForVerse("JUD", 1, 24)?.imageKey, "jude-1-mercy-doxology");
  assert.equal(getSceneForVerse("JUD", 1, 99), null);
});

test("getAdjacentSceneInChapter navigates cleanly within chapter bounds", () => {
  const scenes = getChapterScenes("JUD", 1);
  assert.equal(getAdjacentSceneInChapter("JUD", 1, scenes[0].id, "prev"), null);
  assert.equal(getAdjacentSceneInChapter("JUD", 1, scenes[0].id, "next")?.sceneNumber, 2);
  assert.equal(getAdjacentSceneInChapter("JUD", 1, scenes[4].id, "next"), null);
  assert.equal(getAdjacentSceneInChapter("JUD", 1, scenes[4].id, "prev")?.sceneNumber, 4);
});
