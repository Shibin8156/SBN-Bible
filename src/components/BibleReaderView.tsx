import { ChapterNotebook } from "./reader/ChapterNotebook";
import {
  CompareIcon3D,
  ListenIcon3D,
  NotesIcon3D,
  ReadIcon3D,
  SearchIcon3D,
  SettingsIcon3D,
} from "./reader/ReaderToolIcons";

import "./reader/reader.css";
import galilee from "../assets/images/verse_wallpaper_galilee_dawn_1794923876043.jpg";
import hills from "../assets/images/verse_wallpaper_shepherd_valley_1794939190073.jpg";
import sbnBibleMarkUrl from "../assets/sbn-bible-mark.webp";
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
import { isEdgeSwipeTouch } from "../lib/app-history";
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
  Waypoints,
  Globe,
  GraduationCap,
  House,
  Image as ImageIcon,
  Languages,
  Layers,
  Loader2,
  MapPin,
  BookOpenText, Headphones, Type, NotebookPen, Square,
  Plus, Minus, StretchHorizontal, PanelRightOpen, AudioLines,
  Projector,
  Moon,
  Palette,
  Printer,
  Scale,
  Search,
  SlidersHorizontal,
  NotebookText,
  Sun,
  Upload,
  User,
  Volume2,
  X,
} from "lucide-react";
import { BibleVerseSearchPanel } from "./BibleVerseSearchPanel";
import { ReaderColorControls } from "./reader/ReaderColorControls";
import { buildChapterCompanion } from "../lib/chapter-companion";
import { ChapterLeftMarginPanel, ChapterRightMarginPanel } from "./ChapterSidePanels";
import {
  buildBibleVerseSlides,
  buildProjectorScripturePatch,
  publishProjectorState,
  readStoredProjectorState,
} from "../lib/projector-sync";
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
  onToggleLocale?: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  bookSlug: string;
  chapter: number;
  highlightVerse?: number;
  resumeVerse?: number;
  onChangeLocation: (bookSlug: string, chapter: number, verse?: number) => void;
  onGoHome?: () => void;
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
  onActiveOverlayChange?: (
    overlayKey: string | null,
    dismiss: (targetOverlayKey?: string | null) => void
  ) => void;
}

const VALID_TRANSLATION_ID_SET = new Set(TRANSLATIONS.map((t) => t.id));

export function BibleReaderView({
  locale,
  onToggleLocale,
  theme,
  onToggleTheme,
  bookSlug,
  chapter,
  highlightVerse,
  resumeVerse,
  onChangeLocation,
  onGoHome,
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
  onActiveOverlayChange,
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
  const [showColorPanel, setShowColorPanel] = useState(false);
  const [studyOpen, setStudyOpen] = useState(() => new URLSearchParams(window.location.search).get("panel") === "notes");
  const notesRef = useRef<HTMLDialogElement>(null);
  const [wideScreen, setWideScreen] = useState(() => window.matchMedia("(min-width: 1200px)").matches);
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
  const autoAdvancedTargetRef = useRef<{ bookId: string; chapter: number } | null>(null);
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
    () => {
      const colors = resolveReaderColors(readerAppearance, theme);
      if (readerAppearance.presetId !== "auto") return colors;
      return {...colors,
        backgroundColor: theme === "dark" ? "#141c31" : "#ffffff",
        textColor: theme === "dark" ? "#eef2ff" : "#19223c",
        borderColor: theme === "dark" ? "#28324c" : "#e1e6f2",
      };
    },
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
    studyOpen || showColorPanel ||
    showBookPicker ||
    showVersionsSheet ||
    showAudioSheet ||
    showSettings ||
    showVerseSearch ||
    activeSceneModal !== null;

  const activeOverlayKey = activeSceneModal !== null
    ? "bible:scene"
    : showImageStudio
      ? "bible:image"
      : showAudioSheet
        ? "bible:audio"
        : showVersionsSheet
          ? "bible:versions"
          : showBookPicker
            ? "bible:books"
            : showSettings
              ? "bible:settings"
              : studyOpen
                ? "bible:study"
                : showVerseSearch
                  ? "bible:search"
                  : showColorPanel
                    ? "bible:colors"
                    : showNoteEditor
                      ? "bible:note"
                      : showComparePanel
                        ? "bible:compare"
                        : showRelatedPanel
                          ? "bible:related"
                          : mobileEntityDetailOpen
                            ? "bible:entity"
                            : selectedVerses.length > 0
                              ? "bible:selection"
                              : null;

  const dismissTopOverlay = useCallback(
    (targetOverlayKey?: string | null) => {
      if (targetOverlayKey === null) {
        setActiveSceneModal(null);
        setShowImageStudio(false);
        setShowAudioSheet(false);
        setShowVersionsSheet(false);
        setShowBookPicker(false);
        setShowSettings(false);
        setStudyOpen(false);
        setShowVerseSearch(false);
        setShowColorPanel(false);
        setShowNoteEditor(false);
        setShowComparePanel(false);
        setShowRelatedPanel(false);
        setMobileEntityDetailOpen(false);
        setSelectedVerses([]);
        return;
      }
      if (targetOverlayKey === "bible:selection") {
        setShowColorPanel(false);
        setShowNoteEditor(false);
        setShowComparePanel(false);
        setShowRelatedPanel(false);
        setMobileEntityDetailOpen(false);
        return;
      }
      if (activeSceneModal !== null) setActiveSceneModal(null);
      else if (showImageStudio) setShowImageStudio(false);
      else if (showAudioSheet) setShowAudioSheet(false);
      else if (showVersionsSheet) setShowVersionsSheet(false);
      else if (showBookPicker) setShowBookPicker(false);
      else if (showSettings) setShowSettings(false);
      else if (studyOpen) setStudyOpen(false);
      else if (showVerseSearch) setShowVerseSearch(false);
      else if (showColorPanel) setShowColorPanel(false);
      else if (showNoteEditor) setShowNoteEditor(false);
      else if (showComparePanel) setShowComparePanel(false);
      else if (showRelatedPanel) setShowRelatedPanel(false);
      else if (mobileEntityDetailOpen) setMobileEntityDetailOpen(false);
      else if (selectedVerses.length > 0) setSelectedVerses([]);
    },
    [
      activeSceneModal,
      showImageStudio,
      showAudioSheet,
      showVersionsSheet,
      showBookPicker,
      showSettings,
      studyOpen,
      showVerseSearch,
      showColorPanel,
      showNoteEditor,
      showComparePanel,
      showRelatedPanel,
      mobileEntityDetailOpen,
      selectedVerses.length,
    ]
  );

  useEffect(() => {
    onActiveOverlayChange?.(activeOverlayKey, dismissTopOverlay);
  }, [activeOverlayKey, dismissTopOverlay, onActiveOverlayChange]);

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
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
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
      if (autoAdvancedTargetRef.current) {
        return;
      }
      if (pendingAutoPlayRef.current) {
        stopAudioPlayback(false, true);
      } else {
        stopAudioPlayback(true);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBook.id, chapter, primaryId]);

  // Seamlessly resume or sync metadata after Auto-Next Chapter / Resume Bookmark navigation
  useEffect(() => {
    const autoTarget = autoAdvancedTargetRef.current;
    if (
      autoTarget &&
      autoTarget.bookId.toUpperCase() === currentBook.id.toUpperCase() &&
      autoTarget.chapter === chapter &&
      continuousPlayerRef.current?.isDirectStreamingChapter(currentBook.id, chapter)
    ) {
      if (!loading) {
        autoAdvancedTargetRef.current = null;
        const verseList = versesByTrans[primaryId] || [];
        continuousPlayerRef.current.syncChapterMetadataForStream({
          bookId: currentBook.id,
          chapter,
          translationId: primaryId,
          verses: verseList,
          nextChapter: nextChapterTarget
            ? {
                bookId: nextChapterTarget.book.id,
                bookSlug: nextChapterTarget.book.slug,
                chapter: nextChapterTarget.chapter,
                translationId: primaryId,
              }
            : null,
          playbackMode: playbackModeRef.current,
        });
      }
      return;
    }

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
  }, [loading, currentBook.id, chapter, primaryId, versesByTrans, nextChapterTarget]);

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
                ? "hover:decoration-[#e0be80] hover:text-[#e0be80] hover:bg-[#b7b0ff]/14 focus-visible:text-[#e0be80] focus-visible:bg-[#b7b0ff]/14"
                : "hover:decoration-[#5948ca] hover:text-[#7a5422] hover:bg-[#5948ca]/10 focus-visible:text-[#7a5422] focus-visible:bg-[#5948ca]/10"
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
    const meta = metaByTrans[primaryId];
    const isClientOnlyTranslation = Boolean(
      meta?.requiresLicenseOrImport ||
        (meta?.sourceNote && /import|indexeddb/i.test(meta.sourceNote))
    );

    autoAdvancedTargetRef.current = null;
    if (audioPauseTimerRef.current !== null) {
      window.clearTimeout(audioPauseTimerRef.current);
      audioPauseTimerRef.current = null;
    }
    window.speechSynthesis?.cancel();
    speechCancelledRef.current = false;
    setPreviewingVoiceId(null);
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
      translationId: primaryId,
      isClientOnlyTranslation,
      language: lang,
      locale,
      prefs: effectivePrefs,
      rate: effectiveRate,
      startFromVerse: startVerseNum,
      playbackMode: playbackModeRef.current,
      nextChapter: nextChapterTarget
        ? {
            bookId: nextChapterTarget.book.id,
            bookSlug: nextChapterTarget.book.slug,
            chapter: nextChapterTarget.chapter,
            translationId: primaryId,
          }
        : null,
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
        onAutoAdvanceChapter: (next) => {
          if (speechCancelledRef.current) return;
          autoAdvancedTargetRef.current = {
            bookId: next.bookId,
            chapter: next.chapter,
          };
          setSpeakingVerse(1);
          setAudioLoading(true);
          setSpeaking(true);
          onChangeLocation(next.bookSlug, next.chapter);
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
    if (speaking || audioLoading || continuousPlayerRef.current?.isActuallyPlaying()) {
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
    continuousPlayerRef.current?.setPlaybackMode(nextMode);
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
      if (continuousPlayerRef.current?.isActuallyPlaying()) {
        setSpeaking(true);
        mediaSessionRef.current?.updatePlaybackState("playing");
        return;
      }
      if (!speaking && !audioLoading) handleToggleSpeech();
    },
    onPause: () => {
      if (speaking || audioLoading || continuousPlayerRef.current?.isActuallyPlaying()) {
        handleToggleSpeech();
      }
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

  const isMediaSessionActive =
    speaking || audioLoading || Boolean(continuousPlayerRef.current?.isPaused());
  const hasPrevChapter = Boolean(prevChapterTarget);
  const hasNextChapter = Boolean(nextChapterTarget);

  // Bind hardware/lock-screen action handlers once per active session (avoid churn per verse)
  useEffect(() => {
    if (!isMediaSessionActive) return;
    if (!mediaSessionRef.current) {
      mediaSessionRef.current = new AudioMediaSessionController();
    }
    mediaSessionRef.current.setHandlers({
      onPlay: () => mediaHandlersRef.current.onPlay(),
      onPause: () => mediaHandlersRef.current.onPause(),
      onStop: () => mediaHandlersRef.current.onStop(),
      onPrevChapter: hasPrevChapter ? () => mediaHandlersRef.current.onPrevChapter() : undefined,
      onNextChapter: hasNextChapter ? () => mediaHandlersRef.current.onNextChapter() : undefined,
      onSkipBackward: () => mediaHandlersRef.current.onSkipBackward(),
      onSkipForward: () => mediaHandlersRef.current.onSkipForward(),
      onSeekTo: (s) => mediaHandlersRef.current.onSeekTo(s),
    });
  }, [isMediaSessionActive, hasPrevChapter, hasNextChapter]);

  // Keep lock-screen title, verse reference, narrator, and artwork synced
  const activeVoiceForMeta = getAudioVoicePreset(audioPrefs.voice);
  const activeBookNameForMeta = useNativeMl ? currentBook.nameMl : currentBook.nameEn;
  const activeNarratorForMeta = locale === "ml" ? activeVoiceForMeta.nameMl : activeVoiceForMeta.nameEn;
  useEffect(() => {
    if (!isMediaSessionActive) return;
    if (!mediaSessionRef.current) {
      mediaSessionRef.current = new AudioMediaSessionController();
    }
    const meta = formatLockScreenMetadata({
      bookName: activeBookNameForMeta,
      chapter,
      verse: speakingVerse,
      narratorName: activeNarratorForMeta,
      translationCode: primaryMeta.code,
      locale,
    });
    mediaSessionRef.current.updateMetadata(meta);
  }, [
    isMediaSessionActive,
    activeBookNameForMeta,
    chapter,
    speakingVerse,
    activeNarratorForMeta,
    primaryMeta.code,
    locale,
  ]);

  // Keep lock-screen playbackState cleanly synced
  useEffect(() => {
    if (!isMediaSessionActive) {
      mediaSessionRef.current?.updatePlaybackState("none");
      return;
    }
    if (!mediaSessionRef.current) {
      mediaSessionRef.current = new AudioMediaSessionController();
    }
    mediaSessionRef.current.updatePlaybackState(speaking || audioLoading ? "playing" : "paused");
  }, [isMediaSessionActive, speaking, audioLoading]);

  // Update lock-screen progress bar only while real narration audio is playing
  useEffect(() => {
    if (!isMediaSessionActive || !speaking || audioLoading) return;
    if (!mediaSessionRef.current) {
      mediaSessionRef.current = new AudioMediaSessionController();
    }
    mediaSessionRef.current.updatePositionState({
      durationSeconds: speechTimeline.totalSeconds,
      positionSeconds: speechTimeline.elapsedSeconds,
      playbackRate: continuousPlayerRef.current?.getEffectiveRate() ?? speechRate,
    });
  }, [
    isMediaSessionActive,
    speaking,
    audioLoading,
    speechTimeline.totalSeconds,
    speechTimeline.elapsedSeconds,
    speechRate,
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
    const target =
      e.target instanceof Element
        ? e.target
        : e.target instanceof Node
          ? e.target.parentElement
          : null;
    if (target?.closest("button, a, input, select, textarea")) {
      swipeStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    if (isEdgeSwipeTouch(t.clientX, window.innerWidth)) {
      swipeStartRef.current = null;
      return;
    }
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

  const ml = locale === "ml";
  const secondaryCode = TRANSLATIONS.find(t => t.id === compareId)?.code;
  const [recentHits,setRecentHits]=useState<{slug:string,ch:number,v?:number,query:string}[]>(()=>JSON.parse(localStorage.getItem("reader.recentHits")||"[]"));
  const [pinnedChapters,setPinnedChapters]=useState<string[]>(()=>JSON.parse(localStorage.getItem("reader.chapterPins") || "[]"));
  const notesLabel = ml ? "പഠന കുറിപ്പുകൾ" : "Study notes";
  const settingsLabel = ml ? "ക്രമീകരണങ്ങൾ" : "Settings";
  const hasRails = showSideNotes && distractionFree && !compareId && wideScreen;
  const minimalHeader = readerSettings.chapterHeaderStyle === "minimal";

  function closeNotebook() {
    const draft = notesRef.current?.querySelector<HTMLTextAreaElement>(".chapter-journal textarea");
    if (draft?.value.trim() && !window.confirm(ml ? "കരട് സൂക്ഷിച്ച് അടയ്ക്കണോ?" : "Close and keep your draft on this device?")) return;
    setStudyOpen(false);
  }

  function clearTools() {
    setShowColorPanel(false);
    setShowVerseSearch(false);
  }

  function handleTogglePinChapter() {
    const key = currentBook.id + "." + chapter;
    const next = pinnedChapters.includes(key)
      ? pinnedChapters.filter((k) => k !== key)
      : [...pinnedChapters, key];
    localStorage.setItem("reader.chapterPins", JSON.stringify(next));
    setPinnedChapters(next);
  }

  const pinnedChapterItems = useMemo(
    () =>
      pinnedChapters
        .map((key) => {
          const [id, c] = key.split(".");
          const book = CANON_66.find((b) => b.id === id);
          if (!book) return null;
          return {
            key,
            slug: book.slug,
            chapter: Number(c),
            label: `${ml ? book.nameMl : book.nameEn} ${c}`,
          };
        })
        .filter((item): item is { key: string; slug: string; chapter: number; label: string } => item !== null),
    [pinnedChapters, ml]
  );

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1200px)");
    const syncWidth = () => setWideScreen(query.matches);
    query.addEventListener("change", syncWidth);
    return () => query.removeEventListener("change", syncWidth);
  }, []);

  useEffect(() => {
    if (!studyOpen) return;
    const dialog = notesRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
    };
  }, [studyOpen]);

  useEffect(() => {
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (showColorPanel || showVerseSearch) clearTools();
      else if (!overlayOpen && !showImageStudio) setSelectedVerses([]);
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [showColorPanel, showVerseSearch, overlayOpen, showImageStudio]);

  function selectWithKeyboard(event: React.KeyboardEvent, verse: number) {
    if (event.target !== event.currentTarget || !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    toggleVerse(verse);
  }

  const outline = (<ChapterLeftMarginPanel key={currentBook.slug + chapter}
                locale={locale}
                book={currentBook}
                chapter={chapter}
                bookTheme={bookTheme}
                companion={companionData}
                onJumpToVerse={verse => {setStudyOpen(false);jumpToChapterVerse(verse);}}
                onOpenOriginalLang={onOpenOriginalLang}
                onOpenMeasurementProfile={(unitId) =>
                  onOpenMeasurementProfile?.(unitId, {
                    bookSlug: currentBook.slug,
                    chapter,
                    label: `${bookDisplayName} ${chapter}`,
                  })
                }
                onOpenPatterns={onOpenPatterns}
              />);
  const context = (<ChapterRightMarginPanel
                locale={locale}
                book={currentBook}
                chapter={chapter}
                bookTheme={bookTheme}
                companion={companionData}
                onJumpToVerse={verse => {setStudyOpen(false);jumpToChapterVerse(verse);}}
                onJumpToPassage={(targetSlug, targetCh, targetV) => {setStudyOpen(false);onChangeLocation(targetSlug, targetCh, targetV);}}
                onOpenCharacterProfile={onOpenCharacterProfile}
                onOpenPlaceProfile={onOpenPlaceProfile}
                onOpenAtlasPlace={onOpenAtlasPlace}
                onOpenCrossRefs={onOpenCrossRefs}
              />);

  return (
    <div className="ark-reader" lang={locale} data-custom={hasCustomReaderColors}>
      <div data-testid="reader-top-toolbar" className="reader-toolbar no-print" data-hidden={chromeHidden}>
        <div className="reader-row">
          <div className="reader-location">
            <button disabled={!prevChapterTarget} onClick={() => handleNavigateAdjacent(-1)}
              aria-label={ml ? "മുൻ അധ്യായം" : "Previous chapter"}><ChevronLeft/></button>
            <button onClick={() => openPickerAt("book")} aria-label={ml ? "പുസ്തകവും അധ്യായവും തിരഞ്ഞെടുക്കുക" : "Select Bible book and chapter"}>
              <BookOpenText/><span>{nativeBookDisplayName} {chapter}</span><ChevronDown/>
            </button>
            <button disabled={!nextChapterTarget} onClick={() => handleNavigateAdjacent(1)}
              aria-label={ml ? "അടുത്ത അധ്യായം" : "Next chapter"}><ChevronRight/></button>
          </div>
          <button className="reader-version" data-testid="reader-version-pill-btn" title={primaryMeta.fullName}
            aria-label={ml ? "ബൈബിൾ പതിപ്പ് മാറ്റുക" : "Change Bible version"}
            onClick={() => {clearTools(); setShowVersionsSheet(true);}}>
            <Languages/><strong>{primaryMeta.code}{secondaryCode && " + " + secondaryCode}</strong><ChevronDown/>
          </button>
          <div className="reader-tools" role="toolbar" aria-label={ml ? "വായനാ ഉപകരണങ്ങൾ" : "Reader tools"}>
            {isMobileView && onGoHome ? (
              <button
                type="button"
                data-tab="home"
                data-testid="reader-mobile-home-btn"
                data-tooltip={ml ? "SBN ബൈബിൾ" : "SBN Bible"}
                aria-label={ml ? "SBN ബൈബിൾ ഹോം പേജ്" : "SBN Bible Home"}
                title={ml ? "SBN ബൈബിൾ ഹോം പേജ്" : "SBN Bible Home"}
                onClick={() => {
                  clearTools();
                  onGoHome();
                }}
              >
                <span className="rt-icon-stage rt-home-stage" aria-hidden="true">
                  <img
                    src={sbnBibleMarkUrl}
                    alt=""
                    width={32}
                    height={32}
                    className="rt-home-mark"
                    decoding="async"
                  />
                  <span className="rt-home-badge">
                    <House />
                  </span>
                </span>
              </button>
            ) : (
              <button
                type="button"
                data-tab="read"
                data-tooltip={ml ? "വായന" : "Read"}
                aria-label={ml ? "വായന" : "Read"}
                title={ml ? "വായന" : "Read"}
                aria-pressed={!compareId && !showVerseSearch && !studyOpen && !showSettings && !speaking}
                onClick={() => { clearTools(); setCompareId(null); setShowSideNotes(false); setDistractionFree(true); }}
              >
                <span className="rt-icon-stage" aria-hidden="true">
                  <ReadIcon3D />
                </span>
              </button>
            )}
            <button
              type="button"
              data-tab="listen"
              data-state={audioLoading ? "loading" : speaking ? "speaking" : "idle"}
              data-tooltip={speaking ? (ml ? "നിർത്തുക" : "Stop") : ml ? "കേൾക്കുക" : "Listen"}
              data-testid="reader-header-audio-btn"
              aria-label={speaking ? (ml ? "നിർത്തുക" : "Stop reading") : copy.audioListen}
              title={speaking ? (ml ? "നിർത്തുക" : "Stop reading") : copy.audioListen}
              className="reader-listen"
              onClick={handleToggleSpeech}
              aria-pressed={speaking}
            >
              <span className="rt-icon-stage" aria-hidden="true">
                <ListenIcon3D speaking={speaking} loading={audioLoading} />
              </span>
            </button>
            <button
              type="button"
              data-tab="search"
              data-tooltip={showVerseSearch ? (ml ? "അടയ്ക്കുക" : "Close") : ml ? "തിരയുക" : "Search"}
              data-testid="bible-reader-search-btn"
              aria-label={ml ? "വാക്യം തിരയുക" : "Search Bible verses"}
              title={ml ? "തിരയുക" : "Search Bible verses"}
              aria-expanded={showVerseSearch}
              onClick={() => { clearTools(); setShowVerseSearch(!showVerseSearch); }}
            >
              <span className="rt-icon-stage" aria-hidden="true">
                <SearchIcon3D open={showVerseSearch} />
              </span>
            </button>
            <button
              type="button"
              data-tab="compare"
              data-tooltip={ml ? "താരതമ്യം" : "Compare"}
              aria-pressed={!!compareId}
              aria-label={compareId ? copy.stopCompare : copy.compare}
              title={compareId ? copy.stopCompare : copy.compare}
              onClick={() => { clearTools(); setCompareId(compareId ? null : primaryId.startsWith("ml-") ? "en-web" : "ml-irvmal"); }}
            >
              <span className="rt-icon-stage" aria-hidden="true">
                <CompareIcon3D />
              </span>
            </button>
            <button
              type="button"
              data-tab="notes"
              data-tooltip={ml ? "കുറിപ്പുകൾ" : "Study notes"}
              className="reader-notes"
              title={notesLabel}
              aria-label={notesLabel}
              aria-haspopup="dialog"
              aria-expanded={studyOpen}
              onClick={() => {
                clearTools();
                setStudyOpen(true);
              }}
            >
              <span className="rt-icon-stage" aria-hidden="true">
                <NotesIcon3D />
              </span>
            </button>
            <button
              type="button"
              data-tab="settings"
              data-tooltip={settingsLabel}
              className="reader-settings-btn"
              data-testid="reader-display-settings-btn"
              aria-label={settingsLabel}
              title={settingsLabel}
              aria-haspopup="dialog"
              aria-expanded={showSettings}
              onClick={() => { clearTools(); setSettingsTab("appearance"); setShowSettings(true); }}
            >
              <span className="rt-icon-stage" aria-hidden="true">
                <SettingsIcon3D />
              </span>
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
              className="overflow-hidden border-t border-black/10 dark:border-white/12 bg-white/98 dark:bg-[#090e1d]/98 px-3 sm:px-5 lg:px-6"
            >
              <div className="mx-auto max-w-[1280px] py-3.5">
                {!verseSearchQuery && recentHits.length>0 && <div className="reader-quick">{recentHits.map(hit=><div key={hit.slug+hit.ch+"."+hit.v}>
                  <button onClick={()=>setVerseSearchQuery(hit.query)}><Search/>{hit.query}</button>
                  <button onClick={()=>{clearTools();onChangeLocation(hit.slug,hit.ch,hit.v)}}>{hit.slug} {hit.ch}:{hit.v}</button>
                </div>)}</div>}
                <BibleVerseSearchPanel
                  locale={locale}
                  query={verseSearchQuery}
                  onQueryChange={setVerseSearchQuery}
                  onOpenBibleRef={(slug, ch, v) => {
                    const hits=[{slug,ch,v,query:verseSearchQuery},...recentHits.filter(h=>h.slug!==slug||h.ch!==ch||h.v!==v)].slice(0,5);
                    setRecentHits(hits);localStorage.setItem("reader.recentHits",JSON.stringify(hits));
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
              className="overflow-hidden border-t border-black/10 dark:border-white/12 bg-white/98 dark:bg-[#090e1d]/98 px-3 sm:px-5 lg:px-6"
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
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                  >
                    <span>
                      {locale === "ml"
                        ? "കൂടുതൽ വായനാ ക്രമീകരണങ്ങൾ തുറക്കുക →"
                        : "All reading settings →"}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      <div onTouchStart={handleTouchStartSwipe} onTouchEnd={handleTouchEndSwipe}
        className="reader-workspace" data-rails={hasRails}>
        {hasRails && <div className="reader-rail no-print">{outline}</div>}
        <div className={"reader-page " + (distractionFree && !compareId && !hasRails ? typographyTokens.columnMaxWidthClass : "")}>
            <header key={currentBook.id + "-" + chapter} className="reader-hero" data-minimal={minimalHeader}
              data-testid={minimalHeader ? "bible-chapter-header-minimal" : "bible-chapter-header-rich"}>
              {!minimalHeader && <img alt="" src={currentBook.testament === "OT" ? hills : galilee} fetchPriority="high"/>}
              <div>
                {!minimalHeader && <p>{currentBook.testament === "OT" ? copy.oldTestament : copy.newTestament} · {ml ? bookTheme.labelMl : bookTheme.labelEn}</p>}
                <h1>{nativeBookDisplayName} {chapter}</h1>
                {!minimalHeader && <div className="reader-meta">
                  <span>{ml ? "അധ്യായം" : "Chapter"} {chapter} / {currentBook.chapterCount}</span>
                  {verseNumbers.length > 0 && <span>{verseNumbers.length} {ml ? "വാക്യങ്ങൾ" : "verses"}</span>}
                </div>}
              </div>
              {!minimalHeader && readerSettings.showChapterProgress && <i aria-hidden="true" style={{width: (100*chapter/currentBook.chapterCount)+"%"}}/>}
            </header>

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
              className="rounded-[22px] border border-[#5948ca]/30 dark:border-[#b7b0ff]/30 bg-white dark:bg-[#090e1d] p-6 sm:p-8 text-center space-y-4 shadow-[0_14px_38px_-24px_rgba(0,0,0,0.12)]"
            >
              <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#eeecff] dark:bg-[#2a2851] text-[#5948ca] dark:text-[#b7b0ff]">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-xl mx-auto">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5948ca] dark:text-[#b7b0ff]">
                  {primaryMeta.code} · {primaryMeta.licenseType}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#19223c] dark:text-[#eef2ff]">
                  {locale === "ml"
                    ? "ബി.എസ്.ഐ. മലയാളം സ്റ്റാൻഡേർഡ് വേർഷൻ (BSI-MSV)"
                    : "Bible Society of India — Malayalam Standard Version"}
                </h2>
                <p className="text-sm text-[#56647e] dark:text-[#b0bed8] leading-relaxed">
                  {locale === "ml"
                    ? "BSI മലയാളം സ്റ്റാൻഡേർഡ് വേർഷൻ ബൈബിൾ പകർപ്പവകാശ സംരക്ഷിതമായതിനാൽ (© The Bible Society of India) അതിന്റെ പാഠം അനുമതിയില്ലാതെ ഉൾപ്പെടുത്താൻ കഴിയില്ല. അംഗീകൃത API.Bible / BSI ലൈസൻസ് വഴിയോ നിങ്ങളുടെ സ്വന്തം JSON / USFM ഫയൽ ഇംപോർട്ട് ചെയ്തോ ഇത് വായിക്കാം."
                    : "The Bible Society of India's Malayalam Standard Version is copyrighted (© The Bible Society of India) and cannot be bundled without a BSI / API.Bible license. Connect a server-side API.Bible license key or import your own licensed JSON / USFM file to read it offline."}
                </p>
              </div>

              {importStatus && (
                <p className="text-xs font-medium text-[#5948ca] dark:text-[#b7b0ff]">
                  {importStatus}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <label className="inline-flex items-center gap-2 rounded-full bg-[#19223c] dark:bg-[#eef2ff] px-4 py-2 text-xs font-semibold text-[#f6f7fc] dark:text-[#19223c] hover:opacity-90 cursor-pointer transition-opacity">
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#5948ca]/40 dark:border-[#b7b0ff]/40 bg-[#eeecff]/70 dark:bg-[#2a2851] px-4 py-2 text-xs font-semibold text-[#43399d] dark:text-[#b7b0ff] hover:border-[#5948ca] cursor-pointer transition-colors"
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#19223c]/15 dark:border-white/15 px-4 py-2 text-xs font-semibold text-[#3f3830] dark:text-[#e2dad0] hover:bg-[#19223c]/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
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
              <div className="hidden md:grid grid-cols-2 gap-6 border-b border-[#19223c]/10 dark:border-white/10 px-3 pb-2.5 mb-1.5 text-xs font-semibold uppercase tracking-[0.16em]">
                {activeIds.map((tId, colIdx) => {
                  const meta = TRANSLATIONS.find((t) => t.id === tId);
                  return (
                    <div
                      key={tId}
                      className={
                        colIdx === 0
                          ? "text-[#5948ca] dark:text-[#b7b0ff]"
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
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#5948ca]/30 dark:border-[#b7b0ff]/30 bg-[#eeecff]/60 dark:bg-[#2a2851] px-3.5 py-2.5 text-xs">
                  <span className="text-[#43399d] dark:text-[#b7b0ff]">
                    {locale === "ml"
                      ? "BSI-MSV പകർപ്പവകാശ സംരക്ഷിതമാണ് — ലൈസൻസ് ചെയ്ത JSON / USFM ഇംപോർട്ട് ചെയ്യുക അല്ലെങ്കിൽ ML-1910 താരതമ്യം ചെയ്യുക."
                      : "BSI-MSV requires a BSI/API.Bible license or local JSON/USFM import."}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCompareId("ml-sat")}
                      className="font-semibold text-[#5948ca] dark:text-[#b7b0ff] underline cursor-pointer"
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
                      className={`px-2 sm:px-3.5 py-1 text-black dark:text-white ${typographyTokens.fontWeightClass} ${typographyTokens.textAlignClass} ${typographyTokens.letterSpacingClass} ${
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
                            data-verse={vNum} data-selected={isSelected} tabIndex={0}
                            onKeyDown={event => selectWithKeyboard(event, vNum)}
                            onClick={() => toggleVerse(vNum)}
                            className={`cursor-pointer rounded px-0.5 py-0.5 transition-colors ${
                              hl ? VERSE_HIGHLIGHT_CLASS_MAP[hl] : ""
                            } ${
                              isSpoken
                                ? "ring-2 ring-[#b7b0ff]/90 bg-[#b7b0ff]/18"
                                : isSelected
                                  ? "ring-1 ring-[#5948ca]/60 bg-[#5948ca]/12 dark:bg-[#b7b0ff]/20"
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
                                  className={`mr-1.5 inline-flex items-center gap-0.5 rounded border border-[#5948ca]/30 dark:border-[#b7b0ff]/30 bg-[#5948ca]/10 dark:bg-[#b7b0ff]/14 px-1.5 py-0.2 font-mono-tabular text-[11px] font-bold select-none ${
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
                              <Bookmark className="ml-1 inline h-3.5 w-3.5 fill-[#b7b0ff] text-[#5948ca] dark:text-[#b7b0ff]" />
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
                    data-verse={vNum} data-selected={isSelected} tabIndex={0}
                            onKeyDown={event => selectWithKeyboard(event, vNum)}
                            onClick={() => toggleVerse(vNum)}
                    className={`cursor-pointer rounded-xl px-2.5 sm:px-3.5 ${typographyTokens.verseRowPaddingClass} transition-all ${
                      hl ? VERSE_HIGHLIGHT_CLASS_MAP[hl] : ""
                    } ${
                      isSpoken
                        ? "ring-2 ring-[#b7b0ff]/90 bg-[#b7b0ff]/14 dark:bg-[#b7b0ff]/16 shadow-[0_8px_24px_-10px_rgba(154,116,59,0.35)]"
                        : isSelected
                          ? "ring-1 ring-[#5948ca]/60 bg-[#5948ca]/10 dark:bg-[#b7b0ff]/18"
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
                            {activeIds.length > 1 && (readerSettings.parallelLayout === "interleaved" || isMobileView) && (
                              <span
                                className={`mb-0.5 block font-mono-tabular text-[10px] font-bold uppercase tracking-[0.12em] ${
                                  colIdx === 0
                                    ? "text-[#5948ca] dark:text-[#b7b0ff]"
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
                              className={`text-black dark:text-white ${typographyTokens.fontWeightClass} ${typographyTokens.textAlignClass} ${typographyTokens.letterSpacingClass} ${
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
                                    className={`mr-1.5 rounded border border-[#5948ca]/30 dark:border-[#b7b0ff]/30 bg-[#5948ca]/10 dark:bg-[#b7b0ff]/14 px-1.5 py-0.2 font-mono-tabular text-[11px] font-bold select-none items-center gap-1 ${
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
                                <Volume2 className="md:hidden mr-1 inline h-3.5 w-3.5 text-[#5948ca] dark:text-[#b7b0ff]" aria-hidden="true" />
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
                                <Bookmark className="ml-1.5 inline h-3.5 w-3.5 fill-[#b7b0ff] text-[#5948ca] dark:text-[#b7b0ff]" />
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
        <div className="reader-turn no-print">
            <button
              type="button"
              disabled={!prevChapterTarget}
              onClick={() => handleNavigateAdjacent(-1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 dark:border-white/18 bg-white dark:bg-[#090e1d] px-3.5 py-1.5 text-xs font-semibold text-black dark:text-white hover:border-[#5948ca] dark:hover:border-[#b7b0ff] disabled:opacity-40 cursor-pointer transition-colors"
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
        </div>

        {hasRails && <div className="reader-rail no-print">{context}</div>}
      </div>

      {studyOpen && <dialog ref={notesRef} className="reader-study" aria-label={notesLabel}
        onCancel={event => {event.preventDefault(); closeNotebook();}}
        onClick={event => {if(event.target === notesRef.current) closeNotebook();}}>
        <div>
          <div className="reader-study-head">
            <h2>{notesLabel} · {selectedRefLabel || nativeBookDisplayName+" "+chapter}</h2>
            <button aria-label={ml ? "അടയ്ക്കുക" : "Close study notes"} onClick={closeNotebook}><X/></button>
          </div>
          <ChapterNotebook ml={ml} chapterKey={currentBook.id + "." + chapter}
            title={nativeBookDisplayName + " " + chapter}
            verses={(versesByTrans[primaryId] ?? []).map(v => v.verse)}
            selected={selectedVerses} entries={versesByTrans[primaryId] ?? []} data={companionData}
            openPassage={(slug,c,v)=>{setStudyOpen(false);onChangeLocation(slug,c,v)}}
            mentor={key=>{setStudyOpen(false);onOpenStudyMentor([key],primaryId)}}
            words={key=>{setStudyOpen(false);onOpenOriginalLang(key)}}
            compare={()=>{setStudyOpen(false);setCompareId(primaryId.startsWith("ml-")?"en-web":"ml-irvmal")}}
            listen={()=>{setStudyOpen(false);handleToggleSpeech()}}
            outline={outline} context={context}
            jump={v => {setStudyOpen(false); jumpToChapterVerse(v);}} />
        </div>
      </dialog>}

      {/* Unified Verse Bookmark, Actions & Integrated People/Places Sheet (All Viewports) */}
      <AnimatePresence>
        {selectedVerses.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="no-print fixed bottom-[calc(10px+env(safe-area-inset-bottom))] md:bottom-4 inset-x-0 z-40 mx-auto max-w-[520px] px-2.5 sm:px-3 flex flex-col gap-1.5 pointer-events-none"
          >
            {/* Unified Bookmark & Verse Actions Sheet */}
            {(() => {
              const isSelectedBookmarked =
                selectedKeys.length > 0 && selectedKeys.every((k) => bookmarks.has(k));

              return (
                <div
                  data-testid="verse-actions-bar"
                  className="pointer-events-auto rounded-[18px] border border-black/10 dark:border-white/14 bg-white/95 dark:bg-[#090e1d]/95 backdrop-blur-2xl backdrop-saturate-150 p-2 sm:p-2.5 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.22)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)]"
                >
                  {/* Band 1: Reference, Inline Highlight Dots & Dismiss */}
                  <button className="study-selection" onClick={()=>setStudyOpen(true)}><NotebookPen size={16}/>{ml?"പഠനം":"Study"} · {selectedVerses.length}</button>
                  <div className="reader-selection flex items-center justify-between gap-2 pb-1.5 border-b border-black/8 dark:border-white/10">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-display text-xs sm:text-[13.5px] font-bold tracking-tight text-[#19223c] dark:text-[#eef2ff] tabular-nums truncate">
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
                                  ? "ring-2 ring-[#19223c] dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-[#090e1d]"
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
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:text-[#19223c] dark:hover:text-white cursor-pointer transition-colors"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Band 2: Clean 4-Column Touch Action Grid + Study CTA (All Viewports) */}
                  <div className="mt-1.5 space-y-1.5">
                    <div className="reader-actions grid grid-cols-4 gap-1 sm:gap-1.5">
                      <button
                        type="button"
                        onClick={handleToggleBookmark}
                        aria-pressed={isSelectedBookmarked}
                        className={`inline-flex flex-col items-center justify-center gap-0.5 min-h-[38px] rounded-lg border px-1 py-1 text-[10px] font-medium cursor-pointer transition-colors ${
                          isSelectedBookmarked
                            ? "border-[#5948ca]/45 dark:border-[#b7b0ff]/45 bg-[#5948ca]/12 dark:bg-[#b7b0ff]/16 text-[#43399d] dark:text-[#b7b0ff]"
                            : "border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] text-[#19223c] dark:text-[#eef2ff] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 shrink-0 ${
                            isSelectedBookmarked
                              ? "fill-current text-[#5948ca] dark:text-[#b7b0ff]"
                              : "text-[#5948ca] dark:text-[#b7b0ff]"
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
                            ? "border-[#19223c]/30 dark:border-white/30 bg-[#19223c]/8 dark:bg-white/14 text-[#19223c] dark:text-white"
                            : "border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] text-[#19223c] dark:text-[#eef2ff] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <NotebookText className="h-3.5 w-3.5 shrink-0 text-neutral-600 dark:text-neutral-300" />
                        <span className="truncate max-w-full whitespace-nowrap">{copy.note}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopySelected}
                        className="inline-flex flex-col items-center justify-center gap-0.5 min-h-[38px] rounded-lg border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] px-1 py-1 text-[10px] font-medium text-[#19223c] dark:text-[#eef2ff] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer transition-colors"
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
                          <Projector className="h-3.5 w-3.5 shrink-0" />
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
                    <div className="reader-actions grid grid-cols-4 gap-1 sm:gap-1.5">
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
                        className="inline-flex items-center justify-center gap-1 min-h-[32px] rounded-lg border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] px-1.5 py-1 text-[10.5px] font-medium text-[#19223c] dark:text-[#eef2ff] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer transition-colors"
                      >
                        <Volume2 className="h-3 w-3 shrink-0 text-[#5948ca] dark:text-[#b7b0ff]" />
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
                            ? "border-[#5948ca]/55 dark:border-[#b7b0ff]/55 bg-[#5948ca]/14 dark:bg-[#b7b0ff]/18 text-[#43399d] dark:text-[#b7b0ff]"
                            : "border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] text-[#19223c] dark:text-[#eef2ff] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <Columns2 className="h-3 w-3 shrink-0 text-[#5948ca] dark:text-[#b7b0ff]" />
                        <span className="truncate whitespace-nowrap">
                          {locale === "ml" ? "താരതമ്യം" : "Compare"}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="verse-image-btn"
                        onClick={() => setShowImageStudio(true)}
                        className="inline-flex items-center justify-center gap-1 min-h-[32px] rounded-lg border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] px-1.5 py-1 text-[10.5px] font-medium text-[#19223c] dark:text-[#eef2ff] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer transition-colors"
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
                            : "border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.045] text-[#19223c] dark:text-[#eef2ff] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <Waypoints className="h-3 w-3 shrink-0 text-[#26513c] dark:text-[#88cca8]" />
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
                        className="flex-1 inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#19223c] dark:bg-[#eef2ff] px-3 text-[11px] font-semibold text-[#f6f7fc] dark:text-[#19223c] shadow-sm hover:opacity-92 active:scale-[0.99] cursor-pointer transition-all whitespace-nowrap"
                      >
                        <GraduationCap className="h-3.5 w-3.5 text-[#b7b0ff] dark:text-[#5948ca]" />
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
                                    : "border-[#19223c] bg-[#19223c] text-[#f6f7fc] dark:border-[#eef2ff] dark:bg-[#eef2ff] dark:text-[#19223c] shadow-xs"
                                  : "border-black/10 dark:border-white/12 bg-black/[0.03] dark:bg-white/[0.06] text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca]/60"
                              }`}
                            >
                              {item.kind === "character" ? (
                                <User
                                  className={`h-3 w-3 shrink-0 ${
                                    isActive
                                      ? "text-[#b7b0ff] dark:text-[#5948ca]"
                                      : "text-[#5948ca] dark:text-[#b7b0ff]"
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
                        className="min-w-[140px] flex-1 rounded-lg border border-black/12 dark:border-white/15 bg-black/[0.025] dark:bg-[#090e1d] px-2.5 py-1.5 text-xs text-[#19223c] dark:text-[#eef2ff] focus:border-[#5948ca] focus:outline-none"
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
                        className="rounded-lg bg-[#19223c] dark:bg-[#eef2ff] px-3 py-1.5 text-[11px] font-semibold text-[#f6f7fc] dark:text-[#19223c] cursor-pointer whitespace-nowrap"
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
        onToggleLocale={onToggleLocale}
        deviceTheme={theme}
        onToggleDeviceTheme={onToggleTheme}
        onPrintChapter={() => window.print()}
        currentBook={currentBook}
        chapter={chapter}
        primaryId={primaryId}
        onSelectPrimaryId={(nextId) => {
          setPrimaryId(nextId);
          if (compareId === nextId) setCompareId(null);
        }}
        compareId={compareId}
        onSelectCompareId={setCompareId}
        onOpenVersionsSheet={() => {
          setShowSettings(false);
          setShowVersionsSheet(true);
        }}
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
            letterSpacing: DEFAULT_BIBLE_READER_SETTINGS.letterSpacing,
            textAlign: DEFAULT_BIBLE_READER_SETTINGS.textAlign,
            blueLightWarmth: DEFAULT_BIBLE_READER_SETTINGS.blueLightWarmth,
            chapterHeaderStyle: DEFAULT_BIBLE_READER_SETTINGS.chapterHeaderStyle,
            showChapterProgress: DEFAULT_BIBLE_READER_SETTINGS.showChapterProgress,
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
        speaking={speaking}
        onToggleSpeech={handleToggleSpeech}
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
        pinnedChapters={pinnedChapterItems}
        isChapterPinned={pinnedChapters.includes(currentBook.id + "." + chapter)}
        onTogglePinChapter={handleTogglePinChapter}
        onJumpToPinnedChapter={(slug, ch) => {
          setShowSettings(false);
          onChangeLocation(slug, ch);
        }}
        savedBookmarksCount={bookmarks.size}
        savedHighlightsCount={Object.keys(highlights).length}
        bookCacheProgress={bookCacheProgress}
        onSaveBookOffline={() => void handleSaveBookOffline()}
        onImportScriptureFile={handleImportJsonOrUsfm}
        importStatus={importStatus}
      />
    </div>
  );
}
