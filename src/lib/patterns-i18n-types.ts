export interface EventStudyMlOverlay {
  whatHappened: string;
  whoInvolved: string;
  whenAndWhere: string;
  historicalSituation: string;
  whyItHappened: string;
  aftermath: string;
  originalAudienceUnderstood: string;
  immediateContextTeaching: string;
}

export interface PassageConnectionMlOverlay {
  eventOrOccurrence: string;
  sharedThemeOrPattern: string;
  importantDifferences: string;
  connectionToCentralTopic: string;
  broaderNarrativeSignificance: string;
}

export interface LexicalStudyMlOverlay {
  meaning: string;
  usageInPassage: string;
  otherOccurrences: string;
  lexicalSource: string;
}

export interface HistoricalBgMlOverlay {
  historicalPeriod: string;
  culturalCustoms: string;
  religiousPractices: string;
  politicalSituation: string;
  geography: string;
  originalAudience: string;
  archaeologicalEvidence: string;
}

export interface TheologicalMlOverlay {
  godsCharacter: string;
  godsPromises: string;
  humanNature: string;
  sinAndObedience: string;
  faithAndSalvation: string;
  jesusChrist: string;
  holySpirit: string;
  redemptivePlan: string;
  oldAndNewTestaments: string;
}

export interface ImportantConnectionsMlOverlay {
  originalLanguageSays: string;
  originalAudienceUnderstood: string;
  connectsToOldTestament: string;
  revealsAboutJesus: string;
  howShouldThisChangeMe: string;
}

export interface InterpretationMlOverlay {
  viewpointName: string;
  traditionOrSchool: string;
  biblicalReasoning: string;
}

export interface PracticalAppMlOverlay {
  personalSpiritualLessons: string;
  faithAndChristianLiving: string;
  practicalApplications: string[];
  reflectionQuestions: string[];
  prayerPoints: string[];
  keyVerseForMeditationText: string;
}

export interface SummaryMlOverlay {
  mainDiscovery: string;
  mostImportantConnections: string[];
  clearlyTaughtByScripture: string;
  interpretiveOrUncertain: string;
}

export interface VisualDataMlOverlay {
  visualCaption: string;
  timelineNodes: Array<{ label: string; era: string; note: string }>;
  diagramSteps: Array<{ stage: string; otAnchor: string; bridgeLabel: string; ntAnchor: string }>;
  mapPins?: Array<{ name: string; reference: string; significance: string }>;
}

export interface PatternStudyMlOverlay {
  whyImportant: string;
  chronologicalStages: string[];
  individualEventStudies: EventStudyMlOverlay[];
  passageConnections: PassageConnectionMlOverlay[];
  originalLanguageStudy: LexicalStudyMlOverlay[];
  historicalCulturalBackground: HistoricalBgMlOverlay;
  theologicalSignificance: TheologicalMlOverlay;
  importantConnections: ImportantConnectionsMlOverlay;
  differentInterpretations: InterpretationMlOverlay[];
  practicalApplication: PracticalAppMlOverlay;
  summary: SummaryMlOverlay;
  visualData: VisualDataMlOverlay;
}
