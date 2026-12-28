import type {
  DotGridMotif,
  EvidenceClass,
  PatternCategoryId,
  PatternStudy,
} from "../types/patterns";

export interface PatternAnchorRef {
  bookSlug: string;
  chapter: number;
  verse: number;
  label: string;
  testament: "OT" | "NT";
  era: string;
  noteEn: string;
  noteMl: string;
}

export interface PatternSeed {
  id: string;
  categoryId: PatternCategoryId;
  motif: DotGridMotif;
  evidenceClass: EvidenceClass;
  scope?: "OT & NT" | "OT" | "NT";
  featured?: boolean;
  popular?: boolean;
  recentlyAdded?: boolean;
  titleEn: string;
  titleMl: string;
  questionEn: string;
  questionMl: string;
  summaryEn: string;
  summaryMl: string;
  tags: string[];
  relatedIds: string[];
  otAnchor: PatternAnchorRef;
  ntAnchor: PatternAnchorRef;
  extraRef?: PatternAnchorRef;
  lexWord: string;
  lexLang: "Hebrew" | "Aramaic" | "Greek";
  lexStrongs: string;
  lexTranslit: string;
  lexMeaning: string;
  historicalContext: string;
  christConnection: string;
  application: string;
  reflectionQuestion: string;
  interpretationNote?: string;
}

function defaultBridgeLabel(categoryId: PatternCategoryId): string {
  switch (categoryId) {
    case "numbers":
      return "Covenant Structure";
    case "themes":
      return "Unfolding Theme";
    case "symbols":
      return "Symbolic Echo";
    case "events":
      return "Repeated Event";
    case "prophecies":
      return "Promise & Fulfilment";
    case "characters":
      return "Typological Link";
    case "locations":
      return "Sacred Geography";
    case "periods":
      return "Redemptive Timing";
    case "contrasts":
      return "Deliberate Contrast";
    case "hidden_connections":
      return "Canonical Echo";
  }
}

export function buildPatternStudy(seed: PatternSeed): PatternStudy {
  const refs = [seed.otAnchor, seed.ntAnchor, ...(seed.extraRef ? [seed.extraRef] : [])];
  const otCount = refs.filter((r) => r.testament === "OT").length;
  const ntCount = refs.filter((r) => r.testament === "NT").length;
  const bridge = defaultBridgeLabel(seed.categoryId);

  return {
    id: seed.id,
    slug: seed.id,
    categoryId: seed.categoryId,
    featured: seed.featured ?? false,
    popular: seed.popular ?? false,
    recentlyAdded: seed.recentlyAdded ?? true,
    testamentScope: seed.scope ?? "OT & NT",
    primaryEvidenceClass: seed.evidenceClass,
    tags: seed.tags,
    relatedStudyIds: seed.relatedIds,
    introduction: {
      titleEn: seed.titleEn,
      titleMl: seed.titleMl,
      centralQuestionEn: seed.questionEn,
      centralQuestionMl: seed.questionMl,
      shortIntroEn: seed.summaryEn,
      shortIntroMl: seed.summaryMl,
      whyImportant: `${seed.summaryEn} Reading ${seed.otAnchor.label} alongside ${seed.ntAnchor.label} shows how Scripture weaves historical events, literary echoes, and covenant promise into one coherent story.`,
      mainPassageRef: `${seed.otAnchor.label} & ${seed.ntAnchor.label}`,
      mainPassageBookSlug: seed.otAnchor.bookSlug,
      mainPassageChapter: seed.otAnchor.chapter,
      mainPassageVerse: seed.otAnchor.verse,
    },
    bibleReferences: refs.map((ref) => ({
      bookSlug: ref.bookSlug,
      chapter: ref.chapter,
      verseStart: ref.verse,
      referenceLabel: ref.label,
      testament: ref.testament,
      chronologicalStage: ref.era,
      englishText: ref.noteEn,
      malayalamText: ref.noteMl,
      explanationEn: ref.noteEn,
      explanationMl: ref.noteMl,
    })),
    individualEventStudies: [
      {
        titleEn: `${seed.otAnchor.era}: ${seed.otAnchor.label}`,
        titleMl: `${seed.otAnchor.label} — പഴയനിയമ പശ്ചാത്തലം`,
        reference: seed.otAnchor.label,
        bookSlug: seed.otAnchor.bookSlug,
        chapter: seed.otAnchor.chapter,
        verse: seed.otAnchor.verse,
        whatHappened: seed.otAnchor.noteEn,
        whoInvolved: "God, covenant leaders, and the listening community of Scripture.",
        whenAndWhere: seed.otAnchor.era,
        historicalSituation: seed.historicalContext,
        whyItHappened: `To establish the theological foundation explored in "${seed.titleEn}".`,
        aftermath: `Later biblical writers returned to ${seed.otAnchor.label} as a template for interpreting God's faithfulness.`,
        originalAudienceUnderstood: seed.otAnchor.noteEn,
        immediateContextTeaching: seed.summaryEn,
      },
      {
        titleEn: `${seed.ntAnchor.era}: ${seed.ntAnchor.label}`,
        titleMl: `${seed.ntAnchor.label} — പുതിയനിയമ വെളിപാട്`,
        reference: seed.ntAnchor.label,
        bookSlug: seed.ntAnchor.bookSlug,
        chapter: seed.ntAnchor.chapter,
        verse: seed.ntAnchor.verse,
        whatHappened: seed.ntAnchor.noteEn,
        whoInvolved: "Jesus Christ, the apostles, and the early church community.",
        whenAndWhere: seed.ntAnchor.era,
        historicalSituation: `First-century Mediterranean and Judean readers steeped in Israel's Scriptures.`,
        whyItHappened: seed.christConnection,
        aftermath: `Shaped Christian worship, ethics, and hope across both Jewish and Gentile congregations.`,
        originalAudienceUnderstood: seed.ntAnchor.noteEn,
        immediateContextTeaching: seed.christConnection,
      },
    ],
    passageConnections: [
      {
        eventOrOccurrence: seed.otAnchor.era,
        reference: seed.otAnchor.label,
        testament: seed.otAnchor.testament,
        sharedThemeOrPattern: seed.titleEn,
        importantDifferences: "Speaks first inside Israel's historical covenant stage prior to the Incarnation.",
        connectionToCentralTopic: seed.otAnchor.noteEn,
        broaderNarrativeSignificance: "Plants the covenant pattern and vocabulary inherited by later prophets and apostles.",
        evidenceClass: seed.evidenceClass,
      },
      {
        eventOrOccurrence: seed.ntAnchor.era,
        reference: seed.ntAnchor.label,
        testament: seed.ntAnchor.testament,
        sharedThemeOrPattern: seed.titleEn,
        importantDifferences: "Fulfils, intensifies, or expands the earlier pattern in light of Jesus Christ and the Spirit.",
        connectionToCentralTopic: seed.ntAnchor.noteEn,
        broaderNarrativeSignificance: seed.christConnection,
        evidenceClass: seed.evidenceClass,
      },
    ],
    originalLanguageStudy: [
      {
        originalWord: seed.lexWord,
        language: seed.lexLang,
        strongsId: seed.lexStrongs,
        transliteration: seed.lexTranslit,
        pronunciation: seed.lexTranslit,
        meaning: seed.lexMeaning,
        usageInPassage: `Core term anchoring the meaning of "${seed.titleEn}" in ${seed.otAnchor.label} and ${seed.ntAnchor.label}.`,
        otherOccurrences: `Echoes throughout the canonical arc connecting ${seed.tags.slice(0, 3).join(", ")}.`,
        lexicalSource: "Standard Biblical Lexicon (BDB / HALOT / BDAG)",
      },
    ],
    historicalCulturalBackground: {
      historicalPeriod: `${seed.otAnchor.era} → ${seed.ntAnchor.era}`,
      culturalCustoms: seed.historicalContext,
      religiousPractices: "Read inside Israel's worship calendar, covenant readings, and early church teaching.",
      politicalSituation: "Spans Ancient Near Eastern empires through first-century Roman Judea and the Mediterranean world.",
      geography: "Moves across the lands of Scripture—from Mesopotamia, Egypt, and Sinai to Galilee, Jerusalem, and the nations.",
      originalAudience: "Original Hebrew-speaking covenant households and later Greek-speaking early church assemblies.",
      archaeologicalEvidence: "Supported generally by Ancient Near Eastern inscriptions, Second Temple texts, and Judean archaeology.",
    },
    theologicalSignificance: {
      godsCharacter: `Reveals God's consistency, wisdom, and covenant faithfulness across generations.`,
      godsPromises: seed.summaryEn,
      humanNature: "Shows humanity's need for humility, trust, and God's sustaining grace.",
      sinAndObedience: "Contrasts self-reliance and forgetfulness with faithful listening and obedience.",
      faithAndSalvation: seed.christConnection,
      jesusChrist: seed.christConnection,
      holySpirit: "The Spirit illumines Scripture's unity and writes these covenant truths on believers' hearts.",
      redemptivePlan: `Demonstrates how ${seed.titleEn} fits within God's unified story from Genesis to Revelation.`,
      oldAndNewTestaments: `Links ${seed.otAnchor.label} and ${seed.ntAnchor.label} without erasing either passage's historical context.`,
    },
    importantConnections: {
      originalLanguageSays: `${seed.lexLang} "${seed.lexWord}" (${seed.lexTranslit}, ${seed.lexStrongs}) means ${seed.lexMeaning}.`,
      originalAudienceUnderstood: seed.otAnchor.noteEn,
      connectsToOldTestament: `Anchored in ${seed.otAnchor.label} during the era of ${seed.otAnchor.era}.`,
      revealsAboutJesus: seed.christConnection,
      howShouldThisChangeMe: seed.application,
    },
    differentInterpretations: [
      {
        viewpointName: "Canonical & Redemptive-Historical Reading",
        traditionOrSchool: "Mainstream Christian Biblical Theology",
        biblicalReasoning: seed.christConnection,
        evidenceClass: seed.evidenceClass,
      },
      {
        viewpointName: "Historical-Literary Guardrail",
        traditionOrSchool: "Grammatical-Historical Exegesis",
        biblicalReasoning:
          seed.interpretationNote ??
          `Reads ${seed.otAnchor.label} in its immediate setting first before tracing broader connections to ${seed.ntAnchor.label}.`,
        evidenceClass: "Strong Biblical Connection",
      },
    ],
    practicalApplication: {
      personalSpiritualLessons: seed.application,
      faithAndChristianLiving: `Practice noticing how ${seed.titleEn} reframes daily habits, worship, and relationships.`,
      practicalApplications: [
        `Read ${seed.otAnchor.label} and ${seed.ntAnchor.label} side by side this week, noting shared words and contrasts.`,
        seed.application,
      ],
      reflectionQuestions: [
        seed.reflectionQuestion,
        `How does reading ${seed.otAnchor.label} together with ${seed.ntAnchor.label} deepen your trust in God's faithfulness?`,
      ],
      prayerPoints: [
        `Thank God for His unchanging purpose revealed across both Testaments.`,
        `Ask the Holy Spirit for wisdom to apply "${seed.titleEn}" with humility and love.`,
      ],
      keyVerseForMeditationRef: seed.ntAnchor.label,
      keyVerseForMeditationText: seed.ntAnchor.noteEn,
    },
    summary: {
      mainDiscovery: seed.summaryEn,
      mostImportantConnections: [
        `${seed.otAnchor.label} → ${seed.ntAnchor.label}`,
        seed.christConnection,
      ],
      keyReferences: refs.map((r) => r.label),
      clearlyTaughtByScripture: `${seed.otAnchor.noteEn} ${seed.ntAnchor.noteEn}`,
      interpretiveOrUncertain:
        seed.interpretationNote ??
        "Respect the difference between direct apostolic citations and broader canonical echoes.",
    },
    visualData: {
      dotGridMotif: seed.motif,
      visualCaption: `${seed.otAnchor.label} → ${seed.ntAnchor.label}`,
      otCount,
      ntCount,
      timelineNodes: refs.map((r) => ({
        label: r.era,
        reference: r.label,
        testament: r.testament,
        era: r.era,
        note: r.noteEn,
        bookSlug: r.bookSlug,
        chapter: r.chapter,
        verse: r.verse,
      })),
      diagramSteps: [
        {
          stage: "1",
          otAnchor: seed.otAnchor.label,
          bridgeLabel: bridge,
          ntAnchor: seed.ntAnchor.label,
          evidenceClass: seed.evidenceClass,
        },
        ...(seed.extraRef
          ? [
              {
                stage: "2",
                otAnchor: seed.extraRef.label,
                bridgeLabel: "Canonical Echo",
                ntAnchor: seed.ntAnchor.label,
                evidenceClass: seed.evidenceClass,
              },
            ]
          : []),
      ],
    },
  };
}
