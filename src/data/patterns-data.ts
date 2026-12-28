import type { PatternStudy } from "../types/patterns";
import { PATTERNS_STUDIES_A } from "./patterns-studies-a";
import { PATTERNS_STUDIES_B } from "./patterns-studies-b";
import { PATTERNS_STUDIES_C } from "./patterns-studies-c";
import { PATTERNS_STUDIES_100_A } from "./patterns-studies-100a";
import { PATTERNS_STUDIES_100_B } from "./patterns-studies-100b";

export const ALL_PATTERN_STUDIES: PatternStudy[] = [
  ...PATTERNS_STUDIES_A,
  ...PATTERNS_STUDIES_B,
  ...PATTERNS_STUDIES_C,
  ...PATTERNS_STUDIES_100_A,
  ...PATTERNS_STUDIES_100_B,
];

export function getPatternStudyById(id: string): PatternStudy | undefined {
  return ALL_PATTERN_STUDIES.find((s) => s.id === id || s.slug === id);
}

export function searchPatternStudies(
  studies: PatternStudy[],
  query: string
): PatternStudy[] {
  const q = query.trim().toLowerCase();
  if (!q) return studies;
  return studies.filter((s) => {
    const haystack = [
      s.introduction.titleEn,
      s.introduction.titleMl,
      s.introduction.centralQuestionEn,
      s.introduction.centralQuestionMl,
      s.introduction.shortIntroEn,
      s.introduction.mainPassageRef,
      ...s.tags,
      ...s.bibleReferences.map((r) => r.referenceLabel),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
