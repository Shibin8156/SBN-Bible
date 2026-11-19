export type Locale = "en" | "ml";
export type ThemeMode = "light" | "dark";
export type NavTab = "home" | "bible" | "study" | "explore" | "atlas" | "measurements" | "sanctuary3d" | "library";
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
  fiveQuestionLens: {
    originalLanguageSays: string;
    originalAudienceUnderstood: string;
    oldTestamentConnection: string;
    revealsAboutJesus: string;
    howShouldThisChangeMe: string;
  };
  observation: {
    who: string;
    what: string;
    when: string;
    where: string;
    why: string;
    how: string;
    keyWords: Array<{
      term: string;
      originalScript: string;
      transliteration: string;
      lexicalVsContextual: string;
      sourceLexicon: string;
    }>;
    commandsPromisesWarnings: string[];
  };
  historicalCulturalBackground: {
    periodAndPolitics: string;
    customsAndDailyLife: string;
    originalAudienceUnderstanding: string;
    epistemicNote: string;
  };
  literaryContext: {
    precedingAndFollowing: string;
    chapterAndBookPurpose: string;
    literaryGenreAndStructure: string;
  };
  interpretation: {
    authorIntendedMeaning: string;
    difficultExpressions: string[];
    majorInterpretations: Array<{
      viewpointName: string;
      summary: string;
      epistemicStatus: EpistemicLevel;
    }>;
  };
  crossReferences: Array<{
    reference: string;
    category: string;
    connectionStatus: "Established" | "Suggested";
    explanation: string;
  }>;
  theologicalInsights: Array<{
    doctrine: string;
    insight: string;
    attributedHistoricalVoice: string;
  }>;
  practicalApplication: {
    personal: string;
    familyAndChurch: string;
    examinationQuestions: string[];
    practicalSteps: string[];
    suggestedPrayer: string;
  };
  meditationAndMemorization: {
    keyVerseRef: string;
    keyVerseText: string;
    importance: string;
    memorizationMethod: string;
    revisionSchedule: string;
  };
  references: Array<{
    title: string;
    authorOrOrg: string;
    reliabilityTier: EpistemicLevel;
  }>;
}
