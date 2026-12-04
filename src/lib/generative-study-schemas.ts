import { Type } from "@google/genai";
import { findBookBySlugOrQuery } from "../data/canon.ts";
import type { EpistemicLevel, Locale, StudyResult } from "../types/bible.ts";
import type {
  DotGridMotif,
  EvidenceClass,
  PatternCategoryId,
  PatternStudy,
} from "../types/patterns.ts";

export const VALID_CATEGORY_IDS: PatternCategoryId[] = [
  "numbers",
  "themes",
  "symbols",
  "events",
  "prophecies",
  "characters",
  "locations",
  "periods",
  "contrasts",
  "hidden_connections",
];

export const VALID_EVIDENCE_CLASSES: EvidenceClass[] = [
  "Explicit Biblical Teaching",
  "Strong Biblical Connection",
  "Recurring Biblical Pattern",
  "Theological Interpretation",
  "Debated or Speculative Connection",
];

export const VALID_MOTIFS: DotGridMotif[] = [
  "number_forty",
  "number_seven",
  "number_twelve",
  "wilderness",
  "creation",
  "water",
  "lamb",
  "crossing",
  "servant",
  "covenant_bridge",
  "sanctuary",
  "three_days",
  "contrast_scales",
  "eden_city",
  "scroll_pattern",
];

export function canonicalizeEvidenceClass(val: unknown): EvidenceClass {
  const str = typeof val === "string" ? val.trim() : "";
  const exact = VALID_EVIDENCE_CLASSES.find((e) => e.toLowerCase() === str.toLowerCase());
  if (exact) return exact;
  if (/explicit/i.test(str)) return "Explicit Biblical Teaching";
  if (/strong|quote|cross/i.test(str)) return "Strong Biblical Connection";
  if (/theolog/i.test(str)) return "Theological Interpretation";
  if (/debated|speculat/i.test(str)) return "Debated or Speculative Connection";
  return "Recurring Biblical Pattern";
}

export function canonicalizeTestament(val: unknown): "OT" | "NT" {
  return typeof val === "string" && /NT|new/i.test(val) ? "NT" : "OT";
}

export function canonicalizeBookSlug(slugVal: unknown, fallbackLabel = ""): string {
  const s = typeof slugVal === "string" ? slugVal.trim() : "";
  const found =
    findBookBySlugOrQuery(s) ||
    findBookBySlugOrQuery(fallbackLabel.replace(/\d+.*$/, "").trim());
  return found?.slug || "john";
}

// ---------------------------------------------------------------------------
// Split Parallel Schemas for Study Mentor (/api/study/generate)
// Splitting 1 monolithic schema into 3 lean parallel schemas cuts total latency
// by ~3x and enables instant Stage 1 streaming within ~1.5-3s.
// ---------------------------------------------------------------------------

export const STUDY_CORE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    passageOrTopic: { type: Type.STRING },
    fiveQuestionLens: {
      type: Type.OBJECT,
      properties: {
        originalLanguageSays: { type: Type.STRING },
        originalAudienceUnderstood: { type: Type.STRING },
        oldTestamentConnection: { type: Type.STRING },
        revealsAboutJesus: { type: Type.STRING },
        howShouldThisChangeMe: { type: Type.STRING },
      },
      required: [
        "originalLanguageSays",
        "originalAudienceUnderstood",
        "oldTestamentConnection",
        "revealsAboutJesus",
        "howShouldThisChangeMe",
      ],
    },
    meditationAndMemorization: {
      type: Type.OBJECT,
      properties: {
        keyVerseRef: { type: Type.STRING },
        keyVerseText: { type: Type.STRING },
        memorizationMethod: { type: Type.STRING },
        revisionSchedule: { type: Type.STRING },
      },
      required: ["keyVerseRef", "keyVerseText", "memorizationMethod", "revisionSchedule"],
    },
  },
  required: ["title", "passageOrTopic", "fiveQuestionLens", "meditationAndMemorization"],
};

export const STUDY_OBSERVATION_CONTEXT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    observation: {
      type: Type.OBJECT,
      properties: {
        who: { type: Type.STRING },
        what: { type: Type.STRING },
        when: { type: Type.STRING },
        where: { type: Type.STRING },
        why: { type: Type.STRING },
        how: { type: Type.STRING },
        keyWords: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              originalScript: { type: Type.STRING },
              transliteration: { type: Type.STRING },
              lexicalVsContextual: { type: Type.STRING },
              sourceLexicon: { type: Type.STRING },
            },
            required: [
              "term",
              "originalScript",
              "transliteration",
              "lexicalVsContextual",
              "sourceLexicon",
            ],
          },
        },
      },
      required: ["who", "what", "when", "where", "why", "how", "keyWords"],
    },
    historicalCulturalBackground: {
      type: Type.OBJECT,
      properties: {
        periodAndPolitics: { type: Type.STRING },
        customsAndDailyLife: { type: Type.STRING },
        originalAudienceUnderstanding: { type: Type.STRING },
        epistemicNote: { type: Type.STRING },
      },
      required: [
        "periodAndPolitics",
        "customsAndDailyLife",
        "originalAudienceUnderstanding",
        "epistemicNote",
      ],
    },
    literaryContext: {
      type: Type.OBJECT,
      properties: {
        precedingAndFollowing: { type: Type.STRING },
        chapterAndBookPurpose: { type: Type.STRING },
        literaryGenreAndStructure: { type: Type.STRING },
      },
      required: [
        "precedingAndFollowing",
        "chapterAndBookPurpose",
        "literaryGenreAndStructure",
      ],
    },
  },
  required: ["observation", "historicalCulturalBackground", "literaryContext"],
};

export const STUDY_SYNTHESIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    interpretation: {
      type: Type.OBJECT,
      properties: {
        authorIntendedMeaning: { type: Type.STRING },
        majorInterpretations: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              viewpointName: { type: Type.STRING },
              summary: { type: Type.STRING },
              epistemicStatus: { type: Type.STRING },
            },
            required: ["viewpointName", "summary", "epistemicStatus"],
          },
        },
      },
      required: ["authorIntendedMeaning", "majorInterpretations"],
    },
    crossReferences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          reference: { type: Type.STRING },
          category: { type: Type.STRING },
          connectionStatus: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ["reference", "category", "connectionStatus", "explanation"],
      },
    },
    theologicalInsights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          doctrine: { type: Type.STRING },
          insight: { type: Type.STRING },
          attributedHistoricalVoice: { type: Type.STRING },
        },
        required: ["doctrine", "insight", "attributedHistoricalVoice"],
      },
    },
    practicalApplication: {
      type: Type.OBJECT,
      properties: {
        personal: { type: Type.STRING },
        familyAndChurch: { type: Type.STRING },
        practicalSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
        suggestedPrayer: { type: Type.STRING },
      },
      required: ["personal", "familyAndChurch", "practicalSteps", "suggestedPrayer"],
    },
    references: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          authorOrOrg: { type: Type.STRING },
          reliabilityTier: { type: Type.STRING },
        },
        required: ["title", "authorOrOrg", "reliabilityTier"],
      },
    },
  },
  required: [
    "interpretation",
    "crossReferences",
    "theologicalInsights",
    "practicalApplication",
    "references",
  ],
};

export const STUDY_FULL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    passageOrTopic: { type: Type.STRING },
    // 1. Introduction & Overview
    introduction: {
      type: Type.OBJECT,
      properties: {
        mainTheme: { type: Type.STRING },
        centralMessage: { type: Type.STRING },
        passagePurpose: { type: Type.STRING },
        keyVerse: { type: Type.STRING },
        briefSummary: { type: Type.STRING },
        bibleWideImportance: { type: Type.STRING },
        majorDivisions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              divisionTitle: { type: Type.STRING },
              verseRange: { type: Type.STRING },
              summary: { type: Type.STRING },
            },
          },
        },
      },
    },
    // 2. Biblical Observation
    observation: {
      type: Type.OBJECT,
      properties: {
        who: { type: Type.STRING },
        what: { type: Type.STRING },
        when: { type: Type.STRING },
        where: { type: Type.STRING },
        why: { type: Type.STRING },
        how: { type: Type.STRING },
        mainCharacters: { type: Type.STRING },
        importantEvents: { type: Type.STRING },
        commandsPromisesWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
        repeatedWordsAndIdeas: { type: Type.STRING },
        contrastsAndComparisons: { type: Type.STRING },
        causeAndEffect: { type: Type.STRING },
        passageChanges: { type: Type.STRING },
        explicitVsNotSaid: { type: Type.STRING },
        keyWords: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              originalScript: { type: Type.STRING },
              transliteration: { type: Type.STRING },
              lexicalVsContextual: { type: Type.STRING },
              sourceLexicon: { type: Type.STRING },
            },
          },
        },
      },
    },
    // 3. Verse-by-Verse Explanation (English + Malayalam)
    verseByVerse: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          verseRef: { type: Type.STRING },
          bibleText: { type: Type.STRING },
          simpleMeaningEn: { type: Type.STRING },
          malayalamExplanation: { type: Type.STRING },
          context: { type: Type.STRING },
          detailedInterpretation: { type: Type.STRING },
          importantWords: { type: Type.STRING },
          crossReferences: { type: Type.STRING },
          practicalLesson: { type: Type.STRING },
        },
      },
    },
    // 4. Original Language Study – Hebrew and Greek
    originalLanguageStudy: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          originalWord: { type: Type.STRING },
          transliteration: { type: Type.STRING },
          strongsId: { type: Type.STRING },
          basicMeaning: { type: Type.STRING },
          contextualMeaning: { type: Type.STRING },
          relatedUsage: { type: Type.STRING },
          significance: { type: Type.STRING },
        },
      },
    },
    grammarAndTranslationNotes: {
      type: Type.OBJECT,
      properties: {
        rootsAndForms: { type: Type.STRING },
        verbTensesAndGrammar: { type: Type.STRING },
        idiomsAndFigures: { type: Type.STRING },
        translationDifferences: { type: Type.STRING },
      },
    },
    // 5. Historical and Cultural Background + Places and Geography
    historicalCulturalBackground: {
      type: Type.OBJECT,
      properties: {
        periodAndPolitics: { type: Type.STRING },
        authorAndAudience: { type: Type.STRING },
        religiousPractices: { type: Type.STRING },
        customsAndDailyLife: { type: Type.STRING },
        socialStructure: { type: Type.STRING },
        historicalEvents: { type: Type.STRING },
        unfamiliarPractices: { type: Type.STRING },
        originalAudienceUnderstanding: { type: Type.STRING },
        epistemicNote: { type: Type.STRING },
      },
    },
    placesAndGeography: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          biblicalName: { type: Type.STRING },
          ancientName: { type: Type.STRING },
          modernName: { type: Type.STRING },
          presentCountryOrRegion: { type: Type.STRING },
          historicalSignificance: { type: Type.STRING },
          roleInPassage: { type: Type.STRING },
        },
      },
    },
    // 6. Literary Context and Biblical Structure
    literaryContext: {
      type: Type.OBJECT,
      properties: {
        precedingAndFollowing: { type: Type.STRING },
        chapterAndBookPurpose: { type: Type.STRING },
        fitsInChapterAndBook: { type: Type.STRING },
        literaryGenreAndStructure: { type: Type.STRING },
        literaryDevices: { type: Type.STRING },
        authorCentralArgument: { type: Type.STRING },
        originalAudienceUnderstanding: { type: Type.STRING },
      },
    },
    // 7. Interpretation – Deeper Biblical Meaning
    fiveQuestionLens: {
      type: Type.OBJECT,
      properties: {
        originalLanguageSays: { type: Type.STRING },
        originalAudienceUnderstood: { type: Type.STRING },
        oldTestamentConnection: { type: Type.STRING },
        revealsAboutJesus: { type: Type.STRING },
        howShouldThisChangeMe: { type: Type.STRING },
      },
    },
    interpretation: {
      type: Type.OBJECT,
      properties: {
        authorIntendedMeaning: { type: Type.STRING },
        spiritualAndTheologicalMeaning: { type: Type.STRING },
        teachesAboutGod: { type: Type.STRING },
        revealsAboutHumanitySinFaith: { type: Type.STRING },
        commonMisunderstandings: { type: Type.STRING },
        difficultExpressions: { type: Type.ARRAY, items: { type: Type.STRING } },
        majorInterpretations: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              viewpointName: { type: Type.STRING },
              summary: { type: Type.STRING },
              epistemicStatus: { type: Type.STRING },
            },
          },
        },
      },
    },
    // 8. Old and New Testament Connections + Cross-References
    testamentConnections: {
      type: Type.OBJECT,
      properties: {
        otBackground: { type: Type.STRING },
        ntFulfillmentOrDevelopment: { type: Type.STRING },
        propheciesAndFulfillments: { type: Type.STRING },
        covenantConnections: { type: Type.STRING },
        similarEventsPeopleTeachings: { type: Type.STRING },
        repeatedBibleThemes: { type: Type.STRING },
        quotationsAndAllusions: { type: Type.STRING },
      },
    },
    crossReferences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          reference: { type: Type.STRING },
          category: { type: Type.STRING },
          connectionStatus: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
      },
    },
    // 9. Jesus Christ – Christ-Centred Study
    christCentredStudy: {
      type: Type.OBJECT,
      properties: {
        identityCharacterMission: { type: Type.STRING },
        directReferences: { type: Type.STRING },
        propheciesConcerningChrist: { type: Type.STRING },
        typesAndForeshadowings: { type: Type.STRING },
        gospelAndMinistryConnection: { type: Type.STRING },
      },
    },
    // 10. Theological and Doctrinal Study
    theologicalInsights: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          doctrine: { type: Type.STRING },
          insight: { type: Type.STRING },
          scriptureSupport: { type: Type.STRING },
          directTeachingVsInferred: { type: Type.STRING },
          attributedHistoricalVoice: { type: Type.STRING },
        },
      },
    },
    // 11. Biblical Patterns, Symbols and Connections
    patternsAndSymbols: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          patternOrSymbol: { type: Type.STRING },
          category: { type: Type.STRING },
          biblicalEvidence: { type: Type.STRING },
          crossPassageSignificance: { type: Type.STRING },
        },
      },
    },
    // 12. Character Study
    characterStudies: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nameAndMeaning: { type: Type.STRING },
          familyAndBackground: { type: Type.STRING },
          historicalSetting: { type: Type.STRING },
          roleInPassageAndBible: { type: Type.STRING },
          qualitiesAndWeaknesses: { type: Type.STRING },
          faithDecisionsActions: { type: Type.STRING },
          relationshipWithGodAndOthers: { type: Type.STRING },
          keyLifeEvents: { type: Type.STRING },
          lessons: { type: Type.STRING },
          scriptureRefs: { type: Type.STRING },
          explicitVsTraditionalNote: { type: Type.STRING },
        },
      },
    },
    // 13. Consolidated Important Words, Themes and Cross-References Table
    consolidatedTable: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          wordOrPhrase: { type: Type.STRING },
          mainTheme: { type: Type.STRING },
          relatedRefs: { type: Type.STRING },
          connectionExplanation: { type: Type.STRING },
          significance: { type: Type.STRING },
        },
      },
    },
    // 14. Historical and Visual Exploration
    visualExploration: {
      type: Type.OBJECT,
      properties: {
        geographicComparison: { type: Type.STRING },
        timelineSequence: { type: Type.STRING },
        relationshipOrFamilyFlow: { type: Type.STRING },
        culturalOrArchitecturalVisual: { type: Type.STRING },
        measurementsComparison: { type: Type.STRING },
        uncertainDetailsNote: { type: Type.STRING },
      },
    },
    // 15. Practical Application – Personal and Daily Life
    practicalApplication: {
      type: Type.OBJECT,
      properties: {
        personal: { type: Type.STRING },
        familyAndChurch: { type: Type.STRING },
        whatToBelieve: { type: Type.STRING },
        whatToStopDoing: { type: Type.STRING },
        whatToStartDoing: { type: Type.STRING },
        whatToChange: { type: Type.STRING },
        attitudeToDevelop: { type: Type.STRING },
        relationshipWithGod: { type: Type.STRING },
        workAndSociety: { type: Type.STRING },
        warningToHeed: { type: Type.STRING },
        promiseToHold: { type: Type.STRING },
        practicalSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
        suggestedPrayer: { type: Type.STRING },
      },
    },
    // 16. Reflection and Self-Examination
    reflectionQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          focusArea: { type: Type.STRING },
          question: { type: Type.STRING },
        },
      },
    },
    // 17. Memory Verse and Meditation
    meditationAndMemorization: {
      type: Type.OBJECT,
      properties: {
        keyVerseRef: { type: Type.STRING },
        keyVerseText: { type: Type.STRING },
        malayalamExplanation: { type: Type.STRING },
        importance: { type: Type.STRING },
        keyWordsToRemember: { type: Type.STRING },
        meditationGuide: { type: Type.STRING },
        memorizationMethod: { type: Type.STRING },
        revisionSchedule: { type: Type.STRING },
      },
    },
    // 18. Final Summary
    finalSummary: {
      type: Type.OBJECT,
      properties: {
        mainMessage: { type: Type.STRING },
        importantLessons: { type: Type.ARRAY, items: { type: Type.STRING } },
        keyTheologicalTruths: { type: Type.STRING },
        originalLanguageDiscoveries: { type: Type.STRING },
        meaningfulCrossReferences: { type: Type.STRING },
        practicalActions: { type: Type.ARRAY, items: { type: Type.STRING } },
        oneCentralTruth: { type: Type.STRING },
      },
    },
    // 19. Closing Prayer
    closingPrayer: { type: Type.STRING },
    // 20. Study Questions and Knowledge Check
    knowledgeCheck: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          question: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctIndex: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
        },
      },
    },
    references: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          authorOrOrg: { type: Type.STRING },
          reliabilityTier: { type: Type.STRING },
        },
      },
    },
  },
};

export function normalizeStudyResult(
  parsed: Record<string, any>,
  trimmedQuery: string,
  translationId: string,
  studyLanguage: Locale
): StudyResult {
  const intro = parsed.introduction && typeof parsed.introduction === "object" ? parsed.introduction : {};
  const obs = parsed.observation && typeof parsed.observation === "object" ? parsed.observation : {};
  const gram =
    parsed.grammarAndTranslationNotes && typeof parsed.grammarAndTranslationNotes === "object"
      ? parsed.grammarAndTranslationNotes
      : {};
  const hist =
    parsed.historicalCulturalBackground && typeof parsed.historicalCulturalBackground === "object"
      ? parsed.historicalCulturalBackground
      : {};
  const lit =
    parsed.literaryContext && typeof parsed.literaryContext === "object"
      ? parsed.literaryContext
      : {};
  const lens =
    parsed.fiveQuestionLens && typeof parsed.fiveQuestionLens === "object"
      ? parsed.fiveQuestionLens
      : {};
  const interp =
    parsed.interpretation && typeof parsed.interpretation === "object"
      ? parsed.interpretation
      : {};
  const testConn =
    parsed.testamentConnections && typeof parsed.testamentConnections === "object"
      ? parsed.testamentConnections
      : {};
  const christ =
    parsed.christCentredStudy && typeof parsed.christCentredStudy === "object"
      ? parsed.christCentredStudy
      : {};
  const visual =
    parsed.visualExploration && typeof parsed.visualExploration === "object"
      ? parsed.visualExploration
      : {};
  const prac =
    parsed.practicalApplication && typeof parsed.practicalApplication === "object"
      ? parsed.practicalApplication
      : {};
  const med =
    parsed.meditationAndMemorization && typeof parsed.meditationAndMemorization === "object"
      ? parsed.meditationAndMemorization
      : {};
  const summary =
    parsed.finalSummary && typeof parsed.finalSummary === "object" ? parsed.finalSummary : {};

  const reflectionQuestions = Array.isArray(parsed.reflectionQuestions)
    ? parsed.reflectionQuestions.map((rq: any) => ({
        focusArea: String(rq?.focusArea || "Reflection"),
        question: String(rq?.question || ""),
      })).filter((rq: any) => rq.question)
    : [];

  return {
    title: String(parsed.title || trimmedQuery),
    passageOrTopic: String(parsed.passageOrTopic || trimmedQuery),
    studyLanguage: parsed.studyLanguage === "ml" || studyLanguage === "ml" ? "ml" : "en",
    translationUsed: String(parsed.translationUsed || translationId.toUpperCase()),
    introduction: {
      mainTheme: String(intro.mainTheme || ""),
      centralMessage: String(intro.centralMessage || ""),
      passagePurpose: String(intro.passagePurpose || ""),
      keyVerse: String(intro.keyVerse || med.keyVerseRef || trimmedQuery),
      briefSummary: String(intro.briefSummary || ""),
      bibleWideImportance: String(intro.bibleWideImportance || ""),
      majorDivisions: Array.isArray(intro.majorDivisions)
        ? intro.majorDivisions.map((d: any) => ({
            divisionTitle: String(d?.divisionTitle || ""),
            verseRange: String(d?.verseRange || ""),
            summary: String(d?.summary || ""),
          }))
        : [],
    },
    fiveQuestionLens: {
      originalLanguageSays: String(lens.originalLanguageSays || ""),
      originalAudienceUnderstood: String(lens.originalAudienceUnderstood || ""),
      oldTestamentConnection: String(lens.oldTestamentConnection || ""),
      revealsAboutJesus: String(lens.revealsAboutJesus || ""),
      howShouldThisChangeMe: String(lens.howShouldThisChangeMe || ""),
    },
    observation: {
      who: String(obs.who || ""),
      what: String(obs.what || ""),
      when: String(obs.when || ""),
      where: String(obs.where || ""),
      why: String(obs.why || ""),
      how: String(obs.how || ""),
      mainCharacters: String(obs.mainCharacters || ""),
      importantEvents: String(obs.importantEvents || ""),
      repeatedWordsAndIdeas: String(obs.repeatedWordsAndIdeas || ""),
      contrastsAndComparisons: String(obs.contrastsAndComparisons || ""),
      causeAndEffect: String(obs.causeAndEffect || ""),
      passageChanges: String(obs.passageChanges || ""),
      explicitVsNotSaid: String(obs.explicitVsNotSaid || ""),
      keyWords: Array.isArray(obs.keyWords) ? obs.keyWords : [],
      commandsPromisesWarnings: Array.isArray(obs.commandsPromisesWarnings)
        ? obs.commandsPromisesWarnings.map((x: any) => String(x)).filter(Boolean)
        : [],
    },
    verseByVerse: Array.isArray(parsed.verseByVerse)
      ? parsed.verseByVerse.map((v: any) => ({
          verseRef: String(v?.verseRef || ""),
          bibleText: String(v?.bibleText || ""),
          simpleMeaningEn: String(v?.simpleMeaningEn || ""),
          malayalamExplanation: String(v?.malayalamExplanation || ""),
          context: String(v?.context || ""),
          detailedInterpretation: String(v?.detailedInterpretation || ""),
          importantWords: String(v?.importantWords || ""),
          crossReferences: String(v?.crossReferences || ""),
          practicalLesson: String(v?.practicalLesson || ""),
        }))
      : [],
    originalLanguageStudy: Array.isArray(parsed.originalLanguageStudy)
      ? parsed.originalLanguageStudy.map((w: any) => ({
          originalWord: String(w?.originalWord || ""),
          transliteration: String(w?.transliteration || ""),
          strongsId: String(w?.strongsId || "Verify in lexicon"),
          basicMeaning: String(w?.basicMeaning || ""),
          contextualMeaning: String(w?.contextualMeaning || ""),
          relatedUsage: String(w?.relatedUsage || ""),
          significance: String(w?.significance || ""),
        }))
      : [],
    grammarAndTranslationNotes: {
      rootsAndForms: String(gram.rootsAndForms || ""),
      verbTensesAndGrammar: String(gram.verbTensesAndGrammar || ""),
      idiomsAndFigures: String(gram.idiomsAndFigures || ""),
      translationDifferences: String(gram.translationDifferences || ""),
    },
    historicalCulturalBackground: {
      periodAndPolitics: String(hist.periodAndPolitics || ""),
      authorAndAudience: String(hist.authorAndAudience || ""),
      religiousPractices: String(hist.religiousPractices || ""),
      customsAndDailyLife: String(hist.customsAndDailyLife || ""),
      socialStructure: String(hist.socialStructure || ""),
      historicalEvents: String(hist.historicalEvents || ""),
      unfamiliarPractices: String(hist.unfamiliarPractices || ""),
      originalAudienceUnderstanding: String(hist.originalAudienceUnderstanding || ""),
      epistemicNote: String(hist.epistemicNote || ""),
    },
    placesAndGeography: Array.isArray(parsed.placesAndGeography)
      ? parsed.placesAndGeography.map((p: any) => ({
          biblicalName: String(p?.biblicalName || ""),
          ancientName: String(p?.ancientName || ""),
          modernName: String(p?.modernName || ""),
          presentCountryOrRegion: String(p?.presentCountryOrRegion || ""),
          historicalSignificance: String(p?.historicalSignificance || ""),
          roleInPassage: String(p?.roleInPassage || ""),
        }))
      : [],
    literaryContext: {
      precedingAndFollowing: String(lit.precedingAndFollowing || ""),
      chapterAndBookPurpose: String(lit.chapterAndBookPurpose || ""),
      fitsInChapterAndBook: String(lit.fitsInChapterAndBook || ""),
      literaryGenreAndStructure: String(lit.literaryGenreAndStructure || ""),
      literaryDevices: String(lit.literaryDevices || ""),
      authorCentralArgument: String(lit.authorCentralArgument || ""),
      originalAudienceUnderstanding: String(lit.originalAudienceUnderstanding || ""),
    },
    interpretation: {
      authorIntendedMeaning: String(interp.authorIntendedMeaning || ""),
      spiritualAndTheologicalMeaning: String(interp.spiritualAndTheologicalMeaning || ""),
      teachesAboutGod: String(interp.teachesAboutGod || ""),
      revealsAboutHumanitySinFaith: String(interp.revealsAboutHumanitySinFaith || ""),
      commonMisunderstandings: String(interp.commonMisunderstandings || ""),
      difficultExpressions: Array.isArray(interp.difficultExpressions)
        ? interp.difficultExpressions.map((x: any) => String(x)).filter(Boolean)
        : [],
      majorInterpretations: Array.isArray(interp.majorInterpretations)
        ? (interp.majorInterpretations as Array<{
            viewpointName: string;
            summary: string;
            epistemicStatus: EpistemicLevel;
          }>)
        : [],
    },
    testamentConnections: {
      otBackground: String(testConn.otBackground || ""),
      ntFulfillmentOrDevelopment: String(testConn.ntFulfillmentOrDevelopment || ""),
      propheciesAndFulfillments: String(testConn.propheciesAndFulfillments || ""),
      covenantConnections: String(testConn.covenantConnections || ""),
      similarEventsPeopleTeachings: String(testConn.similarEventsPeopleTeachings || ""),
      repeatedBibleThemes: String(testConn.repeatedBibleThemes || ""),
      quotationsAndAllusions: String(testConn.quotationsAndAllusions || ""),
    },
    crossReferences: Array.isArray(parsed.crossReferences) ? parsed.crossReferences : [],
    christCentredStudy: {
      identityCharacterMission: String(christ.identityCharacterMission || ""),
      directReferences: String(christ.directReferences || ""),
      propheciesConcerningChrist: String(christ.propheciesConcerningChrist || ""),
      typesAndForeshadowings: String(christ.typesAndForeshadowings || ""),
      gospelAndMinistryConnection: String(christ.gospelAndMinistryConnection || ""),
    },
    theologicalInsights: Array.isArray(parsed.theologicalInsights)
      ? parsed.theologicalInsights.map((t: any) => ({
          doctrine: String(t?.doctrine || ""),
          insight: String(t?.insight || ""),
          scriptureSupport: String(t?.scriptureSupport || ""),
          directTeachingVsInferred: String(t?.directTeachingVsInferred || ""),
          attributedHistoricalVoice: String(t?.attributedHistoricalVoice || ""),
        }))
      : [],
    patternsAndSymbols: Array.isArray(parsed.patternsAndSymbols)
      ? parsed.patternsAndSymbols.map((ps: any) => ({
          patternOrSymbol: String(ps?.patternOrSymbol || ""),
          category: String(ps?.category || ""),
          biblicalEvidence: String(ps?.biblicalEvidence || ""),
          crossPassageSignificance: String(ps?.crossPassageSignificance || ""),
        }))
      : [],
    characterStudies: Array.isArray(parsed.characterStudies)
      ? parsed.characterStudies.map((cs: any) => ({
          nameAndMeaning: String(cs?.nameAndMeaning || ""),
          familyAndBackground: String(cs?.familyAndBackground || ""),
          historicalSetting: String(cs?.historicalSetting || ""),
          roleInPassageAndBible: String(cs?.roleInPassageAndBible || ""),
          qualitiesAndWeaknesses: String(cs?.qualitiesAndWeaknesses || ""),
          faithDecisionsActions: String(cs?.faithDecisionsActions || ""),
          relationshipWithGodAndOthers: String(cs?.relationshipWithGodAndOthers || ""),
          keyLifeEvents: String(cs?.keyLifeEvents || ""),
          lessons: String(cs?.lessons || ""),
          scriptureRefs: String(cs?.scriptureRefs || ""),
          explicitVsTraditionalNote: String(cs?.explicitVsTraditionalNote || ""),
        }))
      : [],
    consolidatedTable: Array.isArray(parsed.consolidatedTable)
      ? parsed.consolidatedTable.map((row: any) => ({
          wordOrPhrase: String(row?.wordOrPhrase || ""),
          mainTheme: String(row?.mainTheme || ""),
          relatedRefs: String(row?.relatedRefs || ""),
          connectionExplanation: String(row?.connectionExplanation || ""),
          significance: String(row?.significance || ""),
        }))
      : [],
    visualExploration: {
      geographicComparison: String(visual.geographicComparison || ""),
      timelineSequence: String(visual.timelineSequence || ""),
      relationshipOrFamilyFlow: String(visual.relationshipOrFamilyFlow || ""),
      culturalOrArchitecturalVisual: String(visual.culturalOrArchitecturalVisual || ""),
      measurementsComparison: String(visual.measurementsComparison || ""),
      uncertainDetailsNote: String(visual.uncertainDetailsNote || ""),
    },
    practicalApplication: {
      personal: String(prac.personal || ""),
      familyAndChurch: String(prac.familyAndChurch || ""),
      whatToBelieve: String(prac.whatToBelieve || ""),
      whatToStopDoing: String(prac.whatToStopDoing || ""),
      whatToStartDoing: String(prac.whatToStartDoing || ""),
      whatToChange: String(prac.whatToChange || ""),
      attitudeToDevelop: String(prac.attitudeToDevelop || ""),
      relationshipWithGod: String(prac.relationshipWithGod || ""),
      workAndSociety: String(prac.workAndSociety || ""),
      warningToHeed: String(prac.warningToHeed || ""),
      promiseToHold: String(prac.promiseToHold || ""),
      examinationQuestions: Array.isArray(prac.examinationQuestions)
        ? prac.examinationQuestions.map((x: any) => String(x)).filter(Boolean)
        : reflectionQuestions.map((rq) => rq.question),
      practicalSteps: Array.isArray(prac.practicalSteps)
        ? prac.practicalSteps.map((x: any) => String(x)).filter(Boolean)
        : [],
      suggestedPrayer: String(prac.suggestedPrayer || parsed.closingPrayer || ""),
    },
    reflectionQuestions,
    meditationAndMemorization: {
      keyVerseRef: String(med.keyVerseRef || trimmedQuery),
      keyVerseText: String(med.keyVerseText || ""),
      malayalamExplanation: String(med.malayalamExplanation || ""),
      importance: String(med.importance || ""),
      keyWordsToRemember: String(med.keyWordsToRemember || ""),
      meditationGuide: String(med.meditationGuide || ""),
      memorizationMethod: String(med.memorizationMethod || ""),
      revisionSchedule: String(med.revisionSchedule || ""),
    },
    finalSummary: {
      mainMessage: String(summary.mainMessage || ""),
      importantLessons: Array.isArray(summary.importantLessons)
        ? summary.importantLessons.map((x: any) => String(x)).filter(Boolean)
        : [],
      keyTheologicalTruths: String(summary.keyTheologicalTruths || ""),
      originalLanguageDiscoveries: String(summary.originalLanguageDiscoveries || ""),
      meaningfulCrossReferences: String(summary.meaningfulCrossReferences || ""),
      practicalActions: Array.isArray(summary.practicalActions)
        ? summary.practicalActions.map((x: any) => String(x)).filter(Boolean)
        : [],
      oneCentralTruth: String(summary.oneCentralTruth || ""),
    },
    closingPrayer: String(parsed.closingPrayer || prac.suggestedPrayer || ""),
    knowledgeCheck: Array.isArray(parsed.knowledgeCheck)
      ? parsed.knowledgeCheck
          .map((kc: any) => {
            const opts = Array.isArray(kc?.options)
              ? kc.options.map((o: any) => String(o)).filter(Boolean)
              : [];
            const rawIdx = Number(kc?.correctIndex);
            const correctIndex =
              Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < opts.length ? rawIdx : 0;
            return {
              category: String(kc?.category || "Understanding"),
              question: String(kc?.question || ""),
              options: opts,
              correctIndex,
              explanation: String(kc?.explanation || ""),
            };
          })
          .filter((kc: any) => kc.question && kc.options.length >= 2)
      : [],
    references: Array.isArray(parsed.references) ? parsed.references : [],
  };
}

// ---------------------------------------------------------------------------
// Split Parallel Schemas for Patterns & Connections (/api/patterns/generate)
// ---------------------------------------------------------------------------

export function buildPatternIntroRefsSchema(isMl: boolean) {
  return {
    type: Type.OBJECT,
    properties: {
      categoryId: { type: Type.STRING },
      testamentScope: { type: Type.STRING },
      primaryEvidenceClass: { type: Type.STRING },
      tags: { type: Type.ARRAY, items: { type: Type.STRING } },
      introduction: {
        type: Type.OBJECT,
        properties: {
          ...(isMl
            ? {
                titleMl: { type: Type.STRING },
                centralQuestionMl: { type: Type.STRING },
                shortIntroMl: { type: Type.STRING },
              }
            : {
                titleEn: { type: Type.STRING },
                centralQuestionEn: { type: Type.STRING },
                shortIntroEn: { type: Type.STRING },
              }),
          whyImportant: { type: Type.STRING },
          mainPassageRef: { type: Type.STRING },
          mainPassageBookSlug: { type: Type.STRING },
          mainPassageChapter: { type: Type.INTEGER },
          mainPassageVerse: { type: Type.INTEGER },
        },
        required: [
          isMl ? "titleMl" : "titleEn",
          isMl ? "centralQuestionMl" : "centralQuestionEn",
          isMl ? "shortIntroMl" : "shortIntroEn",
          "whyImportant",
          "mainPassageRef",
          "mainPassageBookSlug",
          "mainPassageChapter",
        ],
      },
      bibleReferences: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            bookSlug: { type: Type.STRING },
            chapter: { type: Type.INTEGER },
            verseStart: { type: Type.INTEGER },
            referenceLabel: { type: Type.STRING },
            testament: { type: Type.STRING },
            chronologicalStage: { type: Type.STRING },
            ...(isMl
              ? { malayalamText: { type: Type.STRING }, explanationMl: { type: Type.STRING } }
              : { englishText: { type: Type.STRING }, explanationEn: { type: Type.STRING } }),
          },
          required: [
            "bookSlug",
            "chapter",
            "verseStart",
            "referenceLabel",
            "testament",
            "chronologicalStage",
            isMl ? "malayalamText" : "englishText",
            isMl ? "explanationMl" : "explanationEn",
          ],
        },
      },
      visualData: {
        type: Type.OBJECT,
        properties: {
          dotGridMotif: { type: Type.STRING },
          visualCaption: { type: Type.STRING },
          otCount: { type: Type.INTEGER },
          ntCount: { type: Type.INTEGER },
          timelineNodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                reference: { type: Type.STRING },
                testament: { type: Type.STRING },
                era: { type: Type.STRING },
                note: { type: Type.STRING },
                bookSlug: { type: Type.STRING },
                chapter: { type: Type.INTEGER },
                verse: { type: Type.INTEGER },
              },
              required: ["label", "reference", "testament", "bookSlug", "chapter"],
            },
          },
          diagramSteps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: { type: Type.STRING },
                otAnchor: { type: Type.STRING },
                bridgeLabel: { type: Type.STRING },
                ntAnchor: { type: Type.STRING },
                evidenceClass: { type: Type.STRING },
              },
              required: ["stage", "otAnchor", "bridgeLabel", "ntAnchor", "evidenceClass"],
            },
          },
        },
        required: [
          "dotGridMotif",
          "visualCaption",
          "otCount",
          "ntCount",
          "timelineNodes",
          "diagramSteps",
        ],
      },
    },
    required: [
      "categoryId",
      "testamentScope",
      "primaryEvidenceClass",
      "introduction",
      "bibleReferences",
      "visualData",
    ],
  };
}

export function buildPatternEventsLexicalSchema(isMl: boolean) {
  return {
    type: Type.OBJECT,
    properties: {
      individualEventStudies: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            ...(isMl ? { titleMl: { type: Type.STRING } } : { titleEn: { type: Type.STRING } }),
            reference: { type: Type.STRING },
            bookSlug: { type: Type.STRING },
            chapter: { type: Type.INTEGER },
            verse: { type: Type.INTEGER },
            whatHappened: { type: Type.STRING },
            whoInvolved: { type: Type.STRING },
            whenAndWhere: { type: Type.STRING },
            historicalSituation: { type: Type.STRING },
            whyItHappened: { type: Type.STRING },
            aftermath: { type: Type.STRING },
            originalAudienceUnderstood: { type: Type.STRING },
            immediateContextTeaching: { type: Type.STRING },
          },
          required: [
            isMl ? "titleMl" : "titleEn",
            "reference",
            "bookSlug",
            "chapter",
            "whatHappened",
            "whoInvolved",
            "whenAndWhere",
            "immediateContextTeaching",
          ],
        },
      },
      passageConnections: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            eventOrOccurrence: { type: Type.STRING },
            reference: { type: Type.STRING },
            testament: { type: Type.STRING },
            sharedThemeOrPattern: { type: Type.STRING },
            importantDifferences: { type: Type.STRING },
            connectionToCentralTopic: { type: Type.STRING },
            broaderNarrativeSignificance: { type: Type.STRING },
            evidenceClass: { type: Type.STRING },
          },
          required: [
            "eventOrOccurrence",
            "reference",
            "testament",
            "sharedThemeOrPattern",
            "importantDifferences",
            "connectionToCentralTopic",
            "evidenceClass",
          ],
        },
      },
      originalLanguageStudy: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            originalWord: { type: Type.STRING },
            language: { type: Type.STRING },
            strongsId: { type: Type.STRING },
            transliteration: { type: Type.STRING },
            pronunciation: { type: Type.STRING },
            meaning: { type: Type.STRING },
            usageInPassage: { type: Type.STRING },
            otherOccurrences: { type: Type.STRING },
            lexicalSource: { type: Type.STRING },
          },
          required: ["originalWord", "language", "transliteration", "meaning", "usageInPassage"],
        },
      },
    },
    required: ["individualEventStudies", "passageConnections", "originalLanguageStudy"],
  };
}

export const PATTERN_THEOLOGY_SUMMARY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    historicalCulturalBackground: {
      type: Type.OBJECT,
      properties: {
        historicalPeriod: { type: Type.STRING },
        culturalCustoms: { type: Type.STRING },
        religiousPractices: { type: Type.STRING },
        politicalSituation: { type: Type.STRING },
        geography: { type: Type.STRING },
        originalAudience: { type: Type.STRING },
        archaeologicalEvidence: { type: Type.STRING },
      },
      required: [
        "historicalPeriod",
        "culturalCustoms",
        "originalAudience",
        "archaeologicalEvidence",
      ],
    },
    theologicalSignificance: {
      type: Type.OBJECT,
      properties: {
        godsCharacter: { type: Type.STRING },
        godsPromises: { type: Type.STRING },
        humanNature: { type: Type.STRING },
        sinAndObedience: { type: Type.STRING },
        faithAndSalvation: { type: Type.STRING },
        jesusChrist: { type: Type.STRING },
        holySpirit: { type: Type.STRING },
        redemptivePlan: { type: Type.STRING },
        oldAndNewTestaments: { type: Type.STRING },
      },
      required: [
        "godsCharacter",
        "faithAndSalvation",
        "jesusChrist",
        "redemptivePlan",
        "oldAndNewTestaments",
      ],
    },
    importantConnections: {
      type: Type.OBJECT,
      properties: {
        originalLanguageSays: { type: Type.STRING },
        originalAudienceUnderstood: { type: Type.STRING },
        connectsToOldTestament: { type: Type.STRING },
        revealsAboutJesus: { type: Type.STRING },
        howShouldThisChangeMe: { type: Type.STRING },
      },
      required: [
        "originalLanguageSays",
        "originalAudienceUnderstood",
        "connectsToOldTestament",
        "revealsAboutJesus",
        "howShouldThisChangeMe",
      ],
    },
    differentInterpretations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          viewpointName: { type: Type.STRING },
          traditionOrSchool: { type: Type.STRING },
          biblicalReasoning: { type: Type.STRING },
          evidenceClass: { type: Type.STRING },
        },
        required: ["viewpointName", "traditionOrSchool", "biblicalReasoning", "evidenceClass"],
      },
    },
    practicalApplication: {
      type: Type.OBJECT,
      properties: {
        personalSpiritualLessons: { type: Type.STRING },
        faithAndChristianLiving: { type: Type.STRING },
        practicalApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
        reflectionQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        prayerPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        keyVerseForMeditationRef: { type: Type.STRING },
        keyVerseForMeditationText: { type: Type.STRING },
      },
      required: [
        "personalSpiritualLessons",
        "faithAndChristianLiving",
        "practicalApplications",
        "reflectionQuestions",
        "prayerPoints",
        "keyVerseForMeditationRef",
        "keyVerseForMeditationText",
      ],
    },
    summary: {
      type: Type.OBJECT,
      properties: {
        mainDiscovery: { type: Type.STRING },
        mostImportantConnections: { type: Type.ARRAY, items: { type: Type.STRING } },
        keyReferences: { type: Type.ARRAY, items: { type: Type.STRING } },
        clearlyTaughtByScripture: { type: Type.STRING },
        interpretiveOrUncertain: { type: Type.STRING },
      },
      required: [
        "mainDiscovery",
        "mostImportantConnections",
        "keyReferences",
        "clearlyTaughtByScripture",
        "interpretiveOrUncertain",
      ],
    },
  },
  required: [
    "historicalCulturalBackground",
    "theologicalSignificance",
    "importantConnections",
    "differentInterpretations",
    "practicalApplication",
    "summary",
  ],
};

export function buildPatternFullSchema(isMl: boolean) {
  const introRefs = buildPatternIntroRefsSchema(isMl);
  const eventsLexical = buildPatternEventsLexicalSchema(isMl);
  return {
    type: Type.OBJECT,
    properties: {
      ...introRefs.properties,
      ...eventsLexical.properties,
      ...PATTERN_THEOLOGY_SUMMARY_SCHEMA.properties,
    },
    required: [
      ...introRefs.required,
      ...eventsLexical.required,
      ...PATTERN_THEOLOGY_SUMMARY_SCHEMA.required,
    ],
  };
}

export function normalizePatternStudy(
  raw: Record<string, any>,
  question: string,
  requestedCategoryId: string,
  studyLanguage: "en" | "ml",
  stableId?: string
): PatternStudy {
  const id = stableId || `ai-pattern-${Date.now()}`;
  const categoryId: PatternCategoryId = VALID_CATEGORY_IDS.includes(
    raw.categoryId as PatternCategoryId
  )
    ? (raw.categoryId as PatternCategoryId)
    : VALID_CATEGORY_IDS.includes(requestedCategoryId as PatternCategoryId)
      ? (requestedCategoryId as PatternCategoryId)
      : "hidden_connections";

  const scopeRaw = typeof raw.testamentScope === "string" ? raw.testamentScope.trim() : "";
  const testamentScope: "OT & NT" | "OT" | "NT" =
    scopeRaw === "OT" || scopeRaw === "NT" || scopeRaw === "OT & NT"
      ? scopeRaw
      : "OT & NT";

  const introRaw = raw.introduction && typeof raw.introduction === "object" ? raw.introduction : {};
  const mainRef = String(introRaw.mainPassageRef || "John 1:1");
  const mainBookSlug = canonicalizeBookSlug(introRaw.mainPassageBookSlug, mainRef);

  const refs = Array.isArray(raw.bibleReferences)
    ? raw.bibleReferences.map((r: any) => {
        const refLabel = String(r?.referenceLabel || mainRef);
        return {
          bookSlug: canonicalizeBookSlug(r?.bookSlug, refLabel),
          chapter: Math.max(1, Number(r?.chapter) || 1),
          verseStart: Math.max(1, Number(r?.verseStart) || 1),
          ...(Number(r?.verseEnd) > 0 ? { verseEnd: Number(r.verseEnd) } : {}),
          referenceLabel: refLabel,
          testament: canonicalizeTestament(r?.testament),
          chronologicalStage: String(r?.chronologicalStage || "Canonical Context"),
          englishText: String(r?.englishText || ""),
          malayalamText: String(r?.malayalamText || r?.englishText || ""),
          explanationEn: String(r?.explanationEn || ""),
          explanationMl: String(r?.explanationMl || r?.explanationEn || ""),
        };
      })
    : [];

  const events = Array.isArray(raw.individualEventStudies)
    ? raw.individualEventStudies.map((ev: any) => {
        const refLabel = String(ev?.reference || mainRef);
        return {
          titleEn: String(ev?.titleEn || ev?.titleMl || refLabel),
          titleMl: String(ev?.titleMl || ev?.titleEn || refLabel),
          reference: refLabel,
          bookSlug: canonicalizeBookSlug(ev?.bookSlug, refLabel),
          chapter: Math.max(1, Number(ev?.chapter) || 1),
          ...(Number(ev?.verse) > 0 ? { verse: Number(ev.verse) } : {}),
          whatHappened: String(ev?.whatHappened || ""),
          whoInvolved: String(ev?.whoInvolved || ""),
          whenAndWhere: String(ev?.whenAndWhere || ""),
          historicalSituation: String(ev?.historicalSituation || ""),
          whyItHappened: String(ev?.whyItHappened || ""),
          aftermath: String(ev?.aftermath || ""),
          originalAudienceUnderstood: String(ev?.originalAudienceUnderstood || ""),
          immediateContextTeaching: String(ev?.immediateContextTeaching || ""),
        };
      })
    : [];

  const connections = Array.isArray(raw.passageConnections)
    ? raw.passageConnections.map((pc: any) => ({
        eventOrOccurrence: String(pc?.eventOrOccurrence || ""),
        reference: String(pc?.reference || mainRef),
        testament: canonicalizeTestament(pc?.testament),
        sharedThemeOrPattern: String(pc?.sharedThemeOrPattern || ""),
        importantDifferences: String(pc?.importantDifferences || ""),
        connectionToCentralTopic: String(pc?.connectionToCentralTopic || ""),
        broaderNarrativeSignificance: String(pc?.broaderNarrativeSignificance || ""),
        evidenceClass: canonicalizeEvidenceClass(pc?.evidenceClass),
      }))
    : [];

  const lexical = Array.isArray(raw.originalLanguageStudy)
    ? raw.originalLanguageStudy.map((lx: any) => {
        const langRaw = String(lx?.language || "Hebrew");
        const language: "Hebrew" | "Aramaic" | "Greek" = /greek/i.test(langRaw)
          ? "Greek"
          : /aramaic/i.test(langRaw)
            ? "Aramaic"
            : "Hebrew";
        return {
          originalWord: String(lx?.originalWord || ""),
          language,
          strongsId: String(lx?.strongsId || "Lexical study"),
          transliteration: String(lx?.transliteration || ""),
          pronunciation: String(lx?.pronunciation || ""),
          meaning: String(lx?.meaning || ""),
          usageInPassage: String(lx?.usageInPassage || ""),
          otherOccurrences: String(lx?.otherOccurrences || ""),
          lexicalSource: String(lx?.lexicalSource || "Standard Biblical Lexicon"),
        };
      })
    : [];

  const hist =
    raw.historicalCulturalBackground && typeof raw.historicalCulturalBackground === "object"
      ? raw.historicalCulturalBackground
      : {};
  const theo =
    raw.theologicalSignificance && typeof raw.theologicalSignificance === "object"
      ? raw.theologicalSignificance
      : {};
  const imp =
    raw.importantConnections && typeof raw.importantConnections === "object"
      ? raw.importantConnections
      : {};
  const prac =
    raw.practicalApplication && typeof raw.practicalApplication === "object"
      ? raw.practicalApplication
      : {};
  const sum = raw.summary && typeof raw.summary === "object" ? raw.summary : {};
  const vis = raw.visualData && typeof raw.visualData === "object" ? raw.visualData : {};

  const otRefsCount = refs.filter((r) => r.testament === "OT").length;
  const ntRefsCount = refs.filter((r) => r.testament === "NT").length;

  const dotGridMotif: DotGridMotif = VALID_MOTIFS.includes(vis.dotGridMotif as DotGridMotif)
    ? (vis.dotGridMotif as DotGridMotif)
    : "scroll_pattern";

  const timelineNodes =
    Array.isArray(vis.timelineNodes) && vis.timelineNodes.length > 0
      ? vis.timelineNodes.map((tn: any) => {
          const refLabel = String(tn?.reference || mainRef);
          return {
            label: String(tn?.label || refLabel),
            reference: refLabel,
            testament: canonicalizeTestament(tn?.testament),
            era: String(tn?.era || "Biblical Era"),
            note: String(tn?.note || ""),
            bookSlug: canonicalizeBookSlug(tn?.bookSlug, refLabel),
            chapter: Math.max(1, Number(tn?.chapter) || 1),
            ...(Number(tn?.verse) > 0 ? { verse: Number(tn.verse) } : {}),
          };
        })
      : refs.slice(0, 5).map((r) => ({
          label: r.chronologicalStage,
          reference: r.referenceLabel,
          testament: r.testament,
          era: r.chronologicalStage,
          note: studyLanguage === "ml" ? r.explanationMl : r.explanationEn,
          bookSlug: r.bookSlug,
          chapter: r.chapter,
          verse: r.verseStart,
        }));

  const diagramSteps =
    Array.isArray(vis.diagramSteps) && vis.diagramSteps.length > 0
      ? vis.diagramSteps.map((ds: any) => ({
          stage: String(ds?.stage || "Biblical Progression"),
          otAnchor: String(ds?.otAnchor || "Old Testament Anchor"),
          bridgeLabel: String(ds?.bridgeLabel || "Fulfillment / Echo"),
          ntAnchor: String(ds?.ntAnchor || "New Testament Anchor"),
          evidenceClass: canonicalizeEvidenceClass(ds?.evidenceClass),
        }))
      : connections.slice(0, 3).map((pc, idx) => ({
          stage: `Step ${idx + 1}`,
          otAnchor: pc.reference,
          bridgeLabel: pc.sharedThemeOrPattern.slice(0, 48) || "Canonical Bridge",
          ntAnchor: mainRef,
          evidenceClass: pc.evidenceClass,
        }));

  const relatedByCat: Record<PatternCategoryId, string[]> = {
    numbers: ["num-40", "num-7", "num-12"],
    themes: ["theme-wilderness-testing", "theme-creation-new-creation", "theme-shepherd-sheep"],
    symbols: ["symbol-water", "symbol-lamb", "symbol-bread-wine"],
    events: ["event-water-crossings", "event-younger-chosen", "theme-wilderness-testing"],
    prophecies: ["prophecy-suffering-servant", "prophecy-new-covenant", "char-moses-jesus"],
    characters: ["char-moses-jesus", "char-elijah-john", "contrast-adam-christ"],
    locations: ["loc-jerusalem-moriah", "loc-babylon-babel", "hidden-eden-new-jerusalem"],
    periods: ["period-three-days", "period-feasts", "num-50"],
    contrasts: ["contrast-adam-christ", "contrast-old-new-covenant", "char-moses-jesus"],
    hidden_connections: [
      "hidden-deuteronomy-temptation",
      "hidden-eden-new-jerusalem",
      "hidden-bronze-serpent",
    ],
  };

  return {
    id,
    slug: id,
    categoryId,
    featured: false,
    popular: false,
    recentlyAdded: true,
    isAiGenerated: true,
    studyLanguage,
    testamentScope,
    primaryEvidenceClass: canonicalizeEvidenceClass(raw.primaryEvidenceClass),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t: unknown) => String(t)).filter(Boolean).slice(0, 8)
      : [categoryId],
    relatedStudyIds:
      relatedByCat[categoryId] || [
        "num-40",
        "theme-wilderness-testing",
        "hidden-deuteronomy-temptation",
      ],
    introduction: {
      titleEn: String(introRaw.titleEn || introRaw.title || question),
      titleMl: String(introRaw.titleMl || introRaw.titleEn || introRaw.title || question),
      centralQuestionEn: String(
        introRaw.centralQuestionEn || introRaw.centralQuestion || question
      ),
      centralQuestionMl: String(
        introRaw.centralQuestionMl ||
          introRaw.centralQuestionEn ||
          introRaw.centralQuestion ||
          question
      ),
      shortIntroEn: String(introRaw.shortIntroEn || introRaw.shortIntro || ""),
      shortIntroMl: String(
        introRaw.shortIntroMl || introRaw.shortIntroEn || introRaw.shortIntro || ""
      ),
      whyImportant: String(introRaw.whyImportant || ""),
      mainPassageRef: mainRef,
      mainPassageBookSlug: mainBookSlug,
      mainPassageChapter: Math.max(1, Number(introRaw.mainPassageChapter) || 1),
      ...(Number(introRaw.mainPassageVerse) > 0
        ? { mainPassageVerse: Number(introRaw.mainPassageVerse) }
        : {}),
    },
    bibleReferences: refs,
    individualEventStudies: events,
    passageConnections: connections,
    originalLanguageStudy: lexical,
    historicalCulturalBackground: {
      historicalPeriod: String(hist.historicalPeriod || ""),
      culturalCustoms: String(hist.culturalCustoms || ""),
      religiousPractices: String(hist.religiousPractices || ""),
      politicalSituation: String(hist.politicalSituation || ""),
      geography: String(hist.geography || ""),
      originalAudience: String(hist.originalAudience || ""),
      archaeologicalEvidence: String(hist.archaeologicalEvidence || ""),
    },
    theologicalSignificance: {
      godsCharacter: String(theo.godsCharacter || ""),
      godsPromises: String(theo.godsPromises || ""),
      humanNature: String(theo.humanNature || ""),
      sinAndObedience: String(theo.sinAndObedience || ""),
      faithAndSalvation: String(theo.faithAndSalvation || ""),
      jesusChrist: String(theo.jesusChrist || ""),
      holySpirit: String(theo.holySpirit || ""),
      redemptivePlan: String(theo.redemptivePlan || ""),
      oldAndNewTestaments: String(theo.oldAndNewTestaments || ""),
    },
    importantConnections: {
      originalLanguageSays: String(imp.originalLanguageSays || ""),
      originalAudienceUnderstood: String(imp.originalAudienceUnderstood || ""),
      connectsToOldTestament: String(imp.connectsToOldTestament || ""),
      revealsAboutJesus: String(imp.revealsAboutJesus || ""),
      howShouldThisChangeMe: String(imp.howShouldThisChangeMe || ""),
    },
    differentInterpretations: Array.isArray(raw.differentInterpretations)
      ? raw.differentInterpretations.map((di: any) => ({
          viewpointName: String(di?.viewpointName || ""),
          traditionOrSchool: String(di?.traditionOrSchool || ""),
          biblicalReasoning: String(di?.biblicalReasoning || ""),
          evidenceClass: canonicalizeEvidenceClass(di?.evidenceClass),
        }))
      : [],
    practicalApplication: {
      personalSpiritualLessons: String(prac.personalSpiritualLessons || ""),
      faithAndChristianLiving: String(prac.faithAndChristianLiving || ""),
      practicalApplications: Array.isArray(prac.practicalApplications)
        ? prac.practicalApplications.map((x: unknown) => String(x)).filter(Boolean)
        : [],
      reflectionQuestions: Array.isArray(prac.reflectionQuestions)
        ? prac.reflectionQuestions.map((x: unknown) => String(x)).filter(Boolean)
        : [],
      prayerPoints: Array.isArray(prac.prayerPoints)
        ? prac.prayerPoints.map((x: unknown) => String(x)).filter(Boolean)
        : [],
      keyVerseForMeditationRef: String(prac.keyVerseForMeditationRef || mainRef),
      keyVerseForMeditationText: String(
        prac.keyVerseForMeditationText || refs[0]?.englishText || ""
      ),
    },
    summary: {
      mainDiscovery: String(sum.mainDiscovery || ""),
      mostImportantConnections: Array.isArray(sum.mostImportantConnections)
        ? sum.mostImportantConnections.map((x: unknown) => String(x)).filter(Boolean)
        : [],
      keyReferences:
        Array.isArray(sum.keyReferences) && sum.keyReferences.length > 0
          ? sum.keyReferences.map((x: unknown) => String(x)).filter(Boolean)
          : refs.slice(0, 4).map((r) => r.referenceLabel),
      clearlyTaughtByScripture: String(sum.clearlyTaughtByScripture || ""),
      interpretiveOrUncertain: String(sum.interpretiveOrUncertain || ""),
    },
    visualData: {
      dotGridMotif,
      visualCaption: String(
        vis.visualCaption || introRaw.shortIntroEn || introRaw.shortIntro || question
      ),
      otCount: Number(vis.otCount) || otRefsCount || 1,
      ntCount: Number(vis.ntCount) || ntRefsCount || 1,
      timelineNodes,
      diagramSteps,
    },
  };
}
