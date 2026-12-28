import { CANON_66 } from "../data/canon";
import type { Locale, OriginalWordEntry, RootWordTopic } from "../types/bible";

export type RootWordTopicFilter = "all" | RootWordTopic;
export type RootWordLangFilter = "all" | "hebrew" | "greek";

export const ROOT_WORD_TOPICS: Array<{
  id: RootWordTopicFilter;
  labelEn: string;
  labelMl: string;
}> = [
  { id: "all", labelEn: "All Words", labelMl: "എല്ലാ വാക്കുകളും" },
  { id: "gods_heart", labelEn: "God's Heart", labelMl: "ദൈവഹൃദയം" },
  { id: "daily_life", labelEn: "Daily Living", labelMl: "നിത്യജീവിതം" },
  { id: "creation_spirit", labelEn: "Creation & Spirit", labelMl: "സൃഷ്ടിയും ആത്മാവും" },
  { id: "worship_promise", labelEn: "Worship & Promise", labelMl: "ആരാധനയും വാഗ്ദാനവും" },
];

export function getWordDisplayId(word: OriginalWordEntry): string {
  return `${word.verseKey}-${word.strongsId}-${word.wordPosition}`;
}

export function getCommonWordTitle(word: OriginalWordEntry, locale: Locale): string {
  if (locale === "ml") {
    return word.commonWordMl || word.commonWordEn || word.transliteration;
  }
  return word.commonWordEn || word.commonWordMl || word.transliteration;
}

export function getSecondaryCommonWord(word: OriginalWordEntry, locale: Locale): string {
  if (locale === "ml") {
    return word.commonWordEn || "";
  }
  return word.commonWordMl || "";
}

export function getShortMeaning(word: OriginalWordEntry, locale: Locale): string {
  if (locale === "ml") {
    return word.shortMeaningMl || word.simpleMeaningMl || word.lexicalMeaningMl;
  }
  return word.shortMeaningEn || word.simpleMeaningEn || word.lexicalMeaningEn;
}

export function getTopicLabel(topic: RootWordTopic | undefined, locale: Locale): string {
  const found = ROOT_WORD_TOPICS.find((t) => t.id === topic);
  if (!found || found.id === "all") {
    return locale === "ml" ? "ബൈബിൾ പദം" : "Bible Word";
  }
  return locale === "ml" ? found.labelMl : found.labelEn;
}

export function getLanguageFriendlyLabel(
  lang: OriginalWordEntry["language"],
  locale: Locale
): string {
  if (lang === "hebrew") {
    return locale === "ml" ? "ഹീബ്രു · പഴയ നിയമം" : "Hebrew · Old Testament";
  }
  if (lang === "aramaic") {
    return locale === "ml" ? "അരമായ · പഴയ നിയമം" : "Aramaic · Old Testament";
  }
  return locale === "ml" ? "ഗ്രീക്ക് · പുതിയ നിയമം" : "Greek · New Testament";
}

export function getFrequencyLabel(count: number, locale: Locale): string {
  if (count >= 200) {
    return locale === "ml" ? "വളരെ സാധാരണം" : "Very common in the Bible";
  }
  if (count >= 50) {
    return locale === "ml" ? "പ്രധാന വാക്ക്" : "Common Bible word";
  }
  if (count >= 15) {
    return locale === "ml" ? "ശ്രദ്ധേയമായ വാക്ക്" : "Appears often";
  }
  return locale === "ml" ? "പ്രത്യേക പ്രയോഗം" : "Rare & special word";
}

export function formatVerseRefLabel(verseKey: string, locale: Locale): string {
  const [bookId, chStr, vStr] = verseKey.split(".");
  const book = CANON_66.find((b) => b.id === bookId);
  if (!book) return verseKey;
  const name = locale === "ml" ? book.nameMl : book.nameEn;
  if (!chStr) return name;
  return vStr ? `${name} ${chStr}:${vStr}` : `${name} ${chStr}`;
}

export function getPartOfSpeechFriendly(partOfSpeech: string, locale: Locale): string {
  const lower = partOfSpeech.toLowerCase();
  if (lower.includes("participle")) {
    return locale === "ml" ? "പ്രവർത്തി സൂചിപ്പിക്കുന്ന വാക്ക്" : "Action word";
  }
  if (lower.includes("verb")) {
    return locale === "ml" ? "ക്രിയ (പ്രവർത്തി)" : "Action word (Verb)";
  }
  if (lower.includes("interjection") || lower.includes("affirm")) {
    return locale === "ml" ? "സമ്മത വാക്ക്" : "Response word";
  }
  if (lower.includes("noun")) {
    return locale === "ml" ? "നാമം (പേര് / ആശയം)" : "Naming word (Noun)";
  }
  if (lower.includes("preposition")) {
    return locale === "ml" ? "വിഭക്തി / ബന്ധപദം" : "Connecting word (Preposition)";
  }
  if (lower.includes("adjective")) {
    return locale === "ml" ? "നാമവിശേഷണം" : "Describing word (Adjective)";
  }
  if (lower.includes("particle")) {
    return locale === "ml" ? "നിപാതം / സഹായകപദം" : "Particle";
  }
  return partOfSpeech;
}

export interface RootWordFilterOptions {
  query?: string;
  language?: RootWordLangFilter;
  topic?: RootWordTopicFilter;
  verseKey?: string;
}

export function filterRootWords(
  words: OriginalWordEntry[],
  options: RootWordFilterOptions
): OriginalWordEntry[] {
  const rawQuery = (options.query || "").trim();
  const q = rawQuery.toLowerCase();
  const language = options.language || "all";
  const topic = options.topic || "all";
  const verseKey = options.verseKey || "ALL";

  return words.filter((w) => {
    if (language !== "all" && w.language !== language) {
      return false;
    }
    if (topic !== "all" && w.topic !== topic) {
      return false;
    }
    if (verseKey !== "ALL" && w.verseKey !== verseKey) {
      return false;
    }
    if (!q) {
      return true;
    }

    const refEn = formatVerseRefLabel(w.verseKey, "en").toLowerCase();
    const refMl = formatVerseRefLabel(w.verseKey, "ml").toLowerCase();

    const haystacks = [
      w.commonWordEn,
      w.commonWordMl,
      w.shortMeaningEn,
      w.shortMeaningMl,
      w.simpleMeaningEn,
      w.simpleMeaningMl,
      w.lexicalMeaningEn,
      w.lexicalMeaningMl,
      w.contextualMeaningEn,
      w.contextualMeaningMl,
      w.wordPictureEn,
      w.wordPictureMl,
      w.transliteration,
      w.pronunciation,
      w.surfaceForm,
      w.lemma,
      w.root,
      w.strongsId,
      w.verseKey,
      refEn,
      refMl,
      w.verseSnippetEn,
      w.verseSnippetMl,
    ];

    return haystacks.some((val) => {
      if (!val) return false;
      return val.toLowerCase().includes(q) || val.includes(rawQuery);
    });
  });
}

export function getRelatedRootWords(
  current: OriginalWordEntry,
  allWords: OriginalWordEntry[],
  limit = 4
): OriginalWordEntry[] {
  const currentId = getWordDisplayId(current);
  const directIds = new Set(current.relatedStrongIds || []);

  const directMatches = allWords.filter(
    (w) => getWordDisplayId(w) !== currentId && directIds.has(w.strongsId)
  );

  if (directMatches.length >= limit) {
    return directMatches.slice(0, limit);
  }

  const used = new Set(directMatches.map(getWordDisplayId));
  used.add(currentId);

  const sameTopic = allWords.filter(
    (w) => !used.has(getWordDisplayId(w)) && w.topic && w.topic === current.topic
  );

  return [...directMatches, ...sameTopic].slice(0, limit);
}

export function stepRootWordId(
  words: OriginalWordEntry[],
  currentId: string,
  delta: number
): string {
  if (words.length === 0) return currentId;
  const idx = words.findIndex((w) => getWordDisplayId(w) === currentId);
  const base = idx === -1 ? 0 : idx;
  const nextIdx = (base + delta + words.length) % words.length;
  return getWordDisplayId(words[nextIdx]);
}
