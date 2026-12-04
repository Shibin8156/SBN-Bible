import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPatternEventsLexicalSchema,
  buildPatternIntroRefsSchema,
  normalizePatternStudy,
  normalizeStudyResult,
  PATTERN_THEOLOGY_SUMMARY_SCHEMA,
  STUDY_CORE_SCHEMA,
  STUDY_FULL_SCHEMA,
  STUDY_OBSERVATION_CONTEXT_SCHEMA,
  STUDY_SYNTHESIS_SCHEMA,
} from "./generative-study-schemas";

test("STUDY_FULL_SCHEMA orders all 20 sections sequentially from introduction to knowledgeCheck", () => {
  const keys = Object.keys(STUDY_FULL_SCHEMA.properties);
  const expectedOrder = [
    "introduction",
    "observation",
    "verseByVerse",
    "originalLanguageStudy",
    "grammarAndTranslationNotes",
    "historicalCulturalBackground",
    "placesAndGeography",
    "literaryContext",
    "fiveQuestionLens",
    "interpretation",
    "testamentConnections",
    "crossReferences",
    "christCentredStudy",
    "theologicalInsights",
    "patternsAndSymbols",
    "characterStudies",
    "consolidatedTable",
    "visualExploration",
    "practicalApplication",
    "reflectionQuestions",
    "meditationAndMemorization",
    "finalSummary",
    "closingPrayer",
    "knowledgeCheck",
    "references",
  ];
  let prevIdx = -1;
  for (const field of expectedOrder) {
    const idx = keys.indexOf(field);
    assert.ok(idx > prevIdx, `Expected "${field}" to appear after previous section in schema`);
    prevIdx = idx;
  }
});

test("split study schemas remain distinct and normalizeStudyResult handles 20 sections + legacy partials", () => {
  assert.ok(STUDY_CORE_SCHEMA.required.includes("fiveQuestionLens"));
  assert.ok(STUDY_OBSERVATION_CONTEXT_SCHEMA.required.includes("observation"));
  assert.ok(STUDY_SYNTHESIS_SCHEMA.required.includes("interpretation"));

  const fullPayload = {
    title: "Living Water at Sychar",
    passageOrTopic: "John 4:14",
    introduction: {
      mainTheme: "Living Water",
      centralMessage: "Christ gives eternal satisfaction.",
      passagePurpose: "Reveal Messiahship to Samaria",
      keyVerse: "John 4:14",
      briefSummary: "Jesus contrasts well water with the Spirit.",
      bibleWideImportance: "Fulfills Isaiah 12 & Jeremiah 2.",
      majorDivisions: [{ divisionTitle: "Living Water", verseRange: "4:7-15", summary: "Dialogue at well." }],
    },
    fiveQuestionLens: {
      originalLanguageSays: "Hydor zon evokes spring-fed flowing water.",
      originalAudienceUnderstood: "Contrast with stagnant cisterns.",
      oldTestamentConnection: "Jeremiah 2:13 fountain of living waters.",
      revealsAboutJesus: "He gives the Spirit that satisfies eternal thirst.",
      howShouldThisChangeMe: "Draw daily from Christ rather than broken cisterns.",
    },
    observation: {
      who: "Jesus and the Samaritan woman",
      what: "Offer of eternal living water",
      when: "Noon during a journey through Samaria",
      where: "Jacob's Well in Sychar",
      why: "To reveal Messiahship across cultural barriers",
      how: "Through an interactive dialogue",
      commandsPromisesWarnings: ["Promise: never thirst again"],
      keyWords: [],
    },
    verseByVerse: [
      {
        verseRef: "John 4:14",
        bibleText: "whoever drinks of the water that I will give him will never be thirsty again.",
        simpleMeaningEn: "Jesus offers permanent spiritual life.",
        malayalamExplanation: "യേശു നൽകുന്ന ജീവജലം കുടിക്കുന്നവർക്ക് ഒരിക്കലും ആത്മീയ ദാഹം ഉണ്ടാകുകയില്ല.",
        context: "Response to the Samaritan woman's question.",
        detailedInterpretation: "Points to the indwelling Holy Spirit.",
        importantWords: "living water (hydor zon)",
        crossReferences: "John 7:37-39",
        practicalLesson: "Seek lasting joy in Christ.",
      },
    ],
    originalLanguageStudy: [
      {
        originalWord: "ὕδωρ ζῶν",
        transliteration: "hydor zon",
        strongsId: "G5204 / G2198",
        basicMeaning: "flowing spring water",
        contextualMeaning: "eternal Spirit-given life",
        relatedUsage: "John 7:38",
        significance: "Contrasts stagnant cisterns with fresh spring life.",
      },
    ],
    knowledgeCheck: [
      {
        category: "Passage",
        question: "Where did Jesus meet the Samaritan woman?",
        options: ["Jerusalem", "Jacob's Well", "Capernaum", "Nazareth"],
        correctIndex: 1,
        explanation: "John 4:6 places the encounter at Jacob's Well near Sychar.",
      },
      {
        category: "Bounds",
        question: "Clamp invalid index safely",
        options: ["A", "B"],
        correctIndex: 99,
        explanation: "Out-of-range index defaults to 0.",
      },
      {
        category: "Invalid",
        question: "",
        options: ["OnlyOne"],
        correctIndex: 0,
        explanation: "Should be filtered out.",
      },
    ],
    meditationAndMemorization: {
      keyVerseRef: "John 4:14",
      keyVerseText: "Whoever drinks of the water that I will give him will never thirst.",
      malayalamExplanation: "ക്രിസ്തു നൽകുന്ന നിത്യജീവന്റെ ഉറവയെക്കുറിച്ചുള്ള വാഗ്ദാനം.",
      memorizationMethod: "Phrase-by-phrase",
      revisionSchedule: "Daily for 7 days",
    },
    closingPrayer: "Lord Jesus, grant us this living water daily.",
  };

  const normalized = normalizeStudyResult(fullPayload, "JHN.4.14", "en-web", "en");
  assert.equal(normalized.title, "Living Water at Sychar");
  assert.equal(normalized.studyLanguage, "en");
  assert.equal(normalized.translationUsed, "EN-WEB");
  assert.equal(normalized.introduction.majorDivisions.length, 1);
  assert.equal(normalized.observation.where, "Jacob's Well in Sychar");
  assert.equal(normalized.verseByVerse[0].malayalamExplanation.includes("യേശു"), true);
  assert.equal(normalized.originalLanguageStudy[0].strongsId, "G5204 / G2198");
  assert.equal(normalized.knowledgeCheck.length, 2);
  assert.equal(normalized.knowledgeCheck[0].correctIndex, 1);
  assert.equal(normalized.knowledgeCheck[1].correctIndex, 0);
  assert.equal(normalized.closingPrayer, "Lord Jesus, grant us this living water daily.");
  assert.deepEqual(normalized.crossReferences, []);
});

test("split pattern schemas adapt cleanly for English and Malayalam and normalize incremental patches", () => {
  const introEn = buildPatternIntroRefsSchema(false);
  const introMl = buildPatternIntroRefsSchema(true);
  const eventsMl = buildPatternEventsLexicalSchema(true);

  assert.ok(introEn.properties.introduction.required.includes("titleEn"));
  assert.ok(introMl.properties.introduction.required.includes("titleMl"));
  assert.ok(eventsMl.properties.individualEventStudies.items.required.includes("titleMl"));
  assert.ok(PATTERN_THEOLOGY_SUMMARY_SCHEMA.required.includes("summary"));

  const partial = normalizePatternStudy(
    {
      categoryId: "numbers",
      testamentScope: "OT & NT",
      primaryEvidenceClass: "Recurring Biblical Pattern",
      introduction: {
        titleEn: "The Pattern of Forty Days",
        centralQuestionEn: "Why does 40 recur during testing?",
        shortIntroEn: "From Noah to Jesus, 40 marks covenant preparation.",
        whyImportant: "Shows Christ succeeded where Israel stumbled.",
        mainPassageRef: "Matthew 4:2",
        mainPassageBookSlug: "matthew",
        mainPassageChapter: 4,
        mainPassageVerse: 2,
      },
      bibleReferences: [
        {
          bookSlug: "exodus",
          chapter: 34,
          verseStart: 28,
          referenceLabel: "Exodus 34:28",
          testament: "OT",
          chronologicalStage: "Sinai",
          englishText: "Moses was there forty days and forty nights.",
          explanationEn: "Preparation for covenant tablets.",
        },
      ],
    },
    "40 days",
    "numbers",
    "en",
    "ai-pattern-fixed"
  );

  assert.equal(partial.id, "ai-pattern-fixed");
  assert.equal(partial.bibleReferences.length, 1);
  assert.equal(partial.visualData.timelineNodes.length, 1);
  assert.equal(partial.introduction.mainPassageBookSlug, "matthew");
});
