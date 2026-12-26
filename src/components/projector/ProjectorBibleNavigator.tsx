import { useEffect, useMemo, useRef, useState, type UIEvent } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ListPlus,
  Loader2,
  Play,
  Search,
  X,
} from "lucide-react";
import { CANON_66 } from "../../data/canon";
import type { Locale, VerseEntry } from "../../types/bible";
import {
  buildBibleVerseSlides,
  buildProjectorScripturePatch,
  type ProjectorState,
  type WorshipScheduleItem,
} from "../../lib/projector-sync";
import {
  QUICK_VERSE_SEARCH_SUGGESTIONS,
  findHighlightedParts,
  type BibleSearchScope,
  type BibleVerseSearchHit,
  type BibleVerseSearchResult,
} from "../../lib/bible-search";
import {
  fetchBibleChapterOfflineAware,
  searchBibleOfflineAware,
} from "../../lib/local-api";
import {
  INITIAL_SCROLL_HIDE_STATE,
  nextScrollHideState,
  type ScrollHideState,
} from "../../lib/scroll-hide";

type BibleVersionChoice = "en-ml" | "en-web" | "ml-irvmal" | "ml-wp" | "en-kjv";

interface ProjectorBibleNavigatorProps {
  locale: Locale;
  activeTitle: string;
  activeSlideIndex: number;
  isScriptureActive: boolean;
  onProjectScripture: (patch: Partial<ProjectorState>, slideIndex?: number) => void;
  onAddScheduleItem: (item: WorshipScheduleItem) => void;
}

const SCOPE_OPTIONS: Array<{ id: BibleSearchScope; en: string; ml: string }> = [
  { id: "all", en: "All 66", ml: "എല്ലാം" },
  { id: "nt", en: "NT", ml: "പു.നി." },
  { id: "ot", en: "OT", ml: "പ.നി." },
  { id: "gospels", en: "Gospels", ml: "സുവി." },
  { id: "wisdom", en: "Psalms+", ml: "സങ്കീ." },
];

export function ProjectorBibleNavigator({
  locale,
  activeTitle,
  activeSlideIndex,
  isScriptureActive,
  onProjectScripture,
  onAddScheduleItem,
}: ProjectorBibleNavigatorProps) {
  const isMl = locale === "ml";

  // Full-Bible Verse / Manglish Search State
  const [verseSearchQuery, setVerseSearchQuery] = useState("");
  const [searchScope, setSearchScope] = useState<BibleSearchScope>("all");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<BibleVerseSearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchScrollHide, setSearchScrollHide] = useState<ScrollHideState>(
    INITIAL_SCROLL_HIDE_STATE
  );
  const searchListRef = useRef<HTMLDivElement | null>(null);

  // Book -> Chapter -> Verse Navigator State
  const [bookSearch, setBookSearch] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("psalms");
  const [selectedChapter, setSelectedChapter] = useState(23);
  const [bibleVersion, setBibleVersion] = useState<BibleVersionChoice>("ml-irvmal");
  const [versesPerSlide, setVersesPerSlide] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [primaryVerses, setPrimaryVerses] = useState<VerseEntry[]>([]);
  const [secondaryVerses, setSecondaryVerses] = useState<VerseEntry[]>([]);

  const isSearchActive = verseSearchQuery.trim().length >= 2;
  const hasSearchResults = Boolean(
    isSearchActive && !searchLoading && !searchError && searchResult && searchResult.items.length > 0
  );
  const searchControlsHidden = hasSearchResults && searchScrollHide.hidden;

  useEffect(() => {
    setSearchScrollHide(INITIAL_SCROLL_HIDE_STATE);
    if (searchListRef.current) {
      searchListRef.current.scrollTop = 0;
    }
  }, [verseSearchQuery, searchScope]);

  function handleSearchResultsScroll(e: UIEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    setSearchScrollHide((prev) =>
      nextScrollHideState({
        state: prev,
        scrollTop: el.scrollTop,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        enabled: hasSearchResults,
        nowMs: performance.now(),
      })
    );
  }

  const selectedBook = useMemo(
    () => CANON_66.find((b) => b.slug === selectedSlug) || CANON_66[0],
    [selectedSlug]
  );

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return CANON_66;
    return CANON_66.filter(
      (b) =>
        b.nameEn.toLowerCase().includes(q) ||
        b.nameMl.includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.slug.includes(q)
    );
  }, [bookSearch]);

  // Clamp chapter if book changes
  useEffect(() => {
    if (selectedChapter > selectedBook.chapterCount) {
      setSelectedChapter(1);
    }
  }, [selectedBook, selectedChapter]);

  // Fetch full-Bible + Manglish search results
  useEffect(() => {
    const q = verseSearchQuery.trim();
    if (q.length < 2) {
      setSearchResult(null);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    setSearchError(null);

    const timer = window.setTimeout(() => {
      searchBibleOfflineAware({
        query: q,
        scope: searchScope,
        limit: 40,
      })
        .then((data: BibleVerseSearchResult) => {
          if (!cancelled) {
            setSearchResult(data);
            setSearchLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSearchError(
              isMl
                ? "വാക്യങ്ങൾ തിരയാൻ കഴിഞ്ഞില്ല."
                : "Could not search Bible verses right now."
            );
            setSearchLoading(false);
          }
        });
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [verseSearchQuery, searchScope, isMl]);

  // Fetch active chapter whenever book/chapter/version changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const versions =
      bibleVersion === "en-ml" ? ["en-web", "ml-irvmal"] : [bibleVersion];

    fetchBibleChapterOfflineAware(selectedBook.slug, selectedChapter, versions)
      .then((data) => {
        if (cancelled) return;
        const tr = data.translations || {};
        setPrimaryVerses(tr[versions[0]]?.verses || []);
        setSecondaryVerses(versions[1] ? tr[versions[1]]?.verses || [] : []);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            isMl
              ? "അധ്യായം ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല."
              : "Could not load chapter verses."
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedBook.slug, selectedChapter, bibleVersion, isMl]);

  const versionLabel =
    bibleVersion === "en-ml"
      ? "WEB · IRVMAL"
      : bibleVersion === "ml-irvmal"
        ? "IRVMAL"
        : bibleVersion === "ml-wp"
          ? "ML-WP"
          : bibleVersion === "en-kjv"
            ? "KJV"
            : "WEB";

  const chapterReference = `${
    bibleVersion === "ml-irvmal" || bibleVersion === "ml-wp"
      ? selectedBook.nameMl
      : selectedBook.nameEn
  } ${selectedChapter}`;

  const secondaryMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const v of secondaryVerses) {
      m.set(v.verse, v.text);
    }
    return m;
  }, [secondaryVerses]);

  function buildChapterSlides() {
    return buildBibleVerseSlides({
      primaryVerses,
      secondaryVerses,
      versesPerSlide,
    });
  }

  function handleProjectFromVerse(verseNumber: number) {
    if (primaryVerses.length === 0) return;
    const { slides, slidesSecondary } = buildChapterSlides();
    const idx = Math.max(0, Math.floor((verseNumber - 1) / versesPerSlide));
    const patch = buildProjectorScripturePatch({
      reference: chapterReference,
      versionLabel,
      slides,
      slidesSecondary,
    });
    onProjectScripture(patch, idx);
  }

  function handleQueueChapter() {
    if (primaryVerses.length === 0) return;
    const { slides, slidesSecondary } = buildChapterSlides();
    onAddScheduleItem({
      id: `scripture-${selectedBook.slug}-${selectedChapter}-${bibleVersion}-${versesPerSlide}`,
      kind: "scripture",
      reference: chapterReference,
      versionLabel,
      slides,
      slidesSecondary,
    });
  }

  function buildSingleHitSlidePatch(hit: BibleVerseSearchHit) {
    const isMlOnly = bibleVersion === "ml-irvmal" || bibleVersion === "ml-wp";
    const isEnOnly = bibleVersion === "en-web" || bibleVersion === "en-kjv";
    const ref = isMlOnly ? hit.referenceMl : hit.referenceEn;
    const primaryLine = isMlOnly
      ? `${hit.verse} ${hit.textMl || hit.textEn}`
      : `${hit.verse} ${hit.textEn || hit.textMl}`;
    const secondaryLine =
      !isMlOnly && !isEnOnly && hit.textMl
        ? `${hit.verse} ${hit.textMl}`
        : "";

    return {
      reference: ref,
      patch: buildProjectorScripturePatch({
        reference: ref,
        versionLabel: isMlOnly ? "IRVMAL" : isEnOnly ? "WEB" : "WEB · IRVMAL",
        slides: [primaryLine],
        slidesSecondary: secondaryLine ? [secondaryLine] : [],
      }),
    };
  }

  function handleProjectSearchHit(hit: BibleVerseSearchHit) {
    const { patch } = buildSingleHitSlidePatch(hit);
    onProjectScripture(patch, 0);
  }

  function handleQueueSearchHit(hit: BibleVerseSearchHit) {
    const { reference, patch } = buildSingleHitSlidePatch(hit);
    onAddScheduleItem({
      id: `verse-${hit.verseKey}-${bibleVersion}`,
      kind: "scripture",
      reference,
      versionLabel,
      slides: patch.slides || [],
      slidesSecondary: patch.slidesSecondary || [],
    });
  }

  function handleOpenHitChapter(hit: BibleVerseSearchHit) {
    setSelectedSlug(hit.bookSlug);
    setSelectedChapter(hit.chapter);
    setVerseSearchQuery("");
  }

  const isViewingLiveChapter = isScriptureActive && activeTitle === chapterReference;

  return (
    <div
      data-testid="projector-bible-navigator"
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${
        searchControlsHidden ? "gap-0" : "gap-2.5"
      }`}
    >
      {/* Full-Bible Word, Manglish & Phrase Search Bar */}
      <div
        data-testid="projector-bible-search-controls"
        aria-hidden={searchControlsHidden || undefined}
        className={`shrink-0 transition-all duration-200 ease-out ${
          searchControlsHidden
            ? "max-h-0 opacity-0 pointer-events-none overflow-hidden pb-0 border-b-0"
            : "max-h-[260px] opacity-100 space-y-2 border-b border-slate-800/70 pb-2.5"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-sky-400"
              aria-hidden="true"
            />
            <input
              type="text"
              tabIndex={searchControlsHidden ? -1 : undefined}
              data-testid="projector-bible-verse-search"
              value={verseSearchQuery}
              onChange={(e) => setVerseSearchQuery(e.target.value)}
              placeholder={
                isMl
                  ? "വാക്ക്, മംഗ്ലീഷ് (sneham, daivam), പകുതി വാക്ക്, അല്ലെങ്കിൽ യോഹന്നാൻ 3:16 തിരയുക..."
                  : "Search word (love), Manglish (sneham, daivam), partial phrase, or John 3:16..."
              }
              aria-label="Search full Bible verses in English, Malayalam, or Manglish"
              className="w-full rounded-lg border border-slate-700/80 bg-[#0b1018] pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            {verseSearchQuery && (
              <button
                type="button"
                tabIndex={searchControlsHidden ? -1 : undefined}
                onClick={() => setVerseSearchQuery("")}
                aria-label="Clear Bible verse search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center rounded-lg border border-slate-800 bg-[#080c12] p-0.5 gap-0.5">
            {SCOPE_OPTIONS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                tabIndex={searchControlsHidden ? -1 : undefined}
                onClick={() => setSearchScope(sc.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                  searchScope === sc.id
                    ? "bg-slate-800 text-white font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {isMl ? sc.ml : sc.en}
              </button>
            ))}
          </div>
        </div>

        {/* Helpful Quick Manglish & English Starters */}
        {!isSearchActive && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 mr-0.5">
              {isMl ? "പെട്ടെന്ന് തിരയാൻ:" : "Try:"}
            </span>
            {QUICK_VERSE_SEARCH_SUGGESTIONS.map((s) => (
              <button
                key={s.query}
                type="button"
                onClick={() => setVerseSearchQuery(s.query)}
                className="rounded-md bg-[#0b1018] border border-slate-800/80 px-2 py-0.5 text-slate-300 hover:border-slate-600 hover:text-white cursor-pointer transition-colors"
              >
                {isMl ? s.labelMl : s.labelEn}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mode A: Live Full-Bible + Manglish Search Results */}
      {isSearchActive ? (
        <div
          data-testid="projector-bible-search-results"
          className={`flex-1 min-h-0 flex flex-col overflow-hidden ${
            searchControlsHidden ? "gap-0" : "gap-2"
          }`}
        >
          <div
            aria-hidden={searchControlsHidden || undefined}
            className={`shrink-0 flex flex-wrap items-center justify-between gap-2 px-1 text-xs transition-all duration-200 ease-out ${
              searchControlsHidden
                ? "max-h-0 opacity-0 pointer-events-none overflow-hidden"
                : "max-h-[80px] opacity-100"
            }`}
          >
            <span className="font-semibold text-slate-200">
              {searchLoading
                ? isMl
                  ? "മുഴുവൻ ബൈബിളിലും തിരയുന്നു..."
                  : "Searching all 66 books..."
                : searchResult
                  ? isMl
                    ? `${searchResult.total} വാക്യങ്ങൾ കണ്ടെത്തി`
                    : `${searchResult.total} matching verses across all 66 books`
                  : ""}
              {searchResult &&
                searchResult.detectedMode === "latin" &&
                searchResult.items.some((i) => i.matchType === "manglish") && (
                  <span className="ml-2 font-normal text-sky-300">
                    · English + Manglish phonetic match
                  </span>
                )}
            </span>

            <select
              aria-label="Projection language mode"
              tabIndex={searchControlsHidden ? -1 : undefined}
              value={bibleVersion}
              onChange={(e) => setBibleVersion(e.target.value as BibleVersionChoice)}
              className="rounded-lg border border-slate-700 bg-[#0d121b] px-2.5 py-1 text-[11px] font-semibold text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="ml-irvmal">Project: Malayalam (IRVMAL)</option>
              <option value="ml-wp">Project: Malayalam (Classic · ML-WP)</option>
              <option value="en-ml">Project: EN + ML Parallel</option>
              <option value="en-web">Project: English (WEB)</option>
            </select>
          </div>

          <div
            ref={searchListRef}
            onScroll={handleSearchResultsScroll}
            data-testid="projector-bible-search-list"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 space-y-2"
          >
            {searchLoading ? (
              <div className="flex items-center justify-center py-12 text-xs text-slate-400 gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                <span>
                  {isMl ? "വാക്യങ്ങൾ പരിശോധിക്കുന്നു..." : "Scanning English & Malayalam verses..."}
                </span>
              </div>
            ) : searchError ? (
              <p className="py-8 text-center text-xs text-rose-400">{searchError}</p>
            ) : !searchResult || searchResult.items.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-[#0d121b] p-6 text-center space-y-1.5">
                <p className="text-xs font-semibold text-slate-200">
                  {isMl
                    ? `"${verseSearchQuery}" എന്നതിനായി വാക്യങ്ങൾ കണ്ടെത്തിയില്ല.`
                    : `No Bible verses matched "${verseSearchQuery}".`}
                </p>
                <p className="text-[11px] text-slate-400">
                  {isMl
                    ? "ദയവായി ഒരു ചെറിയ പദമോ മംഗ്ലീഷ് വാക്കോ (ഉദാ: sneham, daivam, krupa) ശ്രമിക്കുക."
                    : "Try a shorter root word, a Manglish word (sneham, daivam, viswasam), or a verse reference like John 3:16."}
                </p>
              </div>
            ) : (
              searchResult.items.map((hit) => {
                const enParts = findHighlightedParts(hit.textEn, verseSearchQuery, "en");
                const mlParts = findHighlightedParts(hit.textMl, verseSearchQuery, "ml");
                const isLive =
                  isScriptureActive &&
                  (activeTitle === hit.referenceEn || activeTitle === hit.referenceMl);

                return (
                  <div
                    key={hit.verseKey}
                    data-testid={`bible-search-hit-${hit.verseKey}`}
                    className={`rounded-xl border p-3 transition-colors space-y-2 ${
                      isLive
                        ? "border-sky-400 bg-[#1a2940]"
                        : "border-slate-800 bg-[#161f2e] hover:border-slate-600"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2 text-xs">
                        <span className="font-bold text-amber-300">
                          {hit.referenceEn}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-sky-300 scripture-ml font-semibold">
                          {hit.referenceMl}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {hit.matchType === "manglish"
                            ? "Manglish match"
                            : hit.matchType === "ml"
                              ? "Malayalam match"
                              : hit.matchType === "ref"
                                ? "Reference"
                                : "English match"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenHitChapter(hit)}
                          title="Open full chapter in navigator"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-400 cursor-pointer"
                        >
                          <BookOpen className="h-3 w-3 text-slate-400" aria-hidden="true" />
                          <span>{isMl ? "അധ്യായം" : "Open Ch"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQueueSearchHit(hit)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-400 cursor-pointer"
                        >
                          <ListPlus className="h-3 w-3 text-sky-400" aria-hidden="true" />
                          <span>{isMl ? "ക്രമം" : "Schedule"}</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`bible-search-golive-${hit.verseKey}`}
                          onClick={() => handleProjectSearchHit(hit)}
                          className="group/live inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#141d2b] px-2.5 py-1 text-[11px] font-semibold text-slate-100 hover:border-amber-400 hover:bg-amber-400 hover:text-slate-950 cursor-pointer transition-colors"
                        >
                          <Play className="h-3 w-3 fill-current text-amber-400 group-hover/live:text-slate-950" aria-hidden="true" />
                          <span>{isMl ? "ലൈവ്" : "Go Live"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {hit.textMl && (
                        <p className="text-[13px] leading-relaxed text-white scripture-ml">
                          {mlParts.map((seg, i) =>
                            seg.highlight ? (
                              <mark
                                key={i}
                                className="rounded bg-amber-400/25 px-0.5 text-amber-200 font-semibold"
                              >
                                {seg.text}
                              </mark>
                            ) : (
                              <span key={i}>{seg.text}</span>
                            )
                          )}
                        </p>
                      )}
                      {hit.textEn && (
                        <p className="text-xs leading-relaxed text-slate-300">
                          {enParts.map((seg, i) =>
                            seg.highlight ? (
                              <mark
                                key={i}
                                className="rounded bg-sky-400/25 px-0.5 text-sky-200 font-semibold"
                              >
                                {seg.text}
                              </mark>
                            ) : (
                              <span key={i}>{seg.text}</span>
                            )
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Mode B: Book -> Chapter -> Verse Grid Navigator */
        <>
          {/* Top Book / Chapter / Version Controls */}
          <div className="shrink-0 grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-5 flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBookSearch(val);
                    const match = CANON_66.find(
                      (b) =>
                        b.nameEn.toLowerCase().startsWith(val.trim().toLowerCase()) ||
                        b.nameMl.startsWith(val.trim())
                    );
                    if (match) setSelectedSlug(match.slug);
                  }}
                  placeholder={isMl ? "പുസ്തകം..." : "Filter book..."}
                  aria-label="Filter Bible book"
                  className="w-full rounded-lg border border-slate-700 bg-[#0d121b] pl-8 pr-2 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <select
                data-testid="bible-nav-book-select"
                aria-label="Select Bible book"
                value={selectedSlug}
                onChange={(e) => {
                  setSelectedSlug(e.target.value);
                  setSelectedChapter(1);
                }}
                className="max-w-[165px] rounded-lg border border-slate-700 bg-[#0d121b] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-sky-400 focus:outline-none"
              >
                {filteredBooks.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {isMl ? b.nameMl : b.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 flex items-center gap-1">
              <button
                type="button"
                disabled={selectedChapter <= 1}
                onClick={() => setSelectedChapter((c) => Math.max(1, c - 1))}
                aria-label="Previous chapter"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <select
                data-testid="bible-nav-chapter-select"
                aria-label="Select Bible chapter"
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(Number(e.target.value))}
                className="flex-1 rounded-lg border border-slate-700 bg-[#0d121b] px-2 py-1.5 text-xs font-mono-tabular font-semibold text-white focus:border-sky-400 focus:outline-none"
              >
                {Array.from({ length: selectedBook.chapterCount }, (_, i) => i + 1).map((ch) => (
                  <option key={ch} value={ch}>
                    Ch {ch}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={selectedChapter >= selectedBook.chapterCount}
                onClick={() =>
                  setSelectedChapter((c) => Math.min(selectedBook.chapterCount, c + 1))
                }
                aria-label="Next chapter"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="sm:col-span-4 flex items-center gap-1.5">
              <select
                aria-label="Bible translation"
                value={bibleVersion}
                onChange={(e) => setBibleVersion(e.target.value as BibleVersionChoice)}
                className="flex-1 rounded-lg border border-slate-700 bg-[#0d121b] px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="ml-irvmal">Malayalam (IRVMAL)</option>
                <option value="ml-wp">Malayalam (Classic · ML-WP)</option>
                <option value="en-ml">EN + ML Parallel</option>
                <option value="en-web">English (WEB)</option>
                <option value="en-kjv">English (KJV)</option>
              </select>

              <button
                type="button"
                onClick={() => setVersesPerSlide((v) => (v === 1 ? 2 : 1))}
                title={isMl ? "ഒരു സ്ലൈഡിൽ വാക്യങ്ങൾ" : "Verses per slide"}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-sky-300 hover:border-sky-400 whitespace-nowrap cursor-pointer"
              >
                {versesPerSlide}v/slide
              </button>
            </div>
          </div>

          {/* Chapter Action Header */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-2 text-xs">
            <div className="min-w-0">
              <span className="font-semibold text-white">{chapterReference}</span>
              <span className="ml-2 text-slate-400">
                · {primaryVerses.length} {isMl ? "വാക്യങ്ങൾ" : "verses"} ({versionLabel})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleQueueChapter}
                disabled={loading || primaryVerses.length === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0b1018] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-slate-500 disabled:opacity-40 cursor-pointer"
              >
                <ListPlus className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span>{isMl ? "+ ക്രമം" : "+ Schedule"}</span>
              </button>
              <button
                type="button"
                data-testid="bible-nav-project-chapter-btn"
                onClick={() => handleProjectFromVerse(1)}
                disabled={loading || primaryVerses.length === 0}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{isMl ? "അധ്യായം പ്രൊജക്ട്" : "Project Chapter"}</span>
              </button>
            </div>
          </div>

          {/* Verse Grid / Instant Click-to-Project List */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-xs text-slate-400 gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                <span>{isMl ? "വാക്യങ്ങൾ ലോഡ് ചെയ്യുന്നു..." : "Loading verses..."}</span>
              </div>
            ) : error ? (
              <p className="py-8 text-center text-xs text-rose-400">{error}</p>
            ) : (
              primaryVerses.map((v) => {
                const slideIdxForVerse = Math.floor((v.verse - 1) / versesPerSlide);
                const isLive = isViewingLiveChapter && activeSlideIndex === slideIdxForVerse;
                const sec = secondaryMap.get(v.verse);
                return (
                  <button
                    key={v.verse}
                    type="button"
                    data-testid={`bible-nav-verse-${v.verse}`}
                    onClick={() => handleProjectFromVerse(v.verse)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 transition-colors cursor-pointer flex items-start gap-2.5 ${
                      isLive
                        ? "border-sky-400 bg-[#1a2940] shadow-[0_0_0_1px_rgba(56,189,248,0.35)]"
                        : "border-slate-800 bg-[#161f2e] hover:border-slate-600 hover:bg-[#1a2436]"
                    }`}
                  >
                    <span
                      className={`font-mono-tabular text-xs font-bold pt-0.5 shrink-0 ${
                        isLive ? "text-amber-300" : "text-sky-400"
                      }`}
                    >
                      {String(v.verse).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs sm:text-[13px] leading-snug text-slate-100">
                        {v.text}
                      </p>
                      {sec && (
                        <p className="text-xs leading-snug text-slate-400 scripture-ml">
                          {sec}
                        </p>
                      )}
                    </div>
                    {isLive && (
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                        LIVE
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}
