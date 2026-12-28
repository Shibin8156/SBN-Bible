import { useEffect, useRef, useState, type UIEvent } from "react";
import { BookOpen, GraduationCap, Loader2, Search, X } from "lucide-react";
import type { Locale } from "../types/bible";
import {
  QUICK_VERSE_SEARCH_SUGGESTIONS,
  findHighlightedParts,
  type BibleSearchScope,
  type BibleVerseSearchResult,
} from "../lib/bible-search";
import {
  INITIAL_SCROLL_HIDE_STATE,
  nextScrollHideState,
  type ScrollHideState,
} from "../lib/scroll-hide";
import { searchBibleOfflineAware } from "../lib/local-api";

interface BibleVerseSearchPanelProps {
  locale: Locale;
  query: string;
  onQueryChange: (next: string) => void;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
  onOpenStudyMentor?: (verseKey: string) => void;
  compact?: boolean;
  autoFocus?: boolean;
}

const SCOPE_TABS: Array<{ id: BibleSearchScope; en: string; ml: string }> = [
  { id: "all", en: "All 66", ml: "66 പുസ്തകങ്ങൾ" },
  { id: "nt", en: "New Testament", ml: "പുതിയ നിയമം" },
  { id: "ot", en: "Old Testament", ml: "പഴയ നിയമം" },
  { id: "gospels", en: "Gospels", ml: "സുവിശേഷങ്ങൾ" },
  { id: "wisdom", en: "Psalms & Wisdom", ml: "സങ്കീർത്തനങ്ങൾ" },
];

export function BibleVerseSearchPanel({
  locale,
  query,
  onQueryChange,
  onOpenBibleRef,
  onOpenStudyMentor,
  compact = false,
  autoFocus = false,
}: BibleVerseSearchPanelProps) {
  const isMl = locale === "ml";
  const [scope, setScope] = useState<BibleSearchScope>("all");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BibleVerseSearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scrollHide, setScrollHide] = useState<ScrollHideState>(
    INITIAL_SCROLL_HIDE_STATE
  );
  const resultsScrollRef = useRef<HTMLDivElement | null>(null);

  const hasActiveQuery = query.trim().length >= 2;
  const hasScrollableResults = Boolean(
    compact && hasActiveQuery && !loading && !error && result && result.items.length > 0
  );

  useEffect(() => {
    setScrollHide(INITIAL_SCROLL_HIDE_STATE);
    if (resultsScrollRef.current) {
      resultsScrollRef.current.scrollTop = 0;
    }
  }, [query, scope]);

  function handleResultsScroll(e: UIEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    setScrollHide((prev) =>
      nextScrollHideState({
        state: prev,
        scrollTop: el.scrollTop,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        enabled: hasScrollableResults,
        nowMs: performance.now(),
      })
    );
  }

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const timer = window.setTimeout(() => {
      searchBibleOfflineAware({
        query: clean,
        scope,
        limit: compact ? 24 : 45,
      })
        .then((data: BibleVerseSearchResult) => {
          if (!cancelled) {
            setResult(data);
            setLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setError(
              isMl
                ? typeof navigator !== "undefined" && !navigator.onLine
                  ? "ഓഫ്‌ലൈൻ തിരയലിനായി ബൈബിൾ ഡാറ്റ ആദ്യം ഡൗൺലോഡ് ചെയ്യുക."
                  : "വാക്യങ്ങൾ തിരയാൻ കഴിഞ്ഞില്ല."
                : typeof navigator !== "undefined" && !navigator.onLine
                  ? "Download the offline Bible pack in Library to search offline."
                  : "Could not load search results right now."
            );
            setLoading(false);
          }
        });
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, scope, compact, isMl]);

  const controlsHidden = hasScrollableResults && scrollHide.hidden;

  return (
    <div data-testid="bible-verse-search-panel">
      {/* Collapsible Search Options Header (hides on scroll down in compact drawer) */}
      <div
        data-testid="bible-verse-search-controls"
        aria-hidden={controlsHidden || undefined}
        className={`transition-all duration-200 ease-out ${
          controlsHidden
            ? "max-h-0 opacity-0 pointer-events-none overflow-hidden pb-0"
            : "max-h-[420px] opacity-100 pb-3 space-y-2.5"
        }`}
      >
        {/* Search Bar + Scope Segmented Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 group">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6b6257] dark:text-[#a99f92] group-focus-within:text-[#9a743b] dark:group-focus-within:text-[#d4b47b] transition-colors"
              aria-hidden="true"
            />
            <input
              type="text"
              autoFocus={autoFocus}
              tabIndex={controlsHidden ? -1 : undefined}
              data-testid="bible-verse-search-input"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={
                isMl
                  ? "വാക്ക്, മംഗ്ലീഷ് (sneham, daivam), പകുതി വാക്ക്, അല്ലെങ്കിൽ John 3:16 തിരയുക..."
                  : "Search word (love), Manglish (sneham, daivam), partial phrase, or John 3:16..."
              }
              aria-label={
                isMl
                  ? "ബൈബിൾ വാക്യങ്ങൾ തിരയുക"
                  : "Search Bible verses in English, Malayalam, or Manglish"
              }
              className="w-full rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2] dark:bg-[#1c1916] pl-10 pr-9 py-2.5 text-sm text-[#1b1815] dark:text-[#f4efe6] placeholder:text-[#6b6257] dark:placeholder:text-[#a99f92] focus:border-[#9a743b] dark:focus:border-[#d4b47b] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                tabIndex={controlsHidden ? -1 : undefined}
                onClick={() => onQueryChange("")}
                aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear Bible search"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6b6257] dark:text-[#a99f92] hover:text-[#1b1815] dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label={isMl ? "ബൈബിൾ വിഭാഗം" : "Testament filter"}
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/70 dark:bg-white/5 p-1 shrink-0"
          >
            {SCOPE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                tabIndex={controlsHidden ? -1 : undefined}
                onClick={() => setScope(t.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  scope === t.id
                    ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#f4efe6] dark:text-[#12100e]"
                    : "text-[#574f46] dark:text-[#c7bfb4] hover:text-[#1b1815] dark:hover:text-white"
                }`}
              >
                {isMl ? t.ml : t.en}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Manglish / English Starters (shown before entering a search) */}
        {!hasActiveQuery && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[#6b6257] dark:text-[#a99f92] mr-1">
              {isMl ? "ഉദാഹരണങ്ങൾ:" : "Try Manglish or English:"}
            </span>
            {QUICK_VERSE_SEARCH_SUGGESTIONS.map((s) => (
              <button
                key={s.query}
                type="button"
                onClick={() => onQueryChange(s.query)}
                className="rounded-lg border border-[#1b1815]/12 dark:border-white/12 bg-[#faf7f2] dark:bg-[#1c1916] px-2.5 py-1 text-xs font-medium text-[#4c3718] dark:text-[#ebd8b5] hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors"
              >
                {isMl ? s.labelMl : s.labelEn}
              </button>
            ))}
          </div>
        )}

        {/* Status Header */}
        {hasActiveQuery && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#574f46] dark:text-[#c7bfb4]">
            <span>
              {loading
                ? isMl
                  ? "66 പുസ്തകങ്ങളിലും തിരയുന്നു..."
                  : "Searching all 66 books (English & Malayalam)..."
                : result
                  ? isMl
                    ? `${result.total} വാക്യങ്ങൾ കണ്ടെത്തി`
                    : `${result.total} matching verses across all 66 books`
                  : ""}
            </span>
            {result && result.total > 0 && result.detectedMode === "latin" && (
              <span className="text-[#7d5721] dark:text-[#d4b47b]">
                {isMl
                  ? "English + Manglish (സ്നേഹം / love) രണ്ടിലും തിരഞ്ഞു"
                  : "Matched across English & Malayalam Manglish phonetics"}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Results List */}
      {!hasActiveQuery ? (
        <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
          {isMl
            ? "തിരഞ്ഞു തുടങ്ങാൻ കുറഞ്ഞത് 2 അക്ഷരങ്ങളെങ്കിലും നൽകുക (ഉദാ: sneham, love, സ്നേഹം, nalla idayan)."
            : "Type at least 2 characters in English, Malayalam, or Manglish (e.g. love, sneham, nalla idayan, John 3:16)."}
        </p>
      ) : loading ? (
        <div className="flex items-center gap-2 py-8 text-xs text-[#6b6257] dark:text-[#a99f92]">
          <Loader2 className="h-4 w-4 animate-spin text-[#9a743b] dark:text-[#d4b47b]" />
          <span>{isMl ? "വാക്യങ്ങൾ തയ്യാറാക്കുന്നു..." : "Finding matching verses..."}</span>
        </div>
      ) : error ? (
        <p className="py-4 text-xs text-rose-600 dark:text-rose-400">{error}</p>
      ) : !result || result.items.length === 0 ? (
        <p className="py-4 text-sm text-[#6b6257] dark:text-[#a99f92]">
          {isMl
            ? `"${query}" എന്നതിനായി വാക്യങ്ങളൊന്നും കണ്ടെത്തിയില്ല. ചെറിയ വാക്ക് അല്ലെങ്കിൽ മംഗ്ലീഷ് ശ്രമിക്കുക.`
            : `No verses matched "${query}". Try a shorter root word, Manglish spelling (like sneham, daivam), or a verse reference.`}
        </p>
      ) : (
        <div
          ref={resultsScrollRef}
          onScroll={handleResultsScroll}
          data-testid="bible-verse-search-results-list"
          className={`space-y-2.5 transition-[max-height] duration-200 ease-out ${
            compact
              ? `${controlsHidden ? "max-h-[68vh]" : "max-h-[46vh]"} overflow-y-auto overscroll-contain pr-1`
              : ""
          }`}
        >
          {result.items.map((hit) => {
            const enParts = findHighlightedParts(hit.textEn, query, "en");
            const mlParts = findHighlightedParts(hit.textMl, query, "ml");
            return (
              <div
                key={hit.verseKey}
                data-testid={`study-search-hit-${hit.verseKey}`}
                className="surface-panel rounded-2xl p-4 space-y-2 transition-colors hover:border-[#9a743b] dark:hover:border-[#d4b47b]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-tabular font-bold text-[#9a743b] dark:text-[#d4b47b]">
                      {hit.referenceEn}
                    </span>
                    <span className="text-[#8e8477]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-semibold text-[#1b1815] dark:text-[#f4efe6] scripture-ml">
                      {hit.referenceMl}
                    </span>
                    <span className="text-[#8e8477]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#6b6257] dark:text-[#a99f92]">
                      {hit.matchType === "manglish"
                        ? isMl
                          ? "മംഗ്ലീഷ്"
                          : "Manglish"
                        : hit.matchType === "ml"
                          ? isMl
                            ? "മലയാളം"
                            : "Malayalam"
                          : hit.matchType === "ref"
                            ? isMl
                              ? "വാക്യസൂചന"
                              : "Reference"
                            : isMl
                              ? "ഇംഗ്ലീഷ്"
                              : "English"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {onOpenStudyMentor && (
                      <button
                        type="button"
                        onClick={() => onOpenStudyMentor(hit.verseKey)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#1b1815]/12 dark:border-white/12 px-2.5 py-1 text-xs font-semibold text-[#4c3718] dark:text-[#ebd8b5] hover:border-[#9a743b] cursor-pointer transition-colors"
                      >
                        <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "പഠിക്കുക" : "Study"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenBibleRef(hit.bookSlug, hit.chapter, hit.verse)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1b1815] dark:bg-[#f4efe6] px-3 py-1 text-xs font-semibold text-[#faf7f2] dark:text-[#12100e] hover:opacity-90 cursor-pointer transition-opacity"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? "അധ്യായം തുറക്കുക" : "Open Verse"}</span>
                    </button>
                  </div>
                </div>

                {hit.textMl && (
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[#1b1815] dark:text-[#f4efe6] scripture-ml">
                    {mlParts.map((seg, idx) =>
                      seg.highlight ? (
                        <mark
                          key={idx}
                          className="rounded bg-[#f59e0b]/25 px-0.5 text-[#7d5721] dark:text-[#fcd34d] font-semibold"
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <span key={idx}>{seg.text}</span>
                      )
                    )}
                  </p>
                )}

                {hit.textEn && (
                  <p className="text-xs sm:text-sm leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">
                    {enParts.map((seg, idx) =>
                      seg.highlight ? (
                        <mark
                          key={idx}
                          className="rounded bg-[#1D4ED8]/15 dark:bg-[#38BDF8]/20 px-0.5 text-[#1D4ED8] dark:text-[#7dd3fc] font-semibold"
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <span key={idx}>{seg.text}</span>
                      )
                    )}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
