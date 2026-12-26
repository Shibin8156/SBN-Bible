import test from "node:test";
import assert from "node:assert/strict";
import { parseApiBibleChapterPayload, parseImportedBibleFile } from "./bsi-bible-parser.ts";

test("parseApiBibleChapterPayload extracts headings and verses from API.Bible JSON trees", () => {
  const payload = {
    data: {
      content: [
        {
          name: "para",
          type: "tag",
          attrs: { style: "s1" },
          items: [{ type: "text", text: "യേശുവും ശമര്യസ്ത്രീയും" }],
        },
        {
          name: "para",
          type: "tag",
          attrs: { style: "p" },
          items: [
            { name: "verse", type: "tag", attrs: { number: "1" }, items: [] },
            { type: "text", text: "കർത്താവു അറിഞ്ഞപ്പോൾ " },
            { name: "verse", type: "tag", attrs: { number: "2" }, items: [] },
            { type: "text", text: "യേശു തന്നേ സ്നാനം കഴിപ്പിച്ചില്ല." },
          ],
        },
      ],
    },
  };

  const verses = parseApiBibleChapterPayload(payload, "JHN", 4);
  assert.equal(verses.length, 2);
  assert.equal(verses[0].verse, 1);
  assert.equal(verses[0].verseKey, "JHN.4.1");
  assert.equal(verses[0].sectionHeading, "യേശുവും ശമര്യസ്ത്രീയും");
  assert.equal(verses[0].text, "കർത്താവു അറിഞ്ഞപ്പോൾ");
  assert.equal(verses[1].verse, 2);
  assert.equal(verses[1].text, "യേശു തന്നേ സ്നാനം കഴിപ്പിച്ചില്ല.");
});

test("parseImportedBibleFile parses USFM chapters and strips inline markers", () => {
  const usfm = `
\\id JHN
\\c 4
\\s1 ശമര്യസ്ത്രീ
\\p
\\v 4 അവൻ \\w ശമര്യയിൽ|strong="G4540"\\w* കൂടി കടന്നുപോകേണ്ടിവന്നു.
\\v 5 അങ്ങനെ അവൻ \\add സുഖാർ\\add* എന്ന പട്ടണത്തിൽ എത്തി.
\\q1 \\f + 4:5 കുറിപ്പ് \\f* യാക്കോബിന്റെ നിലത്തിനരികെ എത്തി.
`;

  const bundle = parseImportedBibleFile(usfm, "ml-bsi");
  assert.ok(bundle);
  assert.equal(bundle.translationId, "ml-bsi");
  assert.equal(bundle.totalVerses, 2);
  assert.equal(bundle.chapters.length, 1);
  assert.equal(bundle.chapters[0].bookId, "JHN");
  assert.equal(bundle.chapters[0].chapter, 4);
  assert.equal(bundle.chapters[0].verses[0].sectionHeading, "ശമര്യസ്ത്രീ");
  assert.equal(
    bundle.chapters[0].verses[0].text,
    "അവൻ ശമര്യയിൽ കൂടി കടന്നുപോകേണ്ടിവന്നു."
  );
  assert.equal(
    bundle.chapters[0].verses[1].text,
    "അങ്ങനെ അവൻ സുഖാർ എന്ന പട്ടണത്തിൽ എത്തി. യാക്കോബിന്റെ നിലത്തിനരികെ എത്തി."
  );
});

test("parseImportedBibleFile parses JSON bundles with fallback translationId", () => {
  const json = JSON.stringify({
    verses: [
      { bookId: "JHN", chapter: 3, verse: 16, text: "തന്റെ ഏകജാതനായ പുത്രനെ നല്കുവാൻ തക്കവണ്ണം" },
    ],
  });

  const bundle = parseImportedBibleFile(json, "ml-bsi");
  assert.ok(bundle);
  assert.equal(bundle.translationId, "ml-bsi");
  assert.equal(bundle.totalVerses, 1);
  assert.equal(bundle.chapters[0].verses[0].verseKey, "JHN.3.16");
});
