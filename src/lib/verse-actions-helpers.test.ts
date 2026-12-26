import test from "node:test";
import assert from "node:assert/strict";
import {
  computeWordDiffTokens,
  extractRelatedKeywords,
  formatMultiVersionCopyText,
  getBidirectionalCuratedRefs,
  getShareCanvasDimensions,
  wrapCanvasText,
} from "./verse-actions-helpers.ts";
import { CROSS_REFERENCES_DATA } from "../data/cross-references.ts";

test("extractRelatedKeywords strips English stopwords and prioritizes distinctive words", () => {
  const keywords = extractRelatedKeywords(
    "For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish",
    3
  );
  assert.equal(keywords.length, 3);
  assert.ok(!keywords.includes("the"));
  assert.ok(!keywords.includes("that"));
  assert.ok(keywords.includes("believes") || keywords.includes("whoever"));
});

test("extractRelatedKeywords supports Malayalam scripture text", () => {
  const keywords = extractRelatedKeywords(
    "ദൈവം തന്റെ ഏകജാതനായ പുത്രനെ നൽകുവാൻ തക്കവണ്ണം ലോകത്തെ സ്നേഹിച്ചു",
    3
  );
  assert.equal(keywords.length, 3);
  assert.ok(!keywords.includes("തന്റെ"));
  assert.ok(keywords.some((w) => /[\u0D00-\u0D7F]/.test(w)));
});

test("getBidirectionalCuratedRefs returns outgoing and incoming references", () => {
  const outgoing = getBidirectionalCuratedRefs("JHN.4.14", CROSS_REFERENCES_DATA);
  assert.ok(outgoing.some((r) => r.targetVerseKey === "JHN.7.37" && r.direction === "outgoing"));

  const incoming = getBidirectionalCuratedRefs("GEN.1.1", CROSS_REFERENCES_DATA);
  assert.ok(incoming.some((r) => r.targetVerseKey === "JHN.1.1" && r.direction === "incoming"));
});

test("computeWordDiffTokens flags words unique to compared translation", () => {
  const tokens = computeWordDiffTokens("The Lord is my shepherd", "Yahweh is my shepherd");
  const yahweh = tokens.find((t) => t.text === "Yahweh");
  const shepherd = tokens.find((t) => t.text === "shepherd");
  assert.equal(yahweh?.isDifferent, true);
  assert.equal(shepherd?.isDifferent, false);
});

test("getShareCanvasDimensions returns crisp high-resolution sizes for all ratios", () => {
  assert.deepEqual(getShareCanvasDimensions("square"), { width: 1080, height: 1080 });
  assert.deepEqual(getShareCanvasDimensions("story"), { width: 1080, height: 1920 });
  assert.deepEqual(getShareCanvasDimensions("wide"), { width: 1600, height: 900 });
});

test("wrapCanvasText wraps long sentences cleanly within maxWidth", () => {
  const lines = wrapCanvasText((t) => t.length * 10, "Living water springs up to eternal life", 160);
  assert.ok(lines.length >= 2);
  for (const line of lines) {
    assert.ok(line.length * 10 <= 160);
  }
});

test("formatMultiVersionCopyText formats labeled comparison blocks", () => {
  const out = formatMultiVersionCopyText("John 3:16", [
    { code: "WEB", text: "For God so loved the world" },
    { code: "KJV", text: "For God so loved the world" },
  ]);
  assert.match(out, /John 3:16/);
  assert.match(out, /\[WEB\]/);
  assert.match(out, /\[KJV\]/);
});
