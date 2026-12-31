import "./mentor.css";
import well from "../assets/images/gallery_samaritan_well_jar_1794945020216.jpg";
import harp from "../assets/images/char_king_david_harp_1794761048316.jpg";
import city from "../assets/images/place_jerusalem_courtyard_1794744525484.jpg";
import scroll from "../assets/images/pattern_covenant_scroll_1794939188746.jpg";
import hills from "../assets/images/verse_wallpaper_shepherd_valley_1794939190073.jpg";
import lake from "../assets/images/verse_wallpaper_galilee_dawn_1794923876043.jpg";
import { UserRound, MapPin, Tags, MessageCircleQuestion, NotebookPen, ArrowUpRight, Languages } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CanonBook, Locale, StudyResult } from "../types/bible";
import { CANON_66, TRANSLATIONS, findBookBySlugOrQuery } from "../data/canon";
import { UI_COPY } from "../data/i18n";
import { offlineDb } from "../lib/offline-db";
import { fetchBibleChapterOfflineAware } from "../lib/local-api";
import { CURATED_CHAPTERS } from "../data/scripture-corpus";
import { createPersistentAiCache } from "../lib/ai-study-cache";
import { consumeNdjsonOrJson } from "../lib/ndjson-stream";
import { VoiceMicButton } from "./VoiceMicButton";
import { StudyReportView } from "./StudyReportView";
import {
  CURATED_STUDY_PATHWAYS,
  STUDY_MODE_LIST,
  STUDY_MODE_THEMES,
  type CuratedStudyPathway,
  type StudyEntryMode,
} from "../lib/study-themes";
import {
  formatPassageApiQuery,
  formatPassageDisplay,
  formatVerseSelectionLabel,
  isVerseInSelection,
  normalizeVerseRange,
  parsePassageRefOrRange,
  type VerseSelection,
} from "../lib/passage-selection";
import {
  buildPickerCacheKey,
  getEstimatedVerseCountFallback,
} from "../lib/verse-navigation";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";

interface Props {
  locale: Locale;
  initialRef?: string;
  initialTranslation?: string;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
}

type PickerStep = "book" | "chapter" | "verse";
type TestamentFilter = "ALL" | "OT" | "NT";

const studyClientCache = createPersistentAiCache<StudyResult>("study-mentor-v2", { maxEntries: 40 });

export function StudyMentorView({
  locale,
  onOpenBibleRef,
  initialRef = "JHN.4.14",
  initialTranslation = "ml-irvmal",
}: Props) {
  const copy = UI_COPY[locale].study;

  const initialParsed = useMemo(() => parsePassageRefOrRange(initialRef, CANON_66), [initialRef]);
  const defaultBook = useMemo(() => CANON_66.find((b) => b.id === "JHN") || CANON_66[42], []);
  const initialBook = initialParsed?.book ?? defaultBook;
  const initialChapter = initialParsed?.chapter ?? 4;
  const initialSelection: VerseSelection = initialParsed?.selection ?? {
    mode: "single",
    verse: 14,
  };

  const [entryType, setEntryType] = useState<StudyEntryMode>("passage");
  const [queryOrRef, setQueryOrRef] = useState(() =>
    initialParsed
      ? formatPassageDisplay(initialBook, initialChapter, initialSelection, locale)
      : initialRef
  );
  const [selectedBookId, setSelectedBookId] = useState(initialBook.id);
  const [selectedChapter, setSelectedChapter] = useState(initialChapter);
  const [verseSelection, setVerseSelection] = useState<VerseSelection>(initialSelection);
  const [chapterVerseCount, setChapterVerseCount] = useState<number>(54);
  const [chapterVersesLoading, setChapterVersesLoading] = useState<boolean>(false);

  // 3-in-1 Expandable Grid state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerStep, setPickerStep] = useState<PickerStep>("book");
  const [testamentFilter, setTestamentFilter] = useState<TestamentFilter>("ALL");
  const [versePickerMode, setVersePickerMode] = useState<"single" | "range">(() =>
    initialSelection.mode === "range" ? "range" : "single"
  );
  const [rangeStartDraft, setRangeStartDraft] = useState<number | null>(null);
  const [rangeFromInput, setRangeFromInput] = useState<string>(() =>
    initialSelection.mode === "range"
      ? String(initialSelection.start)
      : initialSelection.mode === "single"
        ? String(initialSelection.verse)
        : "1"
  );
  const [rangeToInput, setRangeToInput] = useState<string>(() =>
    initialSelection.mode === "range" ? String(initialSelection.end) : "10"
  );
  const smartBarWrapperRef = useRef<HTMLDivElement | null>(null);
  const pickerStepScrollRef = useRef<HTMLDivElement | null>(null);

  const [translationId, setTranslationId] = useState(initialTranslation);
  const [studyLanguage, setStudyLanguage] = useState<Locale>(locale);
  const [depth, setDepth] = useState<"comprehensive" | "concise">("comprehensive");

  const [loading, setLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [study, setStudy] = useState<StudyResult | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!loading) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [loading]);

  const selectedBook = useMemo(
    () => CANON_66.find((b) => b.id === selectedBookId) || CANON_66[42], // defaults to John
    [selectedBookId]
  );

  useEffect(() => {
    if (!initialRef) return;
    const parsed = parsePassageRefOrRange(initialRef, CANON_66);
    if (parsed) {
      setSelectedBookId(parsed.book.id);
      setSelectedChapter(parsed.chapter);
      setVerseSelection(parsed.selection);
      setQueryOrRef(formatPassageDisplay(parsed.book, parsed.chapter, parsed.selection, locale));
    } else {
      setQueryOrRef(initialRef);
    }
    setPickerOpen(false);
  }, [initialRef]);

  // Close expandable 3-in-1 grid on click outside or Escape
  useEffect(() => {
    if (!pickerOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (smartBarWrapperRef.current && !smartBarWrapperRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setPickerOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [pickerOpen]);

  const filteredBooks = useMemo(() => {
    if (testamentFilter === "ALL") return CANON_66;
    return CANON_66.filter((b) => b.testament === testamentFilter);
  }, [testamentFilter]);

  // Reset picker grid scroll to top when switching steps so no downward scroll is needed
  useEffect(() => {
    if (!pickerOpen) return;
    pickerStepScrollRef.current?.scrollTo({ top: 0 });
  }, [pickerOpen, pickerStep, selectedBook.id, selectedChapter]);

  // Keep verse selector populated with exact verse count for the chosen Book + Chapter
  useEffect(() => {
    if (entryType !== "passage") return;
    let cancelled = false;
    const cacheKey = buildPickerCacheKey("en-web", selectedBook.id, selectedChapter);
    const fallbackCount = getEstimatedVerseCountFallback(selectedBook.id, selectedChapter);

    async function loadChapterVerseCount() {
      setChapterVersesLoading(true);
      try {
        const cached = await offlineDb.cachedChapters.get(cacheKey);
        if (!cancelled && cached?.verses?.length) {
          setChapterVerseCount(cached.verses.length);
          setChapterVersesLoading(false);
          return;
        }
        const curated = CURATED_CHAPTERS[cacheKey];
        if (!cancelled && curated?.length) {
          setChapterVerseCount(curated.length);
          setChapterVersesLoading(false);
          return;
        }
        const data = await fetchBibleChapterOfflineAware(
          selectedBook.slug,
          selectedChapter,
          ["en-web"]
        );
        if (cancelled) return;
        const verses = data.translations?.["en-web"]?.verses;
        const count = verses?.length;
        if (!cancelled) {
          setChapterVerseCount(count && count > 0 ? count : fallbackCount);
          setChapterVersesLoading(false);
        }
      } catch {
        if (!cancelled) {
          setChapterVerseCount(fallbackCount);
          setChapterVersesLoading(false);
        }
      }
    }

    void loadChapterVerseCount();
    return () => {
      cancelled = true;
    };
  }, [entryType, selectedBook.id, selectedBook.slug, selectedChapter]);

  function applyPassageSelection(
    bookId: string,
    chapter: number,
    selection: VerseSelection
  ) {
    const book = CANON_66.find((b) => b.id === bookId) || CANON_66[42];
    const safeChapter = Math.max(1, Math.min(book.chapterCount, chapter));
    setSelectedBookId(book.id);
    setSelectedChapter(safeChapter);
    setVerseSelection(selection);
    setQueryOrRef(formatPassageDisplay(book, safeChapter, selection, locale));
    if (selection.mode === "range") {
      setRangeFromInput(String(selection.start));
      setRangeToInput(String(selection.end));
    } else if (selection.mode === "single") {
      setRangeFromInput(String(selection.verse));
      setRangeToInput(String(selection.verse));
    }
  }

  function handleVoiceTranscript(nextValue: string) {
    setQueryOrRef(nextValue);
    if (entryType !== "passage") return;
    const smart = parsePassageRefOrRange(nextValue, CANON_66);
    if (smart) {
      applyPassageSelection(smart.book.id, smart.chapter, smart.selection);
    }
  }

  function openGridAtStep(step: PickerStep) {
    if (entryType !== "passage") return;
    if (pickerOpen && pickerStep === step) {
      setPickerOpen(false);
      return;
    }
    if (step === "verse") {
      setRangeStartDraft(null);
      if (verseSelection.mode === "range") {
        setVersePickerMode("range");
        setRangeFromInput(String(verseSelection.start));
        setRangeToInput(String(verseSelection.end));
      } else {
        setVersePickerMode("single");
        const baseVerse = verseSelection.mode === "single" ? verseSelection.verse : 1;
        setRangeFromInput(String(baseVerse));
        setRangeToInput(String(Math.min(Math.max(chapterVerseCount, baseVerse), baseVerse + 5)));
      }
    }
    setPickerStep(step);
    setPickerOpen(true);
  }

  function applyQuickPreset(presetKey: string) {
    setEntryType("passage");
    const parsed = parsePassageRefOrRange(presetKey, CANON_66);
    if (parsed) {
      applyPassageSelection(parsed.book.id, parsed.chapter, parsed.selection);
    } else {
      setQueryOrRef(presetKey);
    }
    setPickerOpen(false);
  }

  function resolveSubmitQuery(mode: StudyEntryMode = entryType, raw: string = queryOrRef): string {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (mode !== "passage") return trimmed;

    const smart = parsePassageRefOrRange(trimmed, CANON_66);
    if (smart) {
      return formatPassageApiQuery(smart.book, smart.chapter, smart.selection);
    }
    return trimmed;
  }

  async function runStudyGeneration(overrides?: {
    entryType?: StudyEntryMode;
    queryOrRef?: string;
  }) {
    const activeMode = overrides?.entryType ?? entryType;
    const rawInput = overrides?.queryOrRef ?? (entryType === "passage"
      ? formatPassageApiQuery(selectedBook, selectedChapter, verseSelection) : queryOrRef);
    const apiQuery = resolveSubmitQuery(activeMode, rawInput);
    if (!apiQuery) return;
    setError(null);
    setSaved(false);
    setPickerOpen(false);

    const clientKey = `${activeMode}|${apiQuery.toLowerCase()}|${translationId}|${studyLanguage}|${depth}`;
    const cached = studyClientCache.get(clientKey);
    if (cached) {
      setIsStreaming(false);
      setStudy(cached);
      return;
    }

    setLoading(true);
    setIsStreaming(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 95000);

    try {
      // Forward already-cached verses from IndexedDB (single keys, verse ranges, or whole chapter)
      let verifiedVerses: string[] = [];
      if (activeMode === "passage") {
        const keyList = apiQuery
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter((s) => /^[A-Z0-9]{3}\.\d+\.\d+$/.test(s));
        const parsedRef =
          keyList.length === 0
            ? parsePassageRefOrRange(apiQuery, CANON_66) ??
              parsePassageRefOrRange(rawInput, CANON_66)
            : null;
        if (keyList.length > 0 || parsedRef) {
          try {
            const bId = parsedRef ? parsedRef.book.id : keyList[0].split(".")[0];
            const chNum = parsedRef
              ? parsedRef.chapter
              : parseInt(keyList[0].split(".")[1], 10);
            const cachedCh = await offlineDb.cachedChapters.get(`${translationId}:${bId}:${chNum}`);
            if (cachedCh?.verses?.length) {
              verifiedVerses = cachedCh.verses
                .filter((v) =>
                  parsedRef
                    ? isVerseInSelection(v.verse, parsedRef.selection)
                    : keyList.includes(v.verseKey)
                )
                .slice(0, 40)
                .map((v) => `${v.verseKey}: ${v.text}`);
            }
          } catch {
            // Optional optimization only
          }
        }
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error(
          locale === "ml"
            ? "പുതിയ AI പഠനം തയ്യാറാക്കാൻ ഇന്റർനെറ്റ് കണക്ഷൻ ആവശ്യമാണ്. സംരക്ഷിച്ച പഠനങ്ങൾ ലൈബ്രറിയിൽ ഓഫ്‌ലൈനിൽ ലഭ്യമാണ്."
            : "Generating a new AI study requires an internet connection. Your saved studies are available offline in Library."
        );
      }

      const resp = await fetch("/api/study/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson, application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          entryType: activeMode,
          queryOrRef: apiQuery,
          translationId,
          studyLanguage,
          depth,
          stream: true,
          verifiedVerses,
        }),
      });

      if (!resp.ok) {
        const errData = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          errData.error ||
            (resp.status >= 500
              ? locale === "ml"
                ? "എ.ഐ. സെർവർ താൽക്കാലികമായി തിരക്കിലാണ്. ദയവായി വീണ്ടും ശ്രമിക്കുക."
                : "The AI study mentor is temporarily busy. Please tap Retry."
              : "Unable to generate study.")
        );
      }

      let finalStudy: StudyResult | null = null;
      let streamError: string | null = null;

      await consumeNdjsonOrJson<{
        type: "patch" | "complete" | "error";
        study?: StudyResult;
        error?: string;
      }>(
        resp,
        (ev) => {
          if (ev.type === "error") {
            streamError = ev.error || "Unable to generate study.";
            return;
          }
          if (ev.type === "patch" && ev.study) {
            setStudy(ev.study);
            setLoading(false);
          } else if (ev.type === "complete" && ev.study) {
            finalStudy = ev.study;
            setIsStreaming(false);
            setStudy(ev.study);
            setLoading(false);
          }
        },
        (json) => {
          const data = json as { study?: StudyResult; error?: string };
          if (data.error) {
            streamError = data.error;
          } else if (data.study) {
            finalStudy = data.study;
            setIsStreaming(false);
            setStudy(data.study);
          }
        }
      );

      if (streamError) {
        throw new Error(streamError);
      }
      if (!finalStudy) {
        throw new Error(
          locale === "ml"
            ? "എ.ഐ. സെർവർ താൽക്കാലികമായി തിരക്കിലാണ്. ദയവായി വീണ്ടും ശ്രമിക്കുക."
            : "Unable to generate study."
        );
      }

      studyClientCache.set(clientKey, finalStudy);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          locale === "ml"
            ? "പഠനം തയ്യാറാക്കാൻ കൂടുതൽ സമയം എടുത്തു. ദയവായി വീണ്ടും ശ്രമിക്കുക."
            : "The study request timed out. Please tap Retry."
        );
      } else {
        setError(err instanceof Error ? err.message : "Study generation failed. Please retry.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsStreaming(false);
      setLoading(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    await runStudyGeneration();
  }

  async function handleSaveToLibrary() {
    if (!study || saved || isStreaming) return;
    await offlineDb.savedStudies.add({
      title: study.title,
      passageOrTopic: study.passageOrTopic,
      study,
      createdAt: Date.now(),
    });
    setSaved(true);
  }

  const effectiveVerseCount = Math.max(
    chapterVerseCount,
    verseSelection.mode === "single"
      ? verseSelection.verse
      : verseSelection.mode === "range"
        ? verseSelection.end
        : 1
  );

  function handleApplyManualRange() {
    const startParsed = parseInt(rangeFromInput, 10);
    const endParsed = parseInt(rangeToInput, 10);
    if (!Number.isFinite(startParsed)) return;
    const nextSel = normalizeVerseRange(
      startParsed,
      Number.isFinite(endParsed) ? endParsed : startParsed,
      effectiveVerseCount
    );
    applyPassageSelection(selectedBook.id, selectedChapter, nextSel);
    setRangeStartDraft(null);
    setPickerOpen(false);
  }

  const ml = locale === "ml";
  const icons = {passage:BookOpen, character:UserRound, place:MapPin, topic:Tags, question:MessageCircleQuestion};
  const images = [well, harp, city, scroll, hills, lake];
  const [excerpt, setExcerpt] = useState("");
  const passage = formatPassageDisplay(selectedBook,selectedChapter,verseSelection,locale);
  const edition = TRANSLATIONS.find(t => t.id === translationId);
  const firstVerse = verseSelection.mode === "range" ? verseSelection.start : verseSelection.mode === "single" ? verseSelection.verse : 1;
  useEffect(() => {
    if (entryType !== "passage") return;
    let current = true;
    setExcerpt("");
    fetchBibleChapterOfflineAware(selectedBook.slug,selectedChapter,[translationId]).then(data => {
      if (!current) return;
      const verses = data.translations?.[translationId]?.verses || [];
      setExcerpt(verses.filter(v => isVerseInSelection(v.verse,verseSelection)).slice(0,3).map(v => v.text).join(" ") || "—");
    }).catch(() => { if(current) setExcerpt("—"); });
    return () => {current = false;};
  },[selectedBook,selectedChapter,verseSelection,translationId,entryType]);

  function chooseGuide(path: CuratedStudyPathway) {
    setEntryType(path.entryType);
    setError(null);
    setPickerOpen(false);
    if (path.entryType === "passage") applyQuickPreset(path.queryOrRef);
    else setQueryOrRef(path.queryOrRef);
    window.scrollTo({top:0,behavior:"smooth"});
  }

  return (
    <div className="mentor ark-home" lang={locale}>
      <div className="ark-wrap">
        <div className="mentor-banner no-print">
          <h1><NotebookPen/>{copy.title}</h1>
        </div>
        <div className="mentor-layout no-print">
          <form onSubmit={handleGenerate} className="mentor-form">
            <div className="mentor-modes">
              {STUDY_MODE_LIST.map(tab => {
                const Icon = icons[tab.id];
                return <button key={tab.id} type="button" aria-pressed={entryType === tab.id}
                  onClick={() => {
                    setPickerOpen(false);
                    setError(null);
                    if (tab.id === entryType) return;
                    setEntryType(tab.id);
                    setQueryOrRef(tab.id === "passage" ? passage : "");
                  }}><Icon/>{ml ? (tab.id === "passage" ? "വാക്യം" : tab.labelMl) : tab.labelEn}</button>;
              })}
            </div>
            <div ref={smartBarWrapperRef}>
              {entryType === "passage" ? (
                <div className="mentor-pick">
                  {(["book","chapter","verse"] as const).map((step,i) =>
                    <button key={step} type="button" onClick={() => openGridAtStep(step)} aria-expanded={pickerOpen && pickerStep===step}>
                      <small>{(ml ? ["പുസ്തകം","അധ്യായം","വാക്യം"] : ["Book","Chapter","Verse"])[i]}</small>
                      <strong>{[ml ? selectedBook.nameMl : selectedBook.nameEn,selectedChapter,formatVerseSelectionLabel(verseSelection,locale)][i]}</strong>
                      <ChevronDown/>
                    </button>)}
                </div>
              ) : (
                <div className="mentor-input">
                  <input aria-label={ml ? "പഠന വിഷയം" : "Study query"} required value={queryOrRef}
                    onChange={e => setQueryOrRef(e.target.value)}
                    placeholder={ml ? {character:"ഉദാ. ദാവീദ്",place:"ഉദാ. യെരൂശലേം",topic:"ഉദാ. വിശ്വാസം",question:"ചോദ്യം എഴുതുക"}[entryType] : STUDY_MODE_THEMES[entryType].inputPlaceholder}/>
                  {queryOrRef && <button type="button" aria-label={ml?"മായ്ക്കുക":"Clear"} onClick={()=>setQueryOrRef("")}><X/></button>}
                </div>
              )}
            {/* Expandable Auto-Advancing 3-Step Grid Drawer */}
            <AnimatePresence initial={false}>
              {entryType === "passage" && pickerOpen && (
                <motion.div data-picker="true"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-2xl border border-white/12 bg-[#263354] p-3 sm:p-4 space-y-3"
                >
                  {/* Drawer Header: Clickable Step Progress + Testament Filter */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div className="flex flex-wrap items-center gap-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setPickerStep("book")}
                        className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          pickerStep === "book"
                            ? "bg-[#b7b0ff]/20 text-[#b7b0ff]"
                            : "text-[#ccd4ec] hover:text-white"
                        }`}
                      >
                        1. {locale === "ml" ? selectedBook.nameMl : selectedBook.nameEn}
                      </button>
                      <ChevronRight className="h-3.5 w-3.5 text-[#7f766a]" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setPickerStep("chapter")}
                        className={`rounded-lg px-2.5 py-1.5 font-semibold font-mono-tabular cursor-pointer transition-colors whitespace-nowrap ${
                          pickerStep === "chapter"
                            ? "bg-[#b7b0ff]/20 text-[#b7b0ff]"
                            : "text-[#ccd4ec] hover:text-white"
                        }`}
                      >
                        2. {locale === "ml" ? `അധ്യായം ${selectedChapter}` : `Chapter ${selectedChapter}`}
                      </button>
                      <ChevronRight className="h-3.5 w-3.5 text-[#7f766a]" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setPickerStep("verse")}
                        className={`rounded-lg px-2.5 py-1.5 font-semibold font-mono-tabular cursor-pointer transition-colors whitespace-nowrap ${
                          pickerStep === "verse"
                            ? "bg-[#b7b0ff]/20 text-[#b7b0ff]"
                            : "text-[#ccd4ec] hover:text-white"
                        }`}
                      >
                        3.{" "}
                        {verseSelection.mode === "all"
                          ? locale === "ml"
                            ? "മുഴുവൻ"
                            : "Whole Ch."
                          : locale === "ml"
                            ? `വാ. ${formatVerseSelectionLabel(verseSelection, locale)}`
                            : `Verse ${formatVerseSelectionLabel(verseSelection, locale)}`}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto">
                      {pickerStep === "book" && (
                        <div className="flex items-center rounded-lg bg-[#101931] p-0.5 text-[11px] font-semibold">
                          {(
                            [
                              { id: "ALL", en: "All 66", ml: "66" },
                              { id: "OT", en: "OT 39", ml: "പഴയ" },
                              { id: "NT", en: "NT 27", ml: "പുതിയ" },
                            ] as const
                          ).map((tf) => (
                            <button
                              key={tf.id}
                              type="button"
                              onClick={() => setTestamentFilter(tf.id)}
                              className={`rounded-md px-2.5 py-1 cursor-pointer transition-colors whitespace-nowrap ${
                                testamentFilter === tf.id
                                  ? "bg-[#eef2ff] text-[#19223c]"
                                  : "text-[#b0bed8] hover:text-white"
                              }`}
                            >
                              {locale === "ml" ? tf.ml : tf.en}
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setPickerOpen(false)}
                        aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Close passage grid"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#b0bed8] hover:bg-white/[0.08] hover:text-white cursor-pointer transition-colors"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Step 1: 66-Book Grid */}
                  {pickerStep === "book" && (
                    <div className="space-y-2">
                      {filteredBooks.length === 0 ? (
                        <p className="py-5 text-center text-xs text-[#b0bed8]">
                          {locale === "ml"
                            ? "ഈ പേരിൽ പുസ്തകം കണ്ടെത്തിയില്ല. മുഴുവൻ റഫറൻസും ടൈപ്പ് ചെയ്ത് തുടരാം."
                            : "No matching book found. You can still submit your typed query directly."}
                        </p>
                      ) : (
                        <div
                          ref={pickerStepScrollRef}
                          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-60 overflow-y-auto pr-1"
                        >
                          {filteredBooks.map((book) => {
                            const isSelected = book.id === selectedBook.id;
                            const bookIndex = CANON_66.findIndex((b) => b.id === book.id) + 1;
                            return (
                              <button
                                key={book.id}
                                type="button"
                                onClick={() => {
                                  applyPassageSelection(book.id, 1, { mode: "single", verse: 1 });
                                  setRangeStartDraft(null);
                                  setPickerStep("chapter");
                                }}
                                className={`min-h-[42px] flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors ${
                                  isSelected
                                    ? "border-[#b7b0ff] bg-[#b7b0ff]/18 text-[#eef2ff]"
                                    : "border-white/8 bg-[#222e4a] text-[#d6cec2] hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                                }`}
                              >
                                <span className="truncate">
                                  {locale === "ml" ? book.nameMl : book.nameEn}
                                </span>
                                <span className="font-mono-tabular text-[11px] text-[#8e8477] shrink-0">
                                  {String(bookIndex).padStart(2, "0")}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Step 2: Chapters Grid */}
                  {pickerStep === "chapter" && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[#b0bed8]">
                        <span>
                          {locale === "ml"
                            ? `${selectedBook.nameMl} · അധ്യായം തിരഞ്ഞെടുക്കുക`
                            : `Select chapter in ${selectedBook.nameEn} (${selectedBook.chapterCount})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerStep("book")}
                          className="text-[#b7b0ff] hover:underline cursor-pointer font-medium"
                        >
                          ← {locale === "ml" ? "പുസ്തകങ്ങൾ" : "Change book"}
                        </button>
                      </div>
                      <div
                        ref={pickerStepScrollRef}
                        className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto pr-1"
                      >
                        {Array.from({ length: selectedBook.chapterCount }, (_, idx) => idx + 1).map(
                          (ch) => {
                            const isSelected = ch === selectedChapter;
                            return (
                              <button
                                key={ch}
                                type="button"
                                onClick={() => {
                                  applyPassageSelection(
                                    selectedBook.id,
                                    ch,
                                    verseSelection.mode === "all"
                                      ? { mode: "all" }
                                      : { mode: "single", verse: 1 }
                                  );
                                  setRangeStartDraft(null);
                                  setPickerStep("verse");
                                }}
                                className={`min-h-[42px] rounded-xl border font-mono-tabular text-xs font-semibold cursor-pointer transition-colors ${
                                  isSelected
                                    ? "border-[#b7b0ff] bg-[#b7b0ff] text-[#19223c]"
                                    : "border-white/10 bg-[#222e4a] text-[#e9ecff] hover:border-[#b7b0ff]/60 hover:bg-white/[0.07]"
                                }`}
                              >
                                {ch}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {/* Step 3: Verses Grid (Single Verse, Verse Range 10–20, or Whole Chapter) */}
                  {pickerStep === "verse" && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#b0bed8]">
                        <span>
                          {locale === "ml"
                            ? `${selectedBook.nameMl} ${selectedChapter} · വാക്യമോ ശ്രേണിയോ തിരഞ്ഞെടുക്കുക`
                            : `Select verse or range in ${selectedBook.nameEn} ${selectedChapter}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerStep("chapter")}
                          className="text-[#b7b0ff] hover:underline cursor-pointer font-medium shrink-0"
                        >
                          ← {locale === "ml" ? "അധ്യായം" : "Change chapter"}
                        </button>
                      </div>

                      {/* Mode Selector: Single Verse | Verse Range | Whole Chapter */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-xl bg-[#101931] p-1 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => {
                              setVersePickerMode("single");
                              setRangeStartDraft(null);
                            }}
                            className={`rounded-lg px-3 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                              versePickerMode === "single"
                                ? "bg-[#eef2ff] text-[#19223c]"
                                : "text-[#ccd4ec] hover:text-white"
                            }`}
                          >
                            {locale === "ml" ? "ഒരു വാക്യം" : "Single Verse"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setVersePickerMode("range");
                              setRangeStartDraft(null);
                              if (verseSelection.mode === "single") {
                                setRangeFromInput(String(verseSelection.verse));
                                setRangeToInput(
                                  String(Math.min(effectiveVerseCount, verseSelection.verse + 5))
                                );
                              }
                            }}
                            className={`rounded-lg px-3 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                              versePickerMode === "range"
                                ? "bg-[#b7b0ff] text-[#19223c]"
                                : "text-[#ccd4ec] hover:text-white"
                            }`}
                          >
                            {locale === "ml" ? "വാക്യ ശ്രേണി (10–20)" : "Verse Range (10–20)"}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            applyPassageSelection(selectedBook.id, selectedChapter, { mode: "all" });
                            setRangeStartDraft(null);
                            setPickerOpen(false);
                          }}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                            verseSelection.mode === "all"
                              ? "border-[#b7b0ff] bg-[#b7b0ff] text-[#19223c]"
                              : "border-white/14 bg-white/[0.06] text-[#eef2ff] hover:border-[#b7b0ff]/60"
                          }`}
                        >
                          {locale === "ml" ? "മുഴുവൻ അധ്യായവും" : "Whole Chapter"}
                        </button>
                      </div>

                      {/* Range Helper Bar: Two-tap status + Direct From / To inputs */}
                      {versePickerMode === "range" && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#b7b0ff]/30 bg-[#222e4a] px-3 py-2">
                          <span className="text-xs font-medium text-[#e6c98e]">
                            {rangeStartDraft !== null
                              ? locale === "ml"
                                ? `തുടക്കം: വാ. ${rangeStartDraft} — അവസാന വാക്യം ടാപ്പ് ചെയ്യുക`
                                : `Start: v.${rangeStartDraft} — tap ending verse`
                              : locale === "ml"
                                ? "തുടക്കവും അവസാനവും ടാപ്പ് ചെയ്യുക അല്ലെങ്കിൽ താഴെ നൽകുക"
                                : "Tap start verse, then end verse (or enter below)"}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <label className="inline-flex items-center gap-1 text-[11px] text-[#b0bed8]">
                              <span>{locale === "ml" ? "മുതൽ" : "From"}</span>
                              <input
                                type="number"
                                min={1}
                                max={effectiveVerseCount}
                                value={rangeFromInput}
                                onChange={(e) => setRangeFromInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleApplyManualRange();
                                  }
                                }}
                                aria-label="From verse"
                                className="w-14 rounded-lg border border-white/15 bg-[#263354] px-2 py-1 font-mono-tabular text-xs text-[#eef2ff] focus:border-[#b7b0ff] focus:outline-none"
                              />
                            </label>
                            <span className="text-[#8e8477]">–</span>
                            <label className="inline-flex items-center gap-1 text-[11px] text-[#b0bed8]">
                              <span>{locale === "ml" ? "വരെ" : "To"}</span>
                              <input
                                type="number"
                                min={1}
                                max={effectiveVerseCount}
                                value={rangeToInput}
                                onChange={(e) => setRangeToInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleApplyManualRange();
                                  }
                                }}
                                aria-label="To verse"
                                className="w-14 rounded-lg border border-white/15 bg-[#263354] px-2 py-1 font-mono-tabular text-xs text-[#eef2ff] focus:border-[#b7b0ff] focus:outline-none"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={handleApplyManualRange}
                              className="rounded-lg bg-[#b7b0ff] px-2.5 py-1 text-xs font-semibold text-[#19223c] hover:brightness-105 cursor-pointer transition-all whitespace-nowrap"
                            >
                              {locale === "ml" ? "സജ്ജമാക്കുക" : "Apply Range"}
                            </button>
                          </div>
                        </div>
                      )}

                      {chapterVersesLoading ? (
                        <div className="flex items-center gap-2 py-5 text-xs text-[#b0bed8]">
                          <Loader2 className="h-4 w-4 animate-spin text-[#b7b0ff]" />
                          <span>
                            {locale === "ml"
                              ? `${selectedBook.nameMl} ${selectedChapter}-ലെ വാക്യങ്ങൾ തയ്യാറാക്കുന്നു...`
                              : `Loading verses for ${selectedBook.nameEn} ${selectedChapter}...`}
                          </span>
                        </div>
                      ) : (
                        <div
                          ref={pickerStepScrollRef}
                          className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto pr-1"
                        >
                          {Array.from({ length: effectiveVerseCount }, (_, idx) => idx + 1).map(
                            (v) => {
                            const isEndpoint =
                              rangeStartDraft !== null
                                ? v === rangeStartDraft
                                : verseSelection.mode === "single"
                                  ? v === verseSelection.verse
                                  : verseSelection.mode === "range"
                                    ? v === verseSelection.start || v === verseSelection.end
                                    : false;
                            const isInBetween =
                              rangeStartDraft === null &&
                              verseSelection.mode === "range" &&
                              v > verseSelection.start &&
                              v < verseSelection.end;

                            return (
                              <button
                                key={v}
                                type="button"
                                onClick={() => {
                                  if (versePickerMode === "single") {
                                    applyPassageSelection(selectedBook.id, selectedChapter, {
                                      mode: "single",
                                      verse: v,
                                    });
                                    setRangeStartDraft(null);
                                    setPickerOpen(false);
                                    return;
                                  }
                                  if (rangeStartDraft === null) {
                                    setRangeStartDraft(v);
                                    setRangeFromInput(String(v));
                                    return;
                                  }
                                  const nextSel = normalizeVerseRange(
                                    rangeStartDraft,
                                    v,
                                    effectiveVerseCount
                                  );
                                  applyPassageSelection(selectedBook.id, selectedChapter, nextSel);
                                  setRangeStartDraft(null);
                                  setPickerOpen(false);
                                }}
                                className={`min-h-[42px] rounded-xl border font-mono-tabular text-xs font-semibold cursor-pointer transition-colors ${
                                  isEndpoint
                                    ? "border-[#b7b0ff] bg-[#b7b0ff] text-[#19223c]"
                                    : isInBetween
                                      ? "border-[#b7b0ff]/55 bg-[#b7b0ff]/25 text-[#f7e7c4]"
                                      : "border-white/10 bg-[#222e4a] text-[#e9ecff] hover:border-[#b7b0ff]/60 hover:bg-white/[0.07]"
                                }`}
                              >
                                {v}
                              </button>
                            );
                          }
                        )}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
            <div className="mentor-options">
              <label>{ml?"പതിപ്പ്":"Bible version"}
              <select
                aria-label="Scripture translation"
                value={translationId}
                onChange={(e) => setTranslationId(e.target.value)}
                className="h-9 sm:h-8 w-full sm:w-auto sm:max-w-[260px] min-w-0 truncate rounded-full bg-white/[0.06] hover:bg-white/[0.1] px-3 text-xs font-medium text-[#e9ecff] focus:outline-none [&>option]:bg-[#141c31] [&>option]:text-[#eef2ff] [&>optgroup]:bg-[#141c31] [&>optgroup]:text-[#b0bed8] cursor-pointer"
              >
                <optgroup label="English Editions">
                  {TRANSLATIONS.filter((t) => t.languageCode === "en" && !t.requiresLicenseOrImport).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.fullName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Malayalam Editions (മലയാളം)">
                  {TRANSLATIONS.filter((t) => t.languageCode === "ml" && !t.requiresLicenseOrImport).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.nativeName}
                    </option>
                  ))}
                </optgroup>
              </select>
              </label>
              <label>{ml?"പഠന ഭാഷ":"Study language"}
                <select
                  aria-label="Study output language"
                  value={studyLanguage}
                  onChange={(e) => setStudyLanguage(e.target.value as Locale)}
                  className="h-9 sm:h-8 min-w-0 flex-1 sm:flex-none rounded-full bg-white/[0.06] hover:bg-white/[0.1] px-3 text-xs font-medium text-[#e9ecff] focus:outline-none [&>option]:bg-[#141c31] [&>option]:text-[#eef2ff] cursor-pointer"
                >
                  <option value="en">English</option>
                  <option value="ml">മലയാളം (Malayalam)</option>
                </select>
              </label>
              <div><small>{ml?"വിശദാംശങ്ങൾ":"Study depth"}</small>
                <div className="mentor-depth">
                  {(["concise","comprehensive"] as const).map((id,i)=>
                    <button key={id} type="button" aria-pressed={depth===id} onClick={()=>setDepth(id)}>
                      {(ml?["ചുരുക്കം","വിശദം"]:["Quick","Detailed"])[i]}
                    </button>)}
                </div>
              </div>
            </div>
            <div className="mentor-run">
                <VoiceMicButton
                  locale={studyLanguage}
                  compact
                  onTranscript={(text) => {
                    setError(null);
                    handleVoiceTranscript(text);
                  }}
                  onError={(msg) => setError(msg)}
              />
            <button
              type="submit"
              disabled={loading || isStreaming || !queryOrRef.trim()}
              className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#d8d5ff] via-[#b7b0ff] to-[#877afb] pl-4 pr-2 py-1.5 text-xs sm:text-sm font-semibold text-[#19223c] shadow-[0_10px_24px_-10px_rgba(212,180,123,0.5)] hover:brightness-105 disabled:opacity-60 cursor-pointer whitespace-nowrap transition-all"
            >
              {loading || isStreaming ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {locale === "ml"
                      ? `തയ്യാറാക്കുന്നു${elapsedSec > 0 ? ` (${elapsedSec}s)` : ""}`
                      : `Generating${elapsedSec > 0 ? ` (${elapsedSec}s)` : "..."}`}
                  </span>
                </>
              ) : (
                <>
                  <span>{copy.generateBtn}</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#19223c] text-[#eef2ff]">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </>
              )}
            </button>
          </div>

        {error && (
          <div className="relative z-10 rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-rose-200">
            <span className="flex-1 min-w-[200px] leading-relaxed">{error}</span>
            {queryOrRef.trim() && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void runStudyGeneration()}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/35 bg-rose-200/15 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-200/25 cursor-pointer shrink-0 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "ml" ? "വീണ്ടും ശ്രമിക്കുക" : "Retry"}</span>
              </button>
            )}
          </div>
        )}
          </form>
          <aside>
            {entryType==="passage" ? <>
              <small><BookOpen/>{ml?"തിരുവചനം":"Passage preview"} · {edition?.code}</small>
              <h2>{passage}</h2>
              <blockquote lang={edition?.languageCode}>{excerpt || "…"}</blockquote>
              <button onClick={()=>onOpenBibleRef(selectedBook.slug,selectedChapter,firstVerse)}>{ml?"ബൈബിൾ വായിക്കുക":"Open in Bible"}<ArrowUpRight/></button>
            </> : <>
              <small><Languages/>{ml?"ഉദാഹരണങ്ങൾ":"Try a suggestion"}</small>
              {CURATED_STUDY_PATHWAYS.filter(p=>p.entryType===entryType).map(p=>
                <button key={p.id} onClick={()=>chooseGuide(p)}>{ml?p.titleMl:p.titleEn}<ArrowUpRight/></button>)}
            </>}
          </aside>
        </div>
        {!study && <section className="mentor-guides no-print">
          <h2>{ml?"പഠന മാർഗങ്ങൾ":"Guided studies"}</h2>
          <div>{CURATED_STUDY_PATHWAYS.map((path,i)=>
            <button key={path.id} onClick={()=>chooseGuide(path)} disabled={loading || isStreaming}>
              <img src={images[i]} alt=""/>
              <small>{ml?path.categoryMl:path.categoryEn}</small>
              <strong>{ml?path.titleMl:path.titleEn}</strong><ArrowUpRight/>
            </button>)}</div>
        </section>}
      {/* Complete Rendered 20-Section Study Output */}
      {study && (
        <StudyReportView
          study={study}
          locale={locale}
          isStreaming={isStreaming}
          saved={saved}
          onSaveToLibrary={handleSaveToLibrary}
        />
      )}
      </div>
    </div>
  );
}
