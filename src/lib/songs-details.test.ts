import test from "node:test";
import assert from "node:assert/strict";
import { buildSongDetailFields, sanitizeSafeExternalUrl } from "./songs-details.ts";

test("sanitizeSafeExternalUrl allows http/https URLs and rejects unsafe or malformed strings", () => {
  assert.equal(
    sanitizeSafeExternalUrl(" https://www.youtube.com/watch?v=cLfwXzN4pdI "),
    "https://www.youtube.com/watch?v=cLfwXzN4pdI"
  );
  assert.equal(sanitizeSafeExternalUrl("http://youtu.be/abc123"), "http://youtu.be/abc123");
  assert.equal(sanitizeSafeExternalUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeSafeExternalUrl("data:text/html,hi"), null);
  assert.equal(sanitizeSafeExternalUrl(""), null);
  assert.equal(sanitizeSafeExternalUrl(null), null);
});

test("buildSongDetailFields returns category, key, author, slides without title", () => {
  const fields = buildSongDetailFields(
    {
      categoryLabelEn: "Malayalam",
      categoryLabelMl: "മലയാളം",
      key: "F#-6/8",
      author: "Shaiju George",
    },
    4,
    "en"
  );

  assert.deepEqual(
    fields.map((f) => f.id),
    ["category", "key", "author", "slides"]
  );
  assert.equal(fields[0]?.value, "Malayalam");
  assert.equal(fields[1]?.value, "F#-6/8");
  assert.equal(fields[2]?.value, "Shaiju George");
  assert.equal(fields[3]?.value, "4");
});

test("buildSongDetailFields omits empty optional fields and supports Malayalam labels", () => {
  const fields = buildSongDetailFields(
    {
      categoryLabelEn: "Sunday School",
      categoryLabelMl: "സൺഡേ സ്കൂൾ",
      key: "  ",
      author: "",
    },
    2,
    "ml"
  );

  assert.deepEqual(
    fields.map((f) => f.id),
    ["category", "slides"]
  );
  assert.equal(fields[0]?.label, "വിഭാഗം");
  assert.equal(fields[0]?.value, "സൺഡേ സ്കൂൾ");
  assert.equal(fields[1]?.label, "ഭാഗങ്ങൾ");
  assert.equal(fields[1]?.value, "2");
});
