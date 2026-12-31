import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lightbulb,
  Quote,
  RotateCcw,
  Search,
  Volume2,
  X,
} from "lucide-react";
import type { Locale, OriginalWordEntry } from "../../types/bible";
import { ORIGINAL_WORDS_DATA } from "../../data/original-words";
import { EXPLORE_FEATURE_PLATES } from "../../lib/explore-visuals";
import {
  ROOT_WORD_TOPICS,
  filterRootWords,
  formatVerseRefLabel,
  getCommonWordTitle,
  getFrequencyLabel,
  getLanguageFriendlyLabel,
  getPartOfSpeechFriendly,
  getRelatedRootWords,
  getSecondaryCommonWord,
  getShortMeaning,
  getTopicLabel,
  getWordDisplayId,
  stepRootWordId,
  type RootWordLangFilter,
  type RootWordTopicFilter,
} from "../../lib/word-study";
import { ResilientPlateImage, WordMorphologyDiagram } from "../ExploreVisualModels";

interface RootWordsSectionProps {
  locale: Locale;
  initialVerseKey?: string;
  onOpenVerseKey: (verseKey: string) => void;
}

export function RootWordsSection({
  locale,
  initialVerseKey,
  onOpenVerseKey,
}: RootWordsSectionProps) {
  const isMl = locale === "ml";
  const reducedMotion = useReducedMotion();
  const detailRef = useRef<HTMLElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [langFilter, setLangFilter] = useState<RootWordLangFilter>("all");
  const [topicFilter, setTopicFilter] = useState<RootWordTopicFilter>("all");
  const [verseFilter, setVerseFilter] = useState<string>(
    initialVerseKey && ORIGINAL_WORDS_DATA.some((w) => w.verseKey === initialVerseKey)
      ? initialVerseKey
      : "ALL"
  );
  const [showScholarDetails, setShowScholarDetails] = useState(false);

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialVerseKey) {
      const match = ORIGINAL_WORDS_DATA.find((w) => w.verseKey === initialVerseKey);
      if (match) return getWordDisplayId(match);
    }
    return getWordDisplayId(ORIGINAL_WORDS_DATA[0]);
  });

  // Keep synced when the user clicks "Root Words" on a different verse inside the Bible Reader
  useEffect(() => {
    if (!initialVerseKey) return;
    const match = ORIGINAL_WORDS_DATA.find((w) => w.verseKey === initialVerseKey);
    if (match) {
      setVerseFilter(initialVerseKey);
      setLangFilter("all");
      setTopicFilter("all");
      setSearchQuery("");
      setSelectedId(getWordDisplayId(match));
      setShowScholarDetails(false);
    }
  }, [initialVerseKey]);

  const filteredWords = useMemo(
    () =>
      filterRootWords(ORIGINAL_WORDS_DATA, {
        query: searchQuery,
        language: langFilter,
        topic: topicFilter,
        verseKey: verseFilter,
      }),
    [searchQuery, langFilter, topicFilter, verseFilter]
  );

  const activeWord: OriginalWordEntry | null = useMemo(() => {
    if (filteredWords.length === 0) return null;
    return (
      filteredWords.find((w) => getWordDisplayId(w) === selectedId) || filteredWords[0]
    );
  }, [filteredWords, selectedId]);

  const maxWordOccurrences = useMemo(
    () => Math.max(1, ...ORIGINAL_WORDS_DATA.map((w) => w.occurrenceCount)),
    []
  );

  const relatedWords = useMemo(
    () => (activeWord ? getRelatedRootWords(activeWord, ORIGINAL_WORDS_DATA, 3) : []),
    [activeWord]
  );

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    langFilter !== "all" ||
    topicFilter !== "all" ||
    verseFilter !== "ALL";

  const resetAllFilters = () => {
    setSearchQuery("");
    setLangFilter("all");
    setTopicFilter("all");
    setVerseFilter("ALL");
  };

  const selectWord = (word: OriginalWordEntry, scrollOnMobile = true) => {
    setSelectedId(getWordDisplayId(word));
    setShowScholarDetails(false);
    if (scrollOnMobile && typeof window !== "undefined" && window.innerWidth < 1024) {
      window.setTimeout(() => {
        detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const handleStep = (delta: number) => {
    if (!activeWord || filteredWords.length <= 1) return;
    const nextId = stepRootWordId(filteredWords, getWordDisplayId(activeWord), delta);
    const nextWord = filteredWords.find((w) => getWordDisplayId(w) === nextId);
    if (nextWord) {
      selectWord(nextWord, false);
    }
  };

  const handleOpenRelated = (rel: OriginalWordEntry) => {
    // Ensure the related word is visible even if filters were hiding it
    const visible = filteredWords.some(
      (w) => getWordDisplayId(w) === getWordDisplayId(rel)
    );
    if (!visible) {
      resetAllFilters();
    }
    setSelectedId(getWordDisplayId(rel));
    setShowScholarDetails(false);
    detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Plain-Language Welcome & 3-Step Visual Explainer */}
      <section className="surface-panel rounded-[26px] overflow-hidden shadow-sm grid lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-4 relative min-h-[190px] overflow-hidden border-b lg:border-b-0 lg:border-r border-[#19223c]/10 dark:border-white/10">
          <ResilientPlateImage
            src={EXPLORE_FEATURE_PLATES.languages.imageUrl}
            alt={EXPLORE_FEATURE_PLATES.languages.altEn}
            className="h-full w-full object-cover"
            fallbackTitle={isMl ? "ഹീബ്രു & ഗ്രീക്ക് ചുരുളുകൾ" : "Hebrew & Greek Manuscripts"}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#090e1d]/82 via-[#090e1d]/24 to-transparent"
          />
          <p className="absolute bottom-3 left-4 right-4 text-[11px] font-medium text-[#eef2ff]/95 tracking-wide">
            {isMl ? "പഴയ നിയമം (ഹീബ്രു) · പുതിയ നിയമം (ഗ്രീക്ക്)" : "Old Testament (Hebrew) · New Testament (Greek)"}
          </p>
        </div>

        <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5948ca] dark:text-[#b7b0ff]">
              {isMl ? "എന്താണ് മൂലപദ പഠനം?" : "What Is a Root Word?"}
            </p>
            <h2 className="font-display text-2xl sm:text-[1.75rem] font-bold text-[#19223c] dark:text-[#eef2ff] leading-tight text-balance">
              {isMl
                ? "പരിചിതമായ ബൈബിൾ വാക്കുകളുടെ ആഴമേറിയ അർത്ഥം ലളിതമായി"
                : "Familiar Bible words, explained simply from their roots"}
            </h2>
            <p className="text-sm text-[#4f473f] dark:text-[#cbc3b8] leading-relaxed max-w-2xl">
              {isMl
                ? "ബൈബിൾ ആദ്യം എഴുതപ്പെട്ടത് ഹീബ്രു, ഗ്രീക്ക് ഭാഷകളിലാണ്. പലപ്പോഴും ഒരു പുരാതന വാക്ക് നാം കരുതുന്നതിലും വലിയൊരു ചിത്രം ഉൾക്കൊള്ളുന്നു. താഴെയുള്ള ഏതെങ്കിലും പരിചിതമായ വാക്ക് തിരഞ്ഞെടുത്ത് അതിന്റെ യഥാർത്ഥ അർത്ഥം മനസ്സിലാക്കാം."
                : "The Bible was originally written in Hebrew and Greek. One ancient word often holds a much richer picture than a single modern word can capture. Pick any everyday Bible word below to discover what it really means."}
            </p>
          </div>

          {/* 3-Step Unboxed Explainer Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3.5 border-t border-[#19223c]/10 dark:border-white/10">
            <div className="space-y-0.5">
              <p className="font-mono-tabular text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                {isMl ? "ഘട്ടം 1" : "Step 1"}
              </p>
              <p className="text-sm font-semibold text-[#19223c] dark:text-[#eef2ff]">
                {isMl ? "പരിചിതമായ വാക്ക്" : "Start with a known word"}
              </p>
              <p className="text-xs text-[#596680] dark:text-[#b0bed8]">
                {isMl ? "ഉദാ: സമാധാനം, സ്നേഹം, കൃപ" : "Like Peace, Love, or Grace"}
              </p>
            </div>
            <div className="space-y-0.5 sm:border-l sm:border-[#19223c]/10 sm:dark:border-white/10 sm:pl-3">
              <p className="font-mono-tabular text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                {isMl ? "ഘട്ടം 2" : "Step 2"}
              </p>
              <p className="text-sm font-semibold text-[#19223c] dark:text-[#eef2ff]">
                {isMl ? "ലളിതമായ അർത്ഥവും ചിത്രവും" : "See its real-life picture"}
              </p>
              <p className="text-xs text-[#596680] dark:text-[#b0bed8]">
                {isMl ? "സാധാരണ ജീവിതത്തിലെ ഉദാഹരണത്തിലൂടെ" : "Explained with everyday imagery"}
              </p>
            </div>
            <div className="space-y-0.5 sm:border-l sm:border-[#19223c]/10 sm:dark:border-white/10 sm:pl-3">
              <p className="font-mono-tabular text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                {isMl ? "ഘട്ടം 3" : "Step 3"}
              </p>
              <p className="text-sm font-semibold text-[#19223c] dark:text-[#eef2ff]">
                {isMl ? "മൂലപദവും ഉച്ചാരണവും" : "Hear the original word"}
              </p>
              <p className="text-xs text-[#596680] dark:text-[#b0bed8]">
                {isMl ? "ഹീബ്രു/ഗ്രീക്ക് പേരും കൂടുതൽ പഠനവും" : "Shalom · Deep grammar optional"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Optional contextual banner when opened directly from a Bible verse */}
      {verseFilter !== "ALL" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#5948ca]/25 bg-[#f5ede0] dark:bg-[#2a2319] px-4 py-2.5 text-sm text-[#3d3326] dark:text-[#efe6d8]">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#5948ca] dark:text-[#b7b0ff] shrink-0" aria-hidden="true" />
            <span>
              {isMl
                ? `കാണിക്കുന്നത്: ${formatVerseRefLabel(verseFilter, locale)} എന്ന വാക്യത്തിലെ പ്രധാന വാക്കുകൾ`
                : `Showing key words from ${formatVerseRefLabel(verseFilter, locale)}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setVerseFilter("ALL")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#7a5422] dark:text-[#e4c68e] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{isMl ? `എല്ലാ ${ORIGINAL_WORDS_DATA.length} വാക്കുകളും കാണുക` : `Show all ${ORIGINAL_WORDS_DATA.length} words`}</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 2. Master-Detail Workspace: Everyday Word List + Clear Story Reader */}
      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Search + Filters + Familiar Biblical Word Index */}
        <aside className="lg:col-span-4 surface-panel rounded-[26px] p-4 sm:p-5 space-y-4 shadow-sm lg:sticky lg:top-20">
          {/* Search Input */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#596680] dark:text-[#b0bed8]"
              aria-hidden="true"
            />
            <input
              type="text"
              data-testid="root-word-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isMl
                  ? "വാക്ക് തിരയുക (സ്നേഹം, സമാധാനം, peace)..."
                  : "Search a word (Peace, Grace, Shalom)..."
              }
              aria-label={isMl ? "ബൈബിൾ വാക്ക് തിരയുക" : "Search biblical root words"}
              className="w-full rounded-full border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] pl-10 pr-9 py-2.5 text-sm text-[#19223c] dark:text-[#eef2ff] placeholder:text-[#867c70] dark:placeholder:text-[#7e7569] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear search"}
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#596680] hover:text-[#19223c] dark:hover:text-[#eef2ff] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Language Toggle (All / Hebrew OT / Greek NT) */}
          <div
            role="group"
            aria-label={isMl ? "ഭാഷ തിരഞ്ഞെടുക്കുക" : "Filter by Bible testament"}
            className="grid grid-cols-3 gap-1 rounded-full border border-[#19223c]/10 dark:border-white/10 bg-[#e1e6f7]/75 dark:bg-[#101931] p-1 text-xs font-semibold"
          >
            {(
              [
                { id: "all", label: isMl ? "എല്ലാം" : "All" },
                { id: "hebrew", label: isMl ? "ഹീബ്രു" : "Hebrew" },
                { id: "greek", label: isMl ? "ഗ്രീക്ക്" : "Greek" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`root-word-lang-${opt.id}`}
                onClick={() => setLangFilter(opt.id)}
                className={`rounded-full px-2.5 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  langFilter === opt.id
                    ? "bg-[#19223c] dark:bg-[#eef2ff] text-[#eef2ff] dark:text-[#19223c] shadow-xs"
                    : "text-[#56647e] dark:text-[#ccd4ec] hover:text-[#19223c] dark:hover:text-[#eef2ff]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Topic Filter Row (Simple Underline/Button Text Tabs) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {ROOT_WORD_TOPICS.map((topic) => {
              const active = topicFilter === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  data-testid={`root-word-topic-${topic.id}`}
                  onClick={() => setTopicFilter(topic.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#5948ca] text-[#f6f7fc] dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                      : "text-[#56647e] dark:text-[#ccd4ec] hover:bg-[#e1e6f7] dark:hover:bg-[#292949]"
                  }`}
                >
                  {isMl ? topic.labelMl : topic.labelEn}
                </button>
              );
            })}
          </div>

          {/* Result Count Line */}
          <div className="flex items-center justify-between text-xs text-[#596680] dark:text-[#b0bed8] pt-1 border-t border-[#19223c]/10 dark:border-white/10">
            <span className="font-mono-tabular tabular-nums">
              {isMl
                ? `${filteredWords.length} വാക്കുകൾ`
                : `${filteredWords.length} ${filteredWords.length === 1 ? "word" : "words"}`}
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>{isMl ? "റീസെറ്റ്" : "Reset"}</span>
              </button>
            )}
          </div>

          {/* Scrollable Common Words List */}
          {filteredWords.length === 0 ? (
            <div className="rounded-2xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#101931] p-5 text-center space-y-2">
              <p className="text-sm font-semibold text-[#19223c] dark:text-[#eef2ff]">
                {isMl ? "വാക്കുകളൊന്നും കണ്ടെത്തിയില്ല" : "No matching words found"}
              </p>
              <p className="text-xs text-[#596680] dark:text-[#b0bed8]">
                {isMl
                  ? "വേറെയൊരു ലളിതമായ വാക്ക് തിരയുക അല്ലെങ്കിൽ ഫിൽട്ടറുകൾ മാറ്റുക."
                  : "Try searching a familiar word like Love, Peace, Grace, or Hope."}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#19223c] dark:bg-[#eef2ff] px-3.5 py-1.5 text-xs font-semibold text-[#eef2ff] dark:text-[#19223c] cursor-pointer"
              >
                {isMl ? "എല്ലാ വാക്കുകളും കാണിക്കുക" : "Show all words"}
              </button>
            </div>
          ) : (
            <div
              role="listbox"
              aria-label={isMl ? "പരിചിതമായ ബൈബിൾ വാക്കുകൾ" : "Common Bible words"}
              className="max-h-[420px] lg:max-h-[540px] overflow-y-auto space-y-1.5 pr-1"
            >
              {filteredWords.map((word) => {
                const id = getWordDisplayId(word);
                const isSelected = activeWord && getWordDisplayId(activeWord) === id;
                const primaryTitle = getCommonWordTitle(word, locale);
                const secondaryTitle = getSecondaryCommonWord(word, locale);
                const shortMeaning = getShortMeaning(word, locale);

                return (
                  <button
                    key={id}
                    type="button"
                    role="option"
                    aria-selected={Boolean(isSelected)}
                    data-testid={`root-word-item-${word.strongsId}`}
                    onClick={() => selectWord(word)}
                    className={`w-full text-left rounded-2xl px-3.5 py-3 border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#f3ede2] dark:bg-[#2c251c] border-[#5948ca] dark:border-[#b7b0ff] shadow-xs"
                        : "bg-[#f6f7fc]/70 dark:bg-[#101931]/60 border-transparent hover:border-[#19223c]/14 dark:hover:border-white/14 hover:bg-[#f6f7fc] dark:hover:bg-[#1f1b17]"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-display text-base font-bold text-[#19223c] dark:text-[#eef2ff]">
                          {primaryTitle}
                        </span>
                        {secondaryTitle && (
                          <span className="ml-2 text-xs text-[#596680] dark:text-[#b0bed8]">
                            {secondaryTitle}
                          </span>
                        )}
                      </div>
                      <span
                        className="text-[11px] font-medium text-[#5948ca] dark:text-[#b7b0ff] shrink-0"
                        dir="ltr"
                      >
                        {word.transliteration.split(" ")[0]}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#56647e] dark:text-[#b8afa2] line-clamp-1">
                      {shortMeaning}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* RIGHT COLUMN: Plain-Language Word Detail Story */}
        <article
          ref={detailRef}
          className="lg:col-span-8 surface-panel rounded-[26px] p-5 sm:p-7 lg:p-8 shadow-sm scroll-mt-24"
        >
          {!activeWord ? (
            <div className="py-14 text-center space-y-2">
              <p className="font-display text-xl font-bold text-[#19223c] dark:text-[#eef2ff]">
                {isMl ? "ഒരു വാക്ക് തിരഞ്ഞെടുക്കുക" : "Choose a word to begin"}
              </p>
              <p className="text-sm text-[#596680] dark:text-[#b0bed8]">
                {isMl
                  ? "ഇടതുവശത്തെ പട്ടികയിൽ നിന്ന് ഏതെങ്കിലും വാക്ക് തിരഞ്ഞെടുക്കുക."
                  : "Pick any common Bible word from the list to explore its deeper meaning."}
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={getWordDisplayId(activeWord)}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                {/* A. Common Biblical Word Lead Header */}
                <header className="space-y-2.5 pb-5 border-b border-[#19223c]/10 dark:border-white/10">
                  <p className="text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>{getTopicLabel(activeWord.topic, locale)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getLanguageFriendlyLabel(activeWord.language, locale)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular tabular-nums">
                      {isMl
                        ? `${activeWord.occurrenceCount.toLocaleString()} തവണ`
                        : `${activeWord.occurrenceCount.toLocaleString()} times in the Bible`}
                    </span>
                  </p>

                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <h3
                      data-testid="active-common-word-title"
                      className="font-display text-4xl sm:text-5xl font-bold text-[#19223c] dark:text-[#eef2ff] tracking-tight leading-[1.06] text-balance"
                    >
                      {getCommonWordTitle(activeWord, locale)}
                    </h3>
                    {getSecondaryCommonWord(activeWord, locale) && (
                      <span className="text-xl sm:text-2xl font-medium text-[#596680] dark:text-[#b2a99c]">
                        {getSecondaryCommonWord(activeWord, locale)}
                      </span>
                    )}
                  </div>

                  <p className="text-base sm:text-lg text-[#3f3830] dark:text-[#dfd8ce] leading-relaxed max-w-2xl">
                    {getShortMeaning(activeWord, locale)}
                  </p>
                </header>

                {/* B. Familiar Verse Example ("Where you hear it") */}
                <section className="rounded-[22px] border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#101931] p-4 sm:p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#596680] dark:text-[#b0bed8]">
                      <Quote className="h-3.5 w-3.5 text-[#5948ca] dark:text-[#b7b0ff]" aria-hidden="true" />
                      <span>
                        {isMl ? "ഈ വാക്ക് കാണുന്ന പരിചിതമായ വാക്യം" : "Where you hear this word"}
                      </span>
                    </p>
                    <span className="font-mono-tabular text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                      {formatVerseRefLabel(activeWord.verseKey, locale)}
                    </span>
                  </div>

                  <blockquote className="font-serif text-lg sm:text-xl leading-relaxed text-[#19223c] dark:text-[#eef2ff]">
                    “{isMl
                      ? activeWord.verseSnippetMl || activeWord.contextualMeaningMl
                      : activeWord.verseSnippetEn || activeWord.contextualMeaningEn}”
                  </blockquote>

                  <div className="pt-1">
                    <button
                      type="button"
                      data-testid="root-word-open-bible-btn"
                      onClick={() => onOpenVerseKey(activeWord.verseKey)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7a5422] dark:text-[#e4c68e] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isMl
                          ? `${formatVerseRefLabel(activeWord.verseKey, locale)} ബൈബിളിൽ വായിക്കുക`
                          : `Read ${formatVerseRefLabel(activeWord.verseKey, locale)} in the Bible`}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </section>

                {/* C. Plain-Language Meaning ("What it really means") */}
                <section className="space-y-2.5">
                  <h4 className="font-display text-lg font-bold text-[#19223c] dark:text-[#eef2ff]">
                    {isMl ? "ഇതിന്റെ യഥാർത്ഥ അർത്ഥം എന്താണ്?" : "What it really means"}
                  </h4>
                  <p className="text-[15px] sm:text-base leading-[1.72] text-[#2f2a24] dark:text-[#e5ded3]">
                    {isMl
                      ? activeWord.simpleMeaningMl || activeWord.contextualMeaningMl
                      : activeWord.simpleMeaningEn || activeWord.contextualMeaningEn}
                  </p>
                </section>

                {/* D. Everyday Word Picture ("Think of it like...") */}
                {(activeWord.wordPictureEn || activeWord.wordPictureMl) && (
                  <section className="rounded-[22px] border border-[#5948ca]/18 dark:border-[#b7b0ff]/20 bg-[#f4ece0]/85 dark:bg-[#27211a] p-4 sm:p-5 flex gap-3.5 items-start">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#5948ca]/14 dark:bg-[#b7b0ff]/16 text-[#855e28] dark:text-[#e4c68e]">
                      <Lightbulb className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#855e28] dark:text-[#e4c68e]">
                        {isMl ? "ഇങ്ങനെ ഓർക്കുക (ദൈനംദിന ചിത്രം)" : "Think of it like this"}
                      </h4>
                      <p className="text-sm sm:text-[15px] leading-relaxed text-[#2d251d] dark:text-[#f1e9dc]">
                        {isMl ? activeWord.wordPictureMl : activeWord.wordPictureEn}
                      </p>
                    </div>
                  </section>
                )}

                {/* E. Gentle Introduction to the Original Ancient Word */}
                <section className="rounded-[22px] border border-[#19223c]/10 dark:border-white/10 bg-[#e1e6f7]/50 dark:bg-[#221e1a] p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b8afa2]">
                      {isMl ? "മൂലഭാഷയിലെ വാക്ക്" : "The original word behind it"}
                    </h4>
                    <span className="text-xs text-[#596680] dark:text-[#b0bed8]">
                      {activeWord.language === "hebrew"
                        ? isMl ? "ഹീബ്രു" : "Hebrew"
                        : activeWord.language === "aramaic"
                          ? isMl ? "അരമായ" : "Aramaic"
                          : isMl ? "ഗ്രീക്ക്" : "Greek"}
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4 items-center">
                    <div className="space-y-1">
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#596680] dark:text-[#b0bed8]">
                        <Volume2 className="h-3 w-3" aria-hidden="true" />
                        <span>{isMl ? "ഉച്ചാരണം" : "How to say it"}</span>
                      </p>
                      <p className="font-display text-xl sm:text-2xl font-bold text-[#19223c] dark:text-[#eef2ff]">
                        {activeWord.pronunciation}
                      </p>
                    </div>

                    <div className="sm:border-x sm:border-[#19223c]/10 sm:dark:border-white/10 sm:px-4 space-y-1">
                      <p className="text-[11px] font-medium text-[#596680] dark:text-[#b0bed8]">
                        {isMl ? "മൂലലിപി" : "Ancient script"}
                      </p>
                      <p
                        dir={activeWord.language === "greek" ? "ltr" : "rtl"}
                        className="text-2xl sm:text-3xl font-bold text-[#5948ca] dark:text-[#b7b0ff] leading-none"
                      >
                        {activeWord.lemma}
                      </p>
                      <p className="text-xs text-[#56647e] dark:text-[#b8afa2]">
                        {activeWord.transliteration}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-[#596680] dark:text-[#b0bed8]">
                        {getFrequencyLabel(activeWord.occurrenceCount, locale)}
                      </p>
                      <p className="font-mono-tabular tabular-nums text-lg font-bold text-[#19223c] dark:text-[#eef2ff]">
                        {activeWord.occurrenceCount.toLocaleString()}×
                      </p>
                      <div className="h-1.5 w-full rounded-full bg-[#19223c]/10 dark:bg-white/10 overflow-hidden">
                        <div
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(
                                8,
                                Math.round(
                                  (Math.log10(activeWord.occurrenceCount + 1) /
                                    Math.log10(maxWordOccurrences + 1)) *
                                    100
                                )
                              )
                            )}%`,
                          }}
                          className="h-full rounded-full bg-[#5948ca] dark:bg-[#b7b0ff]"
                        />
                      </div>
                    </div>
                  </div>

                  {(activeWord.englishConnectionEn || activeWord.englishConnectionMl) && (
                    <p className="pt-3 border-t border-[#19223c]/10 dark:border-white/10 text-xs sm:text-sm text-[#4a4239] dark:text-[#cfc7bc] leading-relaxed">
                      <strong className="text-[#19223c] dark:text-[#eef2ff]">
                        {isMl ? "രസകരമായ കുറിപ്പ്: " : "Good to know: "}
                      </strong>
                      {isMl ? activeWord.englishConnectionMl : activeWord.englishConnectionEn}
                    </p>
                  )}
                </section>

                {/* F. Optional Scholar & Grammar Details (Collapsed by Default!) */}
                <section className="rounded-[20px] border border-[#19223c]/10 dark:border-white/10 overflow-hidden">
                  <button
                    type="button"
                    data-testid="root-word-scholar-toggle"
                    aria-expanded={showScholarDetails}
                    onClick={() => setShowScholarDetails((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left bg-[#f6f7fc]/80 dark:bg-[#141c31] hover:bg-[#f2ebe0] dark:hover:bg-[#231f1b] cursor-pointer transition-colors"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#19223c] dark:text-[#eef2ff]">
                        {isMl
                          ? "കൂടുതൽ പഠിക്കാൻ: വ്യാകരണവും നിഘണ്ടു വിവരങ്ങളും"
                          : "Go deeper: Scholar & grammar notes"}
                      </p>
                      <p className="text-xs text-[#596680] dark:text-[#b0bed8]">
                        {isMl
                          ? "താല്പര്യമുണ്ടെങ്കിൽ മാത്രം തുറക്കുക (സ്ട്രോങ്സ് നമ്പർ, പദരൂപം, ഉറവിടം)"
                          : "Optional details for deeper study — dictionary code, word form, and source"}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-[#596680] dark:text-[#b0bed8] shrink-0 transition-transform ${
                        showScholarDetails ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {showScholarDetails && (
                      <motion.div
                        key="scholar-details"
                        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="p-4 sm:p-5 space-y-4 border-t border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#101931]">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tabular text-xs text-[#56647e] dark:text-[#ccd4ec]">
                            <span>
                              <strong className="text-[#19223c] dark:text-[#eef2ff]">
                                {isMl ? "സ്ട്രോങ്സ്:" : "Strong's:"}
                              </strong>{" "}
                              {activeWord.strongsId}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              <strong className="text-[#19223c] dark:text-[#eef2ff]">
                                {isMl ? "വാക്കിന്റെ തരം:" : "Word Type:"}
                              </strong>{" "}
                              {getPartOfSpeechFriendly(activeWord.partOfSpeech, locale)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatVerseRefLabel(activeWord.verseKey, locale)}</span>
                          </div>

                          <WordMorphologyDiagram
                            locale={locale}
                            word={activeWord}
                            maxOccurrences={maxWordOccurrences}
                          />

                          <div className="space-y-2 text-xs sm:text-sm text-[#3f3830] dark:text-[#dfd8ce]">
                            <p>
                              <strong className="text-[#19223c] dark:text-[#eef2ff]">
                                {isMl ? "വ്യാകരണ രൂപം: " : "Grammar form: "}
                              </strong>
                              {isMl ? activeWord.morphologyHumanMl : activeWord.morphologyHumanEn}{" "}
                              <span className="font-mono-tabular text-xs text-[#596680] dark:text-[#b0bed8]">
                                ({activeWord.morphologyCode})
                              </span>
                            </p>
                            <p>
                              <strong className="text-[#5948ca] dark:text-[#b7b0ff]">
                                {isMl ? "നിഘണ്ടു അർത്ഥം: " : "Dictionary range: "}
                              </strong>
                              {isMl ? activeWord.lexicalMeaningMl : activeWord.lexicalMeaningEn}
                            </p>
                            <p>
                              <strong className="text-[#3a5a40] dark:text-[#a3c9a8]">
                                {isMl ? "ഈ വാക്യത്തിലെ അർത്ഥം: " : "In this passage: "}
                              </strong>
                              {isMl ? activeWord.contextualMeaningMl : activeWord.contextualMeaningEn}
                            </p>
                          </div>

                          <p className="text-[11px] text-[#596680] dark:text-[#b0bed8]">
                            {isMl ? "അവലംബം: " : "Source: "}
                            {activeWord.lexiconSource}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </section>

                {/* G. Related Familiar Words & Previous/Next Navigation */}
                <footer className="pt-4 border-t border-[#19223c]/10 dark:border-white/10 space-y-4">
                  {relatedWords.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#596680] dark:text-[#b0bed8]">
                        {isMl ? "ഇതുമായി ബന്ധപ്പെട്ട മറ്റ് വാക്കുകൾ" : "Explore related Bible words"}
                      </p>
                      <div className="grid sm:grid-cols-3 gap-2">
                        {relatedWords.map((rel) => (
                          <button
                            key={getWordDisplayId(rel)}
                            type="button"
                            onClick={() => handleOpenRelated(rel)}
                            className="text-left rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#141c31] px-3 py-2.5 hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors"
                          >
                            <p className="font-display text-sm font-bold text-[#19223c] dark:text-[#eef2ff] truncate">
                              {getCommonWordTitle(rel, locale)}
                            </p>
                            <p className="text-[11px] text-[#596680] dark:text-[#b0bed8] truncate">
                              {rel.transliteration.split(" ")[0]} · {formatVerseRefLabel(rel.verseKey, locale)}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredWords.length > 1 && (
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => handleStep(-1)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#141c31] px-4 py-2 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca] cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "മുമ്പത്തെ വാക്ക്" : "Previous word"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStep(1)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#19223c] dark:bg-[#eef2ff] px-4 py-2 text-xs font-semibold text-[#eef2ff] dark:text-[#19223c] hover:opacity-90 cursor-pointer transition-opacity whitespace-nowrap"
                      >
                        <span>{isMl ? "അടുത്ത വാക്ക്" : "Next word"}</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </footer>
              </motion.div>
            </AnimatePresence>
          )}
        </article>
      </div>
    </div>
  );
}
