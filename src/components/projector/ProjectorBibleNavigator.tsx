import { useEffect, useMemo, useRef, useState, type UIEvent } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListPlus,
  Loader2,
  Play,
  Search,
  Tv,
  X,
} from "lucide-react";
import { suggestBibleQueryTypoFix } from "../../lib/voice-verse-parser";
import { CANON_66 } from "../../data/canon";
import type { Locale, VerseEntry } from "../../types/bible";
import {
  buildBibleVerseSlides,
  buildProjectorScripturePatch,
  type ProjectorState,
  type WorshipScheduleItem,
} from "../../lib/projector-sync";
import {
  findHighlightedParts,
  type BibleSearchScope,
  type BibleVerseSearchHit,
  type BibleVerseSearchResult,
} from "../../lib/bible-search";
import {
  fetchBibleChapterOfflineAware,
  getCachedBibleChapterSync,
  searchBibleOfflineAware,
} from "../../lib/local-api";
import {
  INITIAL_SCROLL_HIDE_STATE,
  nextScrollHideState,
  type ScrollHideState,
} from "../../lib/scroll-hide";
import {
  buildChapterReferenceForVersion,
  formatProjectionVersionLabel,
  getVersionRequestList,
  isMalayalamPrimary,
  normalizeProjectorVersionPair,
  swapProjectorVersionPair,
} from "../../lib/projector-bible-versions";
import { ProjectorBibleVersionControls } from "./ProjectorBibleVersionControls";
import {
  parseQuickBibleJump,
  recordRecentProjectorBook,
  type QuickBibleJumpTarget,
} from "../../lib/bible-quick-jump";
import {
  ProjectorQuickReferencePicker,
  type QuickPickerStep,
} from "./ProjectorQuickReferencePicker";
import {
  ProjectorRecentVersesStrip,
  type LiveScripturePinCandidate,
} from "./ProjectorRecentVersesStrip";
import {
  formatRecentVerseReference,
  type RecentProjectorVerse,
  type UpsertRecentVerseInput,
} from "../../lib/recent-projector-verses";

export interface ActiveScriptureMeta {
  bookSlug: string;
  chapter: number;
  verseSelection?: string;
}

interface ProjectorBibleNavigatorProps {
  locale: Locale;
  activeTitle: string;
  activeSlideIndex: number;
  isScriptureActive: boolean;
  primaryVersionId: string;
  secondaryVersionId: string | null;
  versesPerSlide: 1 | 2;
  autoSyncLive: boolean;
  selectedSlug?: string;
  selectedChapter?: number;
  onSelectLocation?: (slug: string, chapter: number) => void;
  onChangeVersionPair: (primaryId: string, secondaryId: string | null) => void;
  onChangeVersesPerSlide: (next: 1 | 2) => void;
  onChangeAutoSyncLive: (next: boolean) => void;
  onProjectScripture: (
    patch: Partial<ProjectorState>,
    slideIndex?: number,
    meta?: ActiveScriptureMeta
  ) => void;
  onAddScheduleItem: (item: WorshipScheduleItem) => void;
  recentVerses?: RecentProjectorVerse[];
  activeVerseId?: string | null;
  livePinCandidate?: LiveScripturePinCandidate | null;
  loadingRecentVerseId?: string | null;
  onRecordRecentVerse?: (input: UpsertRecentVerseInput) => void;
  onProjectRecentVerse?: (entry: RecentProjectorVerse) => void;
  onTogglePinRecentVerse?: (id: string) => void;
  onPinLiveVerse?: () => void;
  onRemoveRecentVerse?: (id: string) => void;
  onClearUnpinnedRecentVerses?: () => void;
  onQueueRecentVerse?: (entry: RecentProjectorVerse) => void;
  onSendToStage?: (cueText: string) => void;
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
  primaryVersionId,
  secondaryVersionId,
  versesPerSlide,
  autoSyncLive,
  selectedSlug: controlledSlug,
  selectedChapter: controlledChapter,
  onSelectLocation,
  onChangeVersionPair,
  onChangeVersesPerSlide,
  onChangeAutoSyncLive,
  onProjectScripture,
  onAddScheduleItem,
  recentVerses = [],
  activeVerseId,
  livePinCandidate,
  loadingRecentVerseId,
  onRecordRecentVerse,
  onProjectRecentVerse,
  onTogglePinRecentVerse,
  onPinLiveVerse,
  onRemoveRecentVerse,
  onClearUnpinnedRecentVerses,
  onQueueRecentVerse,
  onSendToStage,
}: ProjectorBibleNavigatorProps) {
  const isMl = locale === "ml";
  const pair = useMemo(
    () => normalizeProjectorVersionPair(primaryVersionId, secondaryVersionId),
    [primaryVersionId, secondaryVersionId]
  );

  // Full-Bible Verse / Manglish Search State
  const [verseSearchQuery, setVerseSearchQuery] = useState("");
  const [searchScope, setSearchScope] = useState<BibleSearchScope>("all");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<BibleVerseSearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchScrollHide, setSearchScrollHide] = useState<ScrollHideState>(
    INITIAL_SCROLL_HIDE_STATE
  );
  const [projectingHitKey, setProjectingHitKey] = useState<string | null>(null);
  const searchListRef = useRef<HTMLDivElement | null>(null);

  // Book -> Chapter -> Verse Navigator State (controlled when lifted, local fallback otherwise)
  const [internalSlug, setInternalSlug] = useState("psalms");
  const [internalChapter, setInternalChapter] = useState(23);
  const selectedSlug = controlledSlug ?? internalSlug;
  const selectedChapter = controlledChapter ?? internalChapter;

  function setLocation(nextSlug: string, nextChapter: number) {
    if (onSelectLocation) {
      onSelectLocation(nextSlug, nextChapter);
    } else {
      setInternalSlug(nextSlug);
      setInternalChapter(nextChapter);
    }
  }

  function setSelectedChapterValue(updater: number | ((prev: number) => number)) {
    const nextCh =
      typeof updater === "function" ? updater(selectedChapter) : updater;
    setLocation(selectedSlug, nextCh);
  }

  const [pickerStep, setPickerStep] = useState<QuickPickerStep | null>(null);
  const [versionDrawerOpen, setVersionDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingJumpVerse, setPendingJumpVerse] = useState<{
    slug: string;
    chapter: number;
    verse: number;
  } | null>(null);

  const [primaryVerses, setPrimaryVerses] = useState<VerseEntry[]>([]);
  const [secondaryVerses, setSecondaryVerses] = useState<VerseEntry[]>([]);
  const lastFetchedSignatureRef = useRef<string>("");
  const verseRowRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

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

  // Clamp chapter if book changes
  useEffect(() => {
    if (selectedChapter > selectedBook.chapterCount) {
      setLocation(selectedBook.slug, 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBook.slug, selectedBook.chapterCount, selectedChapter]);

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

  const versionLabel = useMemo(
    () => formatProjectionVersionLabel(pair.primaryVersionId, pair.secondaryVersionId),
    [pair.primaryVersionId, pair.secondaryVersionId]
  );

  const chapterReference = useMemo(
    () => buildChapterReferenceForVersion(selectedBook, selectedChapter, pair.primaryVersionId),
    [selectedBook, selectedChapter, pair.primaryVersionId]
  );

  const activeChapterEn = `${selectedBook.nameEn} ${selectedChapter}`;
  const activeChapterMl = `${selectedBook.nameMl} ${selectedChapter}`;
  const isViewingLiveChapter =
    isScriptureActive &&
    (activeTitle === chapterReference ||
      activeTitle === activeChapterEn ||
      activeTitle === activeChapterMl);

  // Keep volatile sync callbacks & flags in a ref so clicking verses never re-triggers chapter fetch
  const latestFetchContextRef = useRef({
    autoSyncLive,
    isViewingLiveChapter,
    activeSlideIndex,
    versesPerSlide,
    chapterReference,
    versionLabel,
    onProjectScripture,
    onRecordRecentVerse,
    primaryVersionId: pair.primaryVersionId,
    secondaryVersionId: pair.secondaryVersionId,
    pendingJumpVerse,
    isMl,
  });
  latestFetchContextRef.current = {
    autoSyncLive,
    isViewingLiveChapter,
    activeSlideIndex,
    versesPerSlide,
    chapterReference,
    versionLabel,
    onProjectScripture,
    onRecordRecentVerse,
    primaryVersionId: pair.primaryVersionId,
    secondaryVersionId: pair.secondaryVersionId,
    pendingJumpVerse,
    isMl,
  };

  // Fetch active chapter ONLY when book/chapter/version pair changes
  useEffect(() => {
    let cancelled = false;
    const versions = getVersionRequestList(pair.primaryVersionId, pair.secondaryVersionId);
    const sig = `${selectedBook.slug}:${selectedChapter}:${versions.join("+")}`;

    const syncHit = getCachedBibleChapterSync(selectedBook.slug, selectedChapter, versions);

    const applyLoadedChapter = (
      pVerses: VerseEntry[],
      sVerses: VerseEntry[]
    ) => {
      setPrimaryVerses(pVerses);
      setSecondaryVerses(sVerses);
      setError(null);
      setLoading(false);

      const prevSig = lastFetchedSignatureRef.current;
      lastFetchedSignatureRef.current = sig;

      const ctx = latestFetchContextRef.current;

      // If a quick-jump requested immediate projection upon chapter load, project it cleanly!
      if (
        ctx.pendingJumpVerse &&
        ctx.pendingJumpVerse.slug === selectedBook.slug &&
        ctx.pendingJumpVerse.chapter === selectedChapter &&
        pVerses.length > 0
      ) {
        const foundIdx = pVerses.findIndex((v) => v.verse >= ctx.pendingJumpVerse!.verse);
        const versePos = foundIdx >= 0 ? foundIdx : Math.max(0, pVerses.length - 1);
        const targetVerse = pVerses[versePos].verse;
        const { slides, slidesSecondary } = buildBibleVerseSlides({
          primaryVerses: pVerses,
          secondaryVerses: sVerses,
          versesPerSlide: ctx.versesPerSlide,
        });
        const idx = Math.max(0, Math.floor(versePos / ctx.versesPerSlide));
        const patch = buildProjectorScripturePatch({
          reference: ctx.chapterReference,
          versionLabel: ctx.versionLabel,
          slides,
          slidesSecondary,
        });
        setPendingJumpVerse(null);
        ctx.onProjectScripture(patch, idx, {
          bookSlug: selectedBook.slug,
          chapter: selectedChapter,
        });
        const primaryEntry = pVerses[versePos];
        const secondaryEntry = sVerses.find((v) => v.verse === targetVerse);
        const primaryIsMl = isMalayalamPrimary(ctx.primaryVersionId);
        const secondaryIsMl = ctx.secondaryVersionId
          ? isMalayalamPrimary(ctx.secondaryVersionId)
          : false;
        ctx.onRecordRecentVerse?.({
          bookSlug: selectedBook.slug,
          chapter: selectedChapter,
          verse: targetVerse,
          referenceEn: formatRecentVerseReference(selectedBook.slug, selectedChapter, targetVerse, undefined, "en"),
          referenceMl: formatRecentVerseReference(selectedBook.slug, selectedChapter, targetVerse, undefined, "ml"),
          snippetEn: !primaryIsMl
            ? primaryEntry?.text
            : !secondaryIsMl
              ? secondaryEntry?.text
              : undefined,
          snippetMl: primaryIsMl
            ? primaryEntry?.text
            : secondaryIsMl
              ? secondaryEntry?.text
              : undefined,
        });
        window.requestAnimationFrame(() => {
          verseRowRefs.current
            .get(targetVerse)
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
        return;
      }

      // If user switched versions while projecting this exact chapter, live-sync the screen!
      if (
        ctx.autoSyncLive &&
        prevSig &&
        prevSig !== sig &&
        prevSig.startsWith(`${selectedBook.slug}:${selectedChapter}:`) &&
        ctx.isViewingLiveChapter &&
        pVerses.length > 0
      ) {
        const { slides, slidesSecondary } = buildBibleVerseSlides({
          primaryVerses: pVerses,
          secondaryVerses: sVerses,
          versesPerSlide: ctx.versesPerSlide,
        });
        const patch = buildProjectorScripturePatch({
          reference: ctx.chapterReference,
          versionLabel: ctx.versionLabel,
          slides,
          slidesSecondary,
        });
        ctx.onProjectScripture(patch, ctx.activeSlideIndex, {
          bookSlug: selectedBook.slug,
          chapter: selectedChapter,
        });
      }
    };

    if (syncHit.hasAll) {
      const pVerses = syncHit.translations[versions[0]]?.verses || [];
      const sVerses = versions[1] ? syncHit.translations[versions[1]]?.verses || [] : [];
      applyLoadedChapter(pVerses, sVerses);
      return;
    }

    setLoading(true);
    setError(null);

    fetchBibleChapterOfflineAware(selectedBook.slug, selectedChapter, versions)
      .then((data) => {
        if (cancelled) return;
        const tr = data.translations || {};
        const pVerses = tr[versions[0]]?.verses || [];
        const sVerses = versions[1] ? tr[versions[1]]?.verses || [] : [];
        applyLoadedChapter(pVerses, sVerses);
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            latestFetchContextRef.current.isMl
              ? "അധ്യായം ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല."
              : "Could not load chapter verses."
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedBook.slug,
    selectedChapter,
    pair.primaryVersionId,
    pair.secondaryVersionId,
  ]);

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
    const foundIdx = primaryVerses.findIndex((v) => v.verse >= verseNumber);
    const versePos = foundIdx >= 0 ? foundIdx : 0;
    const resolvedVerseNum = primaryVerses[versePos]?.verse ?? verseNumber;
    const idx = Math.max(0, Math.floor(versePos / versesPerSlide));
    const patch = buildProjectorScripturePatch({
      reference: chapterReference,
      versionLabel,
      slides,
      slidesSecondary,
    });
    onProjectScripture(patch, idx, {
      bookSlug: selectedBook.slug,
      chapter: selectedChapter,
    });
    const primaryIsMl = isMalayalamPrimary(pair.primaryVersionId);
    const secondaryIsMl = pair.secondaryVersionId
      ? isMalayalamPrimary(pair.secondaryVersionId)
      : false;
    const primaryEntry = primaryVerses[versePos];
    const secondaryText = secondaryMap.get(resolvedVerseNum);
    onRecordRecentVerse?.({
      bookSlug: selectedBook.slug,
      chapter: selectedChapter,
      verse: resolvedVerseNum,
      referenceEn: formatRecentVerseReference(
        selectedBook.slug,
        selectedChapter,
        resolvedVerseNum,
        undefined,
        "en"
      ),
      referenceMl: formatRecentVerseReference(
        selectedBook.slug,
        selectedChapter,
        resolvedVerseNum,
        undefined,
        "ml"
      ),
      snippetEn: !primaryIsMl
        ? primaryEntry?.text
        : !secondaryIsMl
          ? secondaryText
          : undefined,
      snippetMl: primaryIsMl
        ? primaryEntry?.text
        : secondaryIsMl
          ? secondaryText
          : undefined,
    });
    verseRowRefs.current
      .get(verseNumber)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function togglePickerStep(step: QuickPickerStep) {
    setVersionDrawerOpen(false);
    setPickerStep((prev) => (prev === step ? null : step));
  }

  function handleQuickJump(target: QuickBibleJumpTarget, projectNow: boolean) {
    recordRecentProjectorBook(target.book.slug);
    const sameLoadedChapter =
      target.book.slug === selectedSlug &&
      target.chapter === selectedChapter &&
      !loading &&
      primaryVerses.length > 0;

    setVerseSearchQuery("");

    if (sameLoadedChapter) {
      if (projectNow) {
        handleProjectFromVerse(target.verse || 1);
        setPickerStep(null);
      } else {
        setPickerStep("verse");
      }
      return;
    }

    setLocation(target.book.slug, target.chapter);

    if (projectNow) {
      setPendingJumpVerse({
        slug: target.book.slug,
        chapter: target.chapter,
        verse: target.verse || 1,
      });
      setPickerStep(null);
    } else {
      setPickerStep("verse");
    }
  }

  const instantSearchJump = useMemo(
    () => (verseSearchQuery.trim().length >= 2 ? parseQuickBibleJump(verseSearchQuery, CANON_66) : null),
    [verseSearchQuery]
  );

  const typoSuggestion = useMemo(
    () =>
      !instantSearchJump && verseSearchQuery.trim().length >= 3
        ? suggestBibleQueryTypoFix(verseSearchQuery)
        : null,
    [instantSearchJump, verseSearchQuery]
  );

  function handleQueueChapter() {
    if (primaryVerses.length === 0) return;
    const { slides, slidesSecondary } = buildChapterSlides();
    const verSlug = pair.secondaryVersionId
      ? `${pair.primaryVersionId}-${pair.secondaryVersionId}`
      : pair.primaryVersionId;
    onAddScheduleItem({
      id: `scripture-${selectedBook.slug}-${selectedChapter}-${verSlug}-${versesPerSlide}`,
      kind: "scripture",
      reference: chapterReference,
      versionLabel,
      slides,
      slidesSecondary,
    });
  }

  function handleToggleVersesPerSlide() {
    const next: 1 | 2 = versesPerSlide === 1 ? 2 : 1;
    onChangeVersesPerSlide(next);
    if (autoSyncLive && isViewingLiveChapter && primaryVerses.length > 0) {
      const approxPos = Math.min(primaryVerses.length - 1, Math.max(0, activeSlideIndex * versesPerSlide));
      const { slides, slidesSecondary } = buildBibleVerseSlides({
        primaryVerses,
        secondaryVerses,
        versesPerSlide: next,
      });
      const nextIdx = Math.max(0, Math.floor(approxPos / next));
      const patch = buildProjectorScripturePatch({
        reference: chapterReference,
        versionLabel,
        slides,
        slidesSecondary,
      });
      onProjectScripture(patch, nextIdx, {
        bookSlug: selectedBook.slug,
        chapter: selectedChapter,
      });
    }
  }

  async function resolveSearchHitPatch(hit: BibleVerseSearchHit) {
    const primaryIsMl = isMalayalamPrimary(pair.primaryVersionId);
    const ref = primaryIsMl ? hit.referenceMl : hit.referenceEn;
    const versions = getVersionRequestList(pair.primaryVersionId, pair.secondaryVersionId);

    // Use search hit directly if it already matches IRVMAL / WEB (fast path)
    const needsCustomFetch = versions.some(
      (v) => v !== "ml-irvmal" && v !== "en-web"
    );

    let primaryText = primaryIsMl ? hit.textMl || hit.textEn : hit.textEn || hit.textMl;
    let secondaryText = "";
    if (pair.secondaryVersionId) {
      secondaryText = isMalayalamPrimary(pair.secondaryVersionId) ? hit.textMl : hit.textEn;
    }

    if (needsCustomFetch) {
      try {
        const data = await fetchBibleChapterOfflineAware(hit.bookSlug, hit.chapter, versions);
        const tr = data.translations || {};
        const pHit = tr[versions[0]]?.verses?.find((v) => v.verse === hit.verse);
        if (pHit?.text) primaryText = pHit.text;
        if (versions[1]) {
          const sHit = tr[versions[1]]?.verses?.find((v) => v.verse === hit.verse);
          if (sHit?.text) secondaryText = sHit.text;
        }
      } catch {
        // Fallback gracefully to search snippet text
      }
    }

    return {
      reference: ref,
      patch: buildProjectorScripturePatch({
        reference: ref,
        versionLabel,
        slides: [`${hit.verse} ${primaryText}`],
        slidesSecondary: secondaryText ? [`${hit.verse} ${secondaryText}`] : [],
      }),
    };
  }

  async function handleProjectSearchHit(hit: BibleVerseSearchHit) {
    setProjectingHitKey(hit.verseKey);
    try {
      const { patch } = await resolveSearchHitPatch(hit);
      onProjectScripture(patch, 0, {
        bookSlug: hit.bookSlug,
        chapter: hit.chapter,
        verseSelection: String(hit.verse),
      });
      onRecordRecentVerse?.({
        bookSlug: hit.bookSlug,
        chapter: hit.chapter,
        verse: hit.verse,
        referenceEn: hit.referenceEn,
        referenceMl: hit.referenceMl,
        snippetEn: hit.textEn,
        snippetMl: hit.textMl,
      });
    } finally {
      setProjectingHitKey(null);
    }
  }

  async function handleQueueSearchHit(hit: BibleVerseSearchHit) {
    setProjectingHitKey(hit.verseKey);
    try {
      const { reference, patch } = await resolveSearchHitPatch(hit);
      const verSlug = pair.secondaryVersionId
        ? `${pair.primaryVersionId}-${pair.secondaryVersionId}`
        : pair.primaryVersionId;
      onAddScheduleItem({
        id: `verse-${hit.verseKey}-${verSlug}`,
        kind: "scripture",
        reference,
        versionLabel,
        slides: patch.slides || [],
        slidesSecondary: patch.slidesSecondary || [],
      });
    } finally {
      setProjectingHitKey(null);
    }
  }

  function handleOpenHitChapter(hit: BibleVerseSearchHit) {
    setLocation(hit.bookSlug, hit.chapter);
    setVerseSearchQuery("");
  }

  return (
    <div
      data-testid="projector-bible-navigator"
      className={`lg:flex-1 lg:min-h-0 flex flex-col lg:overflow-hidden ${
        searchControlsHidden ? "gap-0" : "gap-2.5"
      }`}
    >
      {/* Row 1: Full-Bible Word, Manglish & Reference Search + Scope Tabs */}
      <div
        data-testid="projector-bible-search-controls"
        aria-hidden={searchControlsHidden || undefined}
        className={`shrink-0 transition-all duration-200 ease-out ${
          searchControlsHidden
            ? "max-h-0 opacity-0 pointer-events-none overflow-hidden pb-0 border-b-0"
            : "max-h-[220px] opacity-100 space-y-2 border-b border-white/[0.07] pb-2.5"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#d4b47b]"
              aria-hidden="true"
            />
            <input
              type="text"
              tabIndex={searchControlsHidden ? -1 : undefined}
              data-testid="projector-bible-verse-search"
              value={verseSearchQuery}
              onChange={(e) => setVerseSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && instantSearchJump) {
                  e.preventDefault();
                  handleQuickJump(instantSearchJump, instantSearchJump.hasExplicitVerse);
                }
              }}
              placeholder={
                isMl
                  ? "വാക്ക്, മംഗ്ലീഷ് (sneham), അല്ലെങ്കിൽ യോഹ 3:16..."
                  : "Word, Manglish (sneham), or fast ref (jn 3 16, ps 23)..."
              }
              aria-label="Search full Bible verses in English, Malayalam, or Manglish"
              className="w-full rounded-lg border border-white/[0.1] bg-[#0a0a0d] pl-8 pr-8 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none transition-colors"
            />
            {verseSearchQuery && (
              <button
                type="button"
                tabIndex={searchControlsHidden ? -1 : undefined}
                onClick={() => setVerseSearchQuery("")}
                aria-label="Clear Bible verse search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#0a0a0d] p-0.5 gap-0.5">
            {SCOPE_OPTIONS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                tabIndex={searchControlsHidden ? -1 : undefined}
                onClick={() => setSearchScope(sc.id)}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  searchScope === sc.id
                    ? "bg-white/[0.12] text-[#f5f2eb] font-semibold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {isMl ? sc.ml : sc.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode A: Live Full-Bible + Manglish Search Results */}
      {isSearchActive ? (
        <div
          data-testid="projector-bible-search-results"
          className={`lg:flex-1 lg:min-h-0 flex flex-col lg:overflow-hidden ${
            searchControlsHidden ? "gap-0" : "gap-2"
          }`}
        >
          <div
            aria-hidden={searchControlsHidden || undefined}
            className={`shrink-0 flex flex-wrap items-center justify-between gap-2 px-1 text-xs transition-all duration-200 ease-out ${
              searchControlsHidden
                ? "max-h-0 opacity-0 pointer-events-none overflow-hidden"
                : "max-h-[320px] opacity-100"
            }`}
          >
            <span className="font-medium text-zinc-300">
              {searchLoading
                ? isMl
                  ? "മുഴുവൻ ബൈബിളിലും തിരയുന്നു..."
                  : "Searching all 66 books..."
                : searchResult
                  ? isMl
                    ? `${searchResult.total} വാക്യങ്ങൾ കണ്ടെത്തി`
                    : `${searchResult.total} matching verses`
                  : ""}
              {searchResult &&
                searchResult.detectedMode === "latin" &&
                searchResult.items.some((i) => i.matchType === "manglish") && (
                  <span className="ml-2 text-[#d4b47b]">· English + Manglish</span>
                )}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="bible-search-versions-toggle-btn"
                aria-expanded={versionDrawerOpen}
                onClick={() => setVersionDrawerOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                  versionDrawerOpen
                    ? "border-[#d4b47b]/70 bg-[#d4b47b]/15 text-[#f0dec0]"
                    : "border-white/[0.1] bg-[#0a0a0d] text-zinc-200 hover:border-[#d4b47b]/50"
                }`}
              >
                <span>{versionLabel}</span>
                <ChevronDown
                  className={`h-3 w-3 text-[#d4b47b] transition-transform ${
                    versionDrawerOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {versionDrawerOpen && !searchControlsHidden && (
            <div className="shrink-0 rounded-xl border border-[#d4b47b]/25 bg-[#0e0e12] p-3">
              <ProjectorBibleVersionControls
                locale={locale}
                primaryVersionId={pair.primaryVersionId}
                secondaryVersionId={pair.secondaryVersionId}
                autoSyncLive={autoSyncLive}
                onChangePair={onChangeVersionPair}
                onToggleAutoSync={onChangeAutoSyncLive}
              />
            </div>
          )}

          {instantSearchJump && !searchControlsHidden && (
            <div
              data-testid="bible-search-instant-jump"
              className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d4b47b]/40 bg-[#d4b47b]/12 px-3 py-2"
            >
              <div className="text-xs text-[#f5f2eb]">
                <span className="text-[11px] font-semibold text-[#d4b47b] mr-1.5">
                  {isMl ? "നേരിട്ട് തുറക്കുക:" : "Quick Jump:"}
                </span>
                <strong className="font-semibold">
                  {isMl ? instantSearchJump.book.nameMl : instantSearchJump.book.nameEn}{" "}
                  {instantSearchJump.chapter}
                  {instantSearchJump.verse ? `:${instantSearchJump.verse}` : ""}
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="bible-search-instant-open-btn"
                  onClick={() => handleQuickJump(instantSearchJump, false)}
                  className="rounded-md border border-white/[0.14] bg-[#0a0a0d] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:text-white cursor-pointer"
                >
                  {isMl ? "അധ്യായം തുറക്കുക" : "Open Chapter"}
                </button>
                <button
                  type="button"
                  data-testid="bible-search-instant-live-btn"
                  onClick={() => handleQuickJump(instantSearchJump, true)}
                  className="inline-flex items-center gap-1 rounded-md bg-[#d4b47b] px-2.5 py-1 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer"
                >
                  <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                  <span>{isMl ? "ലൈവ്" : "Go Live"}</span>
                </button>
              </div>
            </div>
          )}

          <div
            ref={searchListRef}
            onScroll={handleSearchResultsScroll}
            data-testid="projector-bible-search-list"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 divide-y divide-white/[0.06]"
          >
            {searchLoading ? (
              <div className="flex items-center justify-center py-12 text-xs text-zinc-400 gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#d4b47b]" />
                <span>
                  {isMl ? "വാക്യങ്ങൾ പരിശോധിക്കുന്നു..." : "Scanning English & Malayalam verses..."}
                </span>
              </div>
            ) : searchError ? (
              <p className="py-8 text-center text-xs text-rose-400">{searchError}</p>
            ) : !searchResult || searchResult.items.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                {typoSuggestion && (
                  <div className="pb-1">
                    <button
                      type="button"
                      data-testid="bible-typo-suggestion-btn"
                      onClick={() => setVerseSearchQuery(typoSuggestion)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4b47b]/45 bg-[#d4b47b]/14 px-3 py-1.5 text-xs font-semibold text-[#f3dfb6] hover:bg-[#d4b47b]/24 cursor-pointer"
                    >
                      <span>
                        Did you mean <strong>{typoSuggestion}</strong>?
                      </span>
                    </button>
                  </div>
                )}
                <p className="text-xs font-semibold text-zinc-200">
                  {isMl
                    ? `"${verseSearchQuery}" എന്നതിനായി വാക്യങ്ങൾ കണ്ടെത്തിയില്ല.`
                    : `No Bible verses matched "${verseSearchQuery}".`}
                </p>
                <p className="text-[11px] text-zinc-400">
                  {isMl
                    ? "ഒരു ചെറിയ പദമോ മംഗ്ലീഷ് വാക്കോ (sneham, daivam) ശ്രമിക്കുക."
                    : "Try a shorter word, Manglish (sneham, daivam), or a reference like John 3:16."}
                </p>
              </div>
            ) : (
              searchResult.items.map((hit) => {
                const enParts = findHighlightedParts(hit.textEn, verseSearchQuery, "en");
                const mlParts = findHighlightedParts(hit.textMl, verseSearchQuery, "ml");
                const isLive =
                  isScriptureActive &&
                  (activeTitle === hit.referenceEn || activeTitle === hit.referenceMl);
                const busy = projectingHitKey === hit.verseKey;

                return (
                  <div
                    key={hit.verseKey}
                    data-testid={`bible-search-hit-${hit.verseKey}`}
                    className={`py-3 px-2.5 transition-colors space-y-1.5 rounded-lg ${
                      isLive ? "bg-[#d4b47b]/[0.12]" : "hover:bg-white/[0.035]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[#d4b47b]">
                          {hit.referenceEn}
                        </span>
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                        <span className="text-zinc-200 scripture-ml font-medium">
                          {hit.referenceMl}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenHitChapter(hit)}
                          title="Open full chapter in navigator"
                          className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.03] px-2 py-1 text-[11px] font-medium text-zinc-300 hover:border-white/25 hover:text-white cursor-pointer transition-colors"
                        >
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          <span>{isMl ? "അധ്യായം" : "Chapter"}</span>
                        </button>
                        {onSendToStage && (
                          <button
                            type="button"
                            data-testid={`bible-search-tostage-${hit.verseKey}`}
                            onClick={() =>
                              onSendToStage(
                                `${hit.referenceEn} — ${hit.textEn || hit.textMl}`
                              )
                            }
                            title="Send reference note to Stage Monitor only"
                            className="inline-flex items-center gap-1 rounded-md border border-sky-400/25 bg-sky-500/10 px-2 py-1 text-[11px] font-medium text-sky-200 hover:border-sky-400/60 cursor-pointer transition-colors"
                          >
                            <Tv className="h-3 w-3" aria-hidden="true" />
                            <span>To Stage</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleQueueSearchHit(hit)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.03] px-2 py-1 text-[11px] font-medium text-zinc-300 hover:border-[#d4b47b]/50 hover:text-white disabled:opacity-45 cursor-pointer transition-colors"
                        >
                          <ListPlus className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
                          <span>{isMl ? "ക്രമം" : "Queue"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          data-testid={`bible-search-golive-${hit.verseKey}`}
                          onClick={() => void handleProjectSearchHit(hit)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#d4b47b] px-2.5 py-1 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] disabled:opacity-50 cursor-pointer transition-colors"
                        >
                          {busy ? (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : (
                            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          )}
                          <span>{isMl ? "ലൈവ്" : "Go Live"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      {hit.textMl && (
                        <p className="text-[13px] leading-relaxed text-[#f5f2eb] scripture-ml">
                          {mlParts.map((seg, i) =>
                            seg.highlight ? (
                              <mark
                                key={i}
                                className="rounded bg-[#d4b47b]/25 px-0.5 text-[#f2d7a4] font-semibold"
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
                        <p className="text-xs leading-relaxed text-zinc-400">
                          {enParts.map((seg, i) =>
                            seg.highlight ? (
                              <mark
                                key={i}
                                className="rounded bg-[#d4b47b]/20 px-0.5 text-[#e8d2a8] font-semibold"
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
        /* Mode B: Fast Breadcrumb Book / Chapter / Verse + Versions Navigator */
        <>
          {(recentVerses.length > 0 || livePinCandidate) && (
            <div className="shrink-0 border-b border-white/[0.06] pb-2">
              <ProjectorRecentVersesStrip
                locale={locale}
                items={recentVerses}
                activeVerseId={activeVerseId}
                livePinCandidate={livePinCandidate}
                loadingVerseId={loadingRecentVerseId}
                variant="navigator"
                onProjectVerse={(entry) => {
                  if (onProjectRecentVerse) {
                    onProjectRecentVerse(entry);
                  } else {
                    const targetBook = CANON_66.find((b) => b.slug === entry.bookSlug);
                    if (targetBook) {
                      handleQuickJump(
                        {
                          book: targetBook,
                          chapter: entry.chapter,
                          verse: entry.verse,
                          endVerse: entry.endVerse,
                          hasExplicitVerse: true,
                        },
                        true
                      );
                    }
                  }
                }}
                onOpenChapter={(entry) => {
                  const targetBook = CANON_66.find((b) => b.slug === entry.bookSlug);
                  if (targetBook) {
                    handleQuickJump(
                      {
                        book: targetBook,
                        chapter: entry.chapter,
                        verse: entry.verse,
                        endVerse: entry.endVerse,
                        hasExplicitVerse: true,
                      },
                      true
                    );
                  }
                }}
                onQueueVerse={onQueueRecentVerse}
                onTogglePin={(id) => onTogglePinRecentVerse?.(id)}
                onPinLiveVerse={onPinLiveVerse}
                onRemove={(id) => onRemoveRecentVerse?.(id)}
                onClearUnpinned={() => onClearUnpinnedRecentVerses?.()}
              />
            </div>
          )}

          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.07]">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button"
                data-testid="bible-nav-book-select"
                aria-expanded={pickerStep === "book"}
                aria-label={`Select Bible book (${isMl ? selectedBook.nameMl : selectedBook.nameEn})`}
                onClick={() => togglePickerStep("book")}
                className={`inline-flex h-8 max-w-[170px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                  pickerStep === "book"
                    ? "border-[#d4b47b] bg-[#d4b47b]/16 text-[#f0dec0]"
                    : "border-white/[0.1] bg-[#0a0a0d] text-[#f5f2eb] hover:border-[#d4b47b]/60"
                }`}
              >
                <span className="truncate">
                  {isMl ? selectedBook.nameMl : selectedBook.nameEn}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[#d4b47b] transition-transform ${
                    pickerStep === "book" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#0a0a0d] overflow-hidden">
                <button
                  type="button"
                  disabled={selectedChapter <= 1}
                  onClick={() => setSelectedChapterValue((c) => Math.max(1, c - 1))}
                  aria-label="Previous chapter"
                  className="inline-flex h-8 w-7 items-center justify-center text-zinc-400 hover:bg-white/[0.06] hover:text-white disabled:opacity-30 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid="bible-nav-chapter-select"
                  aria-expanded={pickerStep === "chapter"}
                  aria-label={`Select Bible chapter (Chapter ${selectedChapter})`}
                  onClick={() => togglePickerStep("chapter")}
                  className={`inline-flex h-8 items-center gap-1 px-2 text-xs font-mono-tabular font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    pickerStep === "chapter"
                      ? "bg-[#d4b47b]/18 text-[#f0dec0]"
                      : "text-[#f5f2eb] hover:bg-white/[0.06]"
                  }`}
                >
                  <span>Ch {selectedChapter}</span>
                  <ChevronDown
                    className={`h-3 w-3 text-[#d4b47b] transition-transform ${
                      pickerStep === "chapter" ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  disabled={selectedChapter >= selectedBook.chapterCount}
                  onClick={() =>
                    setSelectedChapterValue((c) => Math.min(selectedBook.chapterCount, c + 1))
                  }
                  aria-label="Next chapter"
                  className="inline-flex h-8 w-7 items-center justify-center text-zinc-400 hover:bg-white/[0.06] hover:text-white disabled:opacity-30 cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                data-testid="bible-nav-verse-jump-btn"
                aria-expanded={pickerStep === "verse"}
                aria-label="Jump to verse number"
                onClick={() => togglePickerStep("verse")}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-mono-tabular font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  pickerStep === "verse"
                    ? "border-[#d4b47b] bg-[#d4b47b]/16 text-[#f0dec0]"
                    : "border-white/[0.1] bg-[#0a0a0d] text-zinc-200 hover:border-[#d4b47b]/60"
                }`}
              >
                <span>
                  {isViewingLiveChapter
                    ? `v${activeSlideIndex * versesPerSlide + 1}`
                    : primaryVerses.length > 0
                      ? `v1–${primaryVerses.length}`
                      : "Verse"}
                </span>
                <ChevronDown
                  className={`h-3 w-3 text-[#d4b47b] transition-transform ${
                    pickerStep === "verse" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {/* Versions Drawer Trigger + Quick Swap */}
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  data-testid="bible-nav-versions-btn"
                  aria-expanded={versionDrawerOpen}
                  onClick={() => {
                    setPickerStep(null);
                    setVersionDrawerOpen((open) => !open);
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    versionDrawerOpen
                      ? "border-[#d4b47b] bg-[#d4b47b]/16 text-[#f0dec0]"
                      : "border-white/[0.1] bg-[#0a0a0d] text-zinc-100 hover:border-[#d4b47b]/60"
                  }`}
                >
                  <span className="font-mono-tabular">{versionLabel}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#d4b47b] transition-transform ${
                      versionDrawerOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {pair.secondaryVersionId && (
                  <button
                    type="button"
                    data-testid="bible-nav-inline-swap-btn"
                    onClick={() => {
                      const swapped = swapProjectorVersionPair(
                        pair.primaryVersionId,
                        pair.secondaryVersionId
                      );
                      onChangeVersionPair(swapped.primaryVersionId, swapped.secondaryVersionId);
                    }}
                    title={isMl ? "വിവർത്തനങ്ങൾ മാറ്റുക" : "Swap primary and parallel versions"}
                    aria-label={isMl ? "വിവർത്തനങ്ങൾ മാറ്റുക" : "Swap primary and parallel versions"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0a0a0d] text-[#d4b47b] hover:border-[#d4b47b]/60 hover:bg-[#d4b47b]/10 cursor-pointer transition-colors"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid="bible-nav-vps-toggle-btn"
                onClick={handleToggleVersesPerSlide}
                title={isMl ? "ഒരു സ്ലൈഡിൽ വാക്യങ്ങൾ" : "Toggle 1 or 2 verses per slide"}
                className="inline-flex h-8 items-center rounded-lg border border-white/[0.1] bg-[#0a0a0d] px-2.5 text-xs font-mono-tabular font-semibold text-[#d4b47b] hover:border-[#d4b47b]/50 whitespace-nowrap cursor-pointer transition-colors"
              >
                {versesPerSlide}v/slide
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleQueueChapter}
                disabled={loading || primaryVerses.length === 0}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.03] px-2.5 text-xs font-medium text-zinc-200 hover:border-white/25 hover:text-white disabled:opacity-35 cursor-pointer transition-colors whitespace-nowrap"
              >
                <ListPlus className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                <span>{isMl ? "ക്രമം" : "Queue"}</span>
              </button>
              <button
                type="button"
                data-testid="bible-nav-project-chapter-btn"
                onClick={() => handleProjectFromVerse(1)}
                disabled={loading || primaryVerses.length === 0}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d4b47b] px-3 text-xs font-bold text-[#14100b] hover:bg-[#e5c997] disabled:opacity-35 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{isMl ? "പ്രൊജക്ട്" : "Project Chapter"}</span>
              </button>
            </div>
          </div>

          {/* Fast 3-Step Book / Chapter / Verse Tap Grid Picker */}
          {pickerStep && (
            <ProjectorQuickReferencePicker
              locale={locale}
              activeStep={pickerStep}
              selectedBook={selectedBook}
              selectedChapter={selectedChapter}
              verses={primaryVerses}
              versesLoading={loading}
              versesPerSlide={versesPerSlide}
              activeSlideIndex={activeSlideIndex}
              isViewingLiveChapter={isViewingLiveChapter}
              onChangeStep={setPickerStep}
              onSelectBook={(slug) => {
                setLocation(slug, 1);
              }}
              onSelectChapter={(ch) => setSelectedChapterValue(ch)}
              onJumpToReference={handleQuickJump}
              onProjectVerse={(verseNum) => handleProjectFromVerse(verseNum)}
              onClose={() => setPickerStep(null)}
            />
          )}

          {/* Expandable Bible Versions & Parallel Pair Drawer */}
          {versionDrawerOpen && (
            <div className="shrink-0 rounded-xl border border-[#d4b47b]/25 bg-[#0e0e12] p-3">
              <ProjectorBibleVersionControls
                locale={locale}
                primaryVersionId={pair.primaryVersionId}
                secondaryVersionId={pair.secondaryVersionId}
                autoSyncLive={autoSyncLive}
                onChangePair={onChangeVersionPair}
                onToggleAutoSync={onChangeAutoSyncLive}
              />
            </div>
          )}

          {/* Calm Chapter Subtitle + Live Sync Indicator */}
          <div className="shrink-0 flex items-center justify-between gap-2 px-1 text-[11px] text-zinc-400">
            <span className="truncate">
              <strong className="text-[#f5f2eb] font-semibold">{chapterReference}</strong>
              {" · "}
              <span className="font-mono-tabular">{primaryVerses.length}</span>{" "}
              {isMl ? "വാക്യങ്ങൾ" : "verses"} ({versionLabel})
              {autoSyncLive && isViewingLiveChapter && (
                <span className="ml-2 text-emerald-400 font-medium">· Live-sync</span>
              )}
            </span>
            <span className="hidden sm:inline text-zinc-500 whitespace-nowrap">
              {isMl ? "പ്രൊജക്ട് ചെയ്യാൻ വാക്യത്തിൽ ക്ലിക്ക് ചെയ്യുക" : "Tap any verse to go live"}
            </span>
          </div>

          {/* Fast 1-Tap Horizontal Verse Jump Rail (shown when picker drawer is closed) */}
          {!loading && primaryVerses.length > 0 && !pickerStep && (
            <div
              data-testid="bible-nav-verse-rail"
              className="shrink-0 flex items-center gap-1 overflow-x-auto pb-1 pr-1"
            >
              <span className="shrink-0 text-[10px] uppercase tracking-[0.14em] text-zinc-500 pr-1">
                {isMl ? "വാക്യം" : "Jump"}
              </span>
              {primaryVerses.map((v, vIdx) => {
                const slideIdxForVerse = Math.floor(vIdx / versesPerSlide);
                const isLive = isViewingLiveChapter && activeSlideIndex === slideIdxForVerse;
                return (
                  <button
                    key={v.verse}
                    type="button"
                    data-testid={`bible-nav-verse-chip-${v.verse}`}
                    onClick={() => handleProjectFromVerse(v.verse)}
                    className={`shrink-0 h-7 min-w-[28px] px-1.5 rounded-md border font-mono-tabular text-[11px] font-semibold cursor-pointer transition-colors ${
                      isLive
                        ? "border-[#d4b47b] bg-[#d4b47b] text-[#14100b]"
                        : "border-white/[0.08] bg-[#0a0a0d] text-zinc-300 hover:border-[#d4b47b]/55 hover:text-white"
                    }`}
                  >
                    {v.verse}
                  </button>
                );
              })}
            </div>
          )}

          {/* Airy Hairline-Divided Verse Rows */}
          <div className="max-h-[380px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto pr-1 divide-y divide-white/[0.06]">
            {loading ? (
              <div className="flex items-center justify-center py-14 text-xs text-zinc-400 gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#d4b47b]" />
                <span>{isMl ? "വാക്യങ്ങൾ ലോഡ് ചെയ്യുന്നു..." : "Loading verses..."}</span>
              </div>
            ) : error ? (
              <p className="py-8 text-center text-xs text-rose-400">{error}</p>
            ) : (
              primaryVerses.map((v, vIdx) => {
                const slideIdxForVerse = Math.floor(vIdx / versesPerSlide);
                const isLive = isViewingLiveChapter && activeSlideIndex === slideIdxForVerse;
                const sec = secondaryMap.get(v.verse);
                return (
                  <button
                    key={v.verse}
                    ref={(el) => {
                      if (el) verseRowRefs.current.set(v.verse, el);
                      else verseRowRefs.current.delete(v.verse);
                    }}
                    type="button"
                    data-testid={`bible-nav-verse-${v.verse}`}
                    onClick={() => handleProjectFromVerse(v.verse)}
                    className={`group w-full text-left px-3 py-3 transition-colors cursor-pointer flex items-start gap-3 rounded-lg ${
                      isLive
                        ? "bg-[#d4b47b]/[0.12] ring-1 ring-inset ring-[#d4b47b]/45"
                        : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <span
                      className={`font-mono-tabular text-xs font-semibold pt-0.5 shrink-0 w-5 ${
                        isLive ? "text-[#d4b47b]" : "text-zinc-500 group-hover:text-[#d4b47b]"
                      }`}
                    >
                      {String(v.verse).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[13px] leading-relaxed text-[#f5f2eb] scripture-ml">
                        {v.text}
                      </p>
                      {sec && (
                        <p className="text-xs leading-relaxed text-zinc-400 scripture-ml">
                          {sec}
                        </p>
                      )}
                    </div>
                    {isLive ? (
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400 pt-0.5">
                        LIVE
                      </span>
                    ) : (
                      <Play
                        className="h-3.5 w-3.5 shrink-0 text-[#d4b47b] opacity-0 group-hover:opacity-100 mt-1 transition-opacity fill-current"
                        aria-hidden="true"
                      />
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
