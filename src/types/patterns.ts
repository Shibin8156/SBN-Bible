import type { Locale } from "../types/bible";

export type PatternCategoryId =
  | "numbers"
  | "themes"
  | "symbols"
  | "events"
  | "prophecies"
  | "characters"
  | "locations"
  | "periods"
  | "contrasts"
  | "hidden_connections";

export type EvidenceClass =
  | "Explicit Biblical Teaching"
  | "Strong Biblical Connection"
  | "Recurring Biblical Pattern"
  | "Theological Interpretation"
  | "Debated or Speculative Connection";

export type DotGridMotif =
  | "number_forty"
  | "number_seven"
  | "number_twelve"
  | "wilderness"
  | "creation"
  | "water"
  | "lamb"
  | "crossing"
  | "servant"
  | "covenant_bridge"
  | "sanctuary"
  | "three_days"
  | "contrast_scales"
  | "eden_city"
  | "scroll_pattern";

export interface PatternCategoryMeta {
  id: PatternCategoryId;
  code: string;
  titleEn: string;
  titleMl: string;
  subtitleEn: string;
  subtitleMl: string;
  descriptionEn: string;
  descriptionMl: string;
  accentColor: string;
  sampleTopics: Array<{
    titleEn: string;
    titleMl: string;
    studyId?: string;
    researchPrompt: string;
  }>;
}

export interface PatternBibleRef {
  bookSlug: string;
  chapter: number;
  verseStart: number;
  verseEnd?: number;
  referenceLabel: string;
  testament: "OT" | "NT";
  chronologicalStage: string;
  englishText: string;
  malayalamText: string;
  explanationEn: string;
  explanationMl: string;
}

export interface PatternEventStudy {
  titleEn: string;
  titleMl: string;
  reference: string;
  bookSlug: string;
  chapter: number;
  verse?: number;
  whatHappened: string;
  whoInvolved: string;
  whenAndWhere: string;
  historicalSituation: string;
  whyItHappened: string;
  aftermath: string;
  originalAudienceUnderstood: string;
  immediateContextTeaching: string;
}

export interface PatternComparisonRow {
  eventOrOccurrence: string;
  reference: string;
  testament: "OT" | "NT";
  sharedThemeOrPattern: string;
  importantDifferences: string;
  connectionToCentralTopic: string;
  broaderNarrativeSignificance: string;
  evidenceClass: EvidenceClass;
}

export interface PatternLexicalItem {
  originalWord: string;
  language: "Hebrew" | "Aramaic" | "Greek";
  strongsId: string;
  transliteration: string;
  pronunciation: string;
  meaning: string;
  usageInPassage: string;
  otherOccurrences: string;
  lexicalSource: string;
}

export interface PatternInterpretationView {
  viewpointName: string;
  traditionOrSchool: string;
  biblicalReasoning: string;
  evidenceClass: EvidenceClass;
}

export interface PatternTimelineNode {
  label: string;
  reference: string;
  testament: "OT" | "NT";
  era: string;
  note: string;
  bookSlug: string;
  chapter: number;
  verse?: number;
}

export interface PatternMapPin {
  name: string;
  reference: string;
  lat: number;
  lon: number;
  significance: string;
}

export interface PatternVisualData {
  dotGridMotif: DotGridMotif;
  visualCaption: string;
  otCount: number;
  ntCount: number;
  timelineNodes: PatternTimelineNode[];
  diagramSteps: Array<{
    stage: string;
    otAnchor: string;
    bridgeLabel: string;
    ntAnchor: string;
    evidenceClass: EvidenceClass;
  }>;
  mapPins?: PatternMapPin[];
}

export interface PatternStudy {
  id: string;
  slug: string;
  categoryId: PatternCategoryId;
  featured?: boolean;
  popular?: boolean;
  recentlyAdded?: boolean;
  testamentScope: "OT & NT" | "OT" | "NT";
  primaryEvidenceClass: EvidenceClass;
  studyLanguage?: Locale;
  isAiGenerated?: boolean;
  tags: string[];
  relatedStudyIds: string[];

  // 1. Topic Introduction
  introduction: {
    titleEn: string;
    titleMl: string;
    centralQuestionEn: string;
    centralQuestionMl: string;
    shortIntroEn: string;
    shortIntroMl: string;
    whyImportant: string;
    mainPassageRef: string;
    mainPassageBookSlug: string;
    mainPassageChapter: number;
    mainPassageVerse?: number;
  };

  // 2. All Relevant Bible References
  bibleReferences: PatternBibleRef[];

  // 3. Individual Event Studies
  individualEventStudies: PatternEventStudy[];

  // 4. Connections Between Passages
  passageConnections: PatternComparisonRow[];

  // 5. Original Language Study
  originalLanguageStudy: PatternLexicalItem[];

  // 6. Historical & Cultural Background
  historicalCulturalBackground: {
    historicalPeriod: string;
    culturalCustoms: string;
    religiousPractices: string;
    politicalSituation: string;
    geography: string;
    originalAudience: string;
    archaeologicalEvidence: string;
  };

  // 7. Theological Significance
  theologicalSignificance: {
    godsCharacter: string;
    godsPromises: string;
    humanNature: string;
    sinAndObedience: string;
    faithAndSalvation: string;
    jesusChrist: string;
    holySpirit: string;
    redemptivePlan: string;
    oldAndNewTestaments: string;
  };

  // 8. Important Biblical Connections (5 Core Questions)
  importantConnections: {
    originalLanguageSays: string;
    originalAudienceUnderstood: string;
    connectsToOldTestament: string;
    revealsAboutJesus: string;
    howShouldThisChangeMe: string;
  };

  // 9. Different Interpretations
  differentInterpretations: PatternInterpretationView[];

  // 10. Practical Application
  practicalApplication: {
    personalSpiritualLessons: string;
    faithAndChristianLiving: string;
    practicalApplications: string[];
    reflectionQuestions: string[];
    prayerPoints: string[];
    keyVerseForMeditationRef: string;
    keyVerseForMeditationText: string;
  };

  // 11. Summary
  summary: {
    mainDiscovery: string;
    mostImportantConnections: string[];
    keyReferences: string[];
    clearlyTaughtByScripture: string;
    interpretiveOrUncertain: string;
  };

  // Visual & Interactive Data
  visualData: PatternVisualData;
}

export interface ReadingPathItem {
  id: string;
  titleEn: string;
  titleMl: string;
  descriptionEn: string;
  descriptionMl: string;
  durationLabel: string;
  studyIds: string[];
}
