import type { Locale } from "../types/bible";
import type { PatternStudy } from "../types/patterns";

export function getLocalizedPatternStudy(study: PatternStudy, _locale: Locale): PatternStudy {
  return study;
}
