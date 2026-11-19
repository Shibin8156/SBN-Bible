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
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  Download,
  GitBranch,
  GraduationCap,
  Languages,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Printer,
  Scale,
  SlidersHorizontal,
  StickyNote,
  Sun,
  Upload,
  User,
  Volume2,
  Square,
  X,
} from "lucide-react";

interface Props {
  locale: Locale;
  theme: ThemeMode;
  onToggleTheme: () => void;
  bookSlug: string;
  chapter: number;
  highlightVerse?: number;
  onChangeLocation: (bookSlug: string, chapter: number) => void;
  onOpenStudyMentor: (verseKeys: string[], translationId: string) => void;
  onOpenOriginalLang: (verseKey: string) => void;
  onOpenCrossRefs: (verseKey: string) => void;
  onOpenCharacterProfile: (charId: string) => void;
  onOpenPlaceProfile: (placeId: string) => void;
  onOpenMeasurementProfile?: (unitId: string, returnContext?: ReturnPassageContext) => void;
}

const HIGHLIGHT_CLASSES: Record<HighlightRecord["color"], string> = {
  amber: "bg-amber-300/35 dark:bg-amber-400/18",
  sage: "bg-emerald-300/35 dark:bg-emerald-400/18",
  sky: "bg-sky-300/35 dark:bg-sky-400/18",
  rose: "bg-rose-300/35 dark:bg-rose-400/18",
};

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
  onOpenMeasurementProfile,
}: Props) {
  const copy = UI_COPY[locale].reader;
  const currentBook: CanonBook = useMemo(
    () => findBookBySlugOrQuery(bookSlug) || CANON_66.find((b) => b.id === "JHN")!,
    [bookSlug]
  );

  const [primaryId, setPrimaryId] = useState<string>(locale === "ml" ? "ml-irvmal" : "en-web");
  const [compareId, setCompareId] = useState<string | null>(locale === "ml" ? "en-web" : "ml-irvmal");
  const [versesByTrans, setVersesByTrans] = useState<Record<string, VerseEntry[]>>({});
  const [metaByTrans, setMetaByTrans] = useState<Record<string, { sourceNote: string; requiresLicenseOrImport?: boolean }>>({});
  const [loading, setLoading] = useState(false);

  // Reader Comfort State
  const [fontSize, setFontSize] = useState(19);
  const [showVerseNumbers, setShowVerseNumbers] = useState(true);
  const [showHeadings, setShowHeadings] = useState(true);
  const [showBookPicker, setShowBookPicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [distractionFree, setDistractionFree] = useState(false);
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

  // Audio Read-Aloud State (Web Speech API)
  const [speaking, setSpeaking] = useState(false);
  const [speakingVerse, setSpeakingVerse] = useState<number | null>(null);
  const [speechRate, setSpeechRate] = useState(1);
  const speechCancelledRef = useRef(false);

  const activeIds = useMemo(
    () => (compareId && compareId !== primaryId ? [primaryId, compareId] : [primaryId]),
    [primaryId, compareId]
  );

  // Sync reading position & fetch chapter data (with offline Dexie cache fallback)
  useEffect(() => {
    let cancelled = false;
    setSelectedVerses(highlightVerse ? [highlightVerse] : []);
    setShowNoteEditor(false);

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
  }, [currentBook.id, currentBook.slug, chapter, primaryId, compareId, activeIds, highlightVerse]);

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

  function handleQuickJump(e: React.FormEvent) {
    e.preventDefault();
    const match = quickJump.trim().match(/^(.+?)\s+(\d+)(?::(\d+))?$/);
    if (!match) return;
    const found = findBookBySlugOrQuery(match[1]);
    if (found) {
      const targetCh = Math.min(found.chapterCount, Math.max(1, parseInt(match[2], 10)));
      onChangeLocation(found.slug, targetCh);
      setQuickJump("");
      setShowBookPicker(false);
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
    <div
      className={
        distractionFree
          ? "fixed inset-0 z-50 overflow-y-auto bg-[#efeae1] dark:bg-[#12100e] transition-colors duration-300"
          : ""
      }
    >
      {/* Reader Workspace Toolbar */}
      <div
        className={`no-print sticky ${
          distractionFree ? "top-0" : "top-16"
        } z-30 border-b border-[#1b1815]/10 dark:border-white/10 bg-[#f3efe8]/88 dark:bg-[#12100e]/88 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_6px_22px_-12px_rgba(27,24,21,0.12)]`}
      >
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8 py-2 sm:py-2.5">
          {/* Book + Chapter Navigator */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setShowBookPicker((s) => !s);
                setShowSettings(false);
              }}
              className="flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b] max-w-[175px] sm:max-w-none shrink-0 cursor-pointer transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#9a743b] dark:text-[#d4b47b] shrink-0" aria-hidden="true" />
              <span className="tabular-nums truncate">
                {bookDisplayName} {chapter}
              </span>
            </button>

            <div className="flex items-center rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] overflow-hidden shrink-0">
              <button
                type="button"
                disabled={chapter <= 1}
                onClick={() => onChangeLocation(currentBook.slug, chapter - 1)}
                aria-label="Previous chapter"
                className="p-1.5 px-2 sm:px-2.5 text-[#1b1815] dark:text-[#f4efe6] disabled:opacity-35 hover:bg-[#eae3d7] dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="h-4 w-px bg-[#1b1815]/12 dark:bg-white/12" />
              <button
                type="button"
                disabled={chapter >= currentBook.chapterCount}
                onClick={() => onChangeLocation(currentBook.slug, chapter + 1)}
                aria-label="Next chapter"
                className="p-1.5 px-2 sm:px-2.5 text-[#1b1815] dark:text-[#f4efe6] disabled:opacity-35 hover:bg-[#eae3d7] dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Translation, Parallel Compare & Comfort Controls */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <select
              aria-label="Primary translation"
              value={primaryId}
              onChange={(e) => setPrimaryId(e.target.value)}
              className="max-w-[140px] sm:max-w-none truncate rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] px-3 sm:px-3.5 py-1.5 text-xs font-medium text-[#1b1815] dark:text-[#f4efe6] focus:border-[#9a743b] focus:outline-none"
            >
              {TRANSLATIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} — {t.nativeName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setCompareId((c) => (c ? null : primaryId.startsWith("ml-") ? "en-web" : "ml-irvmal"))
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                compareId
                  ? "border-[#1b1815] bg-[#1b1815] text-[#f3efe8] shadow-sm dark:border-[#f3efe8] dark:bg-[#f3efe8] dark:text-[#1b1815]"
                  : "border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]"
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{compareId ? copy.stopCompare : copy.compare}</span>
            </button>

            {compareId && (
              <select
                aria-label="Comparison translation"
                value={compareId}
                onChange={(e) => setCompareId(e.target.value)}
                className="max-w-[88px] sm:max-w-none truncate rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#1b1815] dark:text-[#f4efe6] focus:border-[#9a743b] focus:outline-none"
              >
                {TRANSLATIONS.filter((t) => t.id !== primaryId).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleToggleSpeech}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                speaking
                  ? "border-[#9a743b] bg-[#9a743b] text-[#faf7f2] dark:border-[#c7a46b] dark:bg-[#c7a46b] dark:text-[#12100e]"
                  : "border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]"
              }`}
            >
              {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copy.audioListen}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSettings((s) => !s);
                setShowBookPicker(false);
              }}
              aria-label={copy.settings}
              className={`rounded-full border p-2 cursor-pointer transition-colors ${
                showSettings
                  ? "border-[#9a743b] bg-[#9a743b]/12 text-[#9a743b] dark:text-[#d4b47b]"
                  : "border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark mode"
              className="rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] p-2 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-[#d4b47b]" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print chapter"
              className="hidden sm:inline-flex rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] p-2 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
            >
              <Printer className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setDistractionFree((d) => !d)}
              aria-label={distractionFree ? copy.exitFullscreen : copy.distractionFree}
              className="rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/92 dark:bg-[#1c1916] p-2 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
            >
              {distractionFree ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Reading Settings Drawer */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/96 dark:bg-[#1c1916]/96 px-4 sm:px-6"
            >
              <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 py-3.5 text-xs">
                <div className="flex flex-wrap items-center gap-5">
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

        {/* 66-Book + Chapter Picker Drawer */}
        <AnimatePresence>
          {showBookPicker && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="border-t border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/96 dark:bg-[#1c1916]/96 backdrop-blur-xl px-4 sm:px-6 py-5 shadow-2xl max-h-[72vh] overflow-y-auto"
            >
              <div className="mx-auto max-w-[1280px] space-y-5">
                <form onSubmit={handleQuickJump} className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    value={quickJump}
                    onChange={(e) => setQuickJump(e.target.value)}
                    placeholder={copy.quickJumpPlaceholder}
                    className="flex-1 rounded-full border border-[#1b1815]/15 dark:border-white/15 bg-[#f3efe8] dark:bg-[#12100e] px-4 py-2 text-sm text-[#1b1815] dark:text-[#f4efe6] placeholder:text-[#6b6257] focus:border-[#9a743b] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#1b1815] dark:bg-[#f3efe8] px-5 py-2 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] cursor-pointer hover:opacity-90"
                  >
                    Go
                  </button>
                </form>

                <div className="grid gap-6 md:grid-cols-2">
                  {(["OT", "NT"] as const).map((testament) => (
                    <div key={testament}>
                      <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#6b6257] dark:text-[#a99f92]">
                        {testament === "OT" ? copy.oldTestament : copy.newTestament}
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                        {CANON_66.filter((b) => b.testament === testament).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              onChangeLocation(b.slug, 1);
                              setShowBookPicker(false);
                            }}
                            className={`rounded-xl px-2.5 py-1.5 text-left text-xs cursor-pointer transition-colors ${
                              b.id === currentBook.id
                                ? "bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815] font-semibold"
                                : "hover:bg-[#eae3d7] dark:hover:bg-white/10 text-[#1b1815] dark:text-[#e6dfd4]"
                            }`}
                          >
                            {locale === "ml" ? b.nameMl : b.nameEn}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#1b1815]/10 dark:border-white/10 pt-4">
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#6b6257] dark:text-[#a99f92]">
                    {bookDisplayName} — Chapters ({currentBook.chapterCount})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: currentBook.chapterCount }, (_, idx) => idx + 1).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          onChangeLocation(currentBook.slug, c);
                          setShowBookPicker(false);
                        }}
                        className={`h-8 w-9 rounded-xl text-xs font-medium font-mono-tabular tabular-nums cursor-pointer transition-colors ${
                          c === chapter
                            ? "bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815] font-semibold"
                            : "border border-[#1b1815]/12 dark:border-white/12 hover:border-[#9a743b] dark:hover:border-[#d4b47b]"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main Scripture Reading Canvas */}
      <article
        className={`mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-36 md:pb-24 transition-all ${
          distractionFree && activeIds.length === 1 ? "max-w-3xl" : "max-w-[1280px]"
        }`}
      >
        <header className="mb-6 sm:mb-8 border-b border-[#1b1815]/10 dark:border-white/10 pb-5 sm:pb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a743b] dark:text-[#d4b47b]">
              {currentBook.testament === "OT" ? copy.oldTestament : copy.newTestament} · {currentBook.category.replace(/_/g, " ")}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#1b1815] dark:text-[#f4efe6] mt-1 tabular-nums tracking-tight">
              {bookDisplayName} {chapter}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onOpenStudyMentor([`${currentBook.id}.${chapter}.1`], primaryId)}
            className="no-print inline-flex items-center gap-2 rounded-full border border-[#1b1815]/15 dark:border-white/15 bg-[#faf7f2] dark:bg-[#1c1916] pl-4 pr-2 py-1.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
          >
            <span>{copy.studyMentor}</span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815]">
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </button>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-[#6b6257] dark:text-[#a99f92] gap-2.5">
            <Loader2 className="h-5 w-5 animate-spin text-[#9a743b] dark:text-[#d4b47b]" />
            <span className="text-sm font-medium">Loading Scripture...</span>
          </div>
        ) : verseNumbers.length === 0 ? (
          <div className="surface-panel rounded-2xl p-8 text-center space-y-3">
            <p className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {metaByTrans[primaryId]?.requiresLicenseOrImport
                ? `${TRANSLATIONS.find((t) => t.id === primaryId)?.code || primaryId} requires a licensed API key or local pack`
                : "Chapter not yet cached for this translation"}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
              SBN BIBLE never invents or scrapes copyrighted Scripture text.{" "}
              {metaByTrans[primaryId]?.requiresLicenseOrImport
                ? "Configure API_BIBLE_KEY in AI Studio Secrets for live licensed NKJV, MSG, or MALOVBSI access, or import your licensed JSON pack in Display Settings. Open-licensed WEB, KJV, IRVMAL, and ML-1910 load all 1,189 chapters immediately."
                : "Switch to WEB, KJV, IRVMAL, or ML-1910 to read all 1,189 chapters, or import a local JSON pack in Display Settings."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Parallel Headers & Unloaded Column Notice */}
            {activeIds.length > 1 && (
              <div className="hidden md:grid grid-cols-2 gap-8 border-b border-[#1b1815]/10 dark:border-white/10 pb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#6b6257] dark:text-[#a99f92]">
                {activeIds.map((tId) => {
                  const meta = TRANSLATIONS.find((t) => t.id === tId);
                  return <div key={tId}>{meta?.nativeName || tId}</div>;
                })}
              </div>
            )}

            {activeIds.some((tId) => (versesByTrans[tId]?.length || 0) === 0 && metaByTrans[tId]?.requiresLicenseOrImport) && (
              <div className="surface-panel rounded-2xl px-4 py-3 text-xs text-[#574f46] dark:text-[#c7bfb4]">
                {activeIds
                  .filter((tId) => (versesByTrans[tId]?.length || 0) === 0 && metaByTrans[tId]?.requiresLicenseOrImport)
                  .map((tId) => TRANSLATIONS.find((t) => t.id === tId)?.code || tId)
                  .join(", ")}{" "}
                is a copyrighted edition. Add <span className="font-mono-tabular font-semibold">API_BIBLE_KEY</span> in AI Studio Secrets or import a licensed JSON pack in Display Settings.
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
                  className={`cursor-pointer rounded-2xl px-4 py-2.5 transition-all ${
                    hl ? HIGHLIGHT_CLASSES[hl] : ""
                  } ${
                    isSpoken
                      ? "ring-2 ring-[#c7a46b]/90 bg-[#c7a46b]/14 dark:bg-[#d4b47b]/16 shadow-[0_8px_24px_-10px_rgba(154,116,59,0.35)]"
                      : isSelected
                        ? "ring-1 ring-[#9a743b]/60 bg-[#9a743b]/8 dark:bg-[#c7a46b]/12"
                        : "hover:bg-[#faf7f2]/75 dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <div
                    className={`grid gap-4 md:gap-8 ${
                      activeIds.length > 1 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 max-w-3xl"
                    }`}
                  >
                    {activeIds.map((tId) => {
                      const entry = lookupMap.get(`${tId}:${vNum}`);
                      const isMl = tId.startsWith("ml");
                      const colEmpty = (versesByTrans[tId]?.length || 0) === 0;
                      return (
                        <div key={tId}>
                          {showHeadings && entry?.sectionHeading && (
                            <h2 className="mb-1.5 text-sm font-semibold text-[#9a743b] dark:text-[#d4b47b]">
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
                              <sup className="mr-1.5 font-mono-tabular text-xs font-semibold text-[#9a743b]/85 dark:text-[#d4b47b]/85 select-none inline-flex items-center gap-1">
                                {isSpoken && tId === primaryId && (
                                  <Volume2 className="h-3 w-3 text-[#9a743b] dark:text-[#d4b47b] animate-pulse" aria-hidden="true" />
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

        {/* License Attribution Footer */}
        <footer className="mt-12 border-t border-[#1b1815]/10 dark:border-white/10 pt-4 text-xs text-[#6b6257] dark:text-[#a99f92] space-y-1">
          {activeIds.map((tId) => {
            const meta = TRANSLATIONS.find((t) => t.id === tId);
            return meta ? <p key={tId}>{meta.copyrightNotice}</p> : null;
          })}
        </footer>
      </article>

      {/* Interactive Verse Overlay Stack: Entity Overview Popup + Multi-Verse Action Bar */}
      <AnimatePresence>
        {selectedVerses.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="no-print fixed bottom-[68px] md:bottom-5 inset-x-0 z-40 mx-auto max-w-3xl px-3 sm:px-4 flex flex-col gap-2.5 pointer-events-none"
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
                <div className="pointer-events-auto surface-panel max-h-[42vh] sm:max-h-[45vh] overflow-y-auto rounded-[22px] sm:rounded-[24px] p-3.5 sm:p-5 shadow-2xl shadow-black/25 border border-[#1b1815]/12 dark:border-white/14">
                  <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#1b1815]/10 dark:border-white/10">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                          isChar
                            ? "bg-[#9a743b]/14 text-[#9a743b] dark:text-[#d4b47b]"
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
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92] truncate">
                        {locale === "ml"
                          ? `${selectedRefLabel} — കണ്ടെത്തിയ പരാമർശങ്ങൾ (${selectedEntities.length})`
                          : `Mentioned in ${selectedRefLabel} (${selectedEntities.length})`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDismissedEntityKey(selectedVerseSignature)}
                      aria-label="Dismiss overview popup"
                      className="rounded-full p-1 text-[#6b6257] hover:bg-[#eae3d7] dark:hover:bg-white/10 hover:text-[#1b1815] dark:hover:text-white cursor-pointer transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {selectedEntities.length > 1 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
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
                            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                              selected
                                ? item.kind === "measurement"
                                  ? "bg-[#0d9488] text-white"
                                  : "bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815]"
                                : "bg-[#eae3d7]/75 dark:bg-white/8 text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#eae3d7] dark:hover:bg-white/14"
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

                  <div className="mt-3 flex items-start gap-3 sm:gap-3.5">
                    {isMeasure ? (
                      <div className="h-16 w-16 sm:h-24 sm:w-24 shrink-0 rounded-2xl border border-[#0d9488]/30 bg-gradient-to-br from-[#0d9488]/15 via-[#faf7f2] to-[#c7a46b]/18 dark:from-[#0d9488]/20 dark:via-[#1c1916] dark:to-[#d4b47b]/14 flex flex-col items-center justify-center p-1.5 sm:p-2 text-center">
                        <Scale className="h-4 w-4 sm:h-5 sm:w-5 text-[#0f766e] dark:text-[#2dd4bf] mb-0.5 sm:mb-1" />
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
                        className="h-16 w-16 sm:h-24 sm:w-24 shrink-0 rounded-2xl object-cover border border-[#1b1815]/10 dark:border-white/12 bg-[#eae3d7] dark:bg-[#26221d]"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-[0.14em] truncate ${
                          isMeasure
                            ? "text-[#0f766e] dark:text-[#2dd4bf]"
                            : "text-[#9a743b] dark:text-[#d4b47b]"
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
                            : "text-[#6b6257] dark:text-[#a99f92]"
                        }`}
                      >
                        {subtitle}
                      </p>
                      <p className="text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed line-clamp-3">
                        {summary}
                      </p>
                      <div className="pt-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-[11px] text-[#6b6257] dark:text-[#a99f92] truncate">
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
                          className={`inline-flex w-full sm:w-auto justify-center items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold hover:opacity-90 cursor-pointer transition-opacity ${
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

            <div className="pointer-events-auto surface-panel rounded-[22px] sm:rounded-[24px] p-3 sm:p-4 shadow-2xl shadow-black/25">
              <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                <span className="font-mono-tabular text-[#9a743b] dark:text-[#d4b47b]">{selectedRefLabel}</span>
                <button
                  type="button"
                  onClick={() => setSelectedVerses([])}
                  className="text-[#6b6257] hover:text-[#1b1815] dark:hover:text-[#f4efe6] cursor-pointer"
                >
                  {copy.clear}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(["amber", "sage", "sky", "rose"] as const).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleHighlight(color)}
                    aria-label={`Highlight ${color}`}
                    className={`h-6 w-6 rounded-full border border-[#1b1815]/20 dark:border-white/20 cursor-pointer transition-transform hover:scale-110 ${HIGHLIGHT_CLASSES[color]}`}
                  />
                ))}

                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  className="inline-flex items-center gap-1 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/85 dark:bg-white/6 px-3 py-1.5 text-xs font-medium hover:border-[#9a743b] cursor-pointer transition-colors"
                >
                  <Bookmark className="h-3.5 w-3.5" /> {copy.bookmark}
                </button>

                <button
                  type="button"
                  onClick={() => setShowNoteEditor((s) => !s)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/85 dark:bg-white/6 px-3 py-1.5 text-xs font-medium hover:border-[#9a743b] cursor-pointer transition-colors"
                >
                  <StickyNote className="h-3.5 w-3.5" /> {copy.note}
                </button>

                <button
                  type="button"
                  onClick={handleCopySelected}
                  className="inline-flex items-center gap-1 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/85 dark:bg-white/6 px-3 py-1.5 text-xs font-medium hover:border-[#9a743b] cursor-pointer transition-colors"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? copy.copied : copy.copy}
                </button>

                {hasWordStudy && firstSelectedKey && (
                  <button
                    type="button"
                    onClick={() => onOpenOriginalLang(firstSelectedKey)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/85 dark:bg-white/6 px-3 py-1.5 text-xs font-medium hover:border-[#9a743b] cursor-pointer transition-colors"
                  >
                    <Languages className="h-3.5 w-3.5" /> {copy.originalLang}
                  </button>
                )}

                {hasCrossRefs && firstSelectedKey && (
                  <button
                    type="button"
                    onClick={() => onOpenCrossRefs(firstSelectedKey)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/85 dark:bg-white/6 px-3 py-1.5 text-xs font-medium hover:border-[#9a743b] cursor-pointer transition-colors"
                  >
                    <GitBranch className="h-3.5 w-3.5" /> {copy.crossRefs}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenStudyMentor(selectedKeys, primaryId)}
                  className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1b1815] dark:bg-[#f3efe8] px-4 py-1.5 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] shadow-md hover:opacity-90 cursor-pointer transition-opacity"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>{copy.studyMentor}</span>
                </button>
              </div>

              {showNoteEditor && (
                <div className="mt-3 flex flex-wrap sm:flex-nowrap items-center gap-2 border-t border-[#1b1815]/10 dark:border-white/10 pt-3">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder={
                      locale === "ml"
                        ? "പഠന കുറിപ്പ് എഴുതുക അല്ലെങ്കിൽ സംസാരിക്കുക..."
                        : "Write or dictate a private study note..."
                    }
                    className="min-w-[160px] flex-1 rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#f3efe8] dark:bg-[#12100e] px-3.5 sm:px-4 py-1.5 text-sm text-[#1b1815] dark:text-[#f4efe6] focus:border-[#9a743b] focus:outline-none"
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
                    className="rounded-full bg-[#9a743b] dark:bg-[#c7a46b] px-4 py-1.5 text-xs font-semibold text-[#faf7f2] dark:text-[#12100e] cursor-pointer whitespace-nowrap"
                  >
                    Save Note
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Floating Bottom Reading Dock — Smoked Espresso Island */}
      <AnimatePresence>
        {selectedVerses.length === 0 && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="no-print fixed bottom-[68px] md:bottom-5 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-1rem)]"
          >
            <div className="rounded-full bg-[#1c1916]/92 dark:bg-[#26221d]/94 text-[#f4efe6] border border-white/14 backdrop-blur-xl px-2 sm:px-2.5 py-1.5 flex items-center gap-1 sm:gap-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.5)]">
              <button
                type="button"
                disabled={chapter <= 1}
                onClick={() => onChangeLocation(currentBook.slug, chapter - 1)}
                aria-label="Previous chapter"
                className="rounded-full p-2 text-[#d6cec2] hover:text-white hover:bg-white/10 disabled:opacity-35 cursor-pointer transition-colors shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowBookPicker((s) => !s);
                  setShowSettings(false);
                }}
                className="px-2.5 sm:px-3.5 py-1 rounded-full text-xs font-semibold text-[#f4efe6] hover:bg-white/10 cursor-pointer transition-colors tabular-nums max-w-[140px] sm:max-w-none truncate"
              >
                {bookDisplayName} {chapter}
                {speaking && speakingVerse !== null && (
                  <span className="ml-1.5 font-mono-tabular text-[11px] text-[#d4b47b]">
                    · v{speakingVerse}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleSpeech}
                aria-label={speaking ? "Stop reading aloud" : copy.audioListen}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  speaking
                    ? "bg-[#c7a46b] text-[#12100e]"
                    : "text-[#d6cec2] hover:text-white hover:bg-white/10"
                }`}
              >
                {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setDistractionFree((d) => !d)}
                aria-label={distractionFree ? copy.exitFullscreen : copy.distractionFree}
                className={`rounded-full p-1.5 cursor-pointer transition-colors ${
                  distractionFree
                    ? "bg-[#f3efe8] text-[#1b1815]"
                    : "text-[#d6cec2] hover:text-white hover:bg-white/10"
                }`}
              >
                {distractionFree ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                disabled={chapter >= currentBook.chapterCount}
                onClick={() => onChangeLocation(currentBook.slug, chapter + 1)}
                aria-label="Next chapter"
                className="rounded-full p-2 text-[#d6cec2] hover:text-white hover:bg-white/10 disabled:opacity-35 cursor-pointer transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
