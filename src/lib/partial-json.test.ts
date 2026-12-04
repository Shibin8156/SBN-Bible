import test from "node:test";
import assert from "node:assert/strict";
import { parsePartialTopLevelObject } from "./partial-json.ts";

test("parsePartialTopLevelObject returns null before first top-level property finishes", () => {
  assert.equal(parsePartialTopLevelObject('{"title":"In progress'), null);
});

test("parsePartialTopLevelObject extracts completed top-level keys ignoring commas in strings and nested objects", () => {
  const partial =
    '```json\n{"title":"John 3:16, Love","fiveQuestionLens":{"a":"x, y","b":[1,2]},"observation":{"who":"Jesus","what":"partially streamed';
  const res = parsePartialTopLevelObject(partial);
  assert.ok(res);
  assert.equal(res.done, false);
  assert.equal(res.keyCount, 2);
  assert.equal(res.object.title, "John 3:16, Love");
  assert.deepEqual(res.object.fiveQuestionLens, { a: "x, y", b: [1, 2] });
});

test("parsePartialTopLevelObject marks done when final closing brace arrives", () => {
  const full = '{"title":"Done","summary":{"text":"Completed"}}';
  const res = parsePartialTopLevelObject(full);
  assert.ok(res);
  assert.equal(res.done, true);
  assert.equal(res.keyCount, 2);
  assert.equal(res.object.summary.text, "Completed");
});
