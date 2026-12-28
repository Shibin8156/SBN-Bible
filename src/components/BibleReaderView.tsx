import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CanonBook, Locale, ThemeMode, VerseEntry } from "../types/bible";
import { CANON_66, TRANSLATIONS, findBookBySlugOrQuery } from "../data/canon";
import { UI_COPY } from "../data/i18n";
import { offlineDb, type HighlightRecord } from "../lib/offline-db";
import { CURATED_CHAPTERS } from "../data/scripture-corpus";
import { cacheBookOffline } from "../lib/pwa-scripture-cache";
import {
  clearChapterMemoryCache,
  fetchBibleChapterOfflineAware,
  getCachedBibleChapterSync,
  prefetchBibleChapter,
} from "../lib/local-api";
import { buildNearbyPrefetchTargets } from "../lib/chapter-cache";
import { parseImportedBibleFile } from "../lib/bsi-bible-parser";
import { ORIGINAL_WORDS_DATA } from "../data/original-words";
import { CROSS_REFERENCES_DATA } from "../data/cross-references";
import {
  extractEntitiesFromTexts,
  getCharacterById,
  getPlaceById,
  parseStudyLinksMode,
  STUDY_LINKS_MODE_STORAGE_KEY,
  tokenizeVerseWithStudyMode,
  type StudyLinksMode,
  type VerseToken,
} from "../lib/verse-entities";
import { getMeasurementById } from "../data/measurements";
import type { ReturnPassageContext } from "../types/measurements";
import {
  AUDIO_BIBLE_PREFS_STORAGE_KEY,
  AUDIO_TONE_PRESETS,
  clampAudioSpeed,
  DEFAULT_AUDIO_BIBLE_PREFS,
  getAudioVoicePreset,
  parseAudioBiblePrefs,
  type AudioBiblePreferences,
  type AudioReadingTone,
  type AudioVoiceId,
} from "../lib/audio-bible";
import { ContinuousAudioPlayer } from "../lib/continuous-audio-player";
import {
  AUDIO_PLAYBACK_MODE_STORAGE_KEY,
  AudioMediaSessionController,
  formatLockScreenMetadata,
  loadAudioResumeBookmark,
  parseAudioPlaybackMode,
  saveAudioResumeBookmark,
  type AudioPlaybackMode,
  type AudioResumeBookmark,
} from "../lib/audio-media-session";
import { VoiceMicButton } from "./VoiceMicButton";
import {
  VERSE_HIGHLIGHT_CLASS_MAP,
  VERSE_HIGHLIGHT_SWATCHES,
  getBookCategoryTheme,
} from "../lib/bible-themes";
import { useMalayalamFont } from "../hooks/useMalayalamFont";
import { useOfflineBundles } from "../hooks/useOfflineBundles";
import { DEFAULT_MALAYALAM_FONT_ID } from "../lib/malayalam-font";
import {
  buildPickerCacheKey,
  getEstimatedVerseCountFallback,
  resolveVerseNumbersForPicker,
  type ReaderPickerStep,
} from "../lib/verse-navigation";
import {
  INITIAL_SCROLL_HIDE_STATE,
  nextScrollHideState,
} from "../lib/scroll-hide";
import {
  MOBILE_VIEWPORT_MAX_WIDTH,
  detectChapterSwipeDirection,
  estimateSpeechTimeline,
  getAdjacentChapter,
  isMobileViewportWidth,
  loadLastReadingState,
  loadRecentPassages,
  nextMobileEntityDetailState,
  recordRecentPassage,
  resolveSeekVerseIndex,
  saveLastReadingState,
  shouldUseNativeBookNames,
  type RecentPassageEntry,
} from "../lib/reader-helpers";
import { ReaderBooksDrawer } from "./reader/ReaderBooksDrawer";
import { ReaderVersionsSheet } from "./reader/ReaderVersionsSheet";
import {
  ReaderAudioPlayerSheet,
  ReaderBottomCapsule,
  ReaderFloatingAudioDock,
  ReaderPocketModeOverlay,
} from "./reader/ReaderAudioPlayer";
import { ReaderColorControls } from "./reader/ReaderColorControls";
import { BibleSettingsDrawer, type BibleSettingsTabId } from "./reader/BibleSettingsDrawer";
import {
  getEntityChipLabel,
  VerseEntityOverviewBody,
} from "./reader/VerseEntityOverviewBody";
import { VerseComparePanel } from "./reader/VerseComparePanel";
import { VerseRelatedPanel } from "./reader/VerseRelatedPanel";
import { VerseImageStudioModal } from "./reader/VerseImageStudioModal";
import { getBidirectionalCuratedRefs } from "../lib/verse-actions-helpers";
import {
  DEFAULT_READER_APPEARANCE,
  parseReaderAppearance,
  READER_APPEARANCE_STORAGE_KEY,
  resolveReaderColors,
  type ReaderAppearancePreference,
} from "../lib/reader-appearance";
import {
  DEFAULT_BIBLE_READER_SETTINGS,
  formatCopiedScripture,
  loadBibleReaderSettings,
  resolveBibleTypographyTokens,
  saveBibleReaderSettings,
  type BibleReaderSettings,
} from "../lib/reader-settings";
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
  GitBranch,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Languages,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Palette,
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
import {
  getAdjacentSceneInChapter,
  getChapterScenes,
  getSceneAnchoredBeforeVerse,
  type PassageScene,
} from "../lib/passage-scenes";
import {
  ChapterVisualBanner,
  PassageSceneInlinePlate,
  PassageSceneLightbox,
} from "./PassageSceneBlocks";

interface Props {
  locale: Locale;
  theme: ThemeMode;
  onToggleTheme: () => void;
  bookSlug: string;
  chapter: number;
  highlightVerse?: number;
  resumeVerse?: number;
  onChangeLocation: (bookSlug: string, chapter: number, verse?: number) => void;
  onTranslationChange?: (translationId: string) => void;
  onOpenStudyMentor: (verseKeys: string[], translationId: string) => void;
  onOpenOriginalLang: (verseKey: string) => void;
  onOpenCrossRefs: (verseKey: string) => void;
  onOpenCharacterProfile: (charId: string) => void;
  onOpenPlaceProfile: (placeId: string) => void;
  onOpenAtlasPlace?: (placeId: string) => void;
  onOpenMeasurementProfile?: (unitId: string, returnContext?: ReturnPassageContext) => void;
  onOpenPatterns?: () => void;
  onChromeHiddenChange?: (hidden: boolean) => void;
}

const VALID_TRANSLATION_ID_SET = new Set(TRANSLATIONS.map((t) => t.id));

export function BibleReaderView({
  locale,
  theme,
  onToggleTheme,
  bookSlug,
  chapter,
  highlightVerse,
  resumeVerse,
  onChangeLocation,
  onTranslationChange,
  onOpenStudyMentor,
  onOpenOriginalLang,
  onOpenCrossRefs,
  onOpenCharacterProfile,
  onOpenPlaceProfile,
  onOpenAtlasPlace,
  onOpenMeasurementProfile,
  onOpenPatterns,
  onChromeHiddenChange,
}: Props) {
  const { status: offlineStatus } = useOfflineBundles();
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

  const [savedInitialState] = useState(() =>
    loadLastReadingState(CANON_66, VALID_TRANSLATION_ID_SET)
  );
  const [primaryId, setPrimaryId] = useState<string>(
    () => savedInitialState?.primaryId || "ml-irvmal"
  );
  const [compareId, setCompareId] = useState<string | null>(
    () => savedInitialState?.compareId || null
  );
  const currentReadingVerseRef = useRef<number>(
    highlightVerse || resumeVerse || 1
  );
  const lastSavedChapterKeyRef = useRef<string>(`${currentBook.id}:${chapter}`);
  const appliedResumeKeyRef = useRef<string | null>(null);
  const [versesByTransState, setVersesByTransState] = useState<Record<string, VerseEntry[]>>({});
  const [metaByTransState, setMetaByTransState] = useState<Record<string, { sourceNote: string; requiresLicenseOrImport?: boolean }>>({});
  const [resolvedChapterKey, setResolvedChapterKey] = useState<string | null>(null);
  const [importNonce, setImportNonce] = useState(0);

  const activeIds = useMemo(
    () => (compareId && compareId !== primaryId ? [primaryId, compareId] : [primaryId]),
    [primaryId, compareId]
  );

  const activeChapterKey = `${currentBook.id}:${chapter}:${activeIds.join(",")}:${importNonce}`;

  const syncChapterHit = useMemo(
    () => getCachedBibleChapterSync(currentBook.id, chapter, activeIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentBook.id, chapter, activeIds, importNonce]
  );

  const versesByTrans = useMemo(() => {
    if (!syncChapterHit.hasAll) return versesByTransState;
    const map: Record<string, VerseEntry[]> = {};
    for (const tId of activeIds) {
      map[tId] = syncChapterHit.translations[tId]?.verses || [];
    }
    return map;
  }, [syncChapterHit, activeIds, versesByTransState]);

  const metaByTrans = useMemo(() => {
    if (!syncChapterHit.hasAll) return metaByTransState;
    const map: Record<string, { sourceNote: string; requiresLicenseOrImport?: boolean }> = {};
    for (const tId of activeIds) {
      const tr = syncChapterHit.translations[tId];
      map[tId] = {
        sourceNote: tr?.sourceNote || "",
        requiresLicenseOrImport: tr?.requiresLicenseOrImport,
      };
    }
    return map;
  }, [syncChapterHit, activeIds, metaByTransState]);

  const loading = !syncChapterHit.hasAll && resolvedChapterKey !== activeChapterKey;

  // Reader Comfort & Study Settings State
  const [readerSettings, setReaderSettings] = useState<BibleReaderSettings>(() =>
    loadBibleReaderSettings()
  );
  const [settingsTab, setSettingsTab] = useState<BibleSettingsTabId>("appearance");
  const fontSize = readerSettings.fontSize;
  const showVerseNumbers = readerSettings.verseNumbersStyle !== "hidden";
  const showHeadings = readerSettings.showHeadings;
  const typographyTokens = useMemo(
    () => resolveBibleTypographyTokens(readerSettings),
    [readerSettings]
  );
  const updateReaderSettings = useCallback((patch: Partial<BibleReaderSettings>) => {
    setReaderSettings((prev) => ({ ...prev, ...patch }));
  }, []);
  const [studyLinksMode, setStudyLinksMode] = useState<StudyLinksMode>(() => {
    try {
      return parseStudyLinksMode(localStorage.getItem(STUDY_LINKS_MODE_STORAGE_KEY));
    } catch {
      return "first";
    }
  });
  const [showBookPicker, setShowBookPicker] = useState(false);
  const [showVersionsSheet, setShowVersionsSheet] = useState(false);
  const [showAudioSheet, setShowAudioSheet] = useState(false);
  const [pickerStep, setPickerStep] = useState<ReaderPickerStep>("book");
  const [pickerBookSlug, setPickerBookSlug] = useState<string>(currentBook.slug);
  const [pickerChapter, setPickerChapter] = useState<number>(chapter);
  const [pickerVerseNumbers, setPickerVerseNumbers] = useState<number[]>([]);
  const [pickerVersesLoading, setPickerVersesLoading] = useState(false);
  const [pickerVersesEstimated, setPickerVersesEstimated] = useState(false);
  const pickerVerseCacheRef = useRef<Map<string, number[]>>(new Map());
  const [recents, setRecents] = useState<RecentPassageEntry[]>(() => loadRecentPassages());
  const [showSettings, setShowSettings] = useState(false);
  const [showColorPanel, setShowColorPanel] = useState(false);
  const [readerAppearance, setReaderAppearance] = useState<ReaderAppearancePreference>(() => {
    try {
      return parseReaderAppearance(localStorage.getItem(READER_APPEARANCE_STORAGE_KEY));
    } catch {
      return DEFAULT_READER_APPEARANCE;
    }
  });
  const [showVerseSearch, setShowVerseSearch] = useState(false);
  const [verseSearchQuery, setVerseSearchQuery] = useState("");
  const [distractionFree, setDistractionFree] = useState(true);
  const [showSideNotes, setShowSideNotes] = useState(true);
  const [showPassageVisuals, setShowPassageVisuals] = useState(true);
  const [activeSceneModal, setActiveSceneModal] = useState<PassageScene | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [bookCacheProgress, setBookCacheProgress] = useState<{
    active: boolean;
    completed: number;
    total: number;
    bookName?: string;
  } | null>(null);

  // Full-screen auto-hide chrome on scroll down, reveal on scroll up (mobile < 768px only)
  const [isMobileView, setIsMobileView] = useState<boolean>(() =>
    typeof window !== "undefined" ? isMobileViewportWidth(window.innerWidth) : false
  );
  const [chromeHidden, setChromeHidden] = useState(false);
  const scrollHideStateRef = useRef(INITIAL_SCROLL_HIDE_STATE);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(`(max-width: ${MOBILE_VIEWPORT_MAX_WIDTH}px)`);
    const update = () => setIsMobileView(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Interactive Verse Selection & Personal Library State
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [activeEntityIdx, setActiveEntityIdx] = useState(0);
  const [mobileEntityDetailOpen, setMobileEntityDetailOpen] = useState(false);
  const pendingFocusEntityRef = useRef<string | null>(null);
  const pendingOpenMobileEntityDetailRef = useRef(false);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [highlights, setHighlights] = useState<Record<string, HighlightRecord["color"]>>({});
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [showComparePanel, setShowComparePanel] = useState(false);
  const [showRelatedPanel, setShowRelatedPanel] = useState(false);
  const [showImageStudio, setShowImageStudio] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [projectedNotice, setProjectedNotice] = useState(false);

  // Audio Read-Aloud State (Expressive Studio Human Voice with offline device fallback)
  const [speaking, setSpeaking] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [speakingVerse, setSpeakingVerse] = useState<number | null>(null);
  const [activeMoodLabel, setActiveMoodLabel] = useState<string | null>(null);
  const [audioFallbackNotice, setAudioFallbackNotice] = useState<string | null>(null);
  const [usingDeviceFallback, setUsingDeviceFallback] = useState(false);
  const [pocketModeOpen, setPocketModeOpen] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [audioStatusNotice, setAudioStatusNotice] = useState<string | null>(null);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<AudioVoiceId | null>(null);
  const [audioDockDismissed, setAudioDockDismissed] = useState(false);
  const [audioPrefs, setAudioPrefs] = useState<AudioBiblePreferences>(() => {
    try {
      return parseAudioBiblePrefs(localStorage.getItem(AUDIO_BIBLE_PREFS_STORAGE_KEY));
    } catch {
      return DEFAULT_AUDIO_BIBLE_PREFS;
    }
  });
  const [speechRate, setSpeechRate] = useState<number>(() => clampAudioSpeed(audioPrefs.speed));
  const [playbackMode, setPlaybackMode] = useState<AudioPlaybackMode>(() => {
    try {
      return parseAudioPlaybackMode(
        localStorage.getItem(AUDIO_PLAYBACK_MODE_STORAGE_KEY),
        audioPrefs.autoNextChapter
      );
    } catch {
      return audioPrefs.autoNextChapter ? "auto-next" : "stop-after";
    }
  });
  const [resumeBookmark, setResumeBookmark] = useState<AudioResumeBookmark | null>(() =>
    loadAudioResumeBookmark()
  );
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState(0);
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState<number | null>(null);
  const sleepEndsAtRef = useRef<number | null>(null);
  const speechCancelledRef = useRef(false);
  const speechRateRef = useRef(speechRate);
  const audioPrefsRef = useRef(audioPrefs);
  audioPrefsRef.current = audioPrefs;
  const playbackModeRef = useRef(playbackMode);
  playbackModeRef.current = playbackMode;
  const pendingAutoPlayRef = useRef(false);
  const pendingStartVerseRef = useRef<number | null>(null);
  const statusNoticeTimerRef = useRef<number | null>(null);
  const continuousPlayerRef = useRef<ContinuousAudioPlayer | null>(null);
  const mediaSessionRef = useRef<AudioMediaSessionController | null>(null);
  const audioPauseTimerRef = useRef<number | null>(null);


  const setSyncedChromeHidden = useCallback(
    (nextHidden: boolean) => {
      setChromeHidden(nextHidden);
      onChromeHiddenChange?.(nextHidden);
    },
    [onChromeHiddenChange]
  );

  useEffect(() => {
    try {
      if (readerAppearance.presetId === "auto") {
        localStorage.removeItem(READER_APPEARANCE_STORAGE_KEY);
      } else {
        localStorage.setItem(READER_APPEARANCE_STORAGE_KEY, JSON.stringify(readerAppearance));
      }
    } catch {
      // Ignore storage quota/access restrictions
    }
  }, [readerAppearance]);

  useEffect(() => {
    try {
      localStorage.setItem(STUDY_LINKS_MODE_STORAGE_KEY, studyLinksMode);
    } catch {
      // Ignore storage quota/access restrictions
    }
  }, [studyLinksMode]);

  useEffect(() => {
    try {
      localStorage.setItem(AUDIO_BIBLE_PREFS_STORAGE_KEY, JSON.stringify(audioPrefs));
    } catch {
      // Ignore storage quota/access restrictions
    }
  }, [audioPrefs]);

  useEffect(() => {
    saveBibleReaderSettings(readerSettings);
  }, [readerSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(AUDIO_PLAYBACK_MODE_STORAGE_KEY, playbackMode);
    } catch {
      // Ignore storage quota/access restrictions
    }
  }, [playbackMode]);

  useEffect(() => {
    speechRateRef.current = speechRate;
    continuousPlayerRef.current?.setPlaybackRate(speechRate);
  }, [speechRate]);

  useEffect(() => {
    return () => {
      speechCancelledRef.current = true;
      if (audioPauseTimerRef.current !== null) {
        window.clearTimeout(audioPauseTimerRef.current);
      }
      if (statusNoticeTimerRef.current !== null) {
        window.clearTimeout(statusNoticeTimerRef.current);
      }
      mediaSessionRef.current?.clear();
      mediaSessionRef.current = null;
      continuousPlayerRef.current?.dispose();
      continuousPlayerRef.current = null;
      window.speechSynthesis?.cancel();
    };
  }, []);

  const resolvedReaderColors = useMemo(
    () => resolveReaderColors(readerAppearance, theme),
    [readerAppearance, theme]
  );
  const hasCustomReaderColors = readerAppearance.presetId !== "auto";
  const surfaceMatchesDevice = resolvedReaderColors.isDarkSurface === (theme === "dark");

  const useNativeMl = shouldUseNativeBookNames(locale, primaryId);
  const primaryMeta = useMemo(
    () => TRANSLATIONS.find((t) => t.id === primaryId) || TRANSLATIONS[0],
    [primaryId]
  );
  const prevChapterTarget = useMemo(
    () => getAdjacentChapter(CANON_66, currentBook.slug, chapter, -1),
    [currentBook.slug, chapter]
  );
  const nextChapterTarget = useMemo(
    () => getAdjacentChapter(CANON_66, currentBook.slug, chapter, 1),
    [currentBook.slug, chapter]
  );
  const speechTimeline = useMemo(
    () =>
      estimateSpeechTimeline(
        versesByTrans[primaryId] || [],
        speakingVerse,
        speechRate,
        primaryId.startsWith("ml")
      ),
    [versesByTrans, primaryId, speakingVerse, speechRate]
  );

  const overlayOpen =
    showBookPicker ||
    showVersionsSheet ||
    showAudioSheet ||
    showSettings ||
    showVerseSearch ||
    activeSceneModal !== null;

  useEffect(() => {
    scrollHideStateRef.current = INITIAL_SCROLL_HIDE_STATE;
    setSyncedChromeHidden(false);
  }, [currentBook.id, chapter, overlayOpen, isMobileView, setSyncedChromeHidden]);

  useEffect(() => {
    if (!isMobileView || !readerSettings.autoHideToolbar) {
      scrollHideStateRef.current = INITIAL_SCROLL_HIDE_STATE;
      setSyncedChromeHidden(false);
      return;
    }
    const onScroll = () => {
      const next = nextScrollHideState({
        state: scrollHideStateRef.current,
        scrollTop: window.scrollY || document.documentElement.scrollTop || 0,
        scrollHeight: document.documentElement.scrollHeight || 0,
        clientHeight: window.innerHeight || 0,
        enabled: !overlayOpen && selectedVerses.length === 0,
        nowMs: performance.now(),
      });
      const changed = next.hidden !== scrollHideStateRef.current.hidden;
      scrollHideStateRef.current = next;
      if (changed) {
        setSyncedChromeHidden(next.hidden);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isMobileView, readerSettings.autoHideToolbar, overlayOpen, selectedVerses.length, setSyncedChromeHidden]);

  // Keep Screen Wake Lock engaged when enabled in Reader Settings
  useEffect(() => {
    if (!readerSettings.keepScreenAwake) return;
    const navWithWakeLock = navigator as Navigator & {
      wakeLock?: {
        request: (type: "screen") => Promise<{ release: () => Promise<void> }>;
      };
    };
    if (!navWithWakeLock.wakeLock) return;
    let released = false;
    let sentinel: { release: () => Promise<void> } | null = null;
    const acquire = async () => {
      try {
        const next = await navWithWakeLock.wakeLock!.request("screen");
        if (released) {
          void next.release().catch(() => {});
          return;
        }
        sentinel = next;
      } catch {
        // Ignore wake lock failures
      }
    };
    void acquire();
    const onVis = () => {
      if (document.visibilityState === "visible" && !released) void acquire();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVis);
      if (sentinel) void sentinel.release().catch(() => {});
    };
  }, [readerSettings.keepScreenAwake]);

  // Optional Keyboard Arrow Chapter Navigation (← / →)
  useEffect(() => {
    if (!readerSettings.keyboardNavigation || overlayOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowLeft" && prevChapterTarget) {
        e.preventDefault();
        onChangeLocation(prevChapterTarget.book.slug, prevChapterTarget.chapter);
      } else if (e.key === "ArrowRight" && nextChapterTarget) {
        e.preventDefault();
        onChangeLocation(nextChapterTarget.book.slug, nextChapterTarget.chapter);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    readerSettings.keyboardNavigation,
    overlayOpen,
    prevChapterTarget,
    nextChapterTarget,
    onChangeLocation,
  ]);

  useEffect(() => {
    return () => {
      onChromeHiddenChange?.(false);
    };
  }, [onChromeHiddenChange]);

  // Persist current passage to Recents & last-reading-state (synchronous localStorage + IndexedDB)
  useEffect(() => {
    const chapterKey = `${currentBook.id}:${chapter}`;
    const chapterChanged = lastSavedChapterKeyRef.current !== chapterKey;
    lastSavedChapterKeyRef.current = chapterKey;
    const activeVerse = highlightVerse
      ? highlightVerse
      : chapterChanged
        ? resumeVerse && resumeVerse > 1
          ? resumeVerse
          : 1
        : Math.max(1, currentReadingVerseRef.current || resumeVerse || 1);
    currentReadingVerseRef.current = activeVerse;
    const saved = saveLastReadingState(
      {
        bookSlug: currentBook.slug,
        bookId: currentBook.id,
        chapter,
        verse: activeVerse,
        primaryId,
        compareId,
        updatedAt: Date.now(),
      },
      CANON_66,
      VALID_TRANSLATION_ID_SET
    );
    const updated = recordRecentPassage({
      bookId: currentBook.id,
      bookSlug: currentBook.slug,
      chapter,
      verse: activeVerse,
      translationId: primaryId,
      translationCode: primaryMeta.code,
      labelEn: currentBook.nameEn,
      labelMl: currentBook.nameMl,
    });
    setRecents(updated);
    onTranslationChange?.(primaryId);
    if (saved) {
      void offlineDb.readingPosition.put({
        id: "last_position",
        bookSlug: saved.bookSlug,
        bookId: saved.bookId,
        chapter: saved.chapter,
        verse: saved.verse,
        translationId: saved.primaryId,
        compareTranslationId: saved.compareId,
        updatedAt: saved.updatedAt,
      });
    }
  }, [currentBook.id, currentBook.slug, currentBook.nameEn, currentBook.nameMl, chapter, highlightVerse, resumeVerse, primaryId, compareId, primaryMeta.code, onTranslationChange]);

  // Smoothly scroll back to the remembered verse once on initial resume open
  useEffect(() => {
    if (highlightVerse || !resumeVerse || resumeVerse <= 1 || loading) return;
    const primaryVerses = versesByTrans[primaryId];
    if (!primaryVerses || primaryVerses.length === 0) return;
    const resumeKey = `${currentBook.id}:${chapter}:${resumeVerse}`;
    if (appliedResumeKeyRef.current === resumeKey) return;
    appliedResumeKeyRef.current = resumeKey;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`v${resumeVerse}`);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 120;
        window.scrollTo({ top: Math.max(0, y), behavior: "auto" });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [currentBook.id, chapter, highlightVerse, resumeVerse, loading, versesByTrans, primaryId]);

  // Remember the topmost visible verse while reading so reopening lands right where you stopped
  useEffect(() => {
    let timer: number | null = null;
    const persistTopVisibleVerse = () => {
      if (window.scrollY < 160) {
        if (currentReadingVerseRef.current !== 1) {
          currentReadingVerseRef.current = 1;
          saveLastReadingState(
            {
              bookSlug: currentBook.slug,
              bookId: currentBook.id,
              chapter,
              verse: 1,
              primaryId,
              compareId,
              updatedAt: Date.now(),
            },
            CANON_66,
            VALID_TRANSLATION_ID_SET
          );
          void offlineDb.readingPosition.put({
            id: "last_position",
            bookSlug: currentBook.slug,
            bookId: currentBook.id,
            chapter,
            verse: 1,
            translationId: primaryId,
            compareTranslationId: compareId,
            updatedAt: Date.now(),
          });
        }
        return;
      }
      const verseNodes = document.querySelectorAll<HTMLElement>('[id^="v"]');
      let topVerse: number | null = null;
      for (const node of verseNodes) {
        const match = node.id.match(/^v(\d+)$/);
        if (!match) continue;
        const rect = node.getBoundingClientRect();
        if (rect.bottom >= 110) {
          topVerse = Number(match[1]);
          break;
        }
      }
      if (topVerse !== null && topVerse !== currentReadingVerseRef.current) {
        currentReadingVerseRef.current = topVerse;
        const now = Date.now();
        saveLastReadingState(
          {
            bookSlug: currentBook.slug,
            bookId: currentBook.id,
            chapter,
            verse: topVerse,
            primaryId,
            compareId,
            updatedAt: now,
          },
          CANON_66,
          VALID_TRANSLATION_ID_SET
        );
        void offlineDb.readingPosition.put({
          id: "last_position",
          bookSlug: currentBook.slug,
          bookId: currentBook.id,
          chapter,
          verse: topVerse,
          translationId: primaryId,
          compareTranslationId: compareId,
          updatedAt: now,
        });
      }
    };

    const onScroll = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(persistTopVisibleVerse, 350);
    };
    const onPageHide = () => persistTopVisibleVerse();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onPageHide);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [currentBook.id, currentBook.slug, chapter, primaryId, compareId]);

  // Active sleep timer countdown -> automatically stops speech when it expires
  useEffect(() => {
    if (sleepTimerMinutes <= 0 || !sleepEndsAtRef.current) {
      setSleepRemainingSeconds(null);
      return;
    }
    const tick = () => {
      const endsAt = sleepEndsAtRef.current;
      if (!endsAt) return;
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSleepRemainingSeconds(remaining);
      if (remaining <= 0) {
        sleepEndsAtRef.current = null;
        setSleepTimerMinutes(0);
        setSleepRemainingSeconds(null);
        stopAudioPlayback(true);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [sleepTimerMinutes]);

  // Sync highlighted/selected verse without reloading the chapter
  useEffect(() => {
    setSelectedVerses(highlightVerse ? [highlightVerse] : []);
    setShowNoteEditor(false);
    setActiveSceneModal(null);
  }, [currentBook.id, chapter, highlightVerse]);

  // Fetch chapter data without ever flashing a loading screen:
  // 1) Synchronous memory/offline-bundle hits already render on the very first frame.
  // 2) Cold fetches resolve quietly while keeping the current reading canvas visible.
  useEffect(() => {
    let cancelled = false;
    const keySnapshot = activeChapterKey;

    if (syncChapterHit.hasAll) {
      const nextMap: Record<string, VerseEntry[]> = {};
      const nextMeta: Record<string, { sourceNote: string; requiresLicenseOrImport?: boolean }> = {};
      for (const tId of activeIds) {
        const tr = syncChapterHit.translations[tId];
        nextMap[tId] = tr?.verses || [];
        nextMeta[tId] = {
          sourceNote: tr?.sourceNote || "",
          requiresLicenseOrImport: tr?.requiresLicenseOrImport,
        };
      }
      setVersesByTransState(nextMap);
      setMetaByTransState(nextMeta);
      setResolvedChapterKey(keySnapshot);
      return;
    }

    async function loadChapter() {
      try {
        const data = await fetchBibleChapterOfflineAware(
          currentBook.slug,
          chapter,
          activeIds,
          { bypassMemoryCache: importNonce > 0 && primaryMeta.requiresLicenseOrImport }
        );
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
          } else {
            const cached = await offlineDb.cachedChapters.get(`${tId}:${currentBook.id}:${chapter}`);
            const curatedKey = `${tId}:${currentBook.id}:${chapter}`;
            nextMap[tId] = cached?.verses || CURATED_CHAPTERS[curatedKey] || [];
          }
        }
        setVersesByTransState(nextMap);
        setMetaByTransState(nextMeta);
        setResolvedChapterKey(keySnapshot);
        return;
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
      setVersesByTransState(offlineMap);
      setMetaByTransState(offlineMeta);
      setResolvedChapterKey(keySnapshot);
    }

    void loadChapter();

    return () => {
      cancelled = true;
    };
  }, [
    activeChapterKey,
    syncChapterHit,
    currentBook.id,
    currentBook.slug,
    chapter,
    activeIds,
    importNonce,
    primaryMeta.requiresLicenseOrImport,
  ]);

  // Quietly prefetch adjacent & upcoming chapters in this book so every page turn is instant
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const targets = buildNearbyPrefetchTargets({
        bookSlug: currentBook.slug,
        bookId: currentBook.id,
        chapter,
        chapterCount: currentBook.chapterCount,
        prevTarget: prevChapterTarget
          ? {
              bookSlug: prevChapterTarget.book.slug,
              bookId: prevChapterTarget.book.id,
              chapter: prevChapterTarget.chapter,
            }
          : null,
        nextTarget: nextChapterTarget
          ? {
              bookSlug: nextChapterTarget.book.slug,
              bookId: nextChapterTarget.book.id,
              chapter: nextChapterTarget.chapter,
            }
          : null,
        aheadCount: 4,
      });

      for (const target of targets) {
        prefetchBibleChapter(target.bookSlug, target.chapter, activeIds);
      }
    }, 80);

    return () => window.clearTimeout(timer);
  }, [
    currentBook.slug,
    currentBook.id,
    currentBook.chapterCount,
    chapter,
    prevChapterTarget,
    nextChapterTarget,
    activeIds,
  ]);

  // Stop audio playback only when the primary chapter or translation changes
  // (toggling Compare mode or importing unrelated data must not interrupt listening).
  // Preserve the lock-screen audio session when auto-advancing to the next chapter.
  useEffect(() => {
    return () => {
      if (pendingAutoPlayRef.current) {
        stopAudioPlayback(false, true);
      } else {
        stopAudioPlayback(true);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBook.id, chapter, primaryId]);

  // Seamlessly resume audio after Auto-Next Chapter or Resume Bookmark navigation
  useEffect(() => {
    if (!pendingAutoPlayRef.current || loading) return;
    const verseList = versesByTrans[primaryId] || [];
    if (verseList.length === 0) return;
    pendingAutoPlayRef.current = false;
    const targetVerse = pendingStartVerseRef.current;
    pendingStartVerseRef.current = null;
    const startIdx =
      targetVerse !== null
        ? Math.max(0, verseList.findIndex((v) => v.verse === targetVerse))
        : 0;
    startSpeechFromIndex(startIdx, speechRateRef.current, audioPrefsRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, currentBook.id, chapter, primaryId, versesByTrans]);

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

        const versions = primaryId === "en-web" ? ["en-web"] : [primaryId, "en-web"];
        const data = await fetchBibleChapterOfflineAware(pickerBook.slug, safeCh, versions);
        if (cancelled) return;
        const translations = data.translations || {};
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
    setPickerBookSlug(currentBook.slug);
    setPickerChapter(chapter);
    setPickerStep(step);
    setShowSettings(false);
    setShowVerseSearch(false);
    setShowVersionsSheet(false);
    setShowAudioSheet(false);
    setShowBookPicker(true);
  }

  function handleExpandDrawerBook(book: CanonBook) {
    setPickerBookSlug(book.slug);
    setPickerChapter(book.id === currentBook.id ? chapter : 1);
  }

  function handleSelectDrawerChapter(book: CanonBook, ch: number) {
    setPickerBookSlug(book.slug);
    setPickerChapter(Math.max(1, Math.min(book.chapterCount, ch)));
    setPickerStep("verse");
  }

  function handleSelectDrawerVerse(book: CanonBook, ch: number, vNum: number) {
    const safeCh = Math.max(1, Math.min(book.chapterCount, ch));
    setShowBookPicker(false);
    if (book.slug === currentBook.slug && safeCh === chapter) {
      jumpToChapterVerse(vNum);
    }
    onChangeLocation(book.slug, safeCh, vNum);
  }

  function handleSelectRecent(recent: RecentPassageEntry) {
    setShowBookPicker(false);
    if (recent.translationId !== primaryId && TRANSLATIONS.some((t) => t.id === recent.translationId)) {
      setPrimaryId(recent.translationId);
    }
    onChangeLocation(recent.bookSlug, recent.chapter, recent.verse);
  }

  function handleNavigateAdjacent(direction: -1 | 1) {
    const target = direction === -1 ? prevChapterTarget : nextChapterTarget;
    if (!target) return;
    onChangeLocation(target.book.slug, target.chapter);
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

  const chapterScenes = useMemo(
    () => getChapterScenes(currentBook.id, chapter),
    [currentBook.id, chapter]
  );

  function jumpToPassageScene(scene: PassageScene) {
    setShowPassageVisuals(true);
    window.setTimeout(() => {
      const el = document.getElementById(`scene-${scene.id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        jumpToChapterVerse(scene.startVerse);
      }
    }, 40);
  }

  function jumpToChapterVerse(vNum: number) {
    setSelectedVerses([vNum]);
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
    const items: Array<{ text: string; context: { bookId: string; chapter: number; verse: number } }> = [];
    for (const vNum of selectedVerses) {
      for (const tId of activeIds) {
        const entry = lookupMap.get(`${tId}:${vNum}`);
        if (entry?.text) {
          items.push({
            text: entry.text,
            context: { bookId: currentBook.id, chapter, verse: vNum },
          });
        }
      }
    }
    const { characters, places, measurements } = extractEntitiesFromTexts(items);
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
  }, [selectedVerses, activeIds, lookupMap, currentBook.id, chapter]);

  // Precompute inline study link tokens per translation column in ascending verse order
  // so "first" mode underlines each unique entity only once per chapter.
  const studyTokensMap = useMemo(() => {
    const map = new Map<string, VerseToken[]>();
    if (studyLinksMode === "off") return map;

    for (const tId of activeIds) {
      const seenEntityKeys = new Set<string>();
      for (const vNum of verseNumbers) {
        const key = `${tId}:${vNum}`;
        const entry = lookupMap.get(key);
        if (!entry?.text) continue;
        map.set(
          key,
          tokenizeVerseWithStudyMode(
            entry.text,
            { bookId: currentBook.id, chapter, verse: vNum },
            studyLinksMode,
            seenEntityKeys
          )
        );
      }
    }
    return map;
  }, [verseNumbers, activeIds, lookupMap, currentBook.id, chapter, studyLinksMode]);

  useEffect(() => {
    const pendingKey = pendingFocusEntityRef.current;
    if (pendingKey && selectedEntities.length > 0) {
      const targetIdx = selectedEntities.findIndex(
        (item) => `${item.kind}:${item.id}` === pendingKey
      );
      if (targetIdx >= 0) {
        setActiveEntityIdx(targetIdx);
        pendingFocusEntityRef.current = null;
        if (pendingOpenMobileEntityDetailRef.current) {
          setMobileEntityDetailOpen(true);
          pendingOpenMobileEntityDetailRef.current = false;
        }
        return;
      }
    }
    pendingOpenMobileEntityDetailRef.current = false;
    setActiveEntityIdx(0);
    setMobileEntityDetailOpen(false);
    setShowComparePanel(false);
    setShowRelatedPanel(false);
  }, [selectedVerseSignature, selectedEntities]);

  function renderInteractiveVerseText(
    text: string,
    verseNum?: number,
    precomputedTokens?: VerseToken[]
  ) {
    if (studyLinksMode === "off") {
      return text;
    }

    const tokens =
      precomputedTokens ??
      tokenizeVerseWithStudyMode(
        text,
        { bookId: currentBook.id, chapter, verse: verseNum },
        studyLinksMode
      );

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
            data-study-link={`measurement:${token.id}`}
            onClick={(e) => {
              e.stopPropagation();
              if (verseNum !== undefined) {
                const targetKey = `measurement:${token.id}`;
                if (selectedVerses.length === 1 && selectedVerses[0] === verseNum) {
                  const targetIdx = selectedEntities.findIndex(
                    (item) => `${item.kind}:${item.id}` === targetKey
                  );
                  if (targetIdx >= 0) {
                    setActiveEntityIdx(targetIdx);
                    setMobileEntityDetailOpen(true);
                  }
                } else {
                  pendingFocusEntityRef.current = targetKey;
                  pendingOpenMobileEntityDetailRef.current = true;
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
            className={`inline cursor-pointer rounded-[3px] px-0.5 -mx-0.5 text-inherit underline decoration-dotted decoration-current/35 underline-offset-[4px] transition-colors hover:decoration-solid focus-visible:outline-none focus-visible:decoration-solid ${
              resolvedReaderColors.isDarkSurface
                ? "hover:decoration-[#2dd4bf] hover:text-[#2dd4bf] hover:bg-[#2dd4bf]/14 focus-visible:text-[#2dd4bf] focus-visible:bg-[#2dd4bf]/14"
                : "hover:decoration-[#0d9488] hover:text-[#0f766e] hover:bg-[#0d9488]/10 focus-visible:text-[#0f766e] focus-visible:bg-[#0d9488]/10"
            }`}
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
          data-study-link={`${token.kind}:${token.id}`}
          onClick={(e) => {
            e.stopPropagation();
            if (verseNum !== undefined) {
              const targetKey = `${token.kind}:${token.id}`;
              if (selectedVerses.length === 1 && selectedVerses[0] === verseNum) {
                const targetIdx = selectedEntities.findIndex(
                  (item) => `${item.kind}:${item.id}` === targetKey
                );
                if (targetIdx >= 0) {
                  setActiveEntityIdx(targetIdx);
                  setMobileEntityDetailOpen(true);
                }
              } else {
                pendingFocusEntityRef.current = targetKey;
                pendingOpenMobileEntityDetailRef.current = true;
                setSelectedVerses([verseNum]);
              }
            } else if (isChar) {
              onOpenCharacterProfile(token.id);
            } else {
              onOpenPlaceProfile(token.id);
            }
          }}
          title={`${entityLabel} — ${actionHint}`}
          className={`inline cursor-pointer rounded-[3px] px-0.5 -mx-0.5 text-inherit underline decoration-dotted decoration-current/35 underline-offset-[4px] transition-colors hover:decoration-solid focus-visible:outline-none focus-visible:decoration-solid ${
            isChar
              ? resolvedReaderColors.isDarkSurface
                ? "hover:decoration-[#e0be80] hover:text-[#e0be80] hover:bg-[#d4b47b]/14 focus-visible:text-[#e0be80] focus-visible:bg-[#d4b47b]/14"
                : "hover:decoration-[#9a743b] hover:text-[#7a5422] hover:bg-[#9a743b]/10 focus-visible:text-[#7a5422] focus-visible:bg-[#9a743b]/10"
              : resolvedReaderColors.isDarkSurface
                ? "hover:decoration-[#a3c9a8] hover:text-[#a3c9a8] hover:bg-[#a3c9a8]/14 focus-visible:text-[#a3c9a8] focus-visible:bg-[#a3c9a8]/14"
                : "hover:decoration-[#4f6f52] hover:text-[#3a5a40] hover:bg-[#4f6f52]/10 focus-visible:text-[#3a5a40] focus-visible:bg-[#4f6f52]/10"
          }`}
        >
          {token.text}
        </button>
      );
    });
  }

  async function handleHighlight(color: HighlightRecord["color"]) {
    const alreadyActive =
      selectedKeys.length > 0 && selectedKeys.every((k) => highlights[k] === color);
    if (alreadyActive) {
      for (const k of selectedKeys) {
        await offlineDb.highlights.delete(k);
      }
      setHighlights((prev) => {
        const next = { ...prev };
        selectedKeys.forEach((k) => delete next[k]);
        return next;
      });
      return;
    }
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
    const selectedEntries = [...selectedVerses]
      .sort((a, b) => a - b)
      .map((v) => {
        const row = lookupMap.get(`${primaryId}:${v}`);
        return row ? { verse: v, text: row.text } : null;
      })
      .filter((item): item is { verse: number; text: string } => Boolean(item));
    const formatted = formatCopiedScripture({
      reference: selectedRefLabel,
      translationCode: tMeta?.code || primaryId,
      verses: selectedEntries,
      format: readerSettings.copyFormat,
    });
    if (!formatted) return;
    navigator.clipboard.writeText(formatted);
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

  function flashAudioStatus(message: string | null, durationMs = 2200) {
    if (statusNoticeTimerRef.current !== null) {
      window.clearTimeout(statusNoticeTimerRef.current);
      statusNoticeTimerRef.current = null;
    }
    setAudioStatusNotice(message);
    if (message && durationMs > 0) {
      statusNoticeTimerRef.current = window.setTimeout(() => {
        setAudioStatusNotice(null);
        statusNoticeTimerRef.current = null;
      }, durationMs);
    }
  }

  function persistListeningBookmark(verseNum: number) {
    const safeVerse = Math.max(1, Math.floor(verseNum));
    const bookmark: AudioResumeBookmark = {
      bookId: currentBook.id,
      bookSlug: currentBook.slug,
      bookName: useNativeMl ? currentBook.nameMl : currentBook.nameEn,
      chapter,
      verse: safeVerse,
      translationId: primaryId,
      translationCode: primaryMeta.code,
      updatedAt: Date.now(),
    };
    saveAudioResumeBookmark(bookmark);
    setResumeBookmark(bookmark);
  }

  function stopAudioPlayback(clearVerse = false, preserveSession = false) {
    speechCancelledRef.current = true;
    if (audioPauseTimerRef.current !== null) {
      window.clearTimeout(audioPauseTimerRef.current);
      audioPauseTimerRef.current = null;
    }
    continuousPlayerRef.current?.stop({ preserveSession });
    window.speechSynthesis?.cancel();
    if (!preserveSession) {
      mediaSessionRef.current?.updatePlaybackState("none");
    }
    setPreviewingVoiceId(null);
    setAudioLoading(false);
    setSpeaking(false);
    if (clearVerse) {
      setSpeakingVerse(null);
      setActiveMoodLabel(null);
      setAudioStatusNotice(null);
    }
  }

  function pickNaturalDeviceVoice(lang: "en" | "ml"): SpeechSynthesisVoice | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    const prefix = lang === "ml" ? "ml" : "en";
    const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    if (matching.length === 0) return null;
    const rank = (v: SpeechSynthesisVoice) => {
      const n = v.name.toLowerCase();
      let score = 0;
      if (n.includes("natural") || n.includes("neural") || n.includes("online")) score += 50;
      if (n.includes("premium") || n.includes("enhanced") || n.includes("wavenet")) score += 40;
      if (n.includes("google")) score += 20;
      if (n.includes("samantha") || n.includes("ava") || n.includes("allison") || n.includes("veena") || n.includes("sobhana")) score += 15;
      if (v.localService) score += 5;
      return score;
    };
    return [...matching].sort((a, b) => rank(b) - rank(a))[0] ?? matching[0];
  }

  function startDeviceFallbackFromIndex(
    verseList: VerseEntry[],
    startIdx: number,
    lang: "en" | "ml",
    effectiveRate: number,
    notice: string
  ) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      stopAudioPlayback(true);
      return;
    }
    speechCancelledRef.current = false;
    setAudioLoading(false);
    setSpeaking(true);
    setUsingDeviceFallback(true);
    setAudioFallbackNotice(notice);
    setActiveMoodLabel(null);

    const speakIdx = (idx: number) => {
      if (speechCancelledRef.current || idx >= verseList.length) {
        if (!speechCancelledRef.current) {
          setSpeaking(false);
          setSpeakingVerse(null);
          setUsingDeviceFallback(false);
        }
        return;
      }
      const item = verseList[idx];
      setSpeakingVerse(item.verse);
      persistListeningBookmark(item.verse);
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        document.getElementById(`v${item.verse}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.lang = lang === "ml" ? "ml-IN" : "en-US";
      const bestVoice = pickNaturalDeviceVoice(lang);
      if (bestVoice) utterance.voice = bestVoice;
      utterance.rate = Math.max(0.5, Math.min(2, effectiveRate * 0.94));
      utterance.pitch = 0.98;
      utterance.onend = () => {
        if (speechCancelledRef.current) return;
        audioPauseTimerRef.current = window.setTimeout(() => speakIdx(idx + 1), 220);
      };
      utterance.onerror = () => {
        if (!speechCancelledRef.current) stopAudioPlayback(true);
      };
      window.speechSynthesis.speak(utterance);
    };
    speakIdx(Math.max(0, Math.min(verseList.length - 1, startIdx)));
  }

  function startSpeechFromIndex(
    startIdx: number,
    rateOverride?: number,
    prefsOverride?: AudioBiblePreferences,
    statusLabel?: string | null
  ) {
    const verseList = versesByTrans[primaryId] || [];
    if (verseList.length === 0) return;

    const clampedIdx = Math.max(0, Math.min(verseList.length - 1, startIdx));
    const startVerseNum = verseList[clampedIdx].verse;
    const effectiveRate = rateOverride ?? speechRateRef.current;
    const effectivePrefs = prefsOverride ?? audioPrefsRef.current;
    const lang: "en" | "ml" = primaryId.startsWith("ml") ? "ml" : "en";

    stopAudioPlayback(false, true);
    speechCancelledRef.current = false;
    setAudioDockDismissed(false);
    setUsingDeviceFallback(false);
    setAudioFallbackNotice(null);
    if (statusLabel) {
      flashAudioStatus(statusLabel, 0);
    } else {
      flashAudioStatus(null);
    }

    if (!continuousPlayerRef.current) {
      continuousPlayerRef.current = new ContinuousAudioPlayer();
    }

    persistListeningBookmark(startVerseNum);

    void continuousPlayerRef.current.playChapter({
      verses: verseList,
      bookId: currentBook.id,
      chapter,
      language: lang,
      locale,
      prefs: effectivePrefs,
      rate: effectiveRate,
      startFromVerse: startVerseNum,
      callbacks: {
        onLoadingChange: (isLoading) => {
          if (speechCancelledRef.current) return;
          setAudioLoading(isLoading);
          if (!isLoading) flashAudioStatus(null);
        },
        onSpeakingChange: (isSpeaking) => {
          if (!speechCancelledRef.current) setSpeaking(isSpeaking);
        },
        onVerseChange: (verseNum) => {
          if (speechCancelledRef.current) return;
          setSpeakingVerse(verseNum);
          persistListeningBookmark(verseNum);
          if (typeof document === "undefined" || document.visibilityState === "visible") {
            document.getElementById(`v${verseNum}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        },
        onMoodChange: (label) => {
          if (!speechCancelledRef.current) setActiveMoodLabel(label);
        },
        onExternalPause: () => {
          if (speechCancelledRef.current) return;
          setAudioLoading(false);
          setSpeaking(false);
          const liveVerse = continuousPlayerRef.current?.getCurrentVerse();
          if (liveVerse) persistListeningBookmark(liveVerse);
          mediaSessionRef.current?.updatePlaybackState("paused");
        },
        onExternalPlay: () => {
          if (speechCancelledRef.current) return;
          setSpeaking(true);
          mediaSessionRef.current?.updatePlaybackState("playing");
        },
        onComplete: () => {
          if (speechCancelledRef.current) return;
          flashAudioStatus(null);
          const mode = playbackModeRef.current;
          if (mode === "repeat-chapter") {
            startSpeechFromIndex(0, speechRateRef.current, audioPrefsRef.current);
            return;
          }
          if (mode === "auto-next" && nextChapterTarget) {
            pendingAutoPlayRef.current = true;
            pendingStartVerseRef.current = 1;
            handleNavigateAdjacent(1);
            return;
          }
          stopAudioPlayback(true, false);
        },
        onError: (_err, failedVerse) => {
          if (speechCancelledRef.current) return;
          flashAudioStatus(null);
          const fallbackIdx = Math.max(
            0,
            verseList.findIndex((v) => v.verse === failedVerse)
          );
          startDeviceFallbackFromIndex(
            verseList,
            fallbackIdx,
            lang,
            effectiveRate,
            locale === "ml"
              ? "സ്റ്റുഡിയോ ശബ്ദം ഇപ്പോൾ ലഭ്യമല്ല — ഉപകരണ ശബ്ദം ഉപയോഗിക്കുന്നു"
              : "Studio voice unavailable right now — using device voice"
          );
        },
      },
    });
  }

  function handleToggleSpeech() {
    continuousPlayerRef.current?.stopPreview();
    setPreviewingVoiceId(null);

    // Pause smoothly without losing place (instant mid-word suspend)
    if (speaking || audioLoading) {
      if (continuousPlayerRef.current?.isActive() && !window.speechSynthesis?.speaking) {
        void continuousPlayerRef.current.pause();
        setAudioLoading(false);
        setSpeaking(false);
        return;
      }
      stopAudioPlayback(false);
      return;
    }

    const verseList = versesByTrans[primaryId] || [];
    const resumeIdx =
      speakingVerse !== null
        ? Math.max(
            0,
            verseList.findIndex((v) => v.verse === speakingVerse)
          )
        : 0;

    // Resume instantaneously right from the exact paused syllable!
    if (continuousPlayerRef.current?.isPaused()) {
      setSpeaking(true);
      void continuousPlayerRef.current.resume().then((ok) => {
        if (!ok) startSpeechFromIndex(resumeIdx);
      });
      return;
    }

    if (verseList.length === 0) return;
    startSpeechFromIndex(resumeIdx);
  }

  function handleSeekAudio(ratio: number) {
    continuousPlayerRef.current?.stopPreview();
    setPreviewingVoiceId(null);
    const verseList = versesByTrans[primaryId] || [];
    if (verseList.length === 0) return;
    const targetIdx = resolveSeekVerseIndex(
      verseList,
      ratio,
      speechRate,
      primaryId.startsWith("ml")
    );
    const targetVerse = verseList[targetIdx]?.verse ?? 1;
    setSpeakingVerse(targetVerse);
    if (speaking || continuousPlayerRef.current?.isPaused()) {
      startSpeechFromIndex(targetIdx);
    } else {
      document.getElementById(`v${targetVerse}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function handleSkipVerse(delta: -1 | 1) {
    continuousPlayerRef.current?.stopPreview();
    setPreviewingVoiceId(null);
    const verseList = versesByTrans[primaryId] || [];
    if (verseList.length === 0) return;
    const currentVerseNum = continuousPlayerRef.current?.getCurrentVerse() ?? speakingVerse;
    const currentIdx =
      currentVerseNum !== null
        ? Math.max(0, verseList.findIndex((v) => v.verse === currentVerseNum))
        : 0;
    const nextIdx = Math.max(0, Math.min(verseList.length - 1, currentIdx + delta));
    const targetVerse = verseList[nextIdx]?.verse ?? 1;
    setSpeakingVerse(targetVerse);
    document.getElementById(`v${targetVerse}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (speaking || audioLoading) {
      startSpeechFromIndex(nextIdx, speechRateRef.current, audioPrefsRef.current);
    } else if (continuousPlayerRef.current?.isPaused()) {
      continuousPlayerRef.current.stop();
    }
  }

  function handleChangeSpeechRate(nextRate: number) {
    const clamped = clampAudioSpeed(nextRate);
    setSpeechRate(clamped);
    speechRateRef.current = clamped;
    setAudioPrefs((prev) => ({ ...prev, speed: clamped }));
    if (continuousPlayerRef.current?.isActive()) {
      continuousPlayerRef.current.setPlaybackRate(clamped);
      return;
    }
    if (speaking && window.speechSynthesis?.speaking) {
      const verseList = versesByTrans[primaryId] || [];
      const currentIdx =
        speakingVerse !== null
          ? Math.max(0, verseList.findIndex((v) => v.verse === speakingVerse))
          : 0;
      const lang: "en" | "ml" = primaryId.startsWith("ml") ? "ml" : "en";
      window.speechSynthesis.cancel();
      if (audioPauseTimerRef.current !== null) {
        window.clearTimeout(audioPauseTimerRef.current);
        audioPauseTimerRef.current = null;
      }
      startDeviceFallbackFromIndex(
        verseList,
        currentIdx,
        lang,
        clamped,
        audioFallbackNotice ||
          (locale === "ml"
            ? "സ്റ്റുഡിയോ ശബ്ദം ഇപ്പോൾ ലഭ്യമല്ല — ഉപകരണ ശബ്ദം ഉപയോഗിക്കുന്നു"
            : "Studio voice unavailable right now — using device voice")
      );
    }
  }

  function handleChangePlaybackMode(nextMode: AudioPlaybackMode) {
    setPlaybackMode(nextMode);
    playbackModeRef.current = nextMode;
    setAudioPrefs((prev) => ({
      ...prev,
      autoNextChapter: nextMode === "auto-next",
    }));
  }

  function handleToggleAutoNext() {
    const nextMode: AudioPlaybackMode =
      playbackModeRef.current === "auto-next" ? "stop-after" : "auto-next";
    handleChangePlaybackMode(nextMode);
  }

  function handleResumeFromBookmark(bookmark: AudioResumeBookmark) {
    setAudioDockDismissed(false);
    if (!continuousPlayerRef.current) {
      continuousPlayerRef.current = new ContinuousAudioPlayer();
    }
    // Synchronously unlock the persistent <audio> element inside the tap gesture
    continuousPlayerRef.current.primeMediaSession();
    if (
      bookmark.bookId === currentBook.id &&
      bookmark.chapter === chapter &&
      bookmark.translationId === primaryId
    ) {
      const verseList = versesByTrans[primaryId] || [];
      const idx = Math.max(0, verseList.findIndex((v) => v.verse === bookmark.verse));
      startSpeechFromIndex(idx, speechRateRef.current, audioPrefsRef.current);
      return;
    }
    pendingAutoPlayRef.current = true;
    pendingStartVerseRef.current = bookmark.verse;
    if (
      bookmark.translationId !== primaryId &&
      TRANSLATIONS.some((t) => t.id === bookmark.translationId)
    ) {
      setPrimaryId(bookmark.translationId);
    }
    onChangeLocation(bookmark.bookSlug, bookmark.chapter, bookmark.verse);
  }

  // Keep Screen Wake Lock engaged while Pocket Mode is open and listening
  useEffect(() => {
    if (!pocketModeOpen) {
      setWakeLockActive(false);
      return;
    }
    const navWithWakeLock = navigator as Navigator & {
      wakeLock?: {
        request: (type: "screen") => Promise<{
          release: () => Promise<void>;
          addEventListener: (event: "release", fn: () => void) => void;
        }>;
      };
    };
    if (!navWithWakeLock.wakeLock) {
      setWakeLockActive(false);
      return;
    }

    let released = false;
    let sentinel: {
      release: () => Promise<void>;
      addEventListener: (event: "release", fn: () => void) => void;
    } | null = null;

    const acquire = async () => {
      try {
        const next = await navWithWakeLock.wakeLock!.request("screen");
        if (released) {
          void next.release().catch(() => {});
          return;
        }
        sentinel = next;
        setWakeLockActive(true);
        next.addEventListener("release", () => {
          if (!released) setWakeLockActive(false);
        });
      } catch {
        if (!released) setWakeLockActive(false);
      }
    };

    void acquire();
    const onVis = () => {
      if (document.visibilityState === "visible" && !released) void acquire();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVis);
      setWakeLockActive(false);
      if (sentinel) void sentinel.release().catch(() => {});
    };
  }, [pocketModeOpen]);

  function handleChangeAudioVoice(nextVoice: AudioVoiceId) {
    if (nextVoice === audioPrefsRef.current.voice) return;
    continuousPlayerRef.current?.stopPreview();
    setPreviewingVoiceId(null);

    const nextPrefs: AudioBiblePreferences = { ...audioPrefsRef.current, voice: nextVoice };
    setAudioPrefs(nextPrefs);
    audioPrefsRef.current = nextPrefs;

    const voicePreset = getAudioVoicePreset(nextVoice);
    const voiceLabel = locale === "ml" ? voicePreset.nameMl : voicePreset.nameEn;

    if (speaking || audioLoading) {
      const verseList = versesByTrans[primaryId] || [];
      const liveVerse = continuousPlayerRef.current?.getCurrentVerse() ?? speakingVerse;
      const currentIdx =
        liveVerse !== null
          ? Math.max(0, verseList.findIndex((v) => v.verse === liveVerse))
          : 0;
      startSpeechFromIndex(
        currentIdx,
        speechRateRef.current,
        nextPrefs,
        locale === "ml" ? `${voiceLabel} ശബ്ദത്തിലേക്ക് മാറുന്നു...` : `Switching to ${voiceLabel}...`
      );
      return;
    }

    if (continuousPlayerRef.current?.isPaused()) {
      const liveVerse = continuousPlayerRef.current.getCurrentVerse() ?? speakingVerse;
      continuousPlayerRef.current.stop();
      if (liveVerse !== null) setSpeakingVerse(liveVerse);
      flashAudioStatus(
        locale === "ml" ? `ശബ്ദം: ${voiceLabel}` : `Voice set to ${voiceLabel}`
      );
    }
  }

  function handleChangeAudioTone(nextTone: AudioReadingTone) {
    if (nextTone === audioPrefsRef.current.tone) return;
    continuousPlayerRef.current?.stopPreview();
    setPreviewingVoiceId(null);

    const nextPrefs: AudioBiblePreferences = { ...audioPrefsRef.current, tone: nextTone };
    setAudioPrefs(nextPrefs);
    audioPrefsRef.current = nextPrefs;

    const tonePreset = AUDIO_TONE_PRESETS.find((t) => t.id === nextTone) ?? AUDIO_TONE_PRESETS[0];
    const toneLabel = locale === "ml" ? tonePreset.labelMl : tonePreset.labelEn;

    if (speaking || audioLoading) {
      const verseList = versesByTrans[primaryId] || [];
      const liveVerse = continuousPlayerRef.current?.getCurrentVerse() ?? speakingVerse;
      const currentIdx =
        liveVerse !== null
          ? Math.max(0, verseList.findIndex((v) => v.verse === liveVerse))
          : 0;
      startSpeechFromIndex(
        currentIdx,
        speechRateRef.current,
        nextPrefs,
        locale === "ml" ? `${toneLabel} ഭാവത്തിലേക്ക് മാറുന്നു...` : `Switching to ${toneLabel}...`
      );
      return;
    }

    if (continuousPlayerRef.current?.isPaused()) {
      const liveVerse = continuousPlayerRef.current.getCurrentVerse() ?? speakingVerse;
      continuousPlayerRef.current.stop();
      continuousPlayerRef.current.setTone(nextTone);
      if (liveVerse !== null) setSpeakingVerse(liveVerse);
      flashAudioStatus(
        locale === "ml" ? `ഭാവം: ${toneLabel}` : `Tone · ${toneLabel}`,
        1800
      );
      return;
    }

    continuousPlayerRef.current?.setTone(nextTone);
  }

  function handlePreviewVoice(targetVoice: AudioVoiceId) {
    if (!continuousPlayerRef.current) {
      continuousPlayerRef.current = new ContinuousAudioPlayer();
    }
    if (previewingVoiceId === targetVoice) {
      continuousPlayerRef.current.stopPreview();
      setPreviewingVoiceId(null);
      return;
    }
    if (speaking || audioLoading) {
      if (window.speechSynthesis?.speaking) {
        speechCancelledRef.current = true;
        window.speechSynthesis.cancel();
        if (audioPauseTimerRef.current !== null) {
          window.clearTimeout(audioPauseTimerRef.current);
          audioPauseTimerRef.current = null;
        }
      } else {
        void continuousPlayerRef.current.pause();
      }
      setAudioLoading(false);
      setSpeaking(false);
    }
    const lang: "en" | "ml" = primaryId.startsWith("ml") ? "ml" : "en";
    void continuousPlayerRef.current.previewVoice({
      voice: targetVoice,
      tone: audioPrefsRef.current.tone,
      language: lang,
      speed: speechRateRef.current,
      onStateChange: (isPlaying) => {
        setPreviewingVoiceId((prev) => (isPlaying ? targetVoice : prev === targetVoice ? null : prev));
      },
      onFallback: () => {
        flashAudioStatus(
          locale === "ml"
            ? "ശബ്ദ സാമ്പിൾ ഇപ്പോൾ ലഭ്യമല്ല"
            : "Voice preview unavailable right now",
          2200
        );
      },
    });
  }

  function handleChangeSleepTimer(minutes: number) {
    setSleepTimerMinutes(minutes);
    if (minutes <= 0) {
      sleepEndsAtRef.current = null;
      setSleepRemainingSeconds(null);
    } else {
      sleepEndsAtRef.current = Date.now() + minutes * 60 * 1000;
      setSleepRemainingSeconds(minutes * 60);
    }
  }

  // Keep MediaSession lock-screen metadata, progress bar, and hardware buttons synced
  const mediaHandlersRef = useRef<{
    onPlay: () => void;
    onPause: () => void;
    onStop: () => void;
    onPrevChapter: () => void;
    onNextChapter: () => void;
    onSkipBackward: () => void;
    onSkipForward: () => void;
    onSeekTo: (seconds: number) => void;
  }>({
    onPlay: () => {},
    onPause: () => {},
    onStop: () => {},
    onPrevChapter: () => {},
    onNextChapter: () => {},
    onSkipBackward: () => {},
    onSkipForward: () => {},
    onSeekTo: () => {},
  });

  mediaHandlersRef.current = {
    onPlay: () => {
      if (!speaking && !audioLoading) handleToggleSpeech();
    },
    onPause: () => {
      if (speaking || audioLoading) handleToggleSpeech();
    },
    onStop: () => {
      stopAudioPlayback(true, false);
    },
    onPrevChapter: () => {
      if (!prevChapterTarget) return;
      pendingAutoPlayRef.current = speaking || Boolean(continuousPlayerRef.current?.isPaused());
      pendingStartVerseRef.current = 1;
      handleNavigateAdjacent(-1);
    },
    onNextChapter: () => {
      if (!nextChapterTarget) return;
      pendingAutoPlayRef.current = speaking || Boolean(continuousPlayerRef.current?.isPaused());
      pendingStartVerseRef.current = 1;
      handleNavigateAdjacent(1);
    },
    onSkipBackward: () => handleSkipVerse(-1),
    onSkipForward: () => handleSkipVerse(1),
    onSeekTo: (seconds: number) => {
      const total = speechTimeline.totalSeconds;
      if (total > 0) handleSeekAudio(Math.max(0, Math.min(1, seconds / total)));
    },
  };

  useEffect(() => {
    const isSessionActive =
      speaking || audioLoading || Boolean(continuousPlayerRef.current?.isPaused());
    if (!isSessionActive) {
      mediaSessionRef.current?.updatePlaybackState("none");
      return;
    }

    if (!mediaSessionRef.current) {
      mediaSessionRef.current = new AudioMediaSessionController();
    }
    const controller = mediaSessionRef.current;
    controller.setHandlers({
      onPlay: () => mediaHandlersRef.current.onPlay(),
      onPause: () => mediaHandlersRef.current.onPause(),
      onStop: () => mediaHandlersRef.current.onStop(),
      onPrevChapter: prevChapterTarget ? () => mediaHandlersRef.current.onPrevChapter() : undefined,
      onNextChapter: nextChapterTarget ? () => mediaHandlersRef.current.onNextChapter() : undefined,
      onSkipBackward: () => mediaHandlersRef.current.onSkipBackward(),
      onSkipForward: () => mediaHandlersRef.current.onSkipForward(),
      onSeekTo: (s) => mediaHandlersRef.current.onSeekTo(s),
    });

    const activeVoice = getAudioVoicePreset(audioPrefs.voice);
    const meta = formatLockScreenMetadata({
      bookName: useNativeMl ? currentBook.nameMl : currentBook.nameEn,
      chapter,
      verse: speakingVerse,
      narratorName: locale === "ml" ? activeVoice.nameMl : activeVoice.nameEn,
      translationCode: primaryMeta.code,
      locale,
    });
    controller.updateMetadata(meta);
    controller.updatePlaybackState(speaking || audioLoading ? "playing" : "paused");
    controller.updatePositionState({
      durationSeconds: speechTimeline.totalSeconds,
      positionSeconds: speechTimeline.elapsedSeconds,
      playbackRate: speechRate,
    });
  }, [
    speaking,
    audioLoading,
    speakingVerse,
    useNativeMl,
    currentBook.nameMl,
    currentBook.nameEn,
    chapter,
    audioPrefs.voice,
    primaryMeta.code,
    locale,
    speechRate,
    speechTimeline.totalSeconds,
    speechTimeline.elapsedSeconds,
    prevChapterTarget,
    nextChapterTarget,
  ]);

  // Save current listening verse when app moves to background or closes
  useEffect(() => {
    const saveLiveVerse = () => {
      const liveVerse = continuousPlayerRef.current?.getCurrentVerse() ?? speakingVerse;
      if (liveVerse && liveVerse > 0 && (speaking || continuousPlayerRef.current?.isPaused())) {
        persistListeningBookmark(liveVerse);
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === "hidden") saveLiveVerse();
    };
    document.addEventListener("visibilitychange", onVisChange);
    window.addEventListener("pagehide", saveLiveVerse);
    return () => {
      document.removeEventListener("visibilitychange", onVisChange);
      window.removeEventListener("pagehide", saveLiveVerse);
    };
  });

  function handleToggleCompareEdition(targetId: string) {
    if (targetId === primaryId) return;
    setCompareId((prev) => (prev === targetId ? null : targetId));
  }

  function handleTouchStartSwipe(e: React.TouchEvent<HTMLElement>) {
    if (!isMobileView || e.touches.length !== 1 || overlayOpen) {
      swipeStartRef.current = null;
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input, select, textarea")) {
      swipeStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    swipeStartRef.current = { x: t.clientX, y: t.clientY };
  }

  function handleTouchEndSwipe(e: React.TouchEvent<HTMLElement>) {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (
      !isMobileView ||
      !readerSettings.swipeChapters ||
      !start ||
      e.changedTouches.length !== 1 ||
      overlayOpen
    ) {
      return;
    }
    const t = e.changedTouches[0];
    const dir = detectChapterSwipeDirection(t.clientX - start.x, t.clientY - start.y);
    if (dir === 1 && nextChapterTarget) {
      handleNavigateAdjacent(1);
    } else if (dir === -1 && prevChapterTarget) {
      handleNavigateAdjacent(-1);
    }
  }

  async function handleImportJsonOrUsfm(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const fallbackId = primaryMeta.requiresLicenseOrImport ? primaryId : "ml-bsi";
      const parsed = parseImportedBibleFile(raw, fallbackId);
      if (!parsed || parsed.chapters.length === 0) {
        setImportStatus(
          locale === "ml"
            ? "സാധുവായ JSON അല്ലെങ്കിൽ USFM (.usfm / .sfm) ബൈബിൾ ഫയൽ അപ്‌ലോഡ് ചെയ്യുക."
            : "Upload a valid Bible JSON or USFM (.usfm / .sfm) file."
        );
        return;
      }

      const targetTransId = parsed.translationId || fallbackId;
      for (const batch of parsed.chapters) {
        await offlineDb.cachedChapters.put({
          id: `${targetTransId}:${batch.bookId}:${batch.chapter}`,
          translationId: targetTransId,
          bookId: batch.bookId,
          chapter: batch.chapter,
          verses: batch.verses,
          cachedAt: Date.now(),
        });
      }

      if (targetTransId !== primaryId && TRANSLATIONS.some((t) => t.id === targetTransId)) {
        setPrimaryId(targetTransId);
      }

      const hasCurrentChapter = parsed.chapters.some(
        (c) => c.bookId === currentBook.id && c.chapter === chapter
      );
      if (!hasCurrentChapter && parsed.chapters.length > 0) {
        const first = parsed.chapters[0];
        const targetBook = CANON_66.find((b) => b.id === first.bookId);
        if (targetBook) {
          onChangeLocation(targetBook.slug, first.chapter);
        }
      }

      clearChapterMemoryCache();
      setImportNonce((n) => n + 1);
      const transCode = TRANSLATIONS.find((t) => t.id === targetTransId)?.code || targetTransId;
      setImportStatus(
        locale === "ml"
          ? `${transCode}: ${parsed.totalVerses} വാക്യങ്ങൾ (${parsed.chapters.length} അധ്യായങ്ങൾ) ഓഫ്‌ലൈനിൽ ഇംപോർട്ട് ചെയ്തു.`
          : `Imported ${parsed.totalVerses} verses (${parsed.chapters.length} chapters) for ${transCode} offline.`
      );
    } catch {
      setImportStatus(
        locale === "ml"
          ? "ഫയൽ വായിക്കുന്നതിൽ പിശക്. സാധുവായ JSON അല്ലെങ്കിൽ USFM അപ്‌ലോഡ് ചെയ്യുക."
          : "Could not read file. Upload valid Bible JSON or USFM (.usfm / .sfm)."
      );
    } finally {
      input.value = "";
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
  const curatedRelatedCount = useMemo(
    () =>
      firstSelectedKey
        ? getBidirectionalCuratedRefs(firstSelectedKey, CROSS_REFERENCES_DATA).length
        : 0,
    [firstSelectedKey]
  );

  const selectedPrimaryText = useMemo(() => {
    if (selectedVerses.length === 0) return "";
    return [...selectedVerses]
      .sort((a, b) => a - b)
      .map((vNum) => lookupMap.get(`${primaryId}:${vNum}`)?.text?.trim() || "")
      .filter(Boolean)
      .join(" ");
  }, [selectedVerses, lookupMap, primaryId]);

  const selectedEnglishText = useMemo(() => {
    if (selectedVerses.length === 0) return "";
    const enId = activeIds.find((id) => id.startsWith("en-")) || "en-web";
    return [...selectedVerses]
      .sort((a, b) => a - b)
      .map((vNum) => lookupMap.get(`${enId}:${vNum}`)?.text?.trim() || "")
      .filter(Boolean)
      .join(" ");
  }, [selectedVerses, activeIds, lookupMap]);

  const selectedMalayalamText = useMemo(() => {
    if (selectedVerses.length === 0) return "";
    const mlId = activeIds.find((id) => id.startsWith("ml-")) || "ml-irvmal";
    return [...selectedVerses]
      .sort((a, b) => a - b)
      .map((vNum) => lookupMap.get(`${mlId}:${vNum}`)?.text?.trim() || "")
      .filter(Boolean)
      .join(" ");
  }, [selectedVerses, activeIds, lookupMap]);

  const nativeBookDisplayName = useNativeMl ? currentBook.nameMl : currentBook.nameEn;

  return (
    <div
      className="transition-colors duration-300"
      style={
        hasCustomReaderColors
          ? { backgroundColor: resolvedReaderColors.backgroundColor }
          : undefined
      }
    >
      {/* Clean Auto-Hiding Reader Toolbar (Minimal on Mobile, Full Workspace on Desktop) */}
      <div
        data-testid="reader-top-toolbar"
        className={`no-print sticky top-[calc(3.5rem+env(safe-area-inset-top))] md:top-14 z-30 border-b border-black/10 dark:border-white/12 bg-white/95 dark:bg-black/95 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_6px_18px_-12px_rgba(0,0,0,0.14)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          chromeHidden
            ? "max-md:-translate-y-[calc(100%+3.5rem+env(safe-area-inset-top))] max-md:pointer-events-none"
            : "translate-y-0"
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-end sm:justify-between gap-2 px-3 sm:px-5 lg:px-6 py-2">
          {/* Left: Compact Book / Chapter Trigger (shown on tablet/desktop; mobile uses the bottom floating capsule) */}
          <div className="hidden sm:flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => openPickerAt("book")}
              aria-label={locale === "ml" ? "പുസ്തകവും അധ്യായവും തിരഞ്ഞെടുക്കുക" : "Select Bible book and chapter"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#9a743b]/28 dark:border-[#d4b47b]/25 bg-[#f5ecdc] dark:bg-[#231c15] px-3 text-[13px] font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors min-w-0"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
              <span className="truncate max-w-[210px]">
                {nativeBookDisplayName} {chapter}
              </span>
              <ChevronDown className="h-3 w-3 shrink-0 opacity-65" aria-hidden="true" />
            </button>

            <div className="hidden sm:flex items-center gap-0.5 ml-1">
              <button
                type="button"
                disabled={!prevChapterTarget}
                onClick={() => handleNavigateAdjacent(-1)}
                aria-label="Previous chapter"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#4c3718] dark:text-[#ebd8b5] disabled:opacity-30 hover:bg-[#1b1815]/8 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!nextChapterTarget}
                onClick={() => handleNavigateAdjacent(1)}
                aria-label="Next chapter"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#4c3718] dark:text-[#ebd8b5] disabled:opacity-30 hover:bg-[#1b1815]/8 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right: Accessible Audio, Search, Compare, Settings & Version Pill */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="reader-header-audio-btn"
              onClick={() => (isMobileView ? setShowAudioSheet(true) : handleToggleSpeech())}
              aria-label={
                isMobileView
                  ? speaking
                    ? "Open audio player (playing)"
                    : copy.audioListen
                  : speaking
                    ? "Stop audio reading"
                    : copy.audioListen
              }
              title={
                locale === "ml"
                  ? `${getAudioVoicePreset(audioPrefs.voice).nameMl} · ${copy.audioListen}`
                  : `${getAudioVoicePreset(audioPrefs.voice).nameEn} · ${copy.audioListen}`
              }
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition-colors shrink-0 ${
                speaking
                  ? "bg-[#c43d3d]/15 text-[#b42323] dark:text-[#ff8a8a]"
                  : "text-[#473f36] dark:text-[#d0c8bd] hover:bg-[#1b1815]/8 dark:hover:bg-white/10"
              }`}
            >
              {audioLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : speaking ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Volume2 className="h-[18px] w-[18px]" />
              )}
            </button>

            <button
              type="button"
              data-testid="bible-reader-search-btn"
              onClick={() => {
                setShowVerseSearch((s) => !s);
                setShowSettings(false);
                setShowColorPanel(false);
                setShowBookPicker(false);
                setShowVersionsSheet(false);
              }}
              aria-expanded={showVerseSearch}
              aria-label={locale === "ml" ? "വാക്യം തിരയുക" : "Search Bible verses"}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition-colors shrink-0 ${
                showVerseSearch
                  ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#12100e]"
                  : "text-[#473f36] dark:text-[#d0c8bd] hover:bg-[#1b1815]/8 dark:hover:bg-white/10"
              }`}
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={compareId ? copy.stopCompare : copy.compare}
              onClick={() =>
                setCompareId((c) => (c ? null : primaryId.startsWith("ml-") ? "en-web" : "ml-irvmal"))
              }
              className={`inline-flex h-9 w-9 sm:w-auto items-center justify-center gap-1 rounded-full sm:px-2.5 text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
                compareId
                  ? "bg-[#1e3d59] text-white dark:bg-[#85b2d9] dark:text-[#101820]"
                  : "text-[#473f36] dark:text-[#d0c8bd] hover:bg-[#1b1815]/8 dark:hover:bg-white/10"
              }`}
            >
              <Columns2 className="h-[17px] w-[17px]" aria-hidden="true" />
              <span className="hidden md:inline">
                {compareId ? copy.stopCompare : copy.compare}
              </span>
            </button>

            <button
              type="button"
              data-testid="reader-display-settings-btn"
              onClick={() => {
                setSettingsTab("appearance");
                setShowSettings((s) => !s);
                setShowColorPanel(false);
                setShowVerseSearch(false);
                setShowBookPicker(false);
                setShowVersionsSheet(false);
              }}
              aria-expanded={showSettings}
              aria-label={locale === "ml" ? "ക്രമീകരണം" : "Settings"}
              title={locale === "ml" ? "ബൈബിൾ ക്രമീകരണങ്ങൾ" : "Reader Settings Studio"}
              className={`inline-flex h-9 w-9 sm:w-auto items-center justify-center gap-1.5 rounded-full sm:px-2.5 text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
                showSettings
                  ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#12100e]"
                  : "text-[#473f36] dark:text-[#d0c8bd] hover:bg-[#1b1815]/8 dark:hover:bg-white/10"
              }`}
            >
              <SlidersHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
              <span className="hidden xl:inline">{locale === "ml" ? "ക്രമീകരണം" : "Settings"}</span>
            </button>

            <button
              type="button"
              data-testid="reader-color-btn"
              onClick={() => {
                setShowColorPanel((c) => !c);
                setShowSettings(false);
                setShowVerseSearch(false);
                setShowBookPicker(false);
                setShowVersionsSheet(false);
              }}
              aria-expanded={showColorPanel}
              aria-label={
                locale === "ml"
                  ? "പശ്ചാത്തലവും അക്ഷര നിറവും മാറ്റുക"
                  : "Change background and font color"
              }
              title={
                locale === "ml"
                  ? "പശ്ചാത്തലവും അക്ഷര നിറവും"
                  : "Background & Font Color"
              }
              className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition-colors shrink-0 ${
                showColorPanel
                  ? "bg-[#9a743b]/18 text-[#9a743b] dark:text-[#d4b47b]"
                  : "text-[#473f36] dark:text-[#d0c8bd] hover:bg-[#1b1815]/8 dark:hover:bg-white/10"
              }`}
            >
              <Palette className="h-[17px] w-[17px]" aria-hidden="true" />
              {hasCustomReaderColors && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 h-2 w-2 rounded-full border border-white dark:border-black"
                  style={{ backgroundColor: resolvedReaderColors.backgroundColor }}
                />
              )}
            </button>

            {/* Mobile Compact Version Pill (opens clean Versions sheet) */}
            <button
              type="button"
              data-testid="reader-version-pill-btn"
              onClick={() => {
                setShowVersionsSheet(true);
                setShowSettings(false);
                setShowColorPanel(false);
                setShowVerseSearch(false);
                setShowBookPicker(false);
              }}
              aria-label={locale === "ml" ? "ബൈബിൾ പതിപ്പ് മാറ്റുക" : "Change Bible version"}
              className="md:hidden inline-flex h-9 items-center gap-1.5 rounded-full border border-[#295173]/28 dark:border-[#85b2d9]/28 bg-[#eaf0f6] dark:bg-[#131d27] px-2.5 text-xs font-bold text-[#18354f] dark:text-[#d9ebfb] hover:border-[#1e3d59] dark:hover:border-[#85b2d9] cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="h-3.5 w-3.5 text-[#224869] dark:text-[#8ebae0]" aria-hidden="true" />
              <span>{primaryMeta.code}</span>
            </button>

            {/* Desktop Classic Inline Version & Compare Selects */}
            <div className="hidden md:inline-flex items-center gap-1.5 shrink-0">
              <div className="relative inline-flex items-center">
                <Globe
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#224869] dark:text-[#8ebae0]"
                  aria-hidden="true"
                />
                <select
                  data-testid="reader-desktop-version-select"
                  title={primaryMeta.fullName}
                  value={primaryId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setPrimaryId(nextId);
                    if (compareId === nextId) setCompareId(null);
                  }}
                  aria-label={locale === "ml" ? "ബൈബിൾ പതിപ്പ് തിരഞ്ഞെടുക്കുക" : "Select primary Bible version"}
                  className="h-9 appearance-none rounded-full border border-[#295173]/28 dark:border-[#85b2d9]/28 bg-[#eaf0f6] dark:bg-[#131d27] pl-8 pr-7 text-xs font-bold text-[#18354f] dark:text-[#d9ebfb] hover:border-[#1e3d59] dark:hover:border-[#85b2d9] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#295173]/30"
                >
                  <optgroup label={locale === "ml" ? "മലയാളം" : "Malayalam"}>
                    {TRANSLATIONS.filter((t) => t.languageCode === "ml").map((t) => (
                      <option key={t.id} value={t.id} title={t.fullName}>
                        {t.code}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={locale === "ml" ? "ഇംഗ്ലീഷ്" : "English"}>
                    {TRANSLATIONS.filter((t) => t.languageCode === "en").map((t) => (
                      <option key={t.id} value={t.id} title={t.fullName}>
                        {t.code}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 h-3 w-3 text-[#224869] dark:text-[#8ebae0] opacity-75"
                  aria-hidden="true"
                />
              </div>

              {compareId && (
                <div className="relative inline-flex items-center">
                  <select
                    data-testid="reader-desktop-compare-select"
                    value={compareId}
                    onChange={(e) => setCompareId(e.target.value || null)}
                    aria-label={locale === "ml" ? "താരതമ്യ പതിപ്പ് തിരഞ്ഞെടുക്കുക" : "Select compare Bible version"}
                    className="h-9 max-w-[155px] appearance-none rounded-full border border-[#1e3d59]/30 dark:border-[#85b2d9]/30 bg-white dark:bg-[#1b2632] pl-3 pr-7 text-xs font-semibold text-[#18354f] dark:text-[#d9ebfb] hover:border-[#1e3d59] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1e3d59]/30"
                  >
                    <optgroup label={locale === "ml" ? "മലയാളം" : "Malayalam"}>
                      {TRANSLATIONS.filter((t) => t.languageCode === "ml" && t.id !== primaryId).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={locale === "ml" ? "ഇംഗ്ലീഷ്" : "English"}>
                      {TRANSLATIONS.filter((t) => t.languageCode === "en" && t.id !== primaryId).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2 h-3 w-3 text-[#224869] dark:text-[#8ebae0] opacity-75"
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark mode"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 cursor-pointer transition-colors shrink-0"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-[#d4b47b]" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print chapter"
              className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-full text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 cursor-pointer transition-colors shrink-0"
            >
              <Printer className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setDistractionFree((d) => !d)}
              aria-pressed={distractionFree}
              aria-label={distractionFree ? copy.exitFullscreen : copy.distractionFree}
              className={`hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition-colors shrink-0 ${
                distractionFree
                  ? "bg-[#1b1815]/10 text-[#1b1815] dark:bg-white/14 dark:text-[#f4efe6]"
                  : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10"
              }`}
            >
              {distractionFree ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowSideNotes((s) => !s)}
              aria-pressed={showSideNotes}
              aria-label={locale === "ml" ? "പഠന വശങ്ങൾ" : "Study Sides"}
              className={`hidden lg:inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                showSideNotes
                  ? "bg-[#2e5a44] text-[#faf7f2] shadow-xs dark:bg-[#7ec49f] dark:text-[#111915]"
                  : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10"
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === "ml" ? "പഠന വശങ്ങൾ" : "Study Sides"}</span>
            </button>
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
              className="overflow-hidden border-t border-black/10 dark:border-white/12 bg-white/98 dark:bg-[#0a0a0a]/98 px-3 sm:px-5 lg:px-6"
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

        {/* Background & Font Color Quick Bar */}
        <AnimatePresence>
          {showColorPanel && (
            <motion.div
              data-testid="reader-color-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-black/10 dark:border-white/12 bg-white/98 dark:bg-[#0a0a0a]/98 px-3 sm:px-5 lg:px-6"
            >
              <div className="mx-auto max-w-[1440px] py-3 space-y-2">
                <ReaderColorControls
                  locale={locale}
                  deviceTheme={theme}
                  value={readerAppearance}
                  onChange={setReaderAppearance}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setShowColorPanel(false);
                      setSettingsTab("appearance");
                      setShowSettings(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
                  >
                    <span>
                      {locale === "ml"
                        ? "കൂടുതൽ വായനാ ക്രമീകരണങ്ങൾ തുറക്കുക →"
                        : "Open Full Reader Settings Studio →"}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Main Scripture Reading Canvas + Flanking Study Margins */}
      <article
        onTouchStart={handleTouchStartSwipe}
        onTouchEnd={handleTouchEndSwipe}
        className={`mx-auto px-3 sm:px-5 lg:px-6 pt-3.5 sm:pt-4 pb-36 md:pb-8 transition-all ${
          showSideNotes && distractionFree && activeIds.length === 1
            ? "max-w-[1440px]"
            : distractionFree && activeIds.length === 1
              ? typographyTokens.columnMaxWidthClass
              : "max-w-[1360px]"
        }`}
      >
        <div
          className={
            showSideNotes && distractionFree && activeIds.length === 1 && verseNumbers.length > 0
              ? "grid grid-cols-1 xl:grid-cols-[264px_minmax(0,1fr)_288px] xl:items-start xl:gap-4"
              : ""
          }
        >
          {/* Left Margin Rail (Main Points, Book Context, Original Words, Measures & Patterns) */}
          {showSideNotes && verseNumbers.length > 0 && distractionFree && activeIds.length === 1 && (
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
          <div
            className={`min-w-0 ${
              showSideNotes && distractionFree && activeIds.length === 1
                ? `${typographyTokens.columnMaxWidthClass} mx-auto w-full`
                : ""
            }`}
          >
        {/* Genre-Reactive Chapter Folio Masthead (Rich or Compact Minimal) */}
        {readerSettings.chapterHeaderStyle === "minimal" ? (
          <header
            data-testid="bible-chapter-header-minimal"
            className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 dark:border-white/12 bg-white/80 dark:bg-white/[0.03] px-3.5 py-2"
          >
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-[#1b1815] dark:text-[#f4efe6] tabular-nums truncate">
                {nativeBookDisplayName} {chapter}
              </h1>
              {verseNumbers.length > 0 && (
                <span className="font-mono-tabular text-[11px] text-[#6b6257] dark:text-[#a89f93] tabular-nums">
                  · {verseNumbers.length} {locale === "ml" ? "വാക്യങ്ങൾ" : "verses"}
                </span>
              )}
            </div>
            <div className="no-print flex items-center gap-2 shrink-0">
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
                  } inline-flex items-center gap-1 rounded-lg border border-[#2e5a44]/30 dark:border-[#7ec49f]/35 px-2.5 py-1 text-[11px] font-semibold text-[#26513c] dark:text-[#88cca8] cursor-pointer`}
                >
                  <Layers className="h-3 w-3" aria-hidden="true" />
                  <span>{locale === "ml" ? "കുറിപ്പുകൾ ↓" : "Notes ↓"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenStudyMentor([`${currentBook.id}.${chapter}.1`], primaryId)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
              >
                <span>{copy.studyMentor}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </header>
        ) : (
        <header
          data-testid="bible-chapter-header-rich"
          className={`relative overflow-hidden mb-2.5 sm:mb-3 rounded-[16px] sm:rounded-[18px] border px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_10px_24px_-20px_rgba(27,24,21,0.2)] ${bookTheme.headerBgClass} ${bookTheme.headerBorderClass}`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: bookTheme.ambientGlow }}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <p className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${bookTheme.eyebrowTextClass}`}>
                {currentBook.testament === "OT" ? copy.oldTestament : copy.newTestament} ·{" "}
                {locale === "ml" ? bookTheme.labelMl : bookTheme.labelEn}
              </p>
              <h1 className="font-display text-lg sm:text-2xl leading-tight font-bold text-[#1b1815] dark:text-[#f4efe6] tabular-nums tracking-tight text-balance">
                {nativeBookDisplayName} {chapter}
              </h1>
              <p className="text-[11px] font-medium text-[#574f46] dark:text-[#c7bfb4] font-mono-tabular">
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
                  } inline-flex items-center gap-1 rounded-full border border-[#2e5a44]/30 dark:border-[#7ec49f]/35 bg-[#faf7f2]/90 dark:bg-[#191f1b]/90 px-2.5 py-1 text-[11px] font-semibold text-[#26513c] dark:text-[#88cca8] hover:border-[#2e5a44] cursor-pointer transition-colors whitespace-nowrap shrink-0`}
                >
                  <Layers className="h-3 w-3" aria-hidden="true" />
                  <span>{locale === "ml" ? "മാപ്പും കുറിപ്പുകളും ↓" : "Map & Study Notes ↓"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenStudyMentor([`${currentBook.id}.${chapter}.1`], primaryId)}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#e5c78f] via-[#c7a46b] to-[#b58c4c] pl-3 pr-1 py-0.5 text-[11px] font-semibold text-[#1b1815] shadow-[0_6px_16px_-10px_rgba(154,116,59,0.5)] hover:brightness-105 cursor-pointer transition-all whitespace-nowrap shrink-0"
              >
                <span>{copy.studyMentor}</span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1b1815] text-[#f3efe8]">
                  <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>

          {/* Chapter Reading Depth Track */}
          <div className="relative z-10 mt-2 h-[3px] w-full overflow-hidden rounded-full bg-[#1b1815]/10 dark:bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-300 ${bookTheme.progressBarClass}`}
              style={{
                width: `${Math.max(4, Math.round((chapter / Math.max(1, currentBook.chapterCount)) * 100))}%`,
              }}
            />
          </div>
        </header>
        )}

        {verseNumbers.length > 0 && chapterScenes.length > 0 && (
          <ChapterVisualBanner
            locale={locale}
            bookName={bookDisplayName}
            chapter={chapter}
            scenes={chapterScenes}
            showScenes={showPassageVisuals}
            onToggleShowScenes={() => setShowPassageVisuals((s) => !s)}
            onJumpToScene={jumpToPassageScene}
            onInspectScene={setActiveSceneModal}
            bookTheme={bookTheme}
          />
        )}

        {verseNumbers.length === 0 ? (
          loading ? (
            <div
              data-testid="bible-verses-container"
              className="rounded-[20px] sm:rounded-[24px] border border-black/10 dark:border-white/14 bg-white dark:bg-black p-2.5 sm:p-5 min-h-[240px] transition-colors duration-200"
              style={{
                backgroundColor: resolvedReaderColors.backgroundColor,
                color: resolvedReaderColors.textColor,
                borderColor: resolvedReaderColors.borderColor,
              }}
            />
          ) :
          primaryMeta.requiresLicenseOrImport || metaByTrans[primaryId]?.requiresLicenseOrImport ? (
            <div
              data-testid="licensed-edition-notice"
              className="rounded-[22px] border border-[#9a743b]/30 dark:border-[#d4b47b]/30 bg-white dark:bg-[#141210] p-6 sm:p-8 text-center space-y-4 shadow-[0_14px_38px_-24px_rgba(0,0,0,0.12)]"
            >
              <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#f5ecdc] dark:bg-[#261f16] text-[#9a743b] dark:text-[#d4b47b]">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-xl mx-auto">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
                  {primaryMeta.code} · {primaryMeta.licenseType}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
                  {locale === "ml"
                    ? "ബി.എസ്.ഐ. മലയാളം സ്റ്റാൻഡേർഡ് വേർഷൻ (BSI-MSV)"
                    : "Bible Society of India — Malayalam Standard Version"}
                </h2>
                <p className="text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
                  {locale === "ml"
                    ? "BSI മലയാളം സ്റ്റാൻഡേർഡ് വേർഷൻ ബൈബിൾ പകർപ്പവകാശ സംരക്ഷിതമായതിനാൽ (© The Bible Society of India) അതിന്റെ പാഠം അനുമതിയില്ലാതെ ഉൾപ്പെടുത്താൻ കഴിയില്ല. അംഗീകൃത API.Bible / BSI ലൈസൻസ് വഴിയോ നിങ്ങളുടെ സ്വന്തം JSON / USFM ഫയൽ ഇംപോർട്ട് ചെയ്തോ ഇത് വായിക്കാം."
                    : "The Bible Society of India's Malayalam Standard Version is copyrighted (© The Bible Society of India) and cannot be bundled without a BSI / API.Bible license. Connect a server-side API.Bible license key or import your own licensed JSON / USFM file to read it offline."}
                </p>
              </div>

              {importStatus && (
                <p className="text-xs font-medium text-[#9a743b] dark:text-[#d4b47b]">
                  {importStatus}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <label className="inline-flex items-center gap-2 rounded-full bg-[#1b1815] dark:bg-[#f4efe6] px-4 py-2 text-xs font-semibold text-[#faf7f2] dark:text-[#1b1815] hover:opacity-90 cursor-pointer transition-opacity">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {locale === "ml"
                      ? "ലൈസൻസ് ചെയ്ത JSON / USFM ഇംപോർട്ട് ചെയ്യുക"
                      : "Import Licensed JSON / USFM"}
                  </span>
                  <input
                    type="file"
                    accept=".json,.usfm,.sfm,.txt"
                    onChange={handleImportJsonOrUsfm}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setPrimaryId("ml-sat");
                    if (compareId === "ml-sat") setCompareId(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#9a743b]/40 dark:border-[#d4b47b]/40 bg-[#f5ecdc]/70 dark:bg-[#241d15] px-4 py-2 text-xs font-semibold text-[#5b3f16] dark:text-[#e6c891] hover:border-[#9a743b] cursor-pointer transition-colors"
                >
                  <span>
                    {locale === "ml"
                      ? "സത്യവേദപുസ്തകം 1910 വായിക്കുക (ML-1910)"
                      : "Read Open 1910 Satyavedapusthakam (ML-1910)"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPrimaryId("ml-irvmal");
                    if (compareId === "ml-irvmal") setCompareId(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1b1815]/15 dark:border-white/15 px-4 py-2 text-xs font-semibold text-[#3f3830] dark:text-[#e2dad0] hover:bg-[#1b1815]/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <span>{locale === "ml" ? "IRVMAL വായിക്കുക" : "Read IRVMAL"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-black/10 dark:border-white/14 bg-white dark:bg-black p-6 text-center space-y-2.5">
              <p className="font-display text-xl font-semibold text-black dark:text-white">
                {locale === "ml"
                  ? "ഈ അധ്യായം ഇപ്പോൾ ഓഫ്‌ലൈനിൽ ലഭ്യമല്ല"
                  : "Chapter unavailable offline for this translation"}
              </p>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 max-w-xl mx-auto leading-relaxed">
                {locale === "ml"
                  ? "ഇന്റർനെറ്റ് കണക്ഷൻ പരിശോധിക്കുക അല്ലെങ്കിൽ മറ്റ് ഇംഗ്ലീഷ് / മലയാളം പതിപ്പുകൾ (WEB, BSB, KJV, IRVMAL, ML-MCB, ML-1910, ML-WP) തിരഞ്ഞെടുക്കുക."
                  : "Check your internet connection to load this chapter, or save the book for offline reading in Display Settings."}
              </p>
            </div>
          )
        ) : (
          <div
            data-testid="bible-verses-container"
            data-chapter-key={`${currentBook.id}:${chapter}`}
            data-reading-flow={readerSettings.readingFlow}
            className={`relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-black/10 dark:border-white/14 bg-white dark:bg-black p-2.5 sm:p-5 shadow-[0_14px_38px_-24px_rgba(0,0,0,0.12)] ${typographyTokens.verseListSpacingClass} transition-all duration-150 ${
              loading ? "opacity-80" : "opacity-100"
            }`}
            style={{
              backgroundColor: resolvedReaderColors.backgroundColor,
              color: resolvedReaderColors.textColor,
              borderColor: resolvedReaderColors.borderColor,
            }}
          >
            {/* Warm Evening Blue-Light Comfort Overlay */}
            {typographyTokens.warmOverlayOpacity > 0 && (
              <div
                aria-hidden="true"
                data-testid="bible-warmth-overlay"
                className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply"
                style={{
                  backgroundColor: `rgba(255, 198, 120, ${typographyTokens.warmOverlayOpacity * 0.62})`,
                }}
              />
            )}

            {/* Parallel Headers */}
            {activeIds.length > 1 && readerSettings.parallelLayout === "columns" && (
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

            {compareId &&
              (versesByTrans[compareId]?.length || 0) === 0 &&
              TRANSLATIONS.find((t) => t.id === compareId)?.requiresLicenseOrImport && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#9a743b]/30 dark:border-[#d4b47b]/30 bg-[#f5ecdc]/60 dark:bg-[#241d15] px-3.5 py-2.5 text-xs">
                  <span className="text-[#5b3f16] dark:text-[#e6c891]">
                    {locale === "ml"
                      ? "BSI-MSV പകർപ്പവകാശ സംരക്ഷിതമാണ് — ലൈസൻസ് ചെയ്ത JSON / USFM ഇംപോർട്ട് ചെയ്യുക അല്ലെങ്കിൽ ML-1910 താരതമ്യം ചെയ്യുക."
                      : "BSI-MSV requires a BSI/API.Bible license or local JSON/USFM import."}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCompareId("ml-sat")}
                      className="font-semibold text-[#8a632b] dark:text-[#e2c287] underline cursor-pointer"
                    >
                      {locale === "ml" ? "ML-1910 താരതമ്യം" : "Compare ML-1910"}
                    </button>
                  </div>
                </div>
              )}

            {readerSettings.readingFlow === "paragraph" && activeIds.length === 1 ? (
              (() => {
                const isMl = primaryId.startsWith("ml");
                const sections: Array<{
                  key: string;
                  heading?: string;
                  scene?: PassageScene | null;
                  verses: number[];
                }> = [];
                for (const vNum of verseNumbers) {
                  const entry = lookupMap.get(`${primaryId}:${vNum}`);
                  const anchoredScene =
                    showPassageVisuals && chapterScenes.length > 0
                      ? getSceneAnchoredBeforeVerse(currentBook.id, chapter, vNum)
                      : null;
                  const heading = showHeadings ? entry?.sectionHeading : undefined;
                  if (sections.length === 0 || heading || anchoredScene) {
                    sections.push({
                      key: `sec-${vNum}`,
                      heading,
                      scene: anchoredScene,
                      verses: [vNum],
                    });
                  } else {
                    sections[sections.length - 1].verses.push(vNum);
                  }
                }
                return sections.map((sec) => (
                  <div key={sec.key} className="space-y-2.5">
                    {sec.scene && (
                      <PassageSceneInlinePlate
                        scene={sec.scene}
                        locale={locale}
                        bookTheme={bookTheme}
                        onInspectScene={setActiveSceneModal}
                        onJumpToStartVerse={jumpToChapterVerse}
                      />
                    )}
                    {sec.heading && (
                      <h2
                        className={`mt-2 mb-1 pb-1 border-b border-black/10 dark:border-white/10 text-sm font-semibold ${
                          surfaceMatchesDevice ? bookTheme.sectionHeadingClass : "opacity-90"
                        }`}
                        style={{
                          borderColor: resolvedReaderColors.borderColor,
                          ...(surfaceMatchesDevice
                            ? {}
                            : { color: resolvedReaderColors.textColor }),
                        }}
                      >
                        {sec.heading}
                      </h2>
                    )}
                    <p
                      style={{
                        fontSize: `${fontSize}px`,
                        lineHeight: typographyTokens.lineHeightNumber,
                        color: resolvedReaderColors.textColor,
                        ...(isMl ? {} : { fontFamily: typographyTokens.englishFontFamily }),
                      }}
                      className={`px-2 sm:px-3.5 py-1 text-black dark:text-white ${typographyTokens.fontWeightClass} ${typographyTokens.textAlignClass} ${
                        isMl ? "scripture-serif-ml" : "font-serif-en"
                      }`}
                    >
                      {sec.verses.map((vNum) => {
                        const vKey = `${currentBook.id}.${chapter}.${vNum}`;
                        const entry = lookupMap.get(`${primaryId}:${vNum}`);
                        const isSelected = selectedVerses.includes(vNum);
                        const isSpoken = speaking && speakingVerse === vNum;
                        const hl = readerSettings.showPersonalMarks ? highlights[vKey] : undefined;
                        const isBookmarked = readerSettings.showPersonalMarks && bookmarks.has(vKey);

                        return (
                          <span
                            key={vNum}
                            id={`v${vNum}`}
                            onClick={() => toggleVerse(vNum)}
                            className={`cursor-pointer rounded px-0.5 py-0.5 transition-colors ${
                              hl ? VERSE_HIGHLIGHT_CLASS_MAP[hl] : ""
                            } ${
                              isSpoken
                                ? "ring-2 ring-[#c7a46b]/90 bg-[#c7a46b]/18"
                                : isSelected
                                  ? "ring-1 ring-[#9a743b]/60 bg-[#9a743b]/12 dark:bg-[#c7a46b]/20"
                                  : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                            }`}
                          >
                            {readerSettings.showDropCap && vNum === 1 && entry && (
                              <span
                                aria-hidden="true"
                                data-testid="reader-mobile-dropcap"
                                className={`float-left mr-3 -mt-1 font-display text-[3.1rem] sm:text-[3.6rem] font-extrabold leading-[0.86] select-none tabular-nums ${
                                  surfaceMatchesDevice ? bookTheme.verseNumClass : "opacity-80"
                                }`}
                                style={
                                  surfaceMatchesDevice
                                    ? undefined
                                    : { color: resolvedReaderColors.textColor }
                                }
                              >
                                {chapter}
                              </span>
                            )}
                            {showVerseNumbers && entry && !(readerSettings.showDropCap && vNum === 1) && (
                              readerSettings.verseNumbersStyle === "badge" ? (
                                <span
                                  className={`mr-1.5 inline-flex items-center gap-0.5 rounded border border-[#9a743b]/30 dark:border-[#d4b47b]/30 bg-[#9a743b]/10 dark:bg-[#d4b47b]/14 px-1.5 py-0.2 font-mono-tabular text-[11px] font-bold select-none ${
                                    surfaceMatchesDevice ? bookTheme.verseNumClass : "opacity-85"
                                  }`}
                                >
                                  {isSpoken && <Volume2 className="h-3 w-3" aria-hidden="true" />}
                                  <span>{vNum}</span>
                                </span>
                              ) : (
                                <sup
                                  className={`mr-1 font-mono-tabular text-xs font-bold select-none inline-flex items-center gap-0.5 ${
                                    surfaceMatchesDevice ? bookTheme.verseNumClass : "opacity-75"
                                  }`}
                                >
                                  {isSpoken && <Volume2 className="h-3 w-3" aria-hidden="true" />}
                                  <span>{vNum}</span>
                                </sup>
                              )
                            )}
                            {entry ? (
                              renderInteractiveVerseText(
                                entry.text,
                                vNum,
                                studyTokensMap.get(`${primaryId}:${vNum}`)
                              )
                            ) : null}
                            {isBookmarked && (
                              <Bookmark className="ml-1 inline h-3.5 w-3.5 fill-[#c7a46b] text-[#9a743b] dark:text-[#d4b47b]" />
                            )}{" "}
                          </span>
                        );
                      })}
                    </p>
                  </div>
                ));
              })()
            ) : (
            verseNumbers.map((vNum) => {
              const vKey = `${currentBook.id}.${chapter}.${vNum}`;
              const isSelected = selectedVerses.includes(vNum);
              const isSpoken = speaking && speakingVerse === vNum;
              const hl = readerSettings.showPersonalMarks ? highlights[vKey] : undefined;
              const isBookmarked = readerSettings.showPersonalMarks && bookmarks.has(vKey);
              const anchoredScene =
                showPassageVisuals && chapterScenes.length > 0
                  ? getSceneAnchoredBeforeVerse(currentBook.id, chapter, vNum)
                  : null;

              return (
                <div key={vNum} className="space-y-1">
                  {anchoredScene && (
                    <PassageSceneInlinePlate
                      scene={anchoredScene}
                      locale={locale}
                      bookTheme={bookTheme}
                      onInspectScene={setActiveSceneModal}
                      onJumpToStartVerse={jumpToChapterVerse}
                    />
                  )}
                  <div
                    id={`v${vNum}`}
                    onClick={() => toggleVerse(vNum)}
                    className={`cursor-pointer rounded-xl px-2.5 sm:px-3.5 ${typographyTokens.verseRowPaddingClass} transition-all ${
                      hl ? VERSE_HIGHLIGHT_CLASS_MAP[hl] : ""
                    } ${
                      isSpoken
                        ? "ring-2 ring-[#c7a46b]/90 bg-[#c7a46b]/14 dark:bg-[#d4b47b]/16 shadow-[0_8px_24px_-10px_rgba(154,116,59,0.35)]"
                        : isSelected
                          ? "ring-1 ring-[#9a743b]/60 bg-[#9a743b]/10 dark:bg-[#c7a46b]/18"
                          : "hover:bg-black/[0.035] dark:hover:bg-white/[0.06]"
                    }`}
                  >
                    <div
                      className={`grid gap-4 md:gap-8 ${
                        activeIds.length > 1
                          ? readerSettings.parallelLayout === "interleaved"
                            ? "grid-cols-1 gap-2"
                            : "grid-cols-1 md:grid-cols-2"
                          : distractionFree
                            ? `grid-cols-1 ${typographyTokens.columnMaxWidthClass}`
                            : "grid-cols-1"
                      }`}
                    >
                      {activeIds.map((tId, colIdx) => {
                        const entry = lookupMap.get(`${tId}:${vNum}`);
                        const isMl = tId.startsWith("ml");
                        const colEmpty = (versesByTrans[tId]?.length || 0) === 0;
                        const transMeta = TRANSLATIONS.find((t) => t.id === tId);
                        return (
                          <div key={tId}>
                            {showHeadings && entry?.sectionHeading && (
                              <h2
                                className={`mb-2 pb-1 border-b border-black/10 dark:border-white/10 text-sm font-semibold ${
                                  surfaceMatchesDevice ? bookTheme.sectionHeadingClass : "opacity-90"
                                }`}
                                style={
                                  surfaceMatchesDevice
                                    ? { borderColor: resolvedReaderColors.borderColor }
                                    : {
                                        color: resolvedReaderColors.textColor,
                                        borderColor: resolvedReaderColors.borderColor,
                                      }
                                }
                              >
                                {entry.sectionHeading}
                              </h2>
                            )}
                            {activeIds.length > 1 && readerSettings.parallelLayout === "interleaved" && (
                              <span
                                className={`mb-0.5 block font-mono-tabular text-[10px] font-bold uppercase tracking-[0.12em] ${
                                  colIdx === 0
                                    ? "text-[#8a632b] dark:text-[#e2c287]"
                                    : "text-[#224869] dark:text-[#8ebae0]"
                                }`}
                              >
                                {transMeta?.code || tId}
                              </span>
                            )}
                            <p
                              style={{
                                fontSize: `${fontSize}px`,
                                lineHeight: typographyTokens.lineHeightNumber,
                                color: resolvedReaderColors.textColor,
                                ...(isMl ? {} : { fontFamily: typographyTokens.englishFontFamily }),
                              }}
                              className={`text-black dark:text-white ${typographyTokens.fontWeightClass} ${typographyTokens.textAlignClass} ${
                                isMl ? "scripture-serif-ml" : "font-serif-en"
                              }`}
                            >
                              {readerSettings.showDropCap && vNum === 1 && activeIds.length === 1 && entry && (
                                <span
                                  aria-hidden="true"
                                  data-testid="reader-mobile-dropcap"
                                  className={`md:hidden float-left mr-3 -mt-1 font-display text-[3.1rem] sm:text-[3.6rem] font-extrabold leading-[0.86] select-none tabular-nums ${
                                    surfaceMatchesDevice ? bookTheme.verseNumClass : "opacity-80"
                                  }`}
                                  style={
                                    surfaceMatchesDevice
                                      ? undefined
                                      : { color: resolvedReaderColors.textColor }
                                  }
                                >
                                  {chapter}
                                </span>
                              )}
                              {showVerseNumbers && entry && (
                                readerSettings.verseNumbersStyle === "badge" ? (
                                  <span
                                    className={`mr-1.5 rounded border border-[#9a743b]/30 dark:border-[#d4b47b]/30 bg-[#9a743b]/10 dark:bg-[#d4b47b]/14 px-1.5 py-0.2 font-mono-tabular text-[11px] font-bold select-none items-center gap-1 ${
                                      readerSettings.showDropCap && vNum === 1 && activeIds.length === 1
                                        ? "hidden md:inline-flex"
                                        : "inline-flex"
                                    } ${surfaceMatchesDevice ? bookTheme.verseNumClass : "opacity-85"}`}
                                  >
                                    {isSpoken && tId === primaryId && (
                                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                                    )}
                                    <span>{vNum}</span>
                                  </span>
                                ) : (
                                  <sup
                                    className={`mr-1.5 font-mono-tabular text-xs font-bold select-none items-center gap-1 ${
                                      readerSettings.showDropCap && vNum === 1 && activeIds.length === 1
                                        ? "hidden md:inline-flex"
                                        : "inline-flex"
                                    } ${surfaceMatchesDevice ? bookTheme.verseNumClass : "opacity-75"}`}
                                    style={
                                      surfaceMatchesDevice
                                        ? undefined
                                        : { color: resolvedReaderColors.textColor }
                                    }
                                  >
                                    {isSpoken && tId === primaryId && (
                                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                                    )}
                                    <span>{vNum}</span>
                                  </sup>
                                )
                              )}
                              {showVerseNumbers && readerSettings.showDropCap && entry && vNum === 1 && activeIds.length === 1 && isSpoken && tId === primaryId && (
                                <Volume2 className="md:hidden mr-1 inline h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                              )}
                              {entry ? (
                                renderInteractiveVerseText(
                                  entry.text,
                                  vNum,
                                  studyTokensMap.get(`${tId}:${vNum}`)
                                )
                              ) : colEmpty ? (
                                <span className="text-xs italic text-neutral-600 dark:text-neutral-400">—</span>
                              ) : (
                                <span className="text-xs italic text-neutral-600 dark:text-neutral-400">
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
                </div>
              );
            })
            )}
          </div>
        )}

        {/* Chapter Page Turn Bar (supports cross-book navigation) */}
        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={!prevChapterTarget}
              onClick={() => handleNavigateAdjacent(-1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 dark:border-white/18 bg-white dark:bg-[#0d0d0d] px-3.5 py-1.5 text-xs font-semibold text-black dark:text-white hover:border-[#9a743b] dark:hover:border-[#d4b47b] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {prevChapterTarget
                  ? `${useNativeMl ? prevChapterTarget.book.nameMl : prevChapterTarget.book.nameEn} ${prevChapterTarget.chapter}`
                  : locale === "ml"
                    ? "ആരംഭം"
                    : "Start"}
              </span>
            </button>

            <button
              type="button"
              disabled={!nextChapterTarget}
              onClick={() => handleNavigateAdjacent(1)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer transition-all hover:opacity-92 ${bookTheme.badgeClass}`}
            >
              <span>
                {nextChapterTarget
                  ? `${useNativeMl ? nextChapterTarget.book.nameMl : nextChapterTarget.book.nameEn} ${nextChapterTarget.chapter}`
                  : locale === "ml"
                    ? "അവസാനം"
                    : "End"}
              </span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

            {/* License Attribution Footer */}
            <footer
              className="mt-5 border-t border-black/10 dark:border-white/12 pt-3 text-xs text-neutral-600 dark:text-neutral-400 space-y-1"
              style={
                hasCustomReaderColors
                  ? {
                      color: resolvedReaderColors.mutedTextColor,
                      borderColor: resolvedReaderColors.borderColor,
                    }
                  : undefined
              }
            >
              {activeIds.map((tId) => {
                const meta = TRANSLATIONS.find((t) => t.id === tId);
                return meta ? <p key={tId}>{meta.copyrightNotice}</p> : null;
              })}
            </footer>
          </div>

          {/* Right Margin Rail on xl Desktop Single-View (Name Details, Places & Mini-Map, Linking Verses) */}
          {showSideNotes && verseNumbers.length > 0 && distractionFree && activeIds.length === 1 && (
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
        {showSideNotes && verseNumbers.length > 0 && (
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

      {/* Unified Verse Bookmark, Actions & Integrated People/Places Sheet (All Viewports) */}
      <AnimatePresence>
        {selectedVerses.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="no-print fixed bottom-[calc(66px+env(safe-area-inset-bottom))] md:bottom-4 inset-x-0 z-40 mx-auto max-w-[460px] px-2.5 sm:px-3 flex flex-col gap-1.5 pointer-events-none"
          >
            {/* Unified Bookmark & Verse Actions Sheet */}
            {(() => {
              const isSelectedBookmarked =
                selectedKeys.length > 0 && selectedKeys.every((k) => bookmarks.has(k));

              return (
                <div
                  data-testid="verse-actions-bar"
                  className="pointer-events-auto rounded-[18px] border border-black/10 dark:border-white/14 bg-white/95 dark:bg-[#111111]/95 backdrop-blur-2xl backdrop-saturate-150 p-2 sm:p-2.5 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.22)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)]"
                >
                  {/* Band 1: Reference, Inline Highlight Dots & Dismiss */}
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-black/8 dark:border-white/10">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-display text-xs sm:text-[13.5px] font-bold tracking-tight text-[#1b1815] dark:text-[#f4efe6] tabular-nums truncate">
                        {selectedRefLabel}
                      </span>
                      {selectedVerses.length > 1 && (
                        <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 tabular-nums whitespace-nowrap">
                          · {selectedVerses.length} {locale === "ml" ? "വാക്യങ്ങൾ" : "verses"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <div
                        role="group"
                        aria-label={locale === "ml" ? "ഹൈലൈറ്റ് നിറങ്ങൾ" : "Verse highlight colors"}
                        className="inline-flex items-center gap-1 rounded-full bg-black/[0.045] dark:bg-white/[0.07] px-1.5 py-0.5"
                      >
                        {VERSE_HIGHLIGHT_SWATCHES.map((swatch) => {
                          const isColorActive =
                            selectedKeys.length > 0 &&
                            selectedKeys.every((k) => highlights[k] === swatch.id);
                          return (
                            <button
                              key={swatch.id}
                              type="button"
                              onClick={() => handleHighlight(swatch.id)}
                              title={locale === "ml" ? swatch.labelMl : swatch.labelEn}
                              aria-label={`Highlight ${swatch.id}`}
                              aria-pressed={isColorActive}
                              className={`h-4 w-4 rounded-full border border-black/15 dark:border-white/25 cursor-pointer transition-transform hover:scale-110 active:scale-95 ${swatch.swatchClass} ${
                                isColorActive
                                  ? "ring-2 ring-[#1b1815] dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-[#111111]"
                                  : ""
                              }`}
                            />
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedVerses([])}
                        aria-label={
                          locale === "ml" ? "അടയ്ക്കുക" : "Close bookmarks & verse actions"
                        }
                        title={copy.clear}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:text-[#1b1815] dark:hover:text-white cursor-pointer transition-colors"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Band 2: Clean 4-Column Touch Action Grid + Study CTA (All Viewports) */}
                  <div className="mt-1.5 space-y-1.5">
                    <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
                      <button
                        type="button"
                        onClick={handleToggleBookmark}
                        aria-pressed={isSelectedBookmarked}
                        className={`inline-flex flex-col items-center justify-center gap-0.5 min-h-[38px] rounded-lg border px-1 py-1 text-[10px] font-medium cursor-pointer transition-colors ${
                          isSelectedBookmarked
                            ? "border-[#9a743b]/45 dark:border-[#d4b47b]/45 bg-[#9a743b]/12 dark:bg-[#d4b47b]/16 text-[#7d5721] dark:text-[#e5c78f]"
                            : "border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] text-[#1b1815] dark:text-[#f4efe6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isSelectedBookmarked
                              ? "fill-current text-[#9a743b] dark:text-[#d4b47b]"
                              : "text-[#855e25] dark:text-[#d4b47b]"
                          }`}
                        />
                        <span className="truncate max-w-full whitespace-nowrap">
                          {copy.bookmark}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowNoteEditor((s) => {
                            const next = !s;
                            if (next) {
                              setMobileEntityDetailOpen(false);
                              setShowComparePanel(false);
                              setShowRelatedPanel(false);
                            }
                            return next;
                          });
                        }}
                        aria-pressed={showNoteEditor}
                        className={`inline-flex flex-col items-center justify-center gap-0.5 min-h-[38px] rounded-lg border px-1 py-1 text-[10px] font-medium cursor-pointer transition-colors ${
                          showNoteEditor
                            ? "border-[#1b1815]/30 dark:border-white/30 bg-[#1b1815]/8 dark:bg-white/14 text-[#1b1815] dark:text-white"
                            : "border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] text-[#1b1815] dark:text-[#f4efe6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <StickyNote className="h-3.5 w-3.5 shrink-0 text-neutral-600 dark:text-neutral-300" />
                        <span className="truncate max-w-full whitespace-nowrap">{copy.note}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopySelected}
                        className="inline-flex flex-col items-center justify-center gap-0.5 min-h-[38px] rounded-lg border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] px-1 py-1 text-[10px] font-medium text-[#1b1815] dark:text-[#f4efe6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer transition-colors"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 shrink-0 text-neutral-600 dark:text-neutral-300" />
                        )}
                        <span className="truncate max-w-full whitespace-nowrap">
                          {copied ? copy.copied : copy.copy}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="bible-project-verse-btn"
                        onClick={handleProjectSelected}
                        className="inline-flex flex-col items-center justify-center gap-0.5 min-h-[38px] rounded-lg border border-[#1D4ED8]/22 dark:border-[#38BDF8]/25 bg-[#1D4ED8]/[0.07] dark:bg-[#38BDF8]/[0.1] px-1 py-1 text-[10px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:border-[#1D4ED8]/45 cursor-pointer transition-colors"
                      >
                        {projectedNotice ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Monitor className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate max-w-full whitespace-nowrap">
                          {projectedNotice
                            ? locale === "ml"
                              ? "പ്രൊജക്ട്"
                              : "Projected"
                            : locale === "ml"
                              ? "പ്രൊജക്ട്"
                              : "Project"}
                        </span>
                      </button>
                    </div>

                    {/* Row 2: Listen from here, Compare Versions, Share Image Studio, Related Verses */}
                    <div className="grid grid-cols-4 gap-1 sm:gap-1.5">
                      <button
                        type="button"
                        data-testid="verse-listen-btn"
                        onClick={() => {
                          const targetVerse = selectedVerses[0];
                          const verseList = versesByTrans[primaryId] || [];
                          const idx = Math.max(0, verseList.findIndex((v) => v.verse === targetVerse));
                          setSelectedVerses([]);
                          startSpeechFromIndex(idx, speechRateRef.current, audioPrefsRef.current);
                        }}
                        className="inline-flex items-center justify-center gap-1 min-h-[32px] rounded-lg border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] px-1.5 py-1 text-[10.5px] font-medium text-[#1b1815] dark:text-[#f4efe6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer transition-colors"
                      >
                        <Volume2 className="h-3 w-3 shrink-0 text-[#9a743b] dark:text-[#d4b47b]" />
                        <span className="truncate whitespace-nowrap">
                          {locale === "ml" ? "കേൾക്കുക" : "Listen"}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="verse-compare-btn"
                        aria-expanded={showComparePanel}
                        onClick={() => {
                          setShowComparePanel((prev) => {
                            const next = !prev;
                            if (next) {
                              setShowRelatedPanel(false);
                              setShowNoteEditor(false);
                              setMobileEntityDetailOpen(false);
                            }
                            return next;
                          });
                        }}
                        className={`inline-flex items-center justify-center gap-1 min-h-[32px] rounded-lg border px-1.5 py-1 text-[10.5px] font-medium cursor-pointer transition-colors ${
                          showComparePanel
                            ? "border-[#9a743b]/55 dark:border-[#d4b47b]/55 bg-[#9a743b]/14 dark:bg-[#d4b47b]/18 text-[#7d5721] dark:text-[#e5c78f]"
                            : "border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] text-[#1b1815] dark:text-[#f4efe6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <Columns2 className="h-3 w-3 shrink-0 text-[#855e25] dark:text-[#d4b47b]" />
                        <span className="truncate whitespace-nowrap">
                          {locale === "ml" ? "താരതമ്യം" : "Compare"}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="verse-image-btn"
                        onClick={() => setShowImageStudio(true)}
                        className="inline-flex items-center justify-center gap-1 min-h-[32px] rounded-lg border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] px-1.5 py-1 text-[10.5px] font-medium text-[#1b1815] dark:text-[#f4efe6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer transition-colors"
                      >
                        <ImageIcon className="h-3 w-3 shrink-0 text-[#94422a] dark:text-[#e79d84]" />
                        <span className="truncate whitespace-nowrap">
                          {locale === "ml" ? "ചിത്രം" : "Image"}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="verse-related-btn"
                        aria-expanded={showRelatedPanel}
                        onClick={() => {
                          setShowRelatedPanel((prev) => {
                            const next = !prev;
                            if (next) {
                              setShowComparePanel(false);
                              setShowNoteEditor(false);
                              setMobileEntityDetailOpen(false);
                            }
                            return next;
                          });
                        }}
                        className={`inline-flex items-center justify-center gap-1 min-h-[32px] rounded-lg border px-1.5 py-1 text-[10.5px] font-medium cursor-pointer transition-colors ${
                          showRelatedPanel
                            ? "border-[#2e5a44]/50 dark:border-[#7ec49f]/50 bg-[#2e5a44]/12 dark:bg-[#7ec49f]/16 text-[#26513c] dark:text-[#88cca8]"
                            : "border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] text-[#1b1815] dark:text-[#f4efe6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <GitBranch className="h-3 w-3 shrink-0 text-[#26513c] dark:text-[#88cca8]" />
                        <span className="truncate whitespace-nowrap">
                          {locale === "ml" ? "ബന്ധപ്പെട്ടവ" : "Related"}
                        </span>
                        {curatedRelatedCount > 0 && (
                          <span className="rounded bg-[#2e5a44]/12 dark:bg-[#7ec49f]/18 px-1 text-[9.5px] font-bold text-[#26513c] dark:text-[#88cca8] tabular-nums">
                            {curatedRelatedCount}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Inline Expandable Drawers for Compare Versions & Related Verses */}
                    <AnimatePresence initial={false}>
                      {showComparePanel && (
                        <motion.div
                          key="inline-compare-panel"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <VerseComparePanel
                            locale={locale}
                            book={currentBook}
                            chapter={chapter}
                            selectedVerses={selectedVerses}
                            selectedRefLabel={selectedRefLabel}
                            primaryId={primaryId}
                            compareId={compareId}
                            primaryText={selectedPrimaryText}
                            onSelectParallelVersion={(targetId) => {
                              setCompareId(targetId);
                            }}
                            onClose={() => setShowComparePanel(false)}
                          />
                        </motion.div>
                      )}

                      {showRelatedPanel && firstSelectedKey && (
                        <motion.div
                          key="inline-related-panel"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <VerseRelatedPanel
                            locale={locale}
                            book={currentBook}
                            chapter={chapter}
                            selectedVerse={selectedVerses[0]}
                            selectedVerseKey={firstSelectedKey}
                            selectedRefLabel={selectedRefLabel}
                            selectedTextEn={selectedEnglishText}
                            selectedTextMl={selectedMalayalamText}
                            onJumpToVerse={(slug, ch, v) => {
                              setShowRelatedPanel(false);
                              setSelectedVerses([]);
                              onChangeLocation(slug, ch, v);
                            }}
                            onOpenCrossRefs={(verseKey) => {
                              setShowRelatedPanel(false);
                              onOpenCrossRefs(verseKey);
                            }}
                            onOpenStudyMentor={() => {
                              setShowRelatedPanel(false);
                              onOpenStudyMentor(selectedKeys, primaryId);
                            }}
                            onClose={() => setShowRelatedPanel(false)}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Study Actions Row (Word Study + Primary Study Mentor CTA) */}
                    <div className="flex items-center gap-1 sm:gap-1.5">
                      {hasWordStudy && firstSelectedKey && (
                        <button
                          type="button"
                          onClick={() => onOpenOriginalLang(firstSelectedKey)}
                          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#9a4a31]/22 dark:border-[#e08d72]/25 bg-[#9a4a31]/[0.06] dark:bg-[#e08d72]/[0.1] px-2.5 text-[11px] font-medium text-[#94422a] dark:text-[#e79d84] hover:border-[#9a4a31] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                        >
                          <Languages className="h-3 w-3" />
                          <span>{copy.originalLang}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenStudyMentor(selectedKeys, primaryId)}
                        className="flex-1 inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#1b1815] dark:bg-[#f3efe8] px-3 text-[11px] font-semibold text-[#faf7f2] dark:text-[#1b1815] shadow-sm hover:opacity-92 active:scale-[0.99] cursor-pointer transition-all whitespace-nowrap"
                      >
                        <GraduationCap className="h-3.5 w-3.5 text-[#d4b47b] dark:text-[#9a743b]" />
                        <span>{copy.studyMentor}</span>
                        <ArrowRight className="h-3 w-3 opacity-70" />
                      </button>
                    </div>
                  </div>

                  {/* Band 3: Integrated People, Places & Measurements Strip + Nested Detail (All Viewports) */}
                  {selectedEntities.length > 0 && (
                    <div
                      data-testid="mobile-verse-entities-section"
                      className="mt-1.5 pt-1.5 border-t border-black/8 dark:border-white/10 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold text-neutral-600 dark:text-neutral-300 tabular-nums">
                          {locale === "ml"
                            ? `വ്യക്തികളും സ്ഥലങ്ങളും · ${selectedEntities.length}`
                            : `People & Places · ${selectedEntities.length}`}
                        </span>
                        {!mobileEntityDetailOpen && (
                          <span className="text-[10px] text-neutral-400 dark:text-neutral-500">
                            {locale === "ml" ? "വിശദാംശങ്ങൾക്ക് തൊടുക" : "Tap name to view"}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {selectedEntities.map((item, idx) => {
                          const isActive =
                            mobileEntityDetailOpen &&
                            idx === Math.min(activeEntityIdx, selectedEntities.length - 1);
                          return (
                            <button
                              key={`mobile-${item.kind}-${item.id}`}
                              type="button"
                              data-testid={`mobile-entity-chip-${item.kind}-${item.id}`}
                              aria-expanded={isActive}
                              onClick={() => {
                                const nextState = nextMobileEntityDetailState(
                                  { open: mobileEntityDetailOpen, activeIndex: activeEntityIdx },
                                  idx
                                );
                                setActiveEntityIdx(nextState.activeIndex);
                                setMobileEntityDetailOpen(nextState.open);
                                if (nextState.open) {
                                  setShowNoteEditor(false);
                                  setShowComparePanel(false);
                                  setShowRelatedPanel(false);
                                }
                              }}
                              className={`inline-flex min-h-[28px] items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-all ${
                                isActive
                                  ? item.kind === "measurement"
                                    ? "border-[#0d9488] bg-[#0d9488] text-white shadow-xs"
                                    : "border-[#1b1815] bg-[#1b1815] text-[#faf7f2] dark:border-[#f3efe8] dark:bg-[#f3efe8] dark:text-[#1b1815] shadow-xs"
                                  : "border-black/10 dark:border-white/12 bg-black/[0.03] dark:bg-white/[0.06] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]/60"
                              }`}
                            >
                              {item.kind === "character" ? (
                                <User
                                  className={`h-3 w-3 shrink-0 ${
                                    isActive
                                      ? "text-[#d4b47b] dark:text-[#9a743b]"
                                      : "text-[#855e25] dark:text-[#d4b47b]"
                                  }`}
                                  aria-hidden="true"
                                />
                              ) : item.kind === "measurement" ? (
                                <Scale
                                  className={`h-3 w-3 shrink-0 ${
                                    isActive ? "text-white" : "text-[#0f766e] dark:text-[#2dd4bf]"
                                  }`}
                                  aria-hidden="true"
                                />
                              ) : (
                                <MapPin
                                  className={`h-3 w-3 shrink-0 ${
                                    isActive
                                      ? "text-[#a3c9a8] dark:text-[#3a5a40]"
                                      : "text-[#3a5a40] dark:text-[#86efac]"
                                  }`}
                                  aria-hidden="true"
                                />
                              )}
                              <span>{getEntityChipLabel(item, locale)}</span>
                              <ChevronDown
                                className={`h-2.5 w-2.5 shrink-0 opacity-60 transition-transform duration-200 ${
                                  isActive ? "rotate-180 opacity-90" : ""
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                      </div>

                      <AnimatePresence initial={false}>
                        {mobileEntityDetailOpen &&
                          (() => {
                            const activeItem =
                              selectedEntities[
                                Math.min(activeEntityIdx, selectedEntities.length - 1)
                              ];
                            return (
                              <motion.div
                                key={`mobile-detail-${activeItem.kind}-${activeItem.id}`}
                                data-testid="mobile-verse-entity-detail"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                                className="overflow-hidden"
                              >
                                <div className="max-h-[32vh] overflow-y-auto rounded-lg border border-black/8 dark:border-white/10 bg-[#faf8f4] dark:bg-[#191816] p-2">
                                  <VerseEntityOverviewBody
                                    compactHeader
                                    locale={locale}
                                    activeItem={activeItem}
                                    bookSlug={currentBook.slug}
                                    chapter={chapter}
                                    selectedVerse={selectedVerses[0]}
                                    selectedRefLabel={selectedRefLabel}
                                    bookDisplayName={bookDisplayName}
                                    onClose={() => setMobileEntityDetailOpen(false)}
                                    onOpenCharacterProfile={onOpenCharacterProfile}
                                    onOpenPlaceProfile={onOpenPlaceProfile}
                                    onOpenMeasurementProfile={onOpenMeasurementProfile}
                                  />
                                </div>
                              </motion.div>
                            );
                          })()}
                      </AnimatePresence>
                    </div>
                  )}

                  {showNoteEditor && (
                    <div className="mt-1.5 flex flex-wrap sm:flex-nowrap items-center gap-1.5 border-t border-black/8 dark:border-white/10 pt-1.5">
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder={
                          locale === "ml"
                            ? "പഠന കുറിപ്പ് എഴുതുക അല്ലെങ്കിൽ സംസാരിക്കുക..."
                            : "Write or dictate a private study note..."
                        }
                        className="min-w-[140px] flex-1 rounded-lg border border-black/12 dark:border-white/15 bg-black/[0.025] dark:bg-[#0a0a0a] px-2.5 py-1.5 text-xs text-[#1b1815] dark:text-[#f4efe6] focus:border-[#9a743b] focus:outline-none"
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
                        className="rounded-lg bg-[#1b1815] dark:bg-[#f3efe8] px-3 py-1.5 text-[11px] font-semibold text-[#faf7f2] dark:text-[#1b1815] cursor-pointer whitespace-nowrap"
                      >
                        Save Note
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      <VerseImageStudioModal
        open={showImageStudio && selectedVerses.length > 0}
        locale={locale}
        book={currentBook}
        chapter={chapter}
        selectedVerses={selectedVerses}
        selectedRefLabel={selectedRefLabel}
        primaryId={primaryId}
        primaryText={selectedPrimaryText}
        onClose={() => setShowImageStudio(false)}
      />

      <PassageSceneLightbox
        scene={activeSceneModal}
        totalScenes={chapterScenes.length}
        locale={locale}
        bookTheme={bookTheme}
        onClose={() => setActiveSceneModal(null)}
        onPrev={
          activeSceneModal
            ? (() => {
                const prev = getAdjacentSceneInChapter(
                  currentBook.id,
                  chapter,
                  activeSceneModal.id,
                  "prev"
                );
                return prev ? () => setActiveSceneModal(prev) : null;
              })()
            : null
        }
        onNext={
          activeSceneModal
            ? (() => {
                const next = getAdjacentSceneInChapter(
                  currentBook.id,
                  chapter,
                  activeSceneModal.id,
                  "next"
                );
                return next ? () => setActiveSceneModal(next) : null;
              })()
            : null
        }
        onJumpToVerse={jumpToChapterVerse}
      />

      {/* Floating Desktop/Tablet Audio Bible Mini Dock */}
      <ReaderFloatingAudioDock
        visible={
          !isMobileView &&
          !showAudioSheet &&
          selectedVerses.length === 0 &&
          !audioDockDismissed &&
          (speaking || audioLoading || speakingVerse !== null || Boolean(continuousPlayerRef.current?.isPaused()))
        }
        locale={locale}
        bookName={nativeBookDisplayName}
        chapter={chapter}
        speaking={speaking}
        audioLoading={audioLoading}
        speakingVerse={speakingVerse}
        voiceId={audioPrefs.voice}
        readingTone={audioPrefs.tone}
        activeMoodLabel={activeMoodLabel}
        statusNotice={audioStatusNotice}
        autoNextChapter={audioPrefs.autoNextChapter}
        progress={speechTimeline.progress}
        onTogglePlay={handleToggleSpeech}
        onChangeVoice={handleChangeAudioVoice}
        onChangeTone={handleChangeAudioTone}
        onToggleAutoNext={handleToggleAutoNext}
        onExpand={() => setShowAudioSheet(true)}
        onClose={() => {
          setAudioDockDismissed(true);
          stopAudioPlayback(true);
        }}
      />

      {/* Floating Bottom Audio & Chapter Navigation Capsule (mobile < 768px only) */}
      <ReaderBottomCapsule
        visible={isMobileView && !chromeHidden && selectedVerses.length === 0 && !overlayOpen}
        locale={locale}
        bookName={nativeBookDisplayName}
        chapter={chapter}
        speaking={speaking}
        audioLoading={audioLoading}
        progress={speechTimeline.progress}
        canPrev={Boolean(prevChapterTarget)}
        canNext={Boolean(nextChapterTarget)}
        onPrevChapter={() => handleNavigateAdjacent(-1)}
        onNextChapter={() => handleNavigateAdjacent(1)}
        onOpenBooks={() => openPickerAt("book")}
        onTogglePlay={handleToggleSpeech}
        onOpenAudioSheet={() => setShowAudioSheet(true)}
      />

      {/* Full-Screen Accessible Books -> Chapters -> Verses Drawer with Recents */}
      <ReaderBooksDrawer
        open={showBookPicker}
        initialStep={pickerStep}
        locale={locale}
        primaryTranslationId={primaryId}
        currentBook={currentBook}
        currentChapter={chapter}
        selectedVerse={selectedVerses[0]}
        pickerBook={pickerBook}
        pickerChapter={pickerChapter}
        pickerVerseNumbers={pickerVerseNumbers}
        pickerVersesLoading={pickerVersesLoading}
        pickerVersesEstimated={pickerVersesEstimated}
        recents={recents}
        onClose={() => setShowBookPicker(false)}
        onSelectStep={setPickerStep}
        onExpandBook={handleExpandDrawerBook}
        onSelectChapter={handleSelectDrawerChapter}
        onSelectVerse={handleSelectDrawerVerse}
        onSelectRecent={handleSelectRecent}
      />

      {/* Clean Dedicated Versions Picker Sheet */}
      <ReaderVersionsSheet
        open={showVersionsSheet}
        locale={locale}
        primaryId={primaryId}
        compareId={compareId}
        bibleOfflineReady={offlineStatus.bibleReady}
        onClose={() => setShowVersionsSheet(false)}
        onSelectPrimary={(nextId) => {
          setPrimaryId(nextId);
          if (compareId === nextId) setCompareId(null);
        }}
        onToggleCompare={handleToggleCompareEdition}
      />

      {/* Expandable Bottom-Sheet Audio Bible Player (Voice, Previews, Tone, Skip Verse, Auto-Next, Scrubber, Speed, Sleep Timer) */}
      <ReaderAudioPlayerSheet
        open={showAudioSheet}
        locale={locale}
        translationTitle={primaryMeta.nativeName}
        translationCode={primaryMeta.code}
        bookName={nativeBookDisplayName}
        chapter={chapter}
        speaking={speaking}
        audioLoading={audioLoading}
        speakingVerse={speakingVerse}
        voiceId={audioPrefs.voice}
        readingTone={audioPrefs.tone}
        activeMoodLabel={activeMoodLabel}
        statusNotice={audioStatusNotice}
        fallbackNotice={audioFallbackNotice}
        previewingVoiceId={previewingVoiceId}
        autoNextChapter={audioPrefs.autoNextChapter}
        speechRate={speechRate}
        elapsedSeconds={speechTimeline.elapsedSeconds}
        totalSeconds={speechTimeline.totalSeconds}
        progress={speechTimeline.progress}
        sleepTimerMinutes={sleepTimerMinutes}
        sleepRemainingSeconds={sleepRemainingSeconds}
        canPrev={Boolean(prevChapterTarget)}
        canNext={Boolean(nextChapterTarget)}
        onClose={() => {
          continuousPlayerRef.current?.stopPreview();
          setPreviewingVoiceId(null);
          setShowAudioSheet(false);
        }}
        onTogglePlay={handleToggleSpeech}
        onPrevChapter={() => handleNavigateAdjacent(-1)}
        onNextChapter={() => handleNavigateAdjacent(1)}
        onSkipVerse={handleSkipVerse}
        onSeek={handleSeekAudio}
        onChangeVoice={handleChangeAudioVoice}
        onPreviewVoice={handlePreviewVoice}
        onChangeTone={handleChangeAudioTone}
        onChangeSpeed={handleChangeSpeechRate}
        onChangeSleepTimer={handleChangeSleepTimer}
        onToggleAutoNext={handleToggleAutoNext}
        playbackMode={playbackMode}
        onChangePlaybackMode={handleChangePlaybackMode}
        resumeBookmark={
          !speaking &&
          !audioLoading &&
          resumeBookmark &&
          (resumeBookmark.bookId !== currentBook.id ||
            resumeBookmark.chapter !== chapter ||
            resumeBookmark.verse > 1)
            ? resumeBookmark
            : null
        }
        onResumeBookmark={handleResumeFromBookmark}
        usingDeviceFallback={usingDeviceFallback}
        onOpenPocketMode={() => {
          setShowAudioSheet(false);
          setPocketModeOpen(true);
        }}
      />

      <ReaderPocketModeOverlay
        open={pocketModeOpen}
        locale={locale}
        bookName={nativeBookDisplayName}
        chapter={chapter}
        speakingVerse={speakingVerse}
        speaking={speaking}
        audioLoading={audioLoading}
        wakeLockActive={wakeLockActive}
        usingDeviceFallback={usingDeviceFallback}
        onTogglePlay={handleToggleSpeech}
        onSkipVerse={handleSkipVerse}
        onPrevChapter={() => handleNavigateAdjacent(-1)}
        onNextChapter={() => handleNavigateAdjacent(1)}
        canPrev={Boolean(prevChapterTarget)}
        canNext={Boolean(nextChapterTarget)}
        onClose={() => setPocketModeOpen(false)}
      />

      {/* Redesigned SBN Bible Settings Studio Drawer */}
      <BibleSettingsDrawer
        open={showSettings}
        initialTab={settingsTab}
        onClose={() => setShowSettings(false)}
        locale={locale}
        deviceTheme={theme}
        onToggleDeviceTheme={onToggleTheme}
        currentBook={currentBook}
        chapter={chapter}
        primaryId={primaryId}
        compareId={compareId}
        onSelectCompareId={setCompareId}
        sampleVerseEn={lookupMap.get(`${primaryId.startsWith("en") ? primaryId : "en-web"}:1`)?.text}
        sampleVerseMl={lookupMap.get(`${primaryId.startsWith("ml") ? primaryId : "ml-irvmal"}:1`)?.text}
        sampleHeading={lookupMap.get(`${primaryId}:1`)?.sectionHeading}
        settings={readerSettings}
        onUpdateSettings={updateReaderSettings}
        onResetDisplaySettings={() => {
          setReaderSettings((prev) => ({
            ...prev,
            fontSize: DEFAULT_BIBLE_READER_SETTINGS.fontSize,
            englishFont: DEFAULT_BIBLE_READER_SETTINGS.englishFont,
            fontWeight: DEFAULT_BIBLE_READER_SETTINGS.fontWeight,
            lineSpacing: DEFAULT_BIBLE_READER_SETTINGS.lineSpacing,
            verseSpacing: DEFAULT_BIBLE_READER_SETTINGS.verseSpacing,
            textAlign: DEFAULT_BIBLE_READER_SETTINGS.textAlign,
            blueLightWarmth: DEFAULT_BIBLE_READER_SETTINGS.blueLightWarmth,
            chapterHeaderStyle: DEFAULT_BIBLE_READER_SETTINGS.chapterHeaderStyle,
          }));
          setReaderAppearance(DEFAULT_READER_APPEARANCE);
          setMalayalamFont(DEFAULT_MALAYALAM_FONT_ID);
        }}
        onResetAllSettings={() => {
          setReaderSettings({ ...DEFAULT_BIBLE_READER_SETTINGS });
          setReaderAppearance(DEFAULT_READER_APPEARANCE);
          setMalayalamFont(DEFAULT_MALAYALAM_FONT_ID);
          setStudyLinksMode("first");
          setDistractionFree(true);
          setShowSideNotes(true);
          setShowPassageVisuals(true);
        }}
        appearance={readerAppearance}
        onChangeAppearance={setReaderAppearance}
        malayalamFontId={malayalamFontId}
        onChangeMalayalamFont={setMalayalamFont}
        studyLinksMode={studyLinksMode}
        onChangeStudyLinksMode={setStudyLinksMode}
        distractionFree={distractionFree}
        onToggleDistractionFree={() => setDistractionFree((d) => !d)}
        showSideNotes={showSideNotes}
        onToggleSideNotes={() => setShowSideNotes((s) => !s)}
        showPassageVisuals={showPassageVisuals}
        onTogglePassageVisuals={() => setShowPassageVisuals((s) => !s)}
        hasChapterScenes={chapterScenes.length > 0}
        audioPrefs={audioPrefs}
        speechRate={speechRate}
        playbackMode={playbackMode}
        previewingVoiceId={previewingVoiceId}
        onChangeAudioVoice={handleChangeAudioVoice}
        onPreviewAudioVoice={handlePreviewVoice}
        onChangeAudioTone={handleChangeAudioTone}
        onChangeSpeechRate={handleChangeSpeechRate}
        onChangePlaybackMode={handleChangePlaybackMode}
        onOpenAudioSheet={() => setShowAudioSheet(true)}
        bookCacheProgress={bookCacheProgress}
        onSaveBookOffline={() => void handleSaveBookOffline()}
        onImportScriptureFile={handleImportJsonOrUsfm}
        importStatus={importStatus}
      />
    </div>
  );
}
