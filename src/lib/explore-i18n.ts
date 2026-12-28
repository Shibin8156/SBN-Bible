import type { Locale } from "../types/bible";
import { CANON_66 } from "../data/canon";

const BOOK_NAME_ML_BY_ID = new Map(CANON_66.map((b) => [b.id.toUpperCase(), b.nameMl]));
const BOOK_NAME_EN_BY_ID = new Map(CANON_66.map((b) => [b.id.toUpperCase(), b.nameEn]));
const BOOK_ML_BY_EN = new Map(CANON_66.map((b) => [b.nameEn.toLowerCase(), b.nameMl]));

export function formatLocalizedVerseKey(verseKey: string, locale: Locale): string {
  const parts = verseKey.trim().split(".");
  if (parts.length < 2) return verseKey;
  const bookId = parts[0].toUpperCase();
  const bookName =
    locale === "ml"
      ? (BOOK_NAME_ML_BY_ID.get(bookId) ?? BOOK_NAME_EN_BY_ID.get(bookId) ?? bookId)
      : (BOOK_NAME_EN_BY_ID.get(bookId) ?? bookId);
  if (parts.length >= 3) return `${bookName} ${parts[1]}:${parts[2]}`;
  return `${bookName} ${parts[1]}`;
}

export function localizeBibleReference(ref: string, locale: Locale): string {
  if (locale !== "ml" || !ref) return ref;
  let out = ref;
  for (const book of CANON_66) {
    if (out.includes(book.nameEn)) {
      out = out.replaceAll(book.nameEn, book.nameMl);
    }
  }
  return out;
}

export function localizeBookNameList(names: ReadonlyArray<string>, locale: Locale): string[] {
  if (locale !== "ml") return [...names];
  return names.map((name) => BOOK_ML_BY_EN.get(name.trim().toLowerCase()) ?? name);
}

export function localizeProperTerms(text: string, _locale: Locale): string {
  return text;
}

export function translateTestamentScope(scope: string, locale: Locale): string {
  if (locale !== "ml") return scope;
  const key = scope.trim().toLowerCase();
  if (key === "ot" || key === "old testament" || key === "old") return "പഴയ നിയമം";
  if (key === "nt" || key === "new testament" || key === "new") return "പുതിയ നിയമം";
  if (key === "both" || key === "ot & nt" || key === "ot+nt") return "പഴയ & പുതിയ നിയമം";
  return scope;
}

export function translateTimelinePeriod(period: string, locale: Locale): string {
  if (locale !== "ml") return period;
  const map: Record<string, string> = {
    all: "എല്ലാ കാലഘട്ടങ്ങളും",
    patriarchs: "പിതാക്കന്മാർ",
    exodus: "പുറപ്പാട്",
    monarchy: "രാജഭരണം",
    exile: "പ്രവാസവും മടങ്ങിവരവും",
    life_of_jesus: "യേശുവിന്റെ ജീവിതം",
    early_church: "ആദിമസഭ",
  };
  return map[period] ?? period;
}

export function translateClassification(value: string, _locale: Locale): string {
  return value;
}

export function translateConfidence(value: string, _locale: Locale): string {
  return value;
}

export function translateCountry(value: string, _locale: Locale): string {
  return value;
}

export function translateDateDisplay(value: string, _locale: Locale): string {
  return value;
}

export function translateEventType(value: string, _locale: Locale): string {
  return value;
}

export function translatePeriodLabel(value: string, _locale: Locale): string {
  return value;
}

export function translatePlaceRegion(value: string, _locale: Locale): string {
  return value;
}

export function translateQuizCategory(value: string, _locale: Locale): string {
  return value;
}

export function translateQuizDifficulty(value: string, locale: Locale): string {
  if (locale !== "ml") return value;
  const key = value.trim().toLowerCase();
  if (key === "easy") return "ലളിതം";
  if (key === "medium") return "ഇടത്തരം";
  if (key === "hard") return "കഠിനം";
  return value;
}

export function translateXrefRelation(value: string, _locale: Locale): string {
  return value;
}

export function translateXrefSource(value: string, _locale: Locale): string {
  return value;
}

export function translateXrefStatus(value: string, _locale: Locale): string {
  return value;
}

export function translateBookOutlineLine(value: string, _locale: Locale): string {
  return value;
}

export function translateElevationDisplay(value: string, _locale: Locale): string {
  return value;
}

export function translateGalleryProvenance(value: string, _locale: Locale): string {
  return value;
}

export function translateOriginalNameDisplay(value: string, _locale: Locale): string {
  return value;
}

export function translateDotGridMotif(value: string, _locale: Locale): string {
  return value;
}

export function translatePatternDuration(value: string, _locale: Locale): string {
  return value;
}

export function translateRelationType(value: string, _locale: Locale): string {
  return value;
}
