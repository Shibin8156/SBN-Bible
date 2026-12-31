import test from "node:test";
import assert from "node:assert/strict";
import {
  detectVoiceVerseCandidates,
  suggestBibleQueryTypoFix,
} from "./voice-verse-parser.ts";

test("detectVoiceVerseCandidates resolves spoken English scripture references", () => {
  const matches = detectVoiceVerseCandidates("Turn with me to Psalm twenty-three verse one");
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].kind, "named");
  assert.equal(matches[0].bookSlug, "psalms");
  assert.equal(matches[0].chapter, 23);
  assert.equal(matches[0].verse, 1);
});

test("detectVoiceVerseCandidates resolves Malayalam references", () => {
  const matches = detectVoiceVerseCandidates("ഉല്പത്തി 1:1 വായിക്കാം");
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].kind, "named");
  assert.equal(matches[0].bookSlug, "genesis");
  assert.equal(matches[0].chapter, 1);
  assert.equal(matches[0].verse, 1);
});

test("detectVoiceVerseCandidates resolves story and sermon topic clues", () => {
  const matches = detectVoiceVerseCandidates(
    "Remember the shepherd boy with a sling and five smooth stones"
  );
  assert.ok(matches.some((c) => c.kind === "story" && c.bookSlug === "1-samuel" && c.chapter === 17));
});

test("suggestBibleQueryTypoFix recovers common misspelled Bible references", () => {
  assert.equal(suggestBibleQueryTypoFix("Johhn 3:16"), "John 3:16");
  assert.equal(suggestBibleQueryTypoFix("Genisis 1:1"), "Genesis 1:1");
  assert.equal(suggestBibleQueryTypoFix("Pslm 23:1"), "Psalms 23:1");
  assert.equal(suggestBibleQueryTypoFix("John 3:16"), null);
});

test("Malayalam natural sermon sentences: Gospel genitive + ordinal chapter & verse", () => {
  const m1 = detectVoiceVerseCandidates(
    "യോഹന്നാന്റെ സുവിശേഷം മൂന്നാം അധ്യായം പതിനാറാം വാക്യം നമുക്ക് വായിക്കാം"
  );
  assert.ok(m1.some((c) => c.bookSlug === "john" && c.chapter === 3 && c.verse === 16));

  const m2 = detectVoiceVerseCandidates(
    "വിശുദ്ധ മത്തായിയുടെ സുവിശേഷത്തിൽ അഞ്ചാം അദ്ധ്യായം മൂന്നാം വാക്യം"
  );
  assert.ok(m2.some((c) => c.bookSlug === "matthew" && c.chapter === 5 && c.verse === 3));
});

test("Malayalam epistle phrasing with ordinal book & verse range", () => {
  const m = detectVoiceVerseCandidates(
    "കൊരിന്ത്യർക്ക് എഴുതിയ ഒന്നാം ലേഖനം പതിമൂന്നാം അധ്യായം നാലു മുതൽ ഏഴു വരെയുള്ള വാക്യങ്ങൾ"
  );
  assert.ok(
    m.some(
      (c) =>
        c.bookSlug === "1-corinthians" &&
        c.chapter === 13 &&
        c.verse === 4 &&
        c.endVerse === 7
    )
  );
});

test("Malayalam large spoken numbers (23, 28, 91, 103, 119, 139, 150)", () => {
  const r28 = detectVoiceVerseCandidates("റോമർ എട്ടാം അധ്യായം ഇരുപത്തിയെട്ടാം വാക്യം");
  assert.ok(r28.some((c) => c.bookSlug === "romans" && c.chapter === 8 && c.verse === 28));

  const p23 = detectVoiceVerseCandidates("സങ്കീർത്തനം ഇരുപത്തിമൂന്നിൽ നിന്ന് ഒന്നാം വാക്യം");
  assert.ok(p23.some((c) => c.bookSlug === "psalms" && c.chapter === 23 && c.verse === 1));

  const p91 = detectVoiceVerseCandidates("സങ്കീർത്തനം തൊണ്ണൂറ്റൊന്ന് വായിക്കാം");
  assert.ok(p91.some((c) => c.bookSlug === "psalms" && c.chapter === 91 && c.verse === 1));

  const p119 = detectVoiceVerseCandidates("സങ്കീർത്തനം നൂറ്റിപ്പത്തൊൻപത് നൂറ്റിയഞ്ച്");
  assert.ok(p119.some((c) => c.bookSlug === "psalms" && c.chapter === 119 && c.verse === 105));

  const p139 = detectVoiceVerseCandidates("സങ്കീർത്തനം നൂറ്റിമുപ്പത്തിയൊൻപത് പതിനാല്");
  assert.ok(p139.some((c) => c.bookSlug === "psalms" && c.chapter === 139 && c.verse === 14));

  const p150 = detectVoiceVerseCandidates("സങ്കീർത്തനം നൂറ്റിയൻപത് ഒന്നാം വാക്യം");
  assert.ok(p150.some((c) => c.bookSlug === "psalms" && c.chapter === 150 && c.verse === 1));
});

test("Malayalam colloquial connectors, digits with suffixes, reversed order, and Manglish", () => {
  const c1 = detectVoiceVerseCandidates("യോഹന്നാൻ മൂന്നേ പതിനാറ്");
  assert.ok(c1.some((c) => c.bookSlug === "john" && c.chapter === 3 && c.verse === 16));

  const c2 = detectVoiceVerseCandidates("റോമർ 8-ന്റെ 28");
  assert.ok(c2.some((c) => c.bookSlug === "romans" && c.chapter === 8 && c.verse === 28));

  const c3 = detectVoiceVerseCandidates("സങ്കീർത്തനങ്ങൾ 23ൽ 1");
  assert.ok(c3.some((c) => c.bookSlug === "psalms" && c.chapter === 23 && c.verse === 1));

  const c4 = detectVoiceVerseCandidates("മൂന്നാം അധ്യായം പതിനാറാം വാക്യം യോഹന്നാൻ");
  assert.ok(c4.some((c) => c.bookSlug === "john" && c.chapter === 3 && c.verse === 16));

  const c5 = detectVoiceVerseCandidates("yohannan 3 16");
  assert.ok(c5.some((c) => c.bookSlug === "john" && c.chapter === 3 && c.verse === 16));

  const c6 = detectVoiceVerseCandidates("സങ്കീർത്തനം ൨൩:൧");
  assert.ok(c6.some((c) => c.bookSlug === "psalms" && c.chapter === 23 && c.verse === 1));

  // Multiple verses in one spoken sentence
  const multi = detectVoiceVerseCandidates("യോഹന്നാൻ 3:16 ഉം റോമർ 8:28 ഉം വായിക്കാം");
  assert.ok(multi.some((c) => c.bookSlug === "john" && c.chapter === 3 && c.verse === 16));
  assert.ok(multi.some((c) => c.bookSlug === "romans" && c.chapter === 8 && c.verse === 28));
});

test("Malayalam numbered books & alternate spellings (1 Peter, 2 Timothy, Isaiah, Revelation)", () => {
  const m1 = detectVoiceVerseCandidates("ഒന്നാം പത്രോസ് അഞ്ചാം അധ്യായം ഏഴാം വാക്യം");
  assert.ok(m1.some((c) => c.bookSlug === "1-peter" && c.chapter === 5 && c.verse === 7));

  const m2 = detectVoiceVerseCandidates("രണ്ട് തിമോത്തിയോസ് മൂന്നാം അധ്യായം പതിനാറ്");
  assert.ok(m2.some((c) => c.bookSlug === "2-timothy" && c.chapter === 3 && c.verse === 16));

  const m3 = detectVoiceVerseCandidates("യെശയ്യാവ് നാല്പത്തിയൊന്ന് പത്ത്");
  assert.ok(m3.some((c) => c.bookSlug === "isaiah" && c.chapter === 41 && c.verse === 10));

  const m4 = detectVoiceVerseCandidates("വെളിപാട് 21:4 വായിക്കാം");
  assert.ok(m4.some((c) => c.bookSlug === "revelation" && c.chapter === 21 && c.verse === 4));
});

test("Malayalam legacy ZWJ chillu normalization matches cleanly", () => {
  // "യോഹന്നാൻ" encoded with legacy virama + ZWJ (ന്\u200d)
  const legacyJohn = "യോഹന്നാ\u0d28\u0d4d\u200d 3:16 വായിക്കാം";
  const m = detectVoiceVerseCandidates(legacyJohn);
  assert.ok(m.some((c) => c.bookSlug === "john" && c.chapter === 3 && c.verse === 16));
});

test("Malayalam sermon story, quote & theme clues match naturally", () => {
  const cases: Array<[string, string, number]> = [
    ["അത്യുന്നതന്റെ മറവിൽ വസിക്കുന്നവൻ സർവ്വശക്തന്റെ നിഴലിൽ പാർക്കും", "psalms", 91],
    ["ഭയപ്പെടേണ്ട ഞാൻ നിന്നോടുകൂടെയുണ്ട് എന്ന് കർത്താവ് പറഞ്ഞു", "isaiah", 41],
    ["നിങ്ങളുടെ സകല ചിന്താഭാരവും അവന്റെ മേൽ ഇടുവിൻ", "1-peter", 5],
    ["എന്നെ ശക്തനാക്കുന്നവൻ മുഖാന്തരം സകലവും ചെയ്യാൻ കഴിയും", "philippians", 4],
    ["സക്കായി അത്തിമരത്തിൽ കയറി യേശുവിനെ കണ്ടു", "luke", 19],
    ["ദൈവം നമ്മുടെ സങ്കേതവും ബലവും ആകുന്നു", "psalms", 46],
    ["നിന്റെ വചനം എന്റെ കാലിനു ദീപവും പാതയ്ക്കു പ്രകാശവും", "psalms", 119],
    ["ആദിയിൽ വചനം ഉണ്ടായിരുന്നു", "john", 1],
    ["യേശുക്രിസ്തു ഇന്നലെയും ഇന്നും എന്നേക്കും അനന്യൻ", "hebrews", 13],
    ["അവന്റെ അടിപ്പിണരുകളാൽ നമുക്കു സൗഖ്യം വന്നിരിക്കുന്നു", "isaiah", 53],
    ["എന്റെ കൃപ നിനക്കു മതി എന്ന് കർത്താവ് പറഞ്ഞു", "2-corinthians", 12],
    ["ഇതാ ഞാൻ വാതിൽക്കൽ നിന്നു മുട്ടുന്നു", "revelation", 3],
  ];

  for (const [sentence, expectedBook, expectedChapter] of cases) {
    const found = detectVoiceVerseCandidates(sentence);
    assert.ok(
      found.some((c) => c.bookSlug === expectedBook && c.chapter === expectedChapter),
      `Expected ${expectedBook} ${expectedChapter} for "${sentence}", got: ${JSON.stringify(found)}`
    );
  }
});

test("Malayalam Psalm-chapter-first phrasing & consecutive -ഉം verse range without duplicate :1", () => {
  const psalmFirst = detectVoiceVerseCandidates("ദാവീദിന്റെ 23-ാം സങ്കീർത്തനം");
  assert.ok(psalmFirst.some((c) => c.bookSlug === "psalms" && c.chapter === 23 && c.verse === 1));

  const provUm = detectVoiceVerseCandidates("സദൃശവാക്യങ്ങൾ മൂന്നിന്റെ അഞ്ചും ആറും");
  assert.equal(provUm.length, 1);
  assert.equal(provUm[0].bookSlug, "proverbs");
  assert.equal(provUm[0].chapter, 3);
  assert.equal(provUm[0].verse, 5);
  assert.equal(provUm[0].endVerse, 6);
});

test("All 66 canonical Bible books resolve accurately from spoken Malayalam", async () => {
  const { CANON_66 } = await import("../data/canon.ts");
  for (const book of CANON_66) {
    const ch = Math.min(2, book.chapterCount);
    const matches = detectVoiceVerseCandidates(`${book.nameMl} ${ch} ആം അധ്യായം 1 ആം വാക്യം`);
    assert.ok(
      matches.some((c) => c.bookSlug === book.slug && c.chapter === ch && c.verse === 1),
      `Missing Malayalam detection for ${book.slug} (${book.nameMl})`
    );
  }
});


