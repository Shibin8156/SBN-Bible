import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildBibleSearchIndex,
  buildBibleSearchIndexAsync,
  findHighlightedParts,
  malayalamToPhonetic,
  normalizeMalayalamSearchText,
  normalizePhoneticLatin,
  parseBibleVerseQueryRef,
  searchBibleVerses,
  type BibleCorpusRow,
} from "./bible-search";
import { loadBibleSearchIndex, loadBibleSearchIndexAsync } from "./bible-search-store";

const SAMPLE_ROWS: BibleCorpusRow[] = [
  [
    "JHN",
    3,
    16,
    "For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.",
    "തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിനു ദൈവം തന്റെ ഏകജാതനായ പുത്രനെ നൽകുവാൻ തക്കവണ്ണം ലോകത്തെ അത്രയ്ക്കു സ്നേഹിച്ചു.",
  ],
  [
    "1JN",
    4,
    8,
    "He who doesn't love doesn't know God, for God is love.",
    "സ്നേഹിക്കാത്തവൻ ദൈവത്തെ അറിഞ്ഞിട്ടില്ല; ദൈവം സ്നേഹം തന്നെ.",
  ],
  [
    "PSA",
    23,
    1,
    "Yahweh is my shepherd; I shall lack nothing.",
    "യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്ക് ഒരു കുറവും ഉണ്ടാകുകയില്ല.",
  ],
  [
    "JHN",
    10,
    11,
    "I am the good shepherd. The good shepherd lays down his life for the sheep.",
    "ഞാൻ നല്ല ഇടയൻ ആകുന്നു; നല്ല ഇടയൻ ആടുകൾക്കുവേണ്ടി തന്റെ ജീവനെ കൊടുക്കുന്നു.",
  ],
  [
    "EPH",
    2,
    8,
    "for by grace you have been saved through faith, and that not of yourselves; it is the gift of God,",
    "വിശ്വാസത്താലുള്ള കൃപയാലല്ലോ നിങ്ങൾ രക്ഷിക്കപ്പെട്ടിരിക്കുന്നത്; അതിനും നിങ്ങൾ കാരണമല്ല, അതു ദൈവത്തിന്റെ ദാനം തന്നേ.",
  ],
];

test("malayalamToPhonetic and normalizePhoneticLatin align Malayalam words with Manglish variants", () => {
  assert.equal(malayalamToPhonetic("സ്നേഹം"), normalizePhoneticLatin("sneham"));
  assert.equal(malayalamToPhonetic("സ്നേഹിച്ചു"), normalizePhoneticLatin("snehichu"));
  assert.equal(malayalamToPhonetic("വിശ്വാസം"), normalizePhoneticLatin("vishwasam"));
  assert.equal(malayalamToPhonetic("വിശ്വാസം"), normalizePhoneticLatin("viswasam"));
  assert.equal(malayalamToPhonetic("ദൈവം"), normalizePhoneticLatin("daivam"));
  assert.equal(malayalamToPhonetic("കർത്താവു"), normalizePhoneticLatin("karthav"));
  assert.equal(malayalamToPhonetic("കൃപ"), normalizePhoneticLatin("krupa"));
  assert.equal(malayalamToPhonetic("കൃപ"), normalizePhoneticLatin("kripa"));
  assert.equal(malayalamToPhonetic("നല്ല ഇടയൻ"), normalizePhoneticLatin("nalla idayan"));
});

test("searchBibleVerses supports English words, partial words, Manglish, Malayalam, and verse refs", () => {
  const index = buildBibleSearchIndex(SAMPLE_ROWS);

  const loveHits = searchBibleVerses(index, { query: "love" });
  assert.equal(loveHits.items[0].verseKey, "1JN.4.8");
  assert.ok(loveHits.items.some((h) => h.verseKey === "JHN.3.16"));

  const snehamHits = searchBibleVerses(index, { query: "sneham" });
  assert.equal(snehamHits.items[0].verseKey, "1JN.4.8");
  assert.ok(
    snehamHits.items.some((h) => h.verseKey === "JHN.3.16"),
    "sneham stem should match സ്നേഹിച്ചു in John 3:16"
  );

  const partialHits = searchBibleVerses(index, { query: "sheph" });
  assert.ok(partialHits.items.some((h) => h.verseKey === "PSA.23.1"));
  assert.ok(partialHits.items.some((h) => h.verseKey === "JHN.10.11"));

  const phraseManglish = searchBibleVerses(index, { query: "nalla idayan" });
  assert.equal(phraseManglish.items[0].verseKey, "JHN.10.11");

  const mlExact = searchBibleVerses(index, { query: normalizeMalayalamSearchText("കൃപ") });
  assert.equal(mlExact.items[0].verseKey, "EPH.2.8");

  const refQuery = parseBibleVerseQueryRef("യോഹന്നാൻ 3:16");
  assert.equal(refQuery?.book.id, "JHN");
  assert.equal(refQuery?.chapter, 3);
  assert.equal(refQuery?.verseStart, 16);

  const refHits = searchBibleVerses(index, { query: "John 3:16" });
  assert.equal(refHits.detectedMode, "ref");
  assert.equal(refHits.items[0].verseKey, "JHN.3.16");
});

test("findHighlightedParts highlights exact English matches and Manglish-matched Malayalam words", () => {
  const enSegs = findHighlightedParts("Love never fails", "love", "en");
  assert.equal(enSegs[0].text, "Love");
  assert.equal(enSegs[0].highlight, true);

  const mlFromManglish = findHighlightedParts("ദൈവം ലോകത്തെ സ്നേഹിച്ചു.", "sneham", "ml");
  const highlighted = mlFromManglish.filter((s) => s.highlight).map((s) => s.text);
  assert.deepEqual(highlighted, ["സ്നേഹിച്ചു."]);
});

test("real 66-book parallel Bible corpus loads cleanly and resolves Manglish + English searches", () => {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const baseDir = path.resolve(__dirname, "..", "..");
  const index = loadBibleSearchIndex(baseDir);
  assert.ok(index, "data/bible-corpus-parallel.json.gz should load");
  assert.ok(index.verses.length > 31000);

  const snehamRes = searchBibleVerses(index, { query: "sneham", limit: 30 });
  assert.ok(snehamRes.total >= 50);
  assert.ok(snehamRes.items.some((h) => h.verseKey === "1JN.4.8" || h.verseKey === "JHN.3.16"));

  const shephRes = searchBibleVerses(index, { query: "good shepherd", scope: "gospels" });
  assert.ok(shephRes.items.some((h) => h.verseKey === "JHN.10.11"));

  const kjvRemembered = searchBibleVerses(index, {
    query: "the lord is my shepherd i shall not want",
  });
  assert.equal(kjvRemembered.items[0]?.verseKey, "PSA.23.1");

  const nivRemembered = searchBibleVerses(index, {
    query: "for i know the plans i have for you",
  });
  assert.equal(nivRemembered.items[0]?.verseKey, "JER.29.11");

  const typoQuery = searchBibleVerses(index, { query: "shepard lack nothing" });
  assert.equal(typoQuery.items[0]?.verseKey, "PSA.23.1");

  const mlPartialCompound = searchBibleVerses(index, {
    query: "യഹോവ എന്റെ ഇടയൻ കുറവുണ്ടാകയില്ല",
  });
  assert.equal(mlPartialCompound.items[0]?.verseKey, "PSA.23.1");
});

test("normalizeMalayalamSearchText unifies chillu-n+ra (ൻ്റ / ൻറ / ന്റെ) variants", () => {
  assert.equal(normalizeMalayalamSearchText("എൻ്റെ"), "എന്റെ");
  assert.equal(normalizeMalayalamSearchText("എൻറെ"), "എന്റെ");
  assert.equal(normalizeMalayalamSearchText("എന്റെ"), "എന്റെ");
  assert.equal(malayalamToPhonetic("എൻറെ"), "ente");
});

test("buildBibleSearchIndexAsync and loadBibleSearchIndexAsync match sync indexing without blocking", async () => {
  const syncIndex = buildBibleSearchIndex(SAMPLE_ROWS);
  const asyncIndex = await buildBibleSearchIndexAsync(SAMPLE_ROWS, undefined, 2);
  assert.equal(asyncIndex.verses.length, syncIndex.verses.length);
  assert.deepEqual(
    searchBibleVerses(asyncIndex, { query: "sneham" }).items.map((i) => i.verseKey),
    searchBibleVerses(syncIndex, { query: "sneham" }).items.map((i) => i.verseKey)
  );

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const baseDir = path.resolve(__dirname, "..", "..");
  const realAsync = await loadBibleSearchIndexAsync(baseDir);
  assert.ok(realAsync && realAsync.verses.length > 31000);
});

