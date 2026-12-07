import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CanonBook, Locale, ThemeMode, VerseEntry } from "../types/bible";
import { CANON_66, TRANSLATIONS, findBookBySlugOrQuery } from "../data/canon";
import { UI_COPY } from "../data/i18n";
import { offlineDb, type HighlightRecord } from "../lib/offline-db";
import { CURATED_CHAPTERS } from "../data/scripture-corpus";
import { cacheBookOffline } from "../lib/pwa-scripture-cache";
import { ORIGINAL_WORDS_DATA } from "../data/original-words";
import { CROSS_REFERENCES_DATA } from "../data/cross-references";
import {
  extractEntitiesFromTexts,
  getCharacterById,
  getPlaceById,
  tokenizeVerseWithEntities,
} from "../lib/verse-entities";
import { getMeasurementById } from "../data/measurements";
import type { ReturnPassageContext } from "../types/measurements";
import { VoiceMicButton } from "./VoiceMicButton";
import {
  VERSE_HIGHLIGHT_CLASS_MAP,
  VERSE_HIGHLIGHT_SWATCHES,
  getBookCategoryTheme,
} from "../lib/bible-themes";
import { useMalayalamFont } from "../hooks/useMalayalamFont";
import { MALAYALAM_FONT_PRESETS, type MalayalamFontId } from "../lib/malayalam-font";
import {
  buildPickerCacheKey,
  getChapterNumbersForBook,
  getEstimatedVerseCountFallback,
  parseQuickJumpTarget,
  resolveVerseNumbersForPicker,
  type ReaderPickerStep,
} from "../lib/verse-navigation";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Download,
  GitBranch,
  GraduationCap,
  Languages,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Printer,
  Scale,
  Search,
  SlidersHorizontal,
  StickyNote,
  Sun,
  Upload,
  User,
  Volume2,
  Square,
  X,
} from "lucide-react";
import { buildChapterCompanion } from "../lib/chapter-companion";
import { ChapterLeftMarginPanel, ChapterRightMarginPanel } from "./ChapterSidePanels";
import {
  buildBibleVerseSlides,
  buildProjectorScripturePatch,
  publishProjectorState,
  readStoredProjectorState,
} from "../lib/projector-sync";
import { BibleVerseSearchPanel } from "./BibleVerseSearchPanel";

interface Props {
  locale: Locale;
  theme: ThemeMode;
  onToggleTheme: () => void;
  bookSlug: string;
  chapter: number;
  highlightVerse?: number;
  onChangeLocation: (bookSlug: string, chapter: number, verse?: number) => void;
  onOpenStudyMentor: (verseKeys: string[], translationId: string) => void;
  onOpenOriginalLang: (verseKey: string) => void;
  onOpenCrossRefs: (verseKey: string) => void;
  onOpenCharacterProfile: (charId: string) => void;
  onOpenPlaceProfile: (placeId: string) => void;
  onOpenAtlasPlace?: (placeId: string) => void;
  onOpenMeasurementProfile?: (unitId: string, returnContext?: ReturnPassageContext) => void;
  onOpenPatterns?: () => void;
}

export function BibleReaderView({
  locale,
  theme,
  onToggleTheme,
  bookSlug,
  chapter,
  highlightVerse,
  onChangeLocation,
  onOpenStudyMentor,
  onOpenOriginalLang,
  onOpenCrossRefs,
  onOpenCharacterProfile,
  onOpenPlaceProfile,
  onOpenAtlasPlace,
  onOpenMeasurementProfile,
  onOpenPatterns,
}: Props) {
  const copy = UI_COPY[locale].reader;
  const { fontId: malayalamFontId, setMalayalamFont } = useMalayalamFont();
  const currentBook: CanonBook = useMemo(
    () => findBookBySlugOrQuery(bookSlug) || CANON_66.find((b) => b.id === "JHN")!,
    [bookSlug]
  );
  const bookTheme = useMemo(
    () => getBookCategoryTheme(currentBook.category),
    [currentBook.category]
  );

  const [primaryId, setPrimaryId] = useState<string>(locale === "ml" ? "ml-irvmal" : "en-web");
  const [compareId, setCompareId] = useState<string | null>(null);
  const [versesByTrans, setVersesByTrans] = useState<Record<string, VerseEntry[]>>({});
  const [metaByTrans, setMetaByTrans] = useState<Record<string, { sourceNote: string; requiresLicenseOrImport?: boolean }>>({});
  const [loading, setLoading] = useState(false);

  // Reader Comfort State
  const [fontSize, setFontSize] = useState(19);
  const [showVerseNumbers, setShowVerseNumbers] = useState(true);
  const [showHeadings, setShowHeadings] = useState(true);
  const [showBookPicker, setShowBookPicker] = useState(false);
  const [pickerStep, setPickerStep] = useState<ReaderPickerStep>("book");
  const [pickerBookSlug, setPickerBookSlug] = useState<string>(currentBook.slug);
  const [pickerChapter, setPickerChapter] = useState<number>(chapter);
  const [pickerTestamentFilter, setPickerTestamentFilter] = useState<"ALL" | "OT" | "NT">("ALL");
  const [pickerVerseNumbers, setPickerVerseNumbers] = useState<number[]>([]);
  const [pickerVersesLoading, setPickerVersesLoading] = useState(false);
  const [pickerVersesEstimated, setPickerVersesEstimated] = useState(false);
  const pickerWrapperRef = useRef<HTMLDivElement | null>(null);
  const pickerScrollRef = useRef<HTMLDivElement | null>(null);
  const pickerVerseCacheRef = useRef<Map<string, number[]>>(new Map());
  const [showSettings, setShowSettings] = useState(false);
  const [showVerseSearch, setShowVerseSearch] = useState(false);
  const [verseSearchQuery, setVerseSearchQuery] = useState("");
  const [distractionFree, setDistractionFree] = useState(true);
  const [showSideNotes, setShowSideNotes] = useState(true);
  const [quickJump, setQuickJump] = useState("");
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [bookCacheProgress, setBookCacheProgress] = useState<{
    active: boolean;
    completed: number;
    total: number;
    bookName?: string;
  } | null>(null);

  // Interactive Verse Selection & Personal Library State
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [dismissedEntityKey, setDismissedEntityKey] = useState<string | null>(null);
  const [activeEntityIdx, setActiveEntityIdx] = useState(0);
  const pendingFocusEntityRef = useRef<string | null>(null);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [highlights, setHighlights] = useState<Record<string, HighlightRecord["color"]>>({});
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [projectedNotice, setProjectedNotice] = useState(false);

  // Audio Read-Aloud State (Web Speech API)
  const [speaking, setSpeaking] = useState(false);
  const [speakingVerse, setSpeakingVerse] = useState<number | null>(null);
  const [speechRate, setSpeechRate] = useState(1);
  const speechCancelledRef = useRef(false);

  const activeIds = useMemo(
    () => (compareId && compareId !== primaryId ? [primaryId, compareId] : [primaryId]),
    [primaryId, compareId]
  );

  // Sync highlighted/selected verse without reloading the chapter
  useEffect(() => {
    setSelectedVerses(highlightVerse ? [highlightVerse] : []);
    setShowNoteEditor(false);
  }, [currentBook.id, chapter, highlightVerse]);

  // Sync reading position & fetch chapter data (with offline Dexie cache fallback)
  useEffect(() => {
    let cancelled = false;

    offlineDb.readingPosition.put({
      id: "last_position",
      bookSlug: currentBook.slug,
      bookId: currentBook.id,
      chapter,
      translationId: primaryId,
      compareTranslationId: compareId,
      updatedAt: Date.now(),
    });

    async function loadChapter() {
      setLoading(true);
      try {
        const resp = await fetch(
          `/api/bible/chapter?book=${encodeURIComponent(currentBook.slug)}&chapter=${chapter}&versions=${activeIds.join(",")}`
        );
        if (resp.ok) {
          const data = (await resp.json()) as {
            translations: Record<
              string,
              { verses: VerseEntry[]; sourceNote: string; requiresLicenseOrImport?: boolean }
            >;
          };
          if (cancelled) return;
          const nextMap: Record<string, VerseEntry[]> = {};
          const nextMeta: Record<string, { sourceNote: string; requiresLicenseOrImport?: boolean }> = {};
          for (const tId of activeIds) {
            const tr = data.translations[tId];
            const list = tr?.verses || [];
            nextMeta[tId] = {
              sourceNote: tr?.sourceNote || "",
              requiresLicenseOrImport: tr?.requiresLicenseOrImport,
            };
            if (list.length > 0) {
              nextMap[tId] = list;
              await offlineDb.cachedChapters.put({
                id: `${tId}:${currentBook.id}:${chapter}`,
                translationId: tId,
                bookId: currentBook.id,
                chapter,
                verses: list,
                cachedAt: Date.now(),
              });
            } else {
              const cached = await offlineDb.cachedChapters.get(`${tId}:${currentBook.id}:${chapter}`);
              const curatedKey = `${tId}:${currentBook.id}:${chapter}`;
              nextMap[tId] = cached?.verses || CURATED_CHAPTERS[curatedKey] || [];
            }
          }
          setVersesByTrans(nextMap);
          setMetaByTrans(nextMeta);
          return;
        }
      } catch {
        // Offline fallback from IndexedDB + curated offline corpus
      }

      if (cancelled) return;
      const offlineMap: Record<string, VerseEntry[]> = {};
      const offlineMeta: Record<string, { sourceNote: string }> = {};
      for (const tId of activeIds) {
        const key = `${tId}:${currentBook.id}:${chapter}`;
        const cached = await offlineDb.cachedChapters.get(key);
        if (cached?.verses && cached.verses.length > 0) {
          offlineMap[tId] = cached.verses;
          offlineMeta[tId] = { sourceNote: "Offline Cache" };
        } else if (CURATED_CHAPTERS[key]) {
          offlineMap[tId] = CURATED_CHAPTERS[key];
          offlineMeta[tId] = { sourceNote: "Bundled Offline Corpus" };
        } else {
          offlineMap[tId] = [];
        }
      }
      setVersesByTrans(offlineMap);
      setMetaByTrans(offlineMeta);
    }

    loadChapter().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
      speechCancelledRef.current = true;
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      setSpeakingVerse(null);
    };
  }, [currentBook.id, currentBook.slug, chapter, primaryId, compareId, activeIds]);

  // Load personal bookmarks and highlights
  useEffect(() => {
    offlineDb.bookmarks.toArray().then((rows) => setBookmarks(new Set(rows.map((r) => r.verseKey))));
    offlineDb.highlights.toArray().then((rows) => {
      const m: Record<string, HighlightRecord["color"]> = {};
      rows.forEach((r) => (m[r.verseKey] = r.color));
      setHighlights(m);
    });
  }, []);

  // Scroll highlighted verse smoothly into center view once chapter verses render
  useEffect(() => {
    if (!highlightVerse || loading) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`v${highlightVerse}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [highlightVerse, loading, currentBook.id, chapter]);

  const verseNumbers = useMemo(() => {
    const set = new Set<number>();
    Object.values(versesByTrans).forEach((arr) => arr.forEach((v) => set.add(v.verse)));
    return Array.from(set).sort((a, b) => a - b);
  }, [versesByTrans]);

  const lookupMap = useMemo(() => {
    const map = new Map<string, VerseEntry>();
    for (const [tId, list] of Object.entries(versesByTrans)) {
      for (const v of list) {
        map.set(`${tId}:${v.verse}`, v);
      }
    }
    return map;
  }, [versesByTrans]);

  const pickerBook = useMemo(
    () => findBookBySlugOrQuery(pickerBookSlug) || currentBook,
    [pickerBookSlug, currentBook]
  );
  const pickerBookTheme = useMemo(
    () => getBookCategoryTheme(pickerBook.category),
    [pickerBook.category]
  );
  const pickerChapterList = useMemo(
    () => getChapterNumbersForBook(pickerBook),
    [pickerBook]
  );

  // Close progressive navigation drawer on Escape or outside click
  useEffect(() => {
    if (!showBookPicker) return;
    function handleOutsideClick(e: MouseEvent) {
      if (pickerWrapperRef.current && !pickerWrapperRef.current.contains(e.target as Node)) {
        setShowBookPicker(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setShowBookPicker(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showBookPicker]);

  // Reset picker scroll container to top whenever step/book/chapter changes so no downward scrolling is needed
  useEffect(() => {
    if (!showBookPicker) return;
    pickerScrollRef.current?.scrollTo({ top: 0 });
  }, [showBookPicker, pickerStep, pickerBook.id, pickerChapter]);

  // Resolve full list of verses for the currently staged book + chapter in Step 3
  useEffect(() => {
    if (!showBookPicker || pickerStep !== "verse") return;
    let cancelled = false;

    const safeCh = Math.max(1, Math.min(pickerBook.chapterCount, pickerChapter));
    const primaryCacheKey = buildPickerCacheKey(primaryId, pickerBook.id, safeCh);
    const englishCacheKey = buildPickerCacheKey("en-web", pickerBook.id, safeCh);

    if (pickerBook.id === currentBook.id && safeCh === chapter && verseNumbers.length > 0) {
      pickerVerseCacheRef.current.set(primaryCacheKey, verseNumbers);
      setPickerVerseNumbers(verseNumbers);
      setPickerVersesLoading(false);
      setPickerVersesEstimated(false);
      return;
    }

    const memHit =
      pickerVerseCacheRef.current.get(primaryCacheKey) ||
      pickerVerseCacheRef.current.get(englishCacheKey);
    if (memHit && memHit.length > 0) {
      setPickerVerseNumbers(memHit);
      setPickerVersesLoading(false);
      setPickerVersesEstimated(false);
      return;
    }

    async function loadPickerVerses() {
      setPickerVersesLoading(true);
      setPickerVersesEstimated(false);

      try {
        const cachedPrimary = await offlineDb.cachedChapters.get(primaryCacheKey);
        if (!cancelled && cachedPrimary?.verses?.length) {
          const nums = resolveVerseNumbersForPicker(cachedPrimary.verses);
          pickerVerseCacheRef.current.set(primaryCacheKey, nums);
          setPickerVerseNumbers(nums);
          setPickerVersesLoading(false);
          return;
        }

        if (primaryId !== "en-web") {
          const cachedEn = await offlineDb.cachedChapters.get(englishCacheKey);
          if (!cancelled && cachedEn?.verses?.length) {
            const nums = resolveVerseNumbersForPicker(cachedEn.verses);
            pickerVerseCacheRef.current.set(englishCacheKey, nums);
            setPickerVerseNumbers(nums);
            setPickerVersesLoading(false);
            return;
          }
        }

        const curated = CURATED_CHAPTERS[primaryCacheKey] || CURATED_CHAPTERS[englishCacheKey];
        if (!cancelled && curated && curated.length > 0) {
          const nums = resolveVerseNumbersForPicker(curated);
          pickerVerseCacheRef.current.set(primaryCacheKey, nums);
          setPickerVerseNumbers(nums);
          setPickerVersesLoading(false);
          return;
        }

        const versions = primaryId === "en-web" ? "en-web" : `${primaryId},en-web`;
        const resp = await fetch(
          `/api/bible/chapter?book=${encodeURIComponent(pickerBook.slug)}&chapter=${safeCh}&versions=${encodeURIComponent(versions)}`
        );
        if (resp.ok) {
          const data = (await resp.json()) as {
            translations?: Record<string, { verses?: VerseEntry[] }>;
          };
          if (cancelled) return;
          const translations = data.translations || {};
          for (const [tId, payload] of Object.entries(translations)) {
            if (payload?.verses && payload.verses.length > 0) {
              await offlineDb.cachedChapters.put({
                id: buildPickerCacheKey(tId, pickerBook.id, safeCh),
                translationId: tId,
                bookId: pickerBook.id,
                chapter: safeCh,
                verses: payload.verses,
                cachedAt: Date.now(),
              });
            }
          }
          const primaryList = translations[primaryId]?.verses;
          const fallbackList = translations["en-web"]?.verses;
          const chosen =
            primaryList && primaryList.length > 0
              ? primaryList
              : fallbackList && fallbackList.length > 0
                ? fallbackList
                : [];
          if (chosen.length > 0) {
            const nums = resolveVerseNumbersForPicker(chosen);
            pickerVerseCacheRef.current.set(primaryCacheKey, nums);
            setPickerVerseNumbers(nums);
            setPickerVersesLoading(false);
            setPickerVersesEstimated(false);
            return;
          }
        }
      } catch {
        // Fall through to deterministic fallback below
      }

      if (!cancelled) {
        const estCount = getEstimatedVerseCountFallback(pickerBook.id, safeCh);
        setPickerVerseNumbers(resolveVerseNumbersForPicker(undefined, estCount));
        setPickerVersesEstimated(true);
        setPickerVersesLoading(false);
      }
    }

    void loadPickerVerses();
    return () => {
      cancelled = true;
    };
  }, [showBookPicker, pickerStep, pickerBook.id, pickerBook.slug, pickerBook.chapterCount, pickerChapter, primaryId, currentBook.id, chapter, verseNumbers]);

  function openPickerAt(step: ReaderPickerStep) {
    if (showBookPicker && pickerStep === step) {
      setShowBookPicker(false);
      return;
    }
    setPickerBookSlug(currentBook.slug);
    setPickerChapter(chapter);
    setPickerStep(step);
    setShowSettings(false);
    setShowBookPicker(true);
  }

  function handleSelectPickerBook(book: CanonBook) {
    setPickerBookSlug(book.slug);
    setPickerChapter(book.id === currentBook.id ? chapter : 1);
    setPickerStep("chapter");
  }

  function handleSelectPickerChapter(ch: number) {
    setPickerChapter(Math.max(1, Math.min(pickerBook.chapterCount, ch)));
    setPickerStep("verse");
  }

  function handleSelectPickerVerse(vNum: number) {
    const targetSignature = `${pickerBook.id}:${pickerChapter}:${vNum}`;
    setDismissedEntityKey(targetSignature);
    setShowBookPicker(false);
    if (pickerBook.slug === currentBook.slug && pickerChapter === chapter) {
      jumpToChapterVerse(vNum);
    }
    onChangeLocation(pickerBook.slug, pickerChapter, vNum);
  }

  function handleQuickJump(e: React.FormEvent) {
    e.preventDefault();
    const target = parseQuickJumpTarget(quickJump, CANON_66);
    if (!target) return;
    if (target.verse !== undefined) {
      setDismissedEntityKey(`${target.book.id}:${target.chapter}:${target.verse}`);
      if (target.book.slug === currentBook.slug && target.chapter === chapter) {
        jumpToChapterVerse(target.verse);
      }
    }
    onChangeLocation(target.book.slug, target.chapter, target.verse);
    setQuickJump("");
    setShowBookPicker(false);
  }

  const companionData = useMemo(
    () =>
      buildChapterCompanion(
        currentBook,
        chapter,
        versesByTrans[primaryId] || [],
        locale
      ),
    [currentBook, chapter, versesByTrans, primaryId, locale]
  );

  function jumpToChapterVerse(vNum: number) {
    setSelectedVerses([vNum]);
    setDismissedEntityKey(`${currentBook.id}:${chapter}:${vNum}`);
    const el = document.getElementById(`v${vNum}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function toggleVerse(vNum: number) {
    setSelectedVerses((prev) =>
      prev.includes(vNum) ? prev.filter((x) => x !== vNum) : [...prev, vNum].sort((a, b) => a - b)
    );
  }

  const selectedKeys = selectedVerses.map((v) => `${currentBook.id}.${chapter}.${v}`);
  const selectedVerseSignature = useMemo(
    () => `${currentBook.id}:${chapter}:${selectedVerses.join(",")}`,
    [currentBook.id, chapter, selectedVerses]
  );
  const bookDisplayName = locale === "ml" ? currentBook.nameMl : currentBook.nameEn;

  const selectedRefLabel = useMemo(() => {
    if (selectedVerses.length === 0) return "";
    if (selectedVerses.length === 1) return `${bookDisplayName} ${chapter}:${selectedVerses[0]}`;
    return `${bookDisplayName} ${chapter}:${selectedVerses[0]}–${selectedVerses[selectedVerses.length - 1]}`;
  }, [selectedVerses, bookDisplayName, chapter]);

  const selectedEntities = useMemo(() => {
    if (selectedVerses.length === 0) return [];
    const texts: string[] = [];
    for (const vNum of selectedVerses) {
      for (const tId of activeIds) {
        const entry = lookupMap.get(`${tId}:${vNum}`);
        if (entry?.text) texts.push(entry.text);
      }
    }
    const { characters, places, measurements } = extractEntitiesFromTexts(texts);
    return [
      ...characters.map((character) => ({
        kind: "character" as const,
        id: character.id,
        character,
      })),
      ...places.map((place) => ({
        kind: "place" as const,
        id: place.id,
        place,
      })),
      ...measurements.map((measurement) => ({
        kind: "measurement" as const,
        id: measurement.id,
        measurement,
      })),
    ];
  }, [selectedVerses, activeIds, lookupMap]);

  useEffect(() => {
    const pendingKey = pendingFocusEntityRef.current;
    if (pendingKey && selectedEntities.length > 0) {
      const targetIdx = selectedEntities.findIndex(
        (item) => `${item.kind}:${item.id}` === pendingKey
      );
      if (targetIdx >= 0) {
        setActiveEntityIdx(targetIdx);
        pendingFocusEntityRef.current = null;
        return;
      }
    }
    setActiveEntityIdx(0);
    setDismissedEntityKey((prev) => (prev === selectedVerseSignature ? prev : null));
  }, [selectedVerseSignature, selectedEntities]);

  function renderInteractiveVerseText(text: string, verseNum?: number) {
    const tokens = tokenizeVerseWithEntities(text);
    return tokens.map((token, idx) => {
      if (token.type === "text") {
        return <span key={idx}>{token.text}</span>;
      }

      if (token.kind === "measurement") {
        const unitInfo = getMeasurementById(token.id);
        const unitLabel = locale === "ml"
          ? unitInfo?.nameMl || token.text
          : unitInfo?.nameEn || token.text;
        const equivHint = locale === "ml"
          ? unitInfo?.shortEquivalentMl || ""
          : unitInfo?.shortEquivalentEn || "";
        return (
          <button
            key={`${idx}-measurement-${token.id}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (verseNum !== undefined) {
                const targetKey = `measurement:${token.id}`;
                setDismissedEntityKey(null);
                if (selectedVerses.length === 1 && selectedVerses[0] === verseNum) {
                  const targetIdx = selectedEntities.findIndex(
                    (item) => `${item.kind}:${item.id}` === targetKey
                  );
                  if (targetIdx >= 0) setActiveEntityIdx(targetIdx);
                } else {
                  pendingFocusEntityRef.current = targetKey;
                  setSelectedVerses([verseNum]);
                }
              } else {
                onOpenMeasurementProfile?.(token.id, {
                  bookSlug: currentBook.slug,
                  chapter,
                  label: `${bookDisplayName} ${chapter}`,
                });
              }
            }}
            title={`${unitLabel}${equivHint ? ` (${equivHint})` : ""}`}
            className="inline cursor-pointer rounded-[3px] px-0.5 -mx-0.5 underline decoration-dotted underline-offset-[4px] transition-colors decoration-[#0d9488]/75 text-[#0f766e] dark:text-[#2dd4bf] hover:bg-[#0d9488]/14 dark:hover:bg-[#2dd4bf]/16 hover:decoration-solid"
          >
            {token.text}
          </button>
        );
      }

      const isChar = token.kind === "character";
      const charInfo = isChar ? getCharacterById(token.id) : undefined;
      const placeInfo = !isChar ? getPlaceById(token.id) : undefined;
      const entityLabel = isChar
        ? locale === "ml"
          ? charInfo?.nameMl || token.text
          : charInfo?.nameEn || token.text
        : locale === "ml"
          ? placeInfo?.ancientNameMl || token.text
          : placeInfo?.ancientNameEn || token.text;
      const actionHint = locale === "ml"
        ? "വിശദ വിവരങ്ങൾ തുറക്കാൻ ക്ലിക്ക് ചെയ്യുക"
        : "Open full profile in Explore";

      return (
        <button
          key={`${idx}-${token.kind}-${token.id}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (verseNum !== undefined) {
              const targetKey = `${token.kind}:${token.id}`;
              setDismissedEntityKey(null);
              if (selectedVerses.length === 1 && selectedVerses[0] === verseNum) {
                const targetIdx = selectedEntities.findIndex(
                  (item) => `${item.kind}:${item.id}` === targetKey
                );
                if (targetIdx >= 0) setActiveEntityIdx(targetIdx);
              } else {
                pendingFocusEntityRef.current = targetKey;
                setSelectedVerses([verseNum]);
              }
            } else if (isChar) {
              onOpenCharacterProfile(token.id);
            } else {
              onOpenPlaceProfile(token.id);
            }
          }}
          title={`${entityLabel} — ${actionHint}`}
          className={`inline cursor-pointer rounded-[3px] px-0.5 -mx-0.5 underline decoration-dotted underline-offset-[4px] transition-colors ${
            isChar
              ? "decoration-[#9a743b]/75 text-[#7a5422] dark:text-[#e0be80] hover:bg-[#9a743b]/14 dark:hover:bg-[#d4b47b]/18 hover:decoration-solid"
              : "decoration-[#4f6f52]/75 text-[#3a5a40] dark:text-[#a3c9a8] hover:bg-[#4f6f52]/14 dark:hover:bg-[#a3c9a8]/18 hover:decoration-solid"
          }`}
        >
          {token.text}
        </button>
      );
    });
  }

  async function handleHighlight(color: HighlightRecord["color"]) {
    for (const vNum of selectedVerses) {
      const key = `${currentBook.id}.${chapter}.${vNum}`;
      const preview = lookupMap.get(`${primaryId}:${vNum}`)?.text || "";
      await offlineDb.highlights.put({
        verseKey: key,
        color,
        label: `${bookDisplayName} ${chapter}:${vNum}`,
        previewText: preview,
        updatedAt: Date.now(),
      });
    }
    setHighlights((prev) => {
      const next = { ...prev };
      selectedKeys.forEach((k) => (next[k] = color));
      return next;
    });
  }

  async function handleToggleBookmark() {
    for (const vNum of selectedVerses) {
      const key = `${currentBook.id}.${chapter}.${vNum}`;
      if (bookmarks.has(key)) {
        await offlineDb.bookmarks.delete(key);
      } else {
        const preview = lookupMap.get(`${primaryId}:${vNum}`)?.text || "";
        await offlineDb.bookmarks.put({
          verseKey: key,
          translationId: primaryId,
          bookSlug: currentBook.slug,
          chapter,
          verse: vNum,
          label: `${bookDisplayName} ${chapter}:${vNum}`,
          previewText: preview,
          createdAt: Date.now(),
        });
      }
    }
    const rows = await offlineDb.bookmarks.toArray();
    setBookmarks(new Set(rows.map((r) => r.verseKey)));
  }

  async function handleSaveNote() {
    if (!noteDraft.trim() || selectedKeys.length === 0) return;
    await offlineDb.notes.add({
      targetType: "verse",
      targetId: selectedKeys[0],
      title: selectedRefLabel,
      content: noteDraft.trim(),
      updatedAt: Date.now(),
    });
    setNoteDraft("");
    setShowNoteEditor(false);
  }

  function handleCopySelected() {
    const tMeta = TRANSLATIONS.find((t) => t.id === primaryId);
    const lines = selectedVerses
      .map((v) => {
        const row = lookupMap.get(`${primaryId}:${v}`);
        return row ? `${v}. ${row.text}` : "";
      })
      .filter(Boolean);
    navigator.clipboard.writeText(`${selectedRefLabel} (${tMeta?.code || primaryId})\n${lines.join("\n")}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleProjectSelected() {
    if (selectedVerses.length === 0) return;
    const primaryMeta = TRANSLATIONS.find((t) => t.id === primaryId);
    const secondaryId = compareId && compareId !== primaryId ? compareId : null;
    const secondaryMeta = secondaryId ? TRANSLATIONS.find((t) => t.id === secondaryId) : null;

    const sorted = [...selectedVerses].sort((a, b) => a - b);
    const primaryVerses = sorted
      .map((v) => {
        const row = lookupMap.get(`${primaryId}:${v}`);
        return row ? { verse: v, text: row.text } : null;
      })
      .filter((x): x is { verse: number; text: string } => Boolean(x));

    if (primaryVerses.length === 0) return;

    const secondaryVerses = secondaryId
      ? sorted
          .map((v) => {
            const row = lookupMap.get(`${secondaryId}:${v}`);
            return row ? { verse: v, text: row.text } : null;
          })
          .filter((x): x is { verse: number; text: string } => Boolean(x))
      : [];

    const { slides, slidesSecondary } = buildBibleVerseSlides({
      primaryVerses,
      secondaryVerses,
      versesPerSlide: 1,
    });

    const versionLabel = secondaryMeta
      ? `${primaryMeta?.code || primaryId} · ${secondaryMeta.code || secondaryId}`
      : primaryMeta?.code || primaryId;

    const current = readStoredProjectorState();
    publishProjectorState({
      ...current,
      ...buildProjectorScripturePatch({
        reference: selectedRefLabel,
        versionLabel,
        slides,
        slidesSecondary,
      }),
      updatedAt: Date.now(),
    });
    setProjectedNotice(true);
    setTimeout(() => setProjectedNotice(false), 2000);
  }

  function handleToggleSpeech() {
    if (!("speechSynthesis" in window)) return;
    if (speaking) {
      speechCancelledRef.current = true;
      window.speechSynthesis.cancel();
      setSpeaking(false);
      setSpeakingVerse(null);
      return;
    }
    const verseList = versesByTrans[primaryId] || [];
    if (verseList.length === 0) return;

    speechCancelledRef.current = false;
    window.speechSynthesis.cancel();
    setSpeaking(true);

    const speakIndex = (idx: number) => {
      if (speechCancelledRef.current || idx >= verseList.length) {
        setSpeaking(false);
        setSpeakingVerse(null);
        return;
      }
      const item = verseList[idx];
      setSpeakingVerse(item.verse);
      const el = document.getElementById(`v${item.verse}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.lang = primaryId.startsWith("ml") ? "ml-IN" : "en-US";
      utterance.rate = speechRate;
      utterance.onend = () => speakIndex(idx + 1);
      utterance.onerror = () => {
        setSpeaking(false);
        setSpeakingVerse(null);
      };
      window.speechSynthesis.speak(utterance);
    };

    speakIndex(0);
  }

  async function handleImportJsonOrUsfm(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    try {
      const json = JSON.parse(raw) as {
        translationId?: string;
        verses?: Array<{ bookId: string; chapter: number; verse: number; text: string }>;
      };
      if (json.translationId && Array.isArray(json.verses)) {
        const grouped = new Map<string, VerseEntry[]>();
        for (const v of json.verses) {
          const id = `${json.translationId}:${v.bookId}:${v.chapter}`;
          const arr = grouped.get(id) || [];
          arr.push({ verse: v.verse, verseKey: `${v.bookId}.${v.chapter}.${v.verse}`, text: v.text });
          grouped.set(id, arr);
        }
        for (const [id, list] of grouped.entries()) {
          const [tId, bId, chStr] = id.split(":");
          await offlineDb.cachedChapters.put({
            id,
            translationId: tId,
            bookId: bId,
            chapter: parseInt(chStr, 10),
            verses: list,
            cachedAt: Date.now(),
          });
        }
        setImportStatus(`Imported ${json.verses.length} verses offline.`);
        return;
      }
    } catch {
      setImportStatus("Upload valid Bible JSON ({ translationId, verses: [...] }).");
    }
  }

  async function handleSaveBookOffline() {
    if (bookCacheProgress?.active) return;
    const bookName = locale === "ml" ? currentBook.nameMl : currentBook.nameEn;
    setBookCacheProgress({
      active: true,
      completed: 0,
      total: currentBook.chapterCount,
      bookName,
    });
    const res = await cacheBookOffline(currentBook, activeIds, (completed, total) => {
      setBookCacheProgress({ active: true, completed, total, bookName });
    });
    setBookCacheProgress({
      active: false,
      completed: res.completed,
      total: res.total,
      bookName,
    });
    setImportStatus(
      locale === "ml"
        ? `${bookName} (${res.completed}/${res.total} അധ്യായങ്ങൾ) ഓഫ്‌ലൈൻ വായനയ്ക്കായി സേവ് ചെയ്തു.`
        : `Saved ${bookName} (${res.completed}/${res.total} chapters) for offline reading.`
    );
  }

  const firstSelectedKey = selectedKeys[0];
  const hasWordStudy = firstSelectedKey
    ? ORIGINAL_WORDS_DATA.some((w) => w.verseKey === firstSelectedKey)
    : false;
  const hasCrossRefs = firstSelectedKey
    ? CROSS_REFERENCES_DATA.some((x) => x.fromVerseKey === firstSelectedKey)
    : false;

  return (
    <div className="transition-colors duration-300">
      {/* Reader Workspace Toolbar — 3 Distinct Functional Zones */}
      <div
        ref={pickerWrapperRef}
        className="no-print sticky top-14 z-30 border-b border-[#1b1815]/10 dark:border-white/10 bg-[#f6f2ea]/95 dark:bg-[#141210]/95 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_6px_18px_-12px_rgba(27,24,21,0.14)]"
      >
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 sm:px-5 lg:px-6 py-2">
          {/* Zone 1: Warm Parchment & Bronze Passage Navigator (Book -> Chapter -> Verse) */}
          <div
            role="group"
            aria-label={locale === "ml" ? "വാക്യവും അധ്യായവും തിരഞ്ഞെടുക്കുക" : "Passage and verse navigation"}
            className="flex items-center justify-between sm:justify-start gap-1 rounded-xl border border-[#9a743b]/32 dark:border-[#d4b47b]/28 bg-[#f5ecdc] dark:bg-[#231c15] p-1 w-full sm:w-auto min-w-0 shadow-xs"
          >
            <div className="flex items-center min-w-0 flex-1 sm:flex-initial">
              <button
                type="button"
                onClick={() => openPickerAt("book")}
                aria-expanded={showBookPicker && pickerStep === "book"}
                aria-label={locale === "ml" ? "പുസ്തകം തിരഞ്ഞെടുക്കുക" : "Select Bible book"}
                className={`flex items-center gap-1.5 rounded-lg pl-1 pr-2 py-1 text-xs sm:text-[13px] font-semibold max-w-[140px] sm:max-w-none shrink-0 cursor-pointer transition-colors ${
                  showBookPicker && pickerStep === "book"
                    ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#161310] shadow-xs"
                    : "text-[#1b1815] dark:text-[#f4efe6] hover:bg-[#9a743b]/12 dark:hover:bg-white/10"
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-md shrink-0 ${
                    showBookPicker && pickerStep === "book"
                      ? "bg-white/20 text-current"
                      : "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#161310]"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="truncate">{bookDisplayName}</span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 opacity-70 transition-transform ${
                    showBookPicker && pickerStep === "book" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <div className="mx-1 h-4 w-px bg-[#9a743b]/25 dark:bg-[#d4b47b]/25 shrink-0" />

              <button
                type="button"
                onClick={() => openPickerAt("chapter")}
                aria-expanded={showBookPicker && pickerStep === "chapter"}
                aria-label={locale === "ml" ? "അധ്യായം തിരഞ്ഞെടുക്കുക" : "Select chapter"}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs sm:text-[13px] font-semibold font-mono-tabular tabular-nums shrink-0 cursor-pointer transition-colors ${
                  showBookPicker && pickerStep === "chapter"
                    ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#161310] shadow-xs"
                    : "text-[#4c3718] dark:text-[#ebd8b5] hover:bg-[#9a743b]/12 dark:hover:bg-white/10"
                }`}
              >
                <span>{locale === "ml" ? `അ. ${chapter}` : `Ch. ${chapter}`}</span>
                <ChevronDown
                  className={`h-3 w-3 opacity-65 transition-transform ${
                    showBookPicker && pickerStep === "chapter" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <div className="mx-1 h-4 w-px bg-[#9a743b]/25 dark:bg-[#d4b47b]/25 shrink-0" />

              <button
                type="button"
                onClick={() => openPickerAt("verse")}
                aria-expanded={showBookPicker && pickerStep === "verse"}
                aria-label={locale === "ml" ? "വാക്യം തിരഞ്ഞെടുക്കുക" : "Jump to verse"}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold font-mono-tabular tabular-nums shrink-0 cursor-pointer transition-colors ${
                  showBookPicker && pickerStep === "verse"
                    ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#161310] shadow-xs"
                    : selectedVerses.length === 1
                      ? "bg-[#9a743b]/16 text-[#7d5721] dark:bg-[#d4b47b]/20 dark:text-[#f2d9a8] hover:bg-[#9a743b]/24"
                      : "text-[#6b5332] dark:text-[#d4c2a3] hover:bg-[#9a743b]/12 dark:hover:bg-white/10"
                }`}
              >
                <span>
                  {selectedVerses.length === 1
                    ? locale === "ml"
                      ? `വാ. ${selectedVerses[0]}`
                      : `v.${selectedVerses[0]}`
                    : locale === "ml"
                      ? "വാക്യം"
                      : "Verse"}
                </span>
                <ChevronDown
                  className={`h-3 w-3 opacity-65 transition-transform ${
                    showBookPicker && pickerStep === "verse" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="flex items-center gap-0.5 rounded-lg bg-[#e9dcc4]/80 dark:bg-black/25 p-0.5 shrink-0">
              <button
                type="button"
                disabled={chapter <= 1}
                onClick={() => onChangeLocation(currentBook.slug, chapter - 1)}
                aria-label="Previous chapter"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#4c3718] dark:text-[#ebd8b5] disabled:opacity-35 hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={chapter >= currentBook.chapterCount}
                onClick={() => onChangeLocation(currentBook.slug, chapter + 1)}
                aria-label="Next chapter"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#4c3718] dark:text-[#ebd8b5] disabled:opacity-35 hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Zone 2 & 3: Cool Lapis-Slate Bible Version Selector + Quiet Utility Strip */}
          <div className="flex w-full sm:w-auto flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2">
            {/* Zone 2: Cool Slate-Blue Bible Version & Parallel Edition Control */}
            <div
              role="group"
              aria-label={locale === "ml" ? "ബൈബിൾ പതിപ്പ് തിരഞ്ഞെടുക്കുക" : "Bible version selector"}
              className="inline-flex items-center gap-1 rounded-xl border border-[#295173]/28 dark:border-[#85b2d9]/28 bg-[#eaf0f6] dark:bg-[#131d27] p-1 shrink-0 max-w-full shadow-xs"
            >
              <div className="relative inline-flex items-center rounded-lg border border-[#295173]/18 dark:border-[#85b2d9]/20 bg-white/90 dark:bg-[#0c131b] pl-2 pr-1.5 h-7 min-w-0">
                <Languages
                  className="h-3.5 w-3.5 text-[#224869] dark:text-[#8ebae0] mr-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="hidden lg:inline text-[11px] font-medium text-[#224869]/75 dark:text-[#8ebae0]/80 mr-1 whitespace-nowrap">
                  {locale === "ml" ? "പതിപ്പ്:" : "Version:"}
                </span>
                <select
                  aria-label="Primary translation"
                  value={primaryId}
                  onChange={(e) => setPrimaryId(e.target.value)}
                  className={`appearance-none bg-transparent pr-4 text-xs font-semibold text-[#18354f] dark:text-[#d9ebfb] focus:outline-none cursor-pointer [&>option]:bg-[#faf7f2] dark:[&>option]:bg-[#1c1916] ${
                    compareId ? "max-w-[78px] sm:max-w-[140px]" : "max-w-[126px] sm:max-w-[205px]"
                  } truncate`}
                >
                  <optgroup label={locale === "ml" ? "English Editions" : "English Editions"}>
                    {TRANSLATIONS.filter((t) => t.languageCode === "en").map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} — {t.nativeName}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={locale === "ml" ? "മലയാളം പതിപ്പുകൾ" : "Malayalam Editions"}>
                    {TRANSLATIONS.filter((t) => t.languageCode === "ml").map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} — {t.nativeName}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-1.5 h-3 w-3 text-[#224869]/75 dark:text-[#8ebae0]/75"
                  aria-hidden="true"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setCompareId((c) => (c ? null : primaryId.startsWith("ml-") ? "en-web" : "ml-irvmal"))
                }
                className={`inline-flex h-7 items-center gap-1 rounded-lg px-2 sm:px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  compareId
                    ? "bg-[#1e3d59] text-[#faf7f2] shadow-xs dark:bg-[#85b2d9] dark:text-[#101820]"
                    : "text-[#1e3d59] dark:text-[#b4d4f0] hover:bg-[#295173]/12 dark:hover:bg-white/10"
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{compareId ? copy.stopCompare : copy.compare}</span>
              </button>

              {compareId && (
                <div className="relative inline-flex items-center rounded-lg border border-[#295173]/30 dark:border-[#85b2d9]/30 bg-white dark:bg-[#0c131b] px-2 h-7">
                  <select
                    aria-label="Comparison translation"
                    value={compareId}
                    onChange={(e) => setCompareId(e.target.value)}
                    className="appearance-none bg-transparent pr-3.5 max-w-[68px] truncate text-xs font-semibold text-[#1b3c59] dark:text-[#a2c8eb] focus:outline-none cursor-pointer [&>option]:bg-[#faf7f2] dark:[&>option]:bg-[#1c1916]"
                  >
                    <optgroup label="English">
                      {TRANSLATIONS.filter((t) => t.languageCode === "en" && t.id !== primaryId).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="മലയാളം">
                      {TRANSLATIONS.filter((t) => t.languageCode === "ml" && t.id !== primaryId).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-1 h-3 w-3 text-[#224869]/75 dark:text-[#8ebae0]/75"
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>

            {/* Zone 3: Quiet Workspace Utility Controls */}
            <div className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                data-testid="bible-reader-search-btn"
                onClick={() => {
                  setShowVerseSearch((s) => !s);
                  setShowSettings(false);
                  setShowBookPicker(false);
                }}
                aria-expanded={showVerseSearch}
                aria-label={locale === "ml" ? "വാക്യം തിരയുക" : "Search Bible verses"}
                className={`inline-flex h-8 w-8 lg:w-auto items-center justify-center gap-1 rounded-lg px-0 lg:px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  showVerseSearch
                    ? "bg-[#9a743b] text-[#faf7f2] shadow-xs dark:bg-[#d4b47b] dark:text-[#12100e]"
                    : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 hover:text-[#1b1815] dark:hover:text-white"
                }`}
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">
                  {locale === "ml" ? "തിരയുക" : "Search"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleSpeech}
                aria-label={speaking ? "Stop reading aloud" : copy.audioListen}
                className={`inline-flex h-8 w-8 sm:w-auto items-center justify-center gap-1 rounded-lg px-0 sm:px-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  speaking
                    ? "bg-[#9a743b] text-[#faf7f2] shadow-xs dark:bg-[#d4b47b] dark:text-[#12100e]"
                    : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 hover:text-[#1b1815] dark:hover:text-white"
                }`}
              >
                {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span className="hidden lg:inline">{copy.audioListen}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowSettings((s) => !s);
                  setShowVerseSearch(false);
                  setShowBookPicker(false);
                }}
                aria-label={copy.settings}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer transition-colors shrink-0 ${
                  showSettings
                    ? "bg-[#9a743b]/16 text-[#9a743b] dark:text-[#d4b47b]"
                    : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 hover:text-[#1b1815] dark:hover:text-white"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle light or dark mode"
                className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 hover:text-[#1b1815] dark:hover:text-white cursor-pointer transition-colors shrink-0"
              >
                {theme === "dark" ? <Sun className="h-3.5 w-3.5 text-[#d4b47b]" /> : <Moon className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Print chapter"
                className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 hover:text-[#1b1815] dark:hover:text-white cursor-pointer transition-colors shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setDistractionFree((d) => !d)}
                aria-pressed={distractionFree}
                aria-label={distractionFree ? copy.exitFullscreen : copy.distractionFree}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer transition-colors shrink-0 ${
                  distractionFree
                    ? "bg-[#1b1815]/10 text-[#1b1815] dark:bg-white/14 dark:text-[#f4efe6]"
                    : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10"
                }`}
              >
                {distractionFree ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setShowSideNotes((s) => !s)}
                aria-pressed={showSideNotes}
                title={
                  locale === "ml"
                    ? "അധ്യായത്തിന്റെ വശങ്ങളിലുള്ള പഠന കുറിപ്പുകളും ഭൂപടവും"
                    : "Toggle chapter side study notes, names, map & cross-references"
                }
                className={`inline-flex h-8 w-8 md:w-auto items-center justify-center gap-1.5 rounded-lg px-0 md:px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  showSideNotes
                    ? "bg-[#2e5a44] text-[#faf7f2] shadow-xs dark:bg-[#7ec49f] dark:text-[#111915]"
                    : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10"
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">
                  {locale === "ml" ? "പഠന വശങ്ങൾ" : "Study Sides"}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline Full-Bible + Manglish Verse Search Drawer */}
        <AnimatePresence>
          {showVerseSearch && (
            <motion.div
              data-testid="bible-reader-search-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/98 dark:bg-[#181512]/98 px-3 sm:px-5 lg:px-6"
            >
              <div className="mx-auto max-w-[1280px] py-3.5">
                <BibleVerseSearchPanel
                  locale={locale}
                  query={verseSearchQuery}
                  onQueryChange={setVerseSearchQuery}
                  onOpenBibleRef={(slug, ch, v) => {
                    onChangeLocation(slug, ch, v);
                    setShowVerseSearch(false);
                  }}
                  onOpenStudyMentor={(vKey) => {
                    onOpenStudyMentor([vKey], primaryId);
                    setShowVerseSearch(false);
                  }}
                  compact
                  autoFocus
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Reading Settings Drawer */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/96 dark:bg-[#1c1916]/96 px-3 sm:px-5 lg:px-6"
            >
              <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 sm:gap-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#574f46] dark:text-[#c7bfb4]">Size:</span>
                    <button
                      type="button"
                      onClick={() => setFontSize((f) => Math.max(15, f - 2))}
                      className="rounded-full border border-[#1b1815]/15 dark:border-white/15 px-3 py-1 hover:border-[#9a743b] cursor-pointer"
                    >
                      A-
                    </button>
                    <span className="font-mono-tabular tabular-nums w-10 text-center">{fontSize}px</span>
                    <button
                      type="button"
                      onClick={() => setFontSize((f) => Math.min(28, f + 2))}
                      className="rounded-full border border-[#1b1815]/15 dark:border-white/15 px-3 py-1 hover:border-[#9a743b] cursor-pointer"
                    >
                      A+
                    </button>
                  </div>

                  <label className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      {locale === "ml" ? "മലയാളം ഫോണ്ട്:" : "ML Font:"}
                    </span>
                    <select
                      data-testid="bible-ml-font-select"
                      aria-label={locale === "ml" ? "മലയാളം ഫോണ്ട്" : "Malayalam font"}
                      value={malayalamFontId}
                      onChange={(e) => setMalayalamFont(e.target.value as MalayalamFontId)}
                      className="rounded-full border border-[#1b1815]/15 dark:border-white/15 bg-transparent px-2.5 py-1 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
                    >
                      {MALAYALAM_FONT_PRESETS.map((preset) => (
                        <option
                          key={preset.id}
                          value={preset.id}
                          className="bg-[#faf7f2] text-[#1b1815] dark:bg-[#1c1916] dark:text-[#f4efe6]"
                        >
                          {locale === "ml" ? preset.labelMl : preset.labelEn}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showVerseNumbers}
                      onChange={(e) => setShowVerseNumbers(e.target.checked)}
                      className="accent-[#9a743b]"
                    />
                    <span>{copy.verseNumbers}</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showHeadings}
                      onChange={(e) => setShowHeadings(e.target.checked)}
                      className="accent-[#9a743b]"
                    />
                    <span>{copy.headings}</span>
                  </label>

                  <label className="flex items-center gap-1.5">
                    <span>Audio Speed:</span>
                    <select
                      value={speechRate}
                      onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                      className="rounded-full border border-[#1b1815]/15 dark:border-white/15 bg-transparent px-2.5 py-1"
                    >
                      {[0.75, 1, 1.25, 1.5].map((r) => (
                        <option key={r} value={r}>
                          {r}x
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => void handleSaveBookOffline()}
                    disabled={bookCacheProgress?.active}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#eae3d7]/75 dark:bg-white/8 px-3.5 py-1.5 font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] disabled:opacity-60 cursor-pointer transition-colors"
                  >
                    {bookCacheProgress?.active ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9a743b]" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" />
                    )}
                    <span>
                      {bookCacheProgress?.active
                        ? `${bookCacheProgress.completed}/${bookCacheProgress.total}...`
                        : locale === "ml"
                        ? `${currentBook.nameMl} ഓഫ്‌ലൈനിൽ സേവ് ചെയ്യുക`
                        : `Save ${currentBook.nameEn} Offline (${currentBook.chapterCount} ch)`}
                    </span>
                  </button>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#9a743b] dark:text-[#d4b47b] font-semibold hover:underline">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{copy.importUsfm}</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportJsonOrUsfm}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              {importStatus && (
                <p className="mx-auto max-w-[1280px] pb-3 text-xs text-[#9a743b] dark:text-[#d4b47b]">
                  {importStatus}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progressive 3-Step Book -> Chapter -> Verse Navigation Drawer */}
        <AnimatePresence>
          {showBookPicker && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="border-t border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/98 dark:bg-[#1c1916]/98 backdrop-blur-xl px-3 sm:px-5 lg:px-6 py-3.5 shadow-2xl"
            >
              <div className="mx-auto max-w-[1440px] space-y-3">
                {/* Pinned Header: Step Breadcrumbs + Quick Jump + Close */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1b1815]/10 dark:border-white/10 pb-2.5">
                  <div className="flex flex-wrap items-center gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setPickerStep("book")}
                      className={`rounded-xl px-2.5 py-1.5 font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        pickerStep === "book"
                          ? "bg-[#9a743b]/16 text-[#7d5721] dark:bg-[#d4b47b]/20 dark:text-[#f4efe6]"
                          : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#eae3d7]/70 dark:hover:bg-white/8"
                      }`}
                    >
                      1. {locale === "ml" ? pickerBook.nameMl : pickerBook.nameEn}
                    </button>
                    <ChevronRight className="h-3.5 w-3.5 text-[#8e8477] shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => setPickerStep("chapter")}
                      className={`rounded-xl px-2.5 py-1.5 font-semibold font-mono-tabular cursor-pointer transition-colors whitespace-nowrap ${
                        pickerStep === "chapter"
                          ? "bg-[#9a743b]/16 text-[#7d5721] dark:bg-[#d4b47b]/20 dark:text-[#f4efe6]"
                          : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#eae3d7]/70 dark:hover:bg-white/8"
                      }`}
                    >
                      2.{" "}
                      {locale === "ml"
                        ? `അധ്യായം ${pickerChapter}`
                        : `Chapter ${pickerChapter}`}
                    </button>
                    <ChevronRight className="h-3.5 w-3.5 text-[#8e8477] shrink-0" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => setPickerStep("verse")}
                      className={`rounded-xl px-2.5 py-1.5 font-semibold font-mono-tabular cursor-pointer transition-colors whitespace-nowrap ${
                        pickerStep === "verse"
                          ? "bg-[#9a743b]/16 text-[#7d5721] dark:bg-[#d4b47b]/20 dark:text-[#f4efe6]"
                          : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#eae3d7]/70 dark:hover:bg-white/8"
                      }`}
                    >
                      3. {locale === "ml" ? "വാക്യം" : "Verse"}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 ml-auto w-full sm:w-auto">
                    <form onSubmit={handleQuickJump} className="flex flex-1 sm:flex-initial gap-1.5 sm:w-64">
                      <input
                        type="text"
                        value={quickJump}
                        onChange={(e) => setQuickJump(e.target.value)}
                        placeholder={copy.quickJumpPlaceholder}
                        aria-label={locale === "ml" ? "വാക്യത്തിലേക്ക് പോകുക" : "Quick jump to passage"}
                        className="min-w-0 flex-1 rounded-full border border-[#1b1815]/15 dark:border-white/15 bg-[#f3efe8] dark:bg-[#12100e] px-3.5 py-1.5 text-xs text-[#1b1815] dark:text-[#f4efe6] placeholder:text-[#6b6257] focus:border-[#9a743b] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-[#1b1815] dark:bg-[#f3efe8] px-3.5 py-1.5 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] cursor-pointer hover:opacity-90 shrink-0"
                      >
                        Go
                      </button>
                    </form>
                    <button
                      type="button"
                      onClick={() => setShowBookPicker(false)}
                      aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Close verse navigation"}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#6b6257] dark:text-[#a99f92] hover:bg-[#eae3d7] dark:hover:bg-white/10 hover:text-[#1b1815] dark:hover:text-white cursor-pointer transition-colors"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Scroll-Free Active Step Panel */}
                <div ref={pickerScrollRef} className="max-h-[56vh] overflow-y-auto pr-0.5">
                  {pickerStep === "book" && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#574f46] dark:text-[#c7bfb4]">
                          {locale === "ml"
                            ? "അധ്യായങ്ങളും വാക്യങ്ങളും കാണാൻ ഒരു പുസ്തകം തിരഞ്ഞെടുക്കുക:"
                            : "Select a book to immediately view its chapters:"}
                        </p>
                        <div className="inline-flex items-center rounded-xl bg-[#eae3d7]/75 dark:bg-white/[0.06] p-0.5 text-[11px] font-semibold">
                          {(
                            [
                              { id: "ALL", en: "All 66", ml: "66" },
                              { id: "OT", en: "OT 39", ml: "പഴയ (39)" },
                              { id: "NT", en: "NT 27", ml: "പുതിയ (27)" },
                            ] as const
                          ).map((tf) => (
                            <button
                              key={tf.id}
                              type="button"
                              onClick={() => setPickerTestamentFilter(tf.id)}
                              className={`rounded-lg px-2.5 py-1 cursor-pointer transition-colors whitespace-nowrap ${
                                pickerTestamentFilter === tf.id
                                  ? "bg-[#1b1815] text-[#f3efe8] dark:bg-[#f3efe8] dark:text-[#1b1815]"
                                  : "text-[#574f46] dark:text-[#c7bfb4] hover:text-[#1b1815] dark:hover:text-white"
                              }`}
                            >
                              {locale === "ml" ? tf.ml : tf.en}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div
                        className={`grid gap-4 ${
                          pickerTestamentFilter === "ALL" ? "md:grid-cols-2" : "grid-cols-1"
                        }`}
                      >
                        {(["OT", "NT"] as const)
                          .filter(
                            (t) => pickerTestamentFilter === "ALL" || pickerTestamentFilter === t
                          )
                          .map((testament) => {
                            const isOt = testament === "OT";
                            return (
                              <div
                                key={testament}
                                className={`rounded-2xl border p-3.5 ${
                                  isOt
                                    ? "border-[#9a4a31]/16 dark:border-[#e08d72]/18 bg-[#faf4ee]/70 dark:bg-[#221a16]/65"
                                    : "border-[#295173]/16 dark:border-[#85b2d9]/18 bg-[#f1f6fa]/70 dark:bg-[#161f28]/65"
                                }`}
                              >
                                <h3
                                  className={`mb-2 text-xs font-semibold uppercase tracking-[0.16em] ${
                                    isOt
                                      ? "text-[#94422a] dark:text-[#e79d84]"
                                      : "text-[#224869] dark:text-[#8ebae0]"
                                  }`}
                                >
                                  {isOt ? copy.oldTestament : copy.newTestament}
                                </h3>
                                <div
                                  className={`grid gap-1 ${
                                    pickerTestamentFilter === "ALL"
                                      ? "grid-cols-2 sm:grid-cols-3"
                                      : "grid-cols-2 sm:grid-cols-4 md:grid-cols-6"
                                  }`}
                                >
                                  {CANON_66.filter((b) => b.testament === testament).map((b) => {
                                    const isActiveBook = b.id === pickerBook.id;
                                    return (
                                      <button
                                        key={b.id}
                                        type="button"
                                        onClick={() => handleSelectPickerBook(b)}
                                        className={`flex items-center justify-between gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-xs cursor-pointer transition-colors ${
                                          isActiveBook
                                            ? isOt
                                              ? "bg-gradient-to-r from-[#9a4a31] to-[#7a352e] dark:from-[#e08d72] dark:to-[#c96a4e] text-[#faf7f2] dark:text-[#1b1815] font-semibold shadow-xs"
                                              : "bg-gradient-to-r from-[#295173] to-[#1e3d59] dark:from-[#85b2d9] dark:to-[#6596c2] text-[#faf7f2] dark:text-[#12161c] font-semibold shadow-xs"
                                            : isOt
                                              ? "hover:bg-[#9a4a31]/12 dark:hover:bg-[#e08d72]/14 text-[#1b1815] dark:text-[#e6dfd4]"
                                              : "hover:bg-[#295173]/12 dark:hover:bg-[#85b2d9]/14 text-[#1b1815] dark:text-[#e6dfd4]"
                                        }`}
                                      >
                                        <span className="truncate">
                                          {locale === "ml" ? b.nameMl : b.nameEn}
                                        </span>
                                        <span
                                          className={`font-mono-tabular text-[10px] shrink-0 ${
                                            isActiveBook
                                              ? "opacity-85"
                                              : "text-[#8e8477] dark:text-[#9c9286]"
                                          }`}
                                        >
                                          {b.chapterCount}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {pickerStep === "chapter" && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPickerStep("book")}
                            className="inline-flex items-center gap-1 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#f3efe8] dark:bg-white/[0.06] px-3 py-1 text-xs font-semibold text-[#574f46] dark:text-[#d6cec2] hover:border-[#9a743b] cursor-pointer transition-colors"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{locale === "ml" ? "പുസ്തകങ്ങൾ" : "All Books"}</span>
                          </button>
                          <p
                            className={`text-xs font-semibold uppercase tracking-[0.14em] ${pickerBookTheme.eyebrowTextClass}`}
                          >
                            {locale === "ml" ? pickerBook.nameMl : pickerBook.nameEn} —{" "}
                            {locale === "ml"
                              ? `${pickerBook.chapterCount} അധ്യായങ്ങൾ`
                              : `${pickerBook.chapterCount} ${
                                  pickerBook.chapterCount === 1 ? "Chapter" : "Chapters"
                                }`}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onChangeLocation(pickerBook.slug, pickerChapter);
                            setShowBookPicker(false);
                          }}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 ${pickerBookTheme.badgeClass}`}
                        >
                          <span>
                            {locale === "ml"
                              ? `അധ്യായം ${pickerChapter} വായിക്കുക`
                              : `Open Ch. ${pickerChapter}`}
                          </span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5">
                        {pickerChapterList.map((c) => {
                          const isSelected = c === pickerChapter;
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => handleSelectPickerChapter(c)}
                              className={`min-h-[40px] rounded-xl text-xs font-semibold font-mono-tabular tabular-nums cursor-pointer transition-colors ${
                                isSelected
                                  ? `${pickerBookTheme.badgeClass} shadow-xs`
                                  : "border border-[#1b1815]/12 dark:border-white/12 bg-[#f5f1e8]/75 dark:bg-white/[0.04] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b]"
                              }`}
                            >
                              {c}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {pickerStep === "verse" && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPickerStep("chapter")}
                            className="inline-flex items-center gap-1 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#f3efe8] dark:bg-white/[0.06] px-3 py-1 text-xs font-semibold text-[#574f46] dark:text-[#d6cec2] hover:border-[#9a743b] cursor-pointer transition-colors"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{locale === "ml" ? "അധ്യായങ്ങൾ" : "Chapters"}</span>
                          </button>
                          <p
                            className={`text-xs font-semibold uppercase tracking-[0.14em] ${pickerBookTheme.eyebrowTextClass}`}
                          >
                            {locale === "ml" ? pickerBook.nameMl : pickerBook.nameEn}{" "}
                            {pickerChapter} —{" "}
                            {pickerVersesLoading
                              ? locale === "ml"
                                ? "വാക്യങ്ങൾ ലഭ്യമാക്കുന്നു..."
                                : "Loading verses..."
                              : locale === "ml"
                                ? `${pickerVerseNumbers.length} വാക്യങ്ങൾ`
                                : `${pickerVerseNumbers.length} Verses${
                                    pickerVersesEstimated ? " (est.)" : ""
                                  }`}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onChangeLocation(pickerBook.slug, pickerChapter);
                            setShowBookPicker(false);
                          }}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90 ${pickerBookTheme.badgeClass}`}
                        >
                          <span>
                            {locale === "ml"
                              ? `അധ്യായം ${pickerChapter} തുറക്കുക`
                              : `Open Ch. ${pickerChapter} (v.1)`}
                          </span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>

                      {pickerVersesLoading ? (
                        <div className="flex items-center gap-2 py-6 text-xs text-[#6b6257] dark:text-[#a99f92]">
                          <Loader2 className="h-4 w-4 animate-spin text-[#9a743b]" />
                          <span>
                            {locale === "ml"
                              ? `${pickerBook.nameMl} ${pickerChapter}-ലെ വാക്യങ്ങൾ തയ്യാറാക്കുന്നു...`
                              : `Loading verse list for ${pickerBook.nameEn} ${pickerChapter}...`}
                          </span>
                        </div>
                      ) : (
                        <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5">
                          {pickerVerseNumbers.map((vNum) => {
                            const isActiveVerse =
                              pickerBook.id === currentBook.id &&
                              pickerChapter === chapter &&
                              selectedVerses.includes(vNum);
                            return (
                              <button
                                key={vNum}
                                type="button"
                                onClick={() => handleSelectPickerVerse(vNum)}
                                className={`min-h-[40px] rounded-xl text-xs font-semibold font-mono-tabular tabular-nums cursor-pointer transition-colors ${
                                  isActiveVerse
                                    ? `${pickerBookTheme.badgeClass} shadow-xs`
                                    : "border border-[#1b1815]/12 dark:border-white/12 bg-[#f5f1e8]/75 dark:bg-white/[0.04] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b]"
                                }`}
                              >
                                {vNum}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main Scripture Reading Canvas + Flanking Study Margins */}
      <article
        className={`mx-auto px-3 sm:px-5 lg:px-6 pt-3.5 sm:pt-4 pb-20 md:pb-8 transition-all ${
          showSideNotes && distractionFree && activeIds.length === 1
            ? "max-w-[1440px]"
            : distractionFree && activeIds.length === 1
              ? "max-w-3xl"
              : "max-w-[1360px]"
        }`}
      >
        <div
          className={
            showSideNotes && distractionFree && activeIds.length === 1 && !loading && verseNumbers.length > 0
              ? "grid grid-cols-1 xl:grid-cols-[264px_minmax(0,1fr)_288px] xl:items-start xl:gap-4"
              : ""
          }
        >
          {/* Left Margin Rail (Main Points, Book Context, Original Words, Measures & Patterns) */}
          {showSideNotes && !loading && verseNumbers.length > 0 && distractionFree && activeIds.length === 1 && (
            <div className="hidden xl:block xl:sticky xl:top-[108px] xl:max-h-[calc(100vh-120px)] xl:overflow-y-auto no-scrollbar pr-0.5">
              <ChapterLeftMarginPanel
                locale={locale}
                book={currentBook}
                chapter={chapter}
                bookTheme={bookTheme}
                companion={companionData}
                onJumpToVerse={jumpToChapterVerse}
                onOpenOriginalLang={onOpenOriginalLang}
                onOpenMeasurementProfile={(unitId) =>
                  onOpenMeasurementProfile?.(unitId, {
                    bookSlug: currentBook.slug,
                    chapter,
                    label: `${bookDisplayName} ${chapter}`,
                  })
                }
                onOpenPatterns={onOpenPatterns}
              />
            </div>
          )}

          {/* Center Reading Column */}
          <div className="min-w-0">
        {/* Genre-Reactive Chapter Folio Masthead */}
        <header
          className={`relative overflow-hidden mb-3.5 sm:mb-4 rounded-[20px] sm:rounded-[24px] border p-4 sm:p-5 shadow-[0_14px_32px_-22px_rgba(27,24,21,0.2)] ${bookTheme.headerBgClass} ${bookTheme.headerBorderClass}`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: bookTheme.ambientGlow }}
          />
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${bookTheme.eyebrowTextClass}`}>
                {currentBook.testament === "OT" ? copy.oldTestament : copy.newTestament} ·{" "}
                {locale === "ml" ? bookTheme.labelMl : bookTheme.labelEn}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#1b1815] dark:text-[#f4efe6] tabular-nums tracking-tight text-balance">
                {bookDisplayName} {chapter}
              </h1>
              <p className="text-xs font-medium text-[#574f46] dark:text-[#c7bfb4] font-mono-tabular">
                {locale === "ml"
                  ? `അധ്യായം ${chapter} / ${currentBook.chapterCount}`
                  : `Chapter ${chapter} of ${currentBook.chapterCount}`}
                {verseNumbers.length > 0 &&
                  ` · ${verseNumbers.length} ${locale === "ml" ? "വാക്യങ്ങൾ" : "Verses"}`}
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-1.5 shrink-0">
              {showSideNotes && verseNumbers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById("chapter-study-margins")?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  className={`${
                    distractionFree && activeIds.length === 1 ? "xl:hidden" : ""
                  } inline-flex items-center gap-1.5 rounded-full border border-[#2e5a44]/30 dark:border-[#7ec49f]/35 bg-[#faf7f2]/90 dark:bg-[#191f1b]/90 px-3 py-1.5 text-xs font-semibold text-[#26513c] dark:text-[#88cca8] hover:border-[#2e5a44] cursor-pointer transition-colors whitespace-nowrap shrink-0`}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{locale === "ml" ? "മാപ്പും കുറിപ്പുകളും ↓" : "Map & Study Notes ↓"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenStudyMentor([`${currentBook.id}.${chapter}.1`], primaryId)}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#e5c78f] via-[#c7a46b] to-[#b58c4c] pl-3.5 pr-1.5 py-1 text-xs font-semibold text-[#1b1815] shadow-[0_8px_20px_-10px_rgba(154,116,59,0.5)] hover:brightness-105 cursor-pointer transition-all whitespace-nowrap shrink-0"
              >
                <span>{copy.studyMentor}</span>
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1b1815] text-[#f3efe8]">
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>

          {/* Chapter Reading Depth Track */}
          <div className="relative z-10 mt-3 h-1 w-full overflow-hidden rounded-full bg-[#1b1815]/10 dark:bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-300 ${bookTheme.progressBarClass}`}
              style={{
                width: `${Math.max(4, Math.round((chapter / Math.max(1, currentBook.chapterCount)) * 100))}%`,
              }}
            />
          </div>
        </header>

        {loading ? (
          <div className="surface-panel rounded-[22px] flex items-center justify-center py-14 text-[#6b6257] dark:text-[#a99f92] gap-2.5">
            <Loader2 className={`h-5 w-5 animate-spin ${bookTheme.verseNumClass}`} />
            <span className="text-sm font-medium">Loading Scripture...</span>
          </div>
        ) : verseNumbers.length === 0 ? (
          <div className="surface-panel rounded-2xl p-6 text-center space-y-2.5">
            <p className="font-display text-xl font-semibold text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml"
                ? "ഈ അധ്യായം ഇപ്പോൾ ഓഫ്‌ലൈനിൽ ലഭ്യമല്ല"
                : "Chapter unavailable offline for this translation"}
            </p>
            <p className="text-sm text-[#574f46] dark:text-[#c7bfb4] max-w-xl mx-auto leading-relaxed">
              {locale === "ml"
                ? "ഇന്റർനെറ്റ് കണക്ഷൻ പരിശോധിക്കുക അല്ലെങ്കിൽ മറ്റ് ഇംഗ്ലീഷ് / മലയാളം പതിപ്പുകൾ (WEB, BSB, KJV, IRVMAL, ML-MCB, ML-1910) തിരഞ്ഞെടുക്കുക."
                : "Check your internet connection to load this chapter, or save the book for offline reading in Display Settings."}
            </p>
          </div>
        ) : (
          <div className="rounded-[20px] sm:rounded-[24px] border border-[#1b1815]/10 dark:border-white/10 bg-[#fdfbf7]/92 dark:bg-[#191613]/90 p-2.5 sm:p-5 shadow-[0_14px_38px_-24px_rgba(27,24,21,0.14)] space-y-1">
            {/* Parallel Headers */}
            {activeIds.length > 1 && (
              <div className="hidden md:grid grid-cols-2 gap-6 border-b border-[#1b1815]/10 dark:border-white/10 px-3 pb-2.5 mb-1.5 text-xs font-semibold uppercase tracking-[0.16em]">
                {activeIds.map((tId, colIdx) => {
                  const meta = TRANSLATIONS.find((t) => t.id === tId);
                  return (
                    <div
                      key={tId}
                      className={
                        colIdx === 0
                          ? "text-[#8a632b] dark:text-[#e2c287]"
                          : "text-[#224869] dark:text-[#8ebae0]"
                      }
                    >
                      {meta?.nativeName || tId}
                    </div>
                  );
                })}
              </div>
            )}

            {verseNumbers.map((vNum) => {
              const vKey = `${currentBook.id}.${chapter}.${vNum}`;
              const isSelected = selectedVerses.includes(vNum);
              const isSpoken = speaking && speakingVerse === vNum;
              const hl = highlights[vKey];
              const isBookmarked = bookmarks.has(vKey);

              return (
                <div
                  key={vNum}
                  id={`v${vNum}`}
                  onClick={() => toggleVerse(vNum)}
                  className={`cursor-pointer rounded-xl px-2.5 sm:px-3.5 py-1.5 transition-all ${
                    hl ? VERSE_HIGHLIGHT_CLASS_MAP[hl] : ""
                  } ${
                    isSpoken
                      ? "ring-2 ring-[#c7a46b]/90 bg-[#c7a46b]/14 dark:bg-[#d4b47b]/16 shadow-[0_8px_24px_-10px_rgba(154,116,59,0.35)]"
                      : isSelected
                        ? "ring-1 ring-[#9a743b]/60 bg-[#9a743b]/10 dark:bg-[#c7a46b]/14"
                        : "hover:bg-[#f4eee3]/85 dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <div
                    className={`grid gap-4 md:gap-8 ${
                      activeIds.length > 1
                        ? "grid-cols-1 md:grid-cols-2"
                        : distractionFree
                          ? "grid-cols-1 max-w-3xl"
                          : "grid-cols-1"
                    }`}
                  >
                    {activeIds.map((tId) => {
                      const entry = lookupMap.get(`${tId}:${vNum}`);
                      const isMl = tId.startsWith("ml");
                      const colEmpty = (versesByTrans[tId]?.length || 0) === 0;
                      return (
                        <div key={tId}>
                          {showHeadings && entry?.sectionHeading && (
                            <h2
                              className={`mb-2 pb-1 border-b border-[#1b1815]/8 dark:border-white/8 text-sm font-semibold ${bookTheme.sectionHeadingClass}`}
                            >
                              {entry.sectionHeading}
                            </h2>
                          )}
                          <p
                            style={{ fontSize: `${fontSize}px` }}
                            className={`text-[#1b1815] dark:text-[#f4efe6] ${
                              isMl ? "scripture-serif-ml" : "font-serif-en"
                            }`}
                          >
                            {showVerseNumbers && entry && (
                              <sup
                                className={`mr-1.5 font-mono-tabular text-xs font-bold select-none inline-flex items-center gap-1 ${bookTheme.verseNumClass}`}
                              >
                                {isSpoken && tId === primaryId && (
                                  <Volume2 className="h-3 w-3 animate-pulse" aria-hidden="true" />
                                )}
                                <span>{vNum}</span>
                              </sup>
                            )}
                            {entry ? (
                              renderInteractiveVerseText(entry.text, vNum)
                            ) : colEmpty ? (
                              <span className="text-xs italic text-[#6b6257]">—</span>
                            ) : (
                              <span className="text-xs italic text-[#6b6257]">
                                [Verse {vNum} unavailable in this edition]
                              </span>
                            )}
                            {isBookmarked && tId === primaryId && (
                              <Bookmark className="ml-1.5 inline h-3.5 w-3.5 fill-[#c7a46b] text-[#9a743b] dark:text-[#d4b47b]" />
                            )}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Chapter Page Turn Bar */}
        {!loading && (
          <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={chapter <= 1}
              onClick={() => onChangeLocation(currentBook.slug, chapter - 1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2] dark:bg-[#1c1916] px-3.5 py-1.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {locale === "ml"
                  ? `അധ്യായം ${Math.max(1, chapter - 1)}`
                  : `Chapter ${Math.max(1, chapter - 1)}`}
              </span>
            </button>

            <button
              type="button"
              disabled={chapter >= currentBook.chapterCount}
              onClick={() => onChangeLocation(currentBook.slug, chapter + 1)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer transition-all hover:opacity-92 ${bookTheme.badgeClass}`}
            >
              <span>
                {locale === "ml"
                  ? `അധ്യായം ${Math.min(currentBook.chapterCount, chapter + 1)}`
                  : `Chapter ${Math.min(currentBook.chapterCount, chapter + 1)}`}
              </span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

            {/* License Attribution Footer */}
            <footer className="mt-5 border-t border-[#1b1815]/10 dark:border-white/10 pt-3 text-xs text-[#6b6257] dark:text-[#a99f92] space-y-1">
              {activeIds.map((tId) => {
                const meta = TRANSLATIONS.find((t) => t.id === tId);
                return meta ? <p key={tId}>{meta.copyrightNotice}</p> : null;
              })}
            </footer>
          </div>

          {/* Right Margin Rail on xl Desktop Single-View (Name Details, Places & Mini-Map, Linking Verses) */}
          {showSideNotes && !loading && verseNumbers.length > 0 && distractionFree && activeIds.length === 1 && (
            <div className="hidden xl:block xl:sticky xl:top-[108px] xl:max-h-[calc(100vh-120px)] xl:overflow-y-auto no-scrollbar pl-0.5">
              <ChapterRightMarginPanel
                locale={locale}
                book={currentBook}
                chapter={chapter}
                bookTheme={bookTheme}
                companion={companionData}
                onJumpToVerse={jumpToChapterVerse}
                onJumpToPassage={(targetSlug, targetCh, targetV) =>
                  onChangeLocation(targetSlug, targetCh, targetV)
                }
                onOpenCharacterProfile={onOpenCharacterProfile}
                onOpenPlaceProfile={onOpenPlaceProfile}
                onOpenAtlasPlace={onOpenAtlasPlace}
                onOpenCrossRefs={onOpenCrossRefs}
              />
            </div>
          )}
        </div>

        {/* Tablet/Mobile & Enlarged/Compare Fallback Side Study Grid */}
        {showSideNotes && !loading && verseNumbers.length > 0 && (
          <div
            id="chapter-study-margins"
            className={`${
              distractionFree && activeIds.length === 1 ? "xl:hidden" : ""
            } mt-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start`}
          >
            <ChapterLeftMarginPanel
              locale={locale}
              book={currentBook}
              chapter={chapter}
              bookTheme={bookTheme}
              companion={companionData}
              onJumpToVerse={jumpToChapterVerse}
              onOpenOriginalLang={onOpenOriginalLang}
              onOpenMeasurementProfile={(unitId) =>
                onOpenMeasurementProfile?.(unitId, {
                  bookSlug: currentBook.slug,
                  chapter,
                  label: `${bookDisplayName} ${chapter}`,
                })
              }
              onOpenPatterns={onOpenPatterns}
            />
            <ChapterRightMarginPanel
              locale={locale}
              book={currentBook}
              chapter={chapter}
              bookTheme={bookTheme}
              companion={companionData}
              onJumpToVerse={jumpToChapterVerse}
              onJumpToPassage={(targetSlug, targetCh, targetV) =>
                onChangeLocation(targetSlug, targetCh, targetV)
              }
              onOpenCharacterProfile={onOpenCharacterProfile}
              onOpenPlaceProfile={onOpenPlaceProfile}
              onOpenAtlasPlace={onOpenAtlasPlace}
              onOpenCrossRefs={onOpenCrossRefs}
            />
          </div>
        )}
      </article>

      {/* Interactive Verse Overlay Stack: Entity Overview Popup + Multi-Verse Action Bar */}
      <AnimatePresence>
        {selectedVerses.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="no-print fixed bottom-[66px] md:bottom-4 inset-x-0 z-40 mx-auto max-w-3xl px-3 sm:px-4 flex flex-col gap-1.5 pointer-events-none"
          >
            {/* Compact Character / Place / Measurement Quick Overview Popup */}
            {selectedEntities.length > 0 && dismissedEntityKey !== selectedVerseSignature && (() => {
              const activeItem =
                selectedEntities[Math.min(activeEntityIdx, selectedEntities.length - 1)];
              const isChar = activeItem.kind === "character";
              const isMeasure = activeItem.kind === "measurement";
              const title = isChar
                ? locale === "ml"
                  ? activeItem.character.nameMl
                  : activeItem.character.nameEn
                : isMeasure
                  ? locale === "ml"
                    ? activeItem.measurement.nameMl
                    : activeItem.measurement.nameEn
                  : locale === "ml"
                    ? activeItem.place.ancientNameMl
                    : activeItem.place.ancientNameEn;
              const subtitle = isChar
                ? locale === "ml"
                  ? activeItem.character.titleRoleMl
                  : activeItem.character.titleRoleEn
                : isMeasure
                  ? `${locale === "ml" ? "ആധുനിക അളവ്" : "Approx. Modern"}: ${
                      locale === "ml"
                        ? activeItem.measurement.shortEquivalentMl
                        : activeItem.measurement.shortEquivalentEn
                    }`
                  : `${activeItem.place.modernName} · ${activeItem.place.country}`;
              const eyebrow = isChar
                ? `${locale === "ml" ? "ബൈബിൾ വ്യക്തിത്വം" : "Character"} · ${activeItem.character.period} · ${activeItem.character.testament}`
                : isMeasure
                  ? `${locale === "ml" ? "ബൈബിൾ അളവ്" : "Biblical Measurement"} · ${activeItem.measurement.originalScript} (${activeItem.measurement.transliteration}) · ${activeItem.measurement.certainty}`
                  : `${locale === "ml" ? "ബൈബിൾ സ്ഥലം" : "Biblical Place"} · ${activeItem.place.region.toUpperCase()} · ${activeItem.place.testament}`;
              const summary = isChar
                ? locale === "ml"
                  ? activeItem.character.bioMl
                  : activeItem.character.bioEn
                : isMeasure
                  ? locale === "ml"
                    ? activeItem.measurement.meaningOriginMl
                    : activeItem.measurement.meaningOriginEn
                  : locale === "ml"
                    ? activeItem.place.contextMl
                    : activeItem.place.contextEn;
              const imageUrl = isChar
                ? activeItem.character.imageUrl
                : !isMeasure
                  ? activeItem.place.imageUrl
                  : "";
              const imageAlt = isChar
                ? activeItem.character.imageAltEn
                : !isMeasure
                  ? activeItem.place.imageAltEn
                  : title;

              return (
                <div className="pointer-events-auto max-h-[40vh] sm:max-h-[44vh] overflow-y-auto rounded-2xl border border-[#9a743b]/32 dark:border-[#d4b47b]/28 bg-[#f6ede0] dark:bg-[#241d15] p-3 sm:p-3.5 shadow-[0_14px_34px_-12px_rgba(27,24,21,0.28)] dark:shadow-[0_18px_40px_-10px_rgba(0,0,0,0.65)]">
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#9a743b]/18 dark:border-[#d4b47b]/16">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                          isChar
                            ? "bg-[#9a743b]/16 text-[#855e25] dark:text-[#d4b47b]"
                            : isMeasure
                              ? "bg-[#0d9488]/15 text-[#0f766e] dark:text-[#2dd4bf]"
                              : "bg-[#4f6f52]/15 text-[#3a5a40] dark:text-[#a3c9a8]"
                        }`}
                      >
                        {isChar ? (
                          <User className="h-3.5 w-3.5" />
                        ) : isMeasure ? (
                          <Scale className="h-3.5 w-3.5" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#635645] dark:text-[#bfb29f] truncate">
                        {locale === "ml"
                          ? `${selectedRefLabel} — കണ്ടെത്തിയ പരാമർശങ്ങൾ (${selectedEntities.length})`
                          : `Mentioned in ${selectedRefLabel} (${selectedEntities.length})`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDismissedEntityKey(selectedVerseSignature)}
                      aria-label="Dismiss overview popup"
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#635645] dark:text-[#bfb29f] hover:bg-[#9a743b]/14 dark:hover:bg-white/10 hover:text-[#1b1815] dark:hover:text-white cursor-pointer transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {selectedEntities.length > 1 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {selectedEntities.map((item, idx) => {
                        const selected = idx === Math.min(activeEntityIdx, selectedEntities.length - 1);
                        const chipLabel =
                          item.kind === "character"
                            ? locale === "ml"
                              ? item.character.nameMl
                              : item.character.nameEn
                            : item.kind === "measurement"
                              ? locale === "ml"
                                ? item.measurement.nameMl
                                : item.measurement.nameEn
                              : locale === "ml"
                                ? item.place.ancientNameMl
                                : item.place.ancientNameEn;
                        return (
                          <button
                            key={`${item.kind}-${item.id}`}
                            type="button"
                            onClick={() => setActiveEntityIdx(idx)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-colors ${
                              selected
                                ? item.kind === "measurement"
                                  ? "bg-[#0d9488] text-white"
                                  : "bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815]"
                                : "bg-white/75 dark:bg-white/8 text-[#4a4136] dark:text-[#cfc7bc] hover:bg-white dark:hover:bg-white/14"
                            }`}
                          >
                            {item.kind === "character" ? (
                              <User className="h-3 w-3 opacity-80" />
                            ) : item.kind === "measurement" ? (
                              <Scale className="h-3 w-3 opacity-80" />
                            ) : (
                              <MapPin className="h-3 w-3 opacity-80" />
                            )}
                            <span>{chipLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-2 flex items-start gap-2.5 sm:gap-3">
                    {isMeasure ? (
                      <div className="h-14 w-14 sm:h-20 sm:w-20 shrink-0 rounded-xl border border-[#0d9488]/30 bg-gradient-to-br from-[#0d9488]/15 via-[#faf7f2] to-[#c7a46b]/18 dark:from-[#0d9488]/20 dark:via-[#1c1916] dark:to-[#d4b47b]/14 flex flex-col items-center justify-center p-1.5 text-center">
                        <Scale className="h-4 w-4 sm:h-5 sm:w-5 text-[#0f766e] dark:text-[#2dd4bf] mb-0.5" />
                        <span className="text-[11px] sm:text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] leading-tight line-clamp-1">
                          {activeItem.measurement.originalScript}
                        </span>
                        <span className="text-[10px] font-mono-tabular text-[#6b6257] dark:text-[#a99f92] truncate max-w-full">
                          {activeItem.measurement.transliteration}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={imageUrl}
                        alt={imageAlt}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 sm:h-20 sm:w-20 shrink-0 rounded-xl object-cover border border-[#9a743b]/20 dark:border-white/12 bg-[#eae3d7] dark:bg-[#26221d]"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-[0.14em] truncate ${
                          isMeasure
                            ? "text-[#0f766e] dark:text-[#2dd4bf]"
                            : "text-[#855e25] dark:text-[#d4b47b]"
                        }`}
                      >
                        {eyebrow}
                      </p>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#1b1815] dark:text-[#f4efe6] leading-snug truncate">
                        {title}
                      </h3>
                      <p
                        className={`text-xs font-medium truncate ${
                          isMeasure
                            ? "font-mono-tabular text-[#0f766e] dark:text-[#2dd4bf]"
                            : "text-[#635645] dark:text-[#b5a998]"
                        }`}
                      >
                        {subtitle}
                      </p>
                      <p className="text-xs sm:text-sm text-[#4a4136] dark:text-[#cfc7bc] leading-snug line-clamp-2 sm:line-clamp-3">
                        {summary}
                      </p>
                      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <span className="text-[11px] text-[#635645] dark:text-[#b5a998] truncate">
                          {isChar
                            ? `${activeItem.character.definingMoments.length} ${locale === "ml" ? "പ്രധാന സംഭവങ്ങൾ" : "defining moments"} · ${activeItem.character.booksAppearingIn.length} ${locale === "ml" ? "പുസ്തകങ്ങൾ" : "books"}`
                            : isMeasure
                              ? `${activeItem.measurement.verseRefs.length} ${locale === "ml" ? "തിരുവെഴുത്ത് റഫറൻസുകൾ" : "scripture references"} · ${activeItem.measurement.category.toUpperCase()}`
                              : `${activeItem.place.keyEvents.length} ${locale === "ml" ? "പ്രധാന സംഭവങ്ങൾ" : "historical events"} · ${activeItem.place.elevation}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (isChar) {
                              onOpenCharacterProfile(activeItem.id);
                            } else if (isMeasure) {
                              onOpenMeasurementProfile?.(activeItem.id, {
                                bookSlug: currentBook.slug,
                                chapter,
                                verse: selectedVerses[0],
                                label: selectedRefLabel || `${bookDisplayName} ${chapter}`,
                              });
                            } else {
                              onOpenPlaceProfile(activeItem.id);
                            }
                          }}
                          className={`inline-flex w-full sm:w-auto justify-center items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold hover:opacity-90 cursor-pointer transition-opacity ${
                            isMeasure
                              ? "bg-[#0d9488] text-white"
                              : "bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815]"
                          }`}
                        >
                          <span>
                            {isMeasure
                              ? locale === "ml"
                                ? "ബൈബിൾ അളവുകളിൽ തുറക്കുക"
                                : "Open in Biblical Measurements"
                              : locale === "ml"
                                ? "പൂർണ്ണ പ്രൊഫൈൽ തുറക്കുക"
                                : "Open Full Profile in Explore"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="pointer-events-auto rounded-2xl border border-[#295173]/30 dark:border-[#85b2d9]/28 bg-[#e6eef6] dark:bg-[#131d28] px-3 py-2.5 sm:px-4 sm:py-2.5 shadow-[0_16px_36px_-12px_rgba(24,53,79,0.26)] dark:shadow-[0_20px_44px_-10px_rgba(0,0,0,0.7)]">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="font-mono-tabular text-[#1e3d59] dark:text-[#8ebae0]">{selectedRefLabel}</span>
                <button
                  type="button"
                  onClick={() => setSelectedVerses([])}
                  aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Close bookmarks & verse actions"}
                  title={copy.clear}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#4b6075] dark:text-[#9cb6cf] hover:bg-[#295173]/12 dark:hover:bg-white/10 hover:text-[#18354f] dark:hover:text-white cursor-pointer transition-colors"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {VERSE_HIGHLIGHT_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => handleHighlight(swatch.id)}
                    title={locale === "ml" ? swatch.labelMl : swatch.labelEn}
                    aria-label={`Highlight ${swatch.id}`}
                    className={`h-6 w-6 rounded-full border border-[#1b1815]/20 dark:border-white/25 cursor-pointer transition-transform hover:scale-110 shadow-xs ${swatch.swatchClass}`}
                  />
                ))}

                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  className="inline-flex items-center gap-1 rounded-full border border-[#9a743b]/28 dark:border-[#d4b47b]/30 bg-[#faf4e8] dark:bg-[#262018] px-2.5 py-1 text-xs font-medium text-[#7d5721] dark:text-[#e2c287] hover:border-[#9a743b] cursor-pointer transition-colors"
                >
                  <Bookmark className="h-3.5 w-3.5" /> {copy.bookmark}
                </button>

                <button
                  type="button"
                  onClick={() => setShowNoteEditor((s) => !s)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#295173]/28 dark:border-[#85b2d9]/30 bg-white/90 dark:bg-[#192634] px-2.5 py-1 text-xs font-medium text-[#1e3d59] dark:text-[#9cc5ea] hover:border-[#295173] cursor-pointer transition-colors"
                >
                  <StickyNote className="h-3.5 w-3.5" /> {copy.note}
                </button>

                <button
                  type="button"
                  onClick={handleCopySelected}
                  className="inline-flex items-center gap-1 rounded-full border border-[#295173]/22 dark:border-white/14 bg-white/85 dark:bg-white/8 px-2.5 py-1 text-xs font-medium text-[#1b1815] dark:text-[#f4efe6] hover:border-[#295173] cursor-pointer transition-colors"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? copy.copied : copy.copy}
                </button>

                <button
                  type="button"
                  data-testid="bible-project-verse-btn"
                  onClick={handleProjectSelected}
                  className="inline-flex items-center gap-1 rounded-full border border-[#1D4ED8]/30 dark:border-[#38BDF8]/35 bg-[#E3ECF7] dark:bg-[#13233B] px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:border-[#1D4ED8] cursor-pointer transition-colors"
                >
                  {projectedNotice ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Monitor className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {projectedNotice
                      ? locale === "ml"
                        ? "പ്രൊജക്ട് ചെയ്തു"
                        : "Projected"
                      : locale === "ml"
                        ? "പ്രൊജക്ട്"
                        : "Project"}
                  </span>
                </button>

                {hasWordStudy && firstSelectedKey && (
                  <button
                    type="button"
                    onClick={() => onOpenOriginalLang(firstSelectedKey)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#9a4a31]/25 dark:border-[#e08d72]/28 bg-[#faf2ef] dark:bg-[#271b18] px-2.5 py-1 text-xs font-medium text-[#94422a] dark:text-[#e79d84] hover:border-[#9a4a31] cursor-pointer transition-colors"
                  >
                    <Languages className="h-3.5 w-3.5" /> {copy.originalLang}
                  </button>
                )}

                {hasCrossRefs && firstSelectedKey && (
                  <button
                    type="button"
                    onClick={() => onOpenCrossRefs(firstSelectedKey)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#2e5a44]/25 dark:border-[#7ec49f]/28 bg-[#eff7f3] dark:bg-[#15231c] px-2.5 py-1 text-xs font-medium text-[#26513c] dark:text-[#88cca8] hover:border-[#2e5a44] cursor-pointer transition-colors"
                  >
                    <GitBranch className="h-3.5 w-3.5" /> {copy.crossRefs}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenStudyMentor(selectedKeys, primaryId)}
                  className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#e5c78f] via-[#c7a46b] to-[#b58c4c] px-3.5 py-1 text-xs font-semibold text-[#1b1815] shadow-md hover:brightness-105 cursor-pointer transition-all"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>{copy.studyMentor}</span>
                </button>
              </div>

              {showNoteEditor && (
                <div className="mt-2 flex flex-wrap sm:flex-nowrap items-center gap-2 border-t border-[#295173]/18 dark:border-white/10 pt-2">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder={
                      locale === "ml"
                        ? "പഠന കുറിപ്പ് എഴുതുക അല്ലെങ്കിൽ സംസാരിക്കുക..."
                        : "Write or dictate a private study note..."
                    }
                    className="min-w-[160px] flex-1 rounded-full border border-[#295173]/25 dark:border-white/14 bg-white dark:bg-[#0d141c] px-3.5 py-1 text-sm text-[#1b1815] dark:text-[#f4efe6] focus:border-[#295173] focus:outline-none"
                  />
                  <VoiceMicButton
                    locale={locale}
                    compact
                    onTranscript={(text) =>
                      setNoteDraft((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
                    }
                  />
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    className="rounded-full bg-[#1e3d59] dark:bg-[#85b2d9] px-3.5 py-1 text-xs font-semibold text-[#faf7f2] dark:text-[#101820] cursor-pointer whitespace-nowrap"
                  >
                    Save Note
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
