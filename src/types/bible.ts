export type Locale = "en" | "ml";
export type ThemeMode = "light" | "dark";
export type NavTab = "home" | "bible" | "study" | "songs" | "explore" | "atlas" | "measurements" | "sanctuary3d" | "library";
export type ExploreSection =
  | "books"
  | "patterns"
  | "characters"
  | "places"
  | "languages"
  | "crossrefs"
  | "timeline"
  | "topics"
  | "visuals"
  | "quizzes"
  | "search";

export type BookCategory =
  | "law"
  | "historical"
  | "poetry_wisdom"
  | "major_prophets"
  | "minor_prophets"
  | "gospels"
  | "acts"
  | "pauline_epistles"
  | "general_epistles"
  | "revelation";

export interface CanonBook {
  id: string;
  slug: string;
  testament: "OT" | "NT";
  category: BookCategory;
  chapterCount: number;
  nameEn: string;
  nameMl: string;
  apiName: string;
}

export interface TranslationMeta {
  id: string;
  code: string;
  languageCode: Locale;
  fullName: string;
  nativeName: string;
  licenseType: string;
  copyrightNotice: string;
  requiresLicenseOrImport?: boolean;
}

export interface VerseEntry {
  verse: number;
  verseKey: string;
  text: string;
  sectionHeading?: string;
}

export type RootWordTopic =
  | "gods_heart"
  | "daily_life"
  | "creation_spirit"
  | "worship_promise";

export interface OriginalWordEntry {
  verseKey: string;
  wordPosition: number;
  language: "hebrew" | "aramaic" | "greek";
  surfaceForm: string;
  lemma: string;
  root?: string;
  transliteration: string;
  pronunciation: string;
  strongsId: string;
  partOfSpeech: string;
  morphologyCode: string;
  morphologyHumanEn: string;
  morphologyHumanMl: string;
  lexicalMeaningEn: string;
  lexicalMeaningMl: string;
  contextualMeaningEn: string;
  contextualMeaningMl: string;
  occurrenceCount: number;
  lexiconSource: string;
  // Common-reader-first fields
  commonWordEn?: string;
  commonWordMl?: string;
  shortMeaningEn?: string;
  shortMeaningMl?: string;
  simpleMeaningEn?: string;
  simpleMeaningMl?: string;
  wordPictureEn?: string;
  wordPictureMl?: string;
  verseSnippetEn?: string;
  verseSnippetMl?: string;
  englishConnectionEn?: string;
  englishConnectionMl?: string;
  topic?: RootWordTopic;
  relatedStrongIds?: string[];
}

export interface CrossReferenceEntry {
  id: string;
  fromVerseKey: string;
  toVerseKey: string;
  toBookSlug: string;
  toChapter: number;
  toVerse: number;
  toRefLabelEn: string;
  toRefLabelMl: string;
  relationType: "quotation" | "prophecy_fulfillment" | "parallel" | "thematic" | "word_link";
  connectionStatus: "established" | "suggested";
  explanationEn: string;
  explanationMl: string;
  sourceName: string;
}

export type EpistemicLevel =
  | "Biblical Text"
  | "Historical Fact"
  | "Archaeological Evidence"
  | "Scholarly Consensus"
  | "Scholarly Disagreement"
  | "Traditional View"
  | "Uncertain Identification"
  | "AI Synthesis";

export interface StudyResult {
  title: string;
  passageOrTopic: string;
  studyLanguage: Locale;
  translationUsed: string;
  // Section 1: Introduction and Overview
  introduction: {
    mainTheme: string;
    centralMessage: string;
    passagePurpose: string;
    keyVerse: string;
    briefSummary: string;
    bibleWideImportance: string;
    majorDivisions: Array<{
      divisionTitle: string;
      verseRange: string;
      summary: string;
    }>;
  };
  // Section 7 (Five-Question Lens + Deeper Interpretation)
  fiveQuestionLens: {
    originalLanguageSays: string;
    originalAudienceUnderstood: string;
    oldTestamentConnection: string;
    revealsAboutJesus: string;
    howShouldThisChangeMe: string;
  };
  // Section 2: Biblical Observation
  observation: {
    who: string;
    what: string;
    when: string;
    where: string;
    why: string;
    how: string;
    mainCharacters: string;
    importantEvents: string;
    repeatedWordsAndIdeas: string;
    contrastsAndComparisons: string;
    causeAndEffect: string;
    passageChanges: string;
    explicitVsNotSaid: string;
    keyWords: Array<{
      term: string;
      originalScript: string;
      transliteration: string;
      lexicalVsContextual: string;
      sourceLexicon: string;
    }>;
    commandsPromisesWarnings: string[];
  };
  // Section 3: Verse-by-Verse Explanation (English + Natural Malayalam)
  verseByVerse: Array<{
    verseRef: string;
    bibleText: string;
    simpleMeaningEn: string;
    malayalamExplanation: string;
    context: string;
    detailedInterpretation: string;
    importantWords: string;
    crossReferences: string;
    practicalLesson: string;
  }>;
  // Section 4: Original Language Study – Hebrew and Greek
  originalLanguageStudy: Array<{
    originalWord: string;
    transliteration: string;
    strongsId: string;
    basicMeaning: string;
    contextualMeaning: string;
    relatedUsage: string;
    significance: string;
  }>;
  grammarAndTranslationNotes: {
    rootsAndForms: string;
    verbTensesAndGrammar: string;
    idiomsAndFigures: string;
    translationDifferences: string;
  };
  // Section 5: Historical and Cultural Background + Places and Geography
  historicalCulturalBackground: {
    periodAndPolitics: string;
    authorAndAudience: string;
    religiousPractices: string;
    customsAndDailyLife: string;
    socialStructure: string;
    historicalEvents: string;
    unfamiliarPractices: string;
    originalAudienceUnderstanding: string;
    epistemicNote: string;
  };
  placesAndGeography: Array<{
    biblicalName: string;
    ancientName: string;
    modernName: string;
    presentCountryOrRegion: string;
    historicalSignificance: string;
    roleInPassage: string;
  }>;
  // Section 6: Literary Context and Biblical Structure
  literaryContext: {
    precedingAndFollowing: string;
    chapterAndBookPurpose: string;
    fitsInChapterAndBook: string;
    literaryGenreAndStructure: string;
    literaryDevices: string;
    authorCentralArgument: string;
    originalAudienceUnderstanding: string;
  };
  // Section 7: Interpretation
  interpretation: {
    authorIntendedMeaning: string;
    spiritualAndTheologicalMeaning: string;
    teachesAboutGod: string;
    revealsAboutHumanitySinFaith: string;
    commonMisunderstandings: string;
    difficultExpressions: string[];
    majorInterpretations: Array<{
      viewpointName: string;
      summary: string;
      epistemicStatus: EpistemicLevel;
    }>;
  };
  // Section 8: Old and New Testament Connections + Cross-References
  testamentConnections: {
    otBackground: string;
    ntFulfillmentOrDevelopment: string;
    propheciesAndFulfillments: string;
    covenantConnections: string;
    similarEventsPeopleTeachings: string;
    repeatedBibleThemes: string;
    quotationsAndAllusions: string;
  };
  crossReferences: Array<{
    reference: string;
    category: string;
    connectionStatus: "Established" | "Suggested" | string;
    explanation: string;
  }>;
  // Section 9: Jesus Christ – Christ-Centred Study
  christCentredStudy: {
    identityCharacterMission: string;
    directReferences: string;
    propheciesConcerningChrist: string;
    typesAndForeshadowings: string;
    gospelAndMinistryConnection: string;
  };
  // Section 10: Theological and Doctrinal Study
  theologicalInsights: Array<{
    doctrine: string;
    insight: string;
    scriptureSupport: string;
    directTeachingVsInferred: string;
    attributedHistoricalVoice: string;
  }>;
  // Section 11: Biblical Patterns, Symbols and Connections
  patternsAndSymbols: Array<{
    patternOrSymbol: string;
    category: string;
    biblicalEvidence: string;
    crossPassageSignificance: string;
  }>;
  // Section 12: Character Study
  characterStudies: Array<{
    nameAndMeaning: string;
    familyAndBackground: string;
    historicalSetting: string;
    roleInPassageAndBible: string;
    qualitiesAndWeaknesses: string;
    faithDecisionsActions: string;
    relationshipWithGodAndOthers: string;
    keyLifeEvents: string;
    lessons: string;
    scriptureRefs: string;
    explicitVsTraditionalNote: string;
  }>;
  // Section 13: Consolidated Important Words, Themes and Cross-References Table
  consolidatedTable: Array<{
    wordOrPhrase: string;
    mainTheme: string;
    relatedRefs: string;
    connectionExplanation: string;
    significance: string;
  }>;
  // Section 14: Historical and Visual Exploration
  visualExploration: {
    geographicComparison: string;
    timelineSequence: string;
    relationshipOrFamilyFlow: string;
    culturalOrArchitecturalVisual: string;
    measurementsComparison: string;
    uncertainDetailsNote: string;
  };
  // Section 15: Practical Application – Personal and Daily Life
  practicalApplication: {
    personal: string;
    familyAndChurch: string;
    whatToBelieve: string;
    whatToStopDoing: string;
    whatToStartDoing: string;
    whatToChange: string;
    attitudeToDevelop: string;
    relationshipWithGod: string;
    workAndSociety: string;
    warningToHeed: string;
    promiseToHold: string;
    examinationQuestions: string[];
    practicalSteps: string[];
    suggestedPrayer: string;
  };
  // Section 16: Reflection and Self-Examination
  reflectionQuestions: Array<{
    focusArea: string;
    question: string;
  }>;
  // Section 17: Memory Verse and Meditation
  meditationAndMemorization: {
    keyVerseRef: string;
    keyVerseText: string;
    malayalamExplanation: string;
    importance: string;
    keyWordsToRemember: string;
    meditationGuide: string;
    memorizationMethod: string;
    revisionSchedule: string;
  };
  // Section 18: Final Summary
  finalSummary: {
    mainMessage: string;
    importantLessons: string[];
    keyTheologicalTruths: string;
    originalLanguageDiscoveries: string;
    meaningfulCrossReferences: string;
    practicalActions: string[];
    oneCentralTruth: string;
  };
  // Section 19: Closing Prayer
  closingPrayer: string;
  // Section 20: Study Questions and Knowledge Check
  knowledgeCheck: Array<{
    category: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  references: Array<{
    title: string;
    authorOrOrg: string;
    reliabilityTier: EpistemicLevel;
  }>;
}
