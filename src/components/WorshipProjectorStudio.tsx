import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Disc3,
  Download,
  Edit3,
  Eraser,
  FileText,
  Keyboard,
  LifeBuoy,
  ListPlus,
  Loader2,
  Lock,
  Maximize2,
  Megaphone,
  Mic,
  Minimize2,
  Minus,
  Monitor,
  MonitorOff,
  Moon,
  Music,
  Music2,
  Play,
  Plus,
  QrCode,
  Radio,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  Shuffle,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Tv,
  Undo2,
  Unlock,
  Upload,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import QRCode from "qrcode";
import type { Locale, ThemeMode, VerseEntry } from "../types/bible";
import {
  SBN_LIVE_THEME_CHANGE_EVENT,
  loadSbnLiveTheme,
  saveSbnLiveTheme,
  toggleSbnLiveTheme,
  type SbnLiveThemeMode,
} from "../lib/sbn-live-theme";
import type { SongDetail, SongSummary } from "../types/songs";
import { PROJECTOR_BACKDROPS, ProjectorScreen } from "./ProjectorScreen";
import { RemoteControllerView } from "./RemoteControllerView";
import {
  ProjectorBibleNavigator,
  type ActiveScriptureMeta,
} from "./projector/ProjectorBibleNavigator";
import { ProjectorBibleVersionControls } from "./projector/ProjectorBibleVersionControls";
import { ProjectorSongsBrowserTab } from "./projector/ProjectorSongsBrowserTab";
import { ProjectorStageNotesTab } from "./projector/ProjectorStageNotesTab";
import { ProjectorReadinessModal } from "./projector/ProjectorReadinessModal";
import { ProjectorEmergencyModal } from "./projector/ProjectorEmergencyModal";
import {
  ProjectorSettingsModal,
  type ProjectorSettingsTabId,
} from "./projector/ProjectorSettingsModal";
import { SbnLiveLaunchpad } from "./projector/SbnLiveLaunchpad";
import { SbnLiveHome } from "./projector/SbnLiveHome";
import { HomeServiceLibrary } from "./projector/HomeServiceLibrary";
import { VoiceVerseListener } from "./projector/VoiceVerseListener";
import { AmbientPadControlBar } from "./projector/AmbientPadControlBar";
import { BoothTimersAndPagerPopover } from "./projector/BoothTimersAndPagerPopover";
import { SongArrangementBar } from "./projector/SongArrangementBar";
import { LiveScenesStrip } from "./projector/LiveScenesStrip";
import {
  BUILT_IN_LIVE_SCENES,
  applyLiveSceneMacro,
  extractLiveScenePatch,
  loadCustomLiveScenes,
  saveCustomLiveScenes,
  type LiveSceneMacro,
} from "../lib/live-scenes";
import {
  AmbientWorshipPadEngine,
  normalizePadKey,
  type PadKeyNote,
} from "../lib/ambient-pad";
import {
  fetchBibleChapterOfflineAware,
  fetchSongDetailOfflineAware,
  getCachedBibleChapterSync,
  searchBibleOfflineAware,
  searchSongsOfflineAware,
} from "../lib/local-api";
import {
  QUICK_VERSE_SEARCH_SUGGESTIONS,
  findHighlightedParts,
  hasMalayalamChars,
  type BibleVerseSearchHit,
  type BibleVerseSearchResult,
} from "../lib/bible-search";
import { CANON_66 } from "../data/canon";
import {
  formatPassageDisplay,
  isVerseInSelection,
  parsePassageRefOrRange,
} from "../lib/passage-selection";
import {
  parseQuickBibleJump,
  type QuickBibleJumpTarget,
} from "../lib/bible-quick-jump";
import {
  buildScriptureSourceKey,
  findNextVerseInChapters,
  type NextBibleVersePayload,
} from "../lib/next-verse-nav";
import {
  CHURCH_NAME_DISPLAY,
  DEFAULT_PROJECTOR_STATE,
  PROJECTOR_PRESENCE_CHANNEL,
  addScheduleItem,
  areServiceQueuesEqual,
  buildBibleVerseSlides,
  buildProjectorCustomPatch,
  buildProjectorOutputPath,
  buildProjectorScripturePatch,
  buildProjectorSongPatch,
  buildSyncedServiceQueue,
  clampSlideIndex,
  createSongScheduleItem,
  customSongToDetail,
  formatCountdownRemaining,
  formatSpeakerTimer,
  getActiveAlertBannerText,
  getDisplayExtensionStatus,
  getNextScheduleItem,
  getNextSetlistSong,
  getOrCreateProjectorRoomId,
  getSlideCountFromState,
  isRestrictedPreviewEnvironment,
  loadCustomWorshipSongs,
  loadWorshipSchedule,
  mergeSetlistIntoSchedule,
  moveScheduleItem,
  nextMonotonicTimestamp,
  parseWorshipScheduleImport,
  publishProjectorState,
  readStoredProjectorState,
  removeScheduleItem,
  saveCustomWorshipSongs,
  saveWorshipSchedule,
  splitLyricsToSlides,
  stepProjectorSlide,
  subscribeProjectorState,
  toggleProjectorMode,
  type CustomSongRecord,
  type DisplayExtensionStatus,
  type ProjectorBackdropId,
  type ProjectorState,
  type WorshipScheduleItem,
} from "../lib/projector-sync";
import {
  analyzeScheduleReadiness,
  parseSlideSections,
  smartSplitLyricsToSlides,
  type EmergencyDiagnosis,
  type ReadinessIssue,
} from "../lib/projector-studio";
import {
  formatProjectionVersionLabel,
  getVersionRequestList,
  isMalayalamPrimary,
  loadProjectorBiblePrefs,
  normalizeProjectorVersionPair,
  saveProjectorBiblePrefs,
} from "../lib/projector-bible-versions";
import { useMalayalamFont } from "../hooks/useMalayalamFont";
import { MALAYALAM_FONT_PRESETS, type MalayalamFontId } from "../lib/malayalam-font";
import {
  ProjectorRecentVersesStrip,
  type LiveScripturePinCandidate,
} from "./projector/ProjectorRecentVersesStrip";
import {
  hasChordProMarkers,
  recordTapTempo,
  stripChordProChords,
  type TapTempoState,
} from "../lib/chordpro";
import { computeCapoShapeKey, transposeMusicalKey } from "../lib/songs-settings";
import {
  appendSongUsageLog,
  buildSundayServiceTemplate,
  loadSongUsageLog,
  saveSongUsageLog,
  summarizeActivePlanSection,
} from "../lib/service-plan";
import {
  buildRecentVerseId,
  clearUnpinnedRecentProjectorVerses,
  extractLiveVerseRangeFromSlideText,
  formatRecentVerseReference,
  loadRecentProjectorVerses,
  parseVerseRangeFromSelection,
  removeRecentProjectorVerse,
  saveRecentProjectorVerses,
  togglePinRecentProjectorVerse,
  upsertRecentProjectorVerse,
  type RecentProjectorVerse,
  type UpsertRecentVerseInput,
} from "../lib/recent-projector-verses";

export interface InitialProjectorScripture {
  reference: string;
  versionLabel: string;
  slides: string[];
  slidesSecondary?: string[];
  slideIndex?: number;
  nonce: number;
}

interface WorshipProjectorStudioProps {
  locale: Locale;
  appTheme?: ThemeMode;
  song?: SongDetail | null;
  initialSlideIndex?: number;
  initialTab?: "cues" | "songs" | "bible" | "notes";
  initialScripture?: InitialProjectorScripture | null;
  setlist: SongSummary[];
  onSelectSetlistSong?: (summary: SongSummary) => Promise<void> | void;
  onAddSongToSetlist?: (summary: SongSummary) => void;
  onRemoveFromSetlist: (songId: number) => void;
  onMoveSetlistSong: (songId: number, direction: "up" | "down") => void;
  onAddCurrentToSetlist?: () => void;
  onClose: () => void;
}

type QuickSwitcherTab = "songs" | "bible" | "custom";

const POPULAR_VERSES = ["John 3:16", "Psalm 23:1-4", "Romans 8:28", "Philippians 4:13"];

const QUICK_ALERTS_EN = [
  "Nursery: Parents please check in",
  "Please silence mobile phones",
  "Fellowship refreshments after service",
];

const QUICK_ALERTS_ML = [
  "നഴ്സറി: മാതാപിതാക്കൾ ദയവായി ശ്രദ്ധിക്കുക",
  "മൊബൈൽ ഫോൺ സൈലന്റ് ആക്കുക",
  "ആരാധനയ്ക്ക് ശേഷം സ്നേഹവിരുന്ന്",
];

export function WorshipProjectorStudio({
  locale,
  appTheme = "dark",
  song = null,
  initialSlideIndex = 0,
  initialTab,
  initialScripture = null,
  setlist,
  onSelectSetlistSong,
  onAddSongToSetlist,
  onRemoveFromSetlist,
  onMoveSetlistSong,
  onAddCurrentToSetlist,
  onClose,
}: WorshipProjectorStudioProps) {
  const isMl = locale === "ml";
  const { fontId: malayalamFontId, setMalayalamFont } = useMalayalamFont();
  const [studioTheme, setStudioTheme] = useState<SbnLiveThemeMode>(() =>
    loadSbnLiveTheme(appTheme)
  );
  const isLight = studioTheme === "light";

  useEffect(() => {
    const onThemeSync = (event: Event) => {
      const next = (event as CustomEvent<SbnLiveThemeMode>).detail;
      if (next === "light" || next === "dark") {
        setStudioTheme(next);
      }
    };
    window.addEventListener(SBN_LIVE_THEME_CHANGE_EVENT, onThemeSync);
    return () => window.removeEventListener(SBN_LIVE_THEME_CHANGE_EVENT, onThemeSync);
  }, []);

  const handleSelectStudioTheme = useCallback((mode: SbnLiveThemeMode) => {
    setStudioTheme(mode);
    saveSbnLiveTheme(mode);
  }, []);

  const handleToggleStudioTheme = useCallback(() => {
    const next = toggleSbnLiveTheme(studioTheme);
    setStudioTheme(next);
    saveSbnLiveTheme(next);
  }, [studioTheme]);

  const [showOutputDock, setShowOutputDock] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sbn-live-show-output-dock-v1") !== "0";
    } catch {
      return true;
    }
  });

  const handleChangeShowOutputDock = useCallback((show: boolean) => {
    setShowOutputDock(show);
    try {
      localStorage.setItem("sbn-live-show-output-dock-v1", show ? "1" : "0");
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const [showBackdropStrip, setShowBackdropStrip] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sbn-live-show-backdrop-strip-v1") !== "0";
    } catch {
      return true;
    }
  });

  const handleChangeShowBackdropStrip = useCallback((show: boolean) => {
    setShowBackdropStrip(show);
    try {
      localStorage.setItem("sbn-live-show-backdrop-strip-v1", show ? "1" : "0");
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const [showLiveScenesStrip, setShowLiveScenesStrip] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sbn-live-show-live-scenes-v1") !== "0";
    } catch {
      return true;
    }
  });

  const handleChangeShowLiveScenesStrip = useCallback((show: boolean) => {
    setShowLiveScenesStrip(show);
    try {
      localStorage.setItem("sbn-live-show-live-scenes-v1", show ? "1" : "0");
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  // Room-scoped Output URL, Stage View URL, Broadcast URL, Music Director URL, Phone Remote URL & QR Pairing
  const roomId = useMemo(() => getOrCreateProjectorRoomId(), []);
  const restrictedPreview = useMemo(() => isRestrictedPreviewEnvironment(), []);
  const outputPath = useMemo(() => buildProjectorOutputPath(roomId, "projector"), [roomId]);
  const stageOutputPath = useMemo(() => buildProjectorOutputPath(roomId, "stage"), [roomId]);
  const broadcastOutputPath = useMemo(() => buildProjectorOutputPath(roomId, "broadcast"), [roomId]);
  const mdOutputPath = useMemo(() => buildProjectorOutputPath(roomId, "md"), [roomId]);
  const remoteControlPath = useMemo(() => buildProjectorOutputPath(roomId, "remote"), [roomId]);

  const [projectorState, setProjectorState] = useState<ProjectorState>(() => {
    const stored = readStoredProjectorState(roomId);
    if (song) {
      const patch = buildProjectorSongPatch(song);
      const total = Math.max(song.slides.length, song.slidesSecondary.length);
      return {
        ...DEFAULT_PROJECTOR_STATE,
        ...stored,
        ...patch,
        slideIndex: clampSlideIndex(initialSlideIndex, total),
      };
    }
    if (initialScripture && initialScripture.slides.length > 0) {
      const patch = buildProjectorScripturePatch(initialScripture);
      const total = Math.max(
        initialScripture.slides.length,
        initialScripture.slidesSecondary?.length || 0
      );
      return {
        ...DEFAULT_PROJECTOR_STATE,
        ...stored,
        ...patch,
        slideIndex: clampSlideIndex(initialScripture.slideIndex ?? 0, total),
      };
    }
    const base: ProjectorState = {
      ...DEFAULT_PROJECTOR_STATE,
      ...stored,
    };
    const storedTotal = Math.max(base.slides.length, base.slidesSecondary.length);
    if (storedTotal === 0) {
      return {
        ...base,
        contentKind: "scripture",
        songTitle: "John 3:16",
        songAuthor: "World English Bible (WEB)",
        slides: ["16 For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life."],
        slidesSecondary: ["16 എന്തെന്നാൽ ദൈവം തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവരും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിന് അവനെ നൽകിപ്പോന്നു ലോകത്തെ അത്രയധികം സ്നേഹിച്ചു."],
        mode: "live",
        slideIndex: 0,
      };
    }
    return {
      ...base,
      slideIndex: clampSlideIndex(base.slideIndex, storedTotal),
    };
  });
  const projectorStateRef = useRef<ProjectorState>(projectorState);
  projectorStateRef.current = projectorState;

  const [singleFullscreenOpen, setSingleFullscreenOpen] = useState(false);
  const [activeOutputView, setActiveOutputView] = useState<
    "projector" | "stage" | "broadcast" | "md" | "remote"
  >("projector");
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<ProjectorSettingsTabId>("display");
  const [backdropsExpanded, setBackdropsExpanded] = useState(false);
  const [quickFindOpen, setQuickFindOpen] = useState(false);
  const [readinessOpen, setReadinessOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [voiceListenerOpen, setVoiceListenerOpen] = useState(false);
  const [quickOverlayOpen, setQuickOverlayOpen] = useState(false);
  const [quickOverlayDraft, setQuickOverlayDraft] = useState("");
  const [timersPopoverOpen, setTimersPopoverOpen] = useState(false);
  const [arrangeOpen, setArrangeOpen] = useState(false);
  const [customScenes, setCustomScenes] = useState<LiveSceneMacro[]>(() =>
    loadCustomLiveScenes()
  );
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);
  const [padOpen, setPadOpen] = useState(false);
  const [padPlaying, setPadPlaying] = useState(false);
  const [padKey, setPadKey] = useState<PadKeyNote>("C");
  const [padFollowSongKey, setPadFollowSongKey] = useState(true);
  const [padVolume, setPadVolume] = useState(0.4);
  const padEngineRef = useRef<AmbientWorshipPadEngine | null>(null);
  useEffect(() => {
    saveCustomLiveScenes(customScenes);
  }, [customScenes]);
  const tapTempoRef = useRef<TapTempoState>({ taps: [], bpm: null });
  const [tapTempoState, setTapTempoState] = useState<TapTempoState>({ taps: [], bpm: null });
  const [quickTab, setQuickTab] = useState<QuickSwitcherTab>("songs");
  const [leftTab, setLeftTab] = useState<"home" | "cues" | "songs" | "bible" | "notes">(() => {
    if (initialTab && initialTab !== "cues") return initialTab;
    return "home";
  });
  const [undoStack, setUndoStack] = useState<ProjectorState[]>([]);
  const lastRemoteAppliedAtRef = useRef<number>(0);
  const lastOutputPongAtRef = useRef<number>(0);

  // VerseView Unified Schedule, Custom Songs, Slide Editor & Auto-Loop
  const [schedule, setSchedule] = useState<WorshipScheduleItem[]>(() =>
    mergeSetlistIntoSchedule(loadWorshipSchedule(), setlist)
  );
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(() => {
    if (song) return `song-${song.id}`;
    const stored = readStoredProjectorState(roomId);
    return stored?.songId ? `song-${stored.songId}` : null;
  });
  const [customSongs, setCustomSongs] = useState<CustomSongRecord[]>(() =>
    loadCustomWorshipSongs()
  );
  const [editingSlides, setEditingSlides] = useState(false);
  const [editPrimaryDraft, setEditPrimaryDraft] = useState("");
  const [editSecondaryDraft, setEditSecondaryDraft] = useState("");
  const [autoLoopSeconds, setAutoLoopSeconds] = useState<0 | 5 | 8 | 12>(0);
  const [scheduleImportStatus, setScheduleImportStatus] = useState<string | null>(null);
  const [setupQrTarget, setSetupQrTarget] = useState<"remote" | "output" | "stage" | "md">("remote");
  const [displayStatus, setDisplayStatus] = useState<DisplayExtensionStatus>(() =>
    getDisplayExtensionStatus(typeof window !== "undefined" ? window.screen : null)
  );
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [lastOutputPongAt, setLastOutputPongAt] = useState<number>(0);
  const [serverConnectedOutputs, setServerConnectedOutputs] = useState<number>(0);
  const [serverConnectedRemotes, setServerConnectedRemotes] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [copiedLink, setCopiedLink] = useState(false);

  // Quick Find: Songs Search
  const [quickSongQuery, setQuickSongQuery] = useState("");
  const [quickSongLoading, setQuickSongLoading] = useState(false);
  const [quickSongResults, setQuickSongResults] = useState<SongSummary[]>([]);

  // Shared Persisted Bible Projection Version & Quick Find State
  const initialBiblePrefs = useMemo(() => loadProjectorBiblePrefs(), []);
  const [bibleQuery, setBibleQuery] = useState("John 3:16");
  const [primaryBibleVersionId, setPrimaryBibleVersionId] = useState<string>(
    initialBiblePrefs.primaryVersionId
  );
  const [secondaryBibleVersionId, setSecondaryBibleVersionId] = useState<string | null>(
    initialBiblePrefs.secondaryVersionId
  );
  const [versesPerSlide, setVersesPerSlide] = useState<1 | 2>(initialBiblePrefs.versesPerSlide);
  const [autoSyncBibleLive, setAutoSyncBibleLive] = useState<boolean>(
    initialBiblePrefs.autoSyncLive
  );
  const [liveVersionMenuOpen, setLiveVersionMenuOpen] = useState(false);
  const [activeScriptureMeta, setActiveScriptureMeta] = useState<ActiveScriptureMeta | null>(null);
  const [liveVersionSwitching, setLiveVersionSwitching] = useState(false);
  const [loadingSongId, setLoadingSongId] = useState<number | null>(null);
  const [bibleNavSlug, setBibleNavSlug] = useState("psalms");
  const [bibleNavChapter, setBibleNavChapter] = useState(23);
  const [bibleLoading, setBibleLoading] = useState(false);
  const [bibleError, setBibleError] = useState<string | null>(null);
  const [quickBibleSearchResults, setQuickBibleSearchResults] = useState<BibleVerseSearchHit[]>([]);
  const [quickBibleSearchTotal, setQuickBibleSearchTotal] = useState(0);
  const [quickBibleSearching, setQuickBibleSearching] = useState(false);
  const [launchpadLoadingRef, setLaunchpadLoadingRef] = useState<string | null>(null);
  const [recentVerses, setRecentVerses] = useState<RecentProjectorVerse[]>(() =>
    loadRecentProjectorVerses()
  );
  const [loadingRecentVerseId, setLoadingRecentVerseId] = useState<string | null>(null);
  const [nextVerseInfo, setNextVerseInfo] = useState<{
    sourceKey: string;
    versionSig: string;
    payload: NextBibleVersePayload | null;
    endOfBook: boolean;
  } | null>(null);
  const [nextVerseLoading, setNextVerseLoading] = useState(false);

  const quickSongBibleRef = useMemo(
    () =>
      quickSongQuery.trim().length >= 2
        ? parseQuickBibleJump(quickSongQuery, CANON_66)
        : null,
    [quickSongQuery]
  );

  const activeBibleVersionLabel = useMemo(
    () => formatProjectionVersionLabel(primaryBibleVersionId, secondaryBibleVersionId),
    [primaryBibleVersionId, secondaryBibleVersionId]
  );

  // Persist Bible version & display preferences cleanly
  useEffect(() => {
    saveProjectorBiblePrefs({
      primaryVersionId: primaryBibleVersionId,
      secondaryVersionId: secondaryBibleVersionId,
      versesPerSlide,
      autoSyncLive: autoSyncBibleLive,
    });
  }, [primaryBibleVersionId, secondaryBibleVersionId, versesPerSlide, autoSyncBibleLive]);

  useEffect(() => {
    saveRecentProjectorVerses(recentVerses);
  }, [recentVerses]);

  // Quick Find: Custom Slide / Announcement
  const [customTitle, setCustomTitle] = useState("Welcome to Worship");
  const [customBody, setCustomBody] = useState(
    "Welcome to MCC Athinilam Worship Service\n\nPlease silence your mobile phones and prepare your hearts for worship."
  );

  // Timer & Alert Drafts
  const [customMinutes, setCustomMinutes] = useState("5");
  const [timerLabelDraft, setTimerLabelDraft] = useState("Worship Service Begins In");
  const [speakerMinutesDraft, setSpeakerMinutesDraft] = useState("25");
  const [speakerLabelDraft, setSpeakerLabelDraft] = useState("Sermon");
  const [alertDraft, setAlertDraft] = useState("");

  const fullscreenStageRef = useRef<HTMLDivElement | null>(null);
  const toolbarMenusRef = useRef<HTMLDivElement | null>(null);
  const quickSearchInputRef = useRef<HTMLInputElement | null>(null);
  const scheduleImportInputRef = useRef<HTMLInputElement | null>(null);

  // Sync whenever song prop or requested initial slide index changes
  useEffect(() => {
    if (!song) return;
    const total = Math.max(song.slides.length, song.slidesSecondary.length);
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorSongPatch(song),
      slideIndex: clampSlideIndex(initialSlideIndex, total),
    }));
    setActiveScheduleId(`song-${song.id}`);
    setEditingSlides(false);
  }, [song, initialSlideIndex]);

  useEffect(() => {
    if (!initialScripture || initialScripture.slides.length === 0) return;
    const total = Math.max(
      initialScripture.slides.length,
      initialScripture.slidesSecondary?.length || 0
    );
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorScripturePatch(initialScripture),
      slideIndex: clampSlideIndex(initialScripture.slideIndex ?? 0, total),
    }));
    setEditingSlides(false);
  }, [initialScripture]);

  // Honor initialTab when changed externally
  useEffect(() => {
    if (initialTab && initialTab !== "cues") {
      setLeftTab(initialTab);
    }
  }, [initialTab]);

  // Keep unified Worship Schedule persisted & merged with SongsView setlist updates
  useEffect(() => {
    setSchedule((prev) => mergeSetlistIntoSchedule(prev, setlist));
  }, [setlist]);

  useEffect(() => {
    saveWorshipSchedule(schedule);
  }, [schedule]);

  useEffect(() => {
    saveCustomWorshipSongs(customSongs);
  }, [customSongs]);

  const syncedServiceQueue = useMemo(
    () => buildSyncedServiceQueue(schedule, customSongs),
    [schedule, customSongs]
  );

  useEffect(() => {
    setProjectorState((prev) => {
      if (
        areServiceQueuesEqual(prev.serviceQueue, syncedServiceQueue) &&
        prev.activeScheduleId === activeScheduleId
      ) {
        return prev;
      }
      return {
        ...prev,
        serviceQueue: syncedServiceQueue,
        activeScheduleId,
        updatedAt: nextMonotonicTimestamp(prev.updatedAt),
      };
    });
  }, [syncedServiceQueue, activeScheduleId]);

  // Auto-advance loop timer for announcements / pre-service slides
  useEffect(() => {
    if (autoLoopSeconds <= 0) return;
    const id = window.setInterval(() => {
      setProjectorState((prev) => {
        const count = getSlideCountFromState(prev);
        if (count <= 1 || prev.mode !== "live") return prev;
        return {
          ...prev,
          slideIndex: (prev.slideIndex + 1) % count,
          updatedAt: nextMonotonicTimestamp(prev.updatedAt),
        };
      });
    }, autoLoopSeconds * 1000);
    return () => window.clearInterval(id);
  }, [autoLoopSeconds]);

  // Broadcast live projector state to room SSE relay, /?projector=1 window & localStorage
  useEffect(() => {
    if (projectorState.updatedAt > 0 && projectorState.updatedAt === lastRemoteAppliedAtRef.current) {
      return;
    }
    publishProjectorState(projectorState, roomId);
  }, [projectorState, roomId]);

  // Listen for live commands coming from Phone Remote (?remote=1) via SSE/BroadcastChannel
  useEffect(() => {
    return subscribeProjectorState(
      (incoming) => {
        if (incoming.updatedAt <= projectorStateRef.current.updatedAt) return;
        lastRemoteAppliedAtRef.current = incoming.updatedAt;
        setProjectorState(incoming);
        setActiveScheduleId(incoming.activeScheduleId ?? null);
      },
      roomId,
      undefined,
      "console"
    );
  }, [roomId]);

  // Real room-scoped BroadcastChannel presence ping-pong with open /?projector=1 tabs
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    let bc: BroadcastChannel | null = null;
    try {
      const normalizedRoom = roomId.toLowerCase();
      bc = new BroadcastChannel(PROJECTOR_PRESENCE_CHANNEL);
      bc.onmessage = (event) => {
        if (event.data?.type !== "pong") return;
        const pongRoom =
          typeof event.data?.room === "string" ? event.data.room.trim().toLowerCase() : "";
        if (pongRoom && pongRoom !== normalizedRoom) return;
        const now = Date.now();
        const isFreshJoin = now - lastOutputPongAtRef.current > 8000;
        lastOutputPongAtRef.current = now;
        setLastOutputPongAt(now);
        if (isFreshJoin) {
          const current = projectorStateRef.current;
          if (current.slides.length > 0 || current.slidesSecondary.length > 0 || current.updatedAt > 0) {
            publishProjectorState(current, roomId);
          }
        }
      };
      bc.postMessage({ type: "ping", room: roomId, timestamp: Date.now() });
      const interval = window.setInterval(() => {
        bc?.postMessage({ type: "ping", room: roomId, timestamp: Date.now() });
      }, 4000);
      return () => {
        window.clearInterval(interval);
        bc?.close();
      };
    } catch {
      return;
    }
  }, [roomId]);

  // Poll server room SSE client count so cross-partition / separate browser output windows show Connected
  useEffect(() => {
    let cancelled = false;
    const pollStatus = () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      fetch(`/api/projector/status?room=${encodeURIComponent(roomId)}`, {
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { connectedOutputs?: number; connectedRemotes?: number } | null) => {
          if (!cancelled && data) {
            if (typeof data.connectedOutputs === "number") {
              setServerConnectedOutputs(data.connectedOutputs);
            }
            if (typeof data.connectedRemotes === "number") {
              setServerConnectedRemotes(data.connectedRemotes);
            }
          }
        })
        .catch(() => {});
    };
    pollStatus();
    const interval = window.setInterval(pollStatus, 4500);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [roomId]);

  // Live ticker for countdown badge + output connection staleness check
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Detect live OS Display Mode (Duplicate/Single vs Extended 2nd Display)
  useEffect(() => {
    if (typeof window === "undefined" || !window.screen) return;
    const scr = window.screen as Screen & {
      isExtended?: boolean;
      addEventListener?: (type: string, cb: () => void) => void;
      removeEventListener?: (type: string, cb: () => void) => void;
    };
    const updateStatus = () => setDisplayStatus(getDisplayExtensionStatus(scr));
    updateStatus();
    scr.addEventListener?.("change", updateStatus);
    window.addEventListener("resize", updateStatus);
    return () => {
      scr.removeEventListener?.("change", updateStatus);
      window.removeEventListener("resize", updateStatus);
    };
  }, []);

  // Generate real QR Code when Settings -> Screens tab opens
  useEffect(() => {
    if (!displayMenuOpen || settingsTab !== "screens" || typeof window === "undefined") return;
    let cancelled = false;
    const targetPath =
      setupQrTarget === "remote"
        ? remoteControlPath
        : setupQrTarget === "stage"
          ? stageOutputPath
          : setupQrTarget === "md"
            ? mdOutputPath
            : outputPath;
    const fullUrl = `${window.location.origin}${targetPath}`;
    QRCode.toDataURL(fullUrl, {
      width: 148,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrCodeDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrCodeDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [
    displayMenuOpen,
    settingsTab,
    setupQrTarget,
    remoteControlPath,
    outputPath,
    stageOutputPath,
    mdOutputPath,
  ]);

  const outputConnected =
    serverConnectedOutputs > 0 ||
    (lastOutputPongAt > 0 && nowMs - lastOutputPongAt < 9000);
  const countdownText = formatCountdownRemaining(projectorState.countdownEndsAt, nowMs);
  const speakerTimer = formatSpeakerTimer(projectorState.speakerTimerEndsAt, nowMs);
  const activeAlertText = getActiveAlertBannerText(projectorState, nowMs);

  const totalSlides = getSlideCountFromState(projectorState);
  const safeSlideIndex = clampSlideIndex(projectorState.slideIndex, totalSlides);
  const hasDualScript = useMemo(
    () => projectorState.slidesSecondary.some((line) => line.trim().length > 0),
    [projectorState.slidesSecondary]
  );

  const slideSections = useMemo(
    () => parseSlideSections(projectorState.slides),
    [projectorState.slides]
  );

  const sectionShortcuts = useMemo(() => {
    const seen = new Set<string>();
    const list: typeof slideSections = [];
    for (const tag of slideSections) {
      if (tag.kind === "slide") continue;
      if (!seen.has(tag.shortLabel)) {
        seen.add(tag.shortLabel);
        list.push(tag);
      }
    }
    return list;
  }, [slideSections]);

  const activeLiveScripture = useMemo(() => {
    if (projectorState.contentKind !== "scripture") return null;

    const currentSlidePrimary = projectorState.slides[safeSlideIndex] || "";
    const currentSlideSecondary = projectorState.slidesSecondary[safeSlideIndex] || "";
    const extractedFromSlide = extractLiveVerseRangeFromSlideText(currentSlidePrimary);

    let bookSlug = activeScriptureMeta?.bookSlug;
    let chapter = activeScriptureMeta?.chapter;
    let verse = extractedFromSlide?.verse;
    let endVerse = extractedFromSlide?.endVerse;

    if (!bookSlug || !chapter) {
      const parsedTitle = parsePassageRefOrRange(projectorState.songTitle, CANON_66);
      if (parsedTitle) {
        bookSlug = parsedTitle.book.slug;
        chapter = parsedTitle.chapter;
        if (!verse) {
          if (parsedTitle.selection.mode === "single") {
            verse = parsedTitle.selection.verse;
          } else if (parsedTitle.selection.mode === "range") {
            verse = parsedTitle.selection.start;
            endVerse = parsedTitle.selection.end;
          }
        }
      }
    }

    if (!verse && activeScriptureMeta?.verseSelection) {
      const parsedSel = parseVerseRangeFromSelection(activeScriptureMeta.verseSelection);
      if (parsedSel) {
        verse = parsedSel.verse;
        endVerse = parsedSel.endVerse;
      }
    }

    if (!bookSlug || !chapter || !verse) return null;

    const id = buildRecentVerseId(bookSlug, chapter, verse, endVerse);
    const primaryIsMl = isMalayalamPrimary(primaryBibleVersionId);
    const secondaryIsMl = secondaryBibleVersionId
      ? isMalayalamPrimary(secondaryBibleVersionId)
      : false;

    return {
      id,
      bookSlug,
      chapter,
      verse,
      endVerse,
      referenceEn: formatRecentVerseReference(bookSlug, chapter, verse, endVerse, "en"),
      referenceMl: formatRecentVerseReference(bookSlug, chapter, verse, endVerse, "ml"),
      snippetEn: !primaryIsMl
        ? currentSlidePrimary
        : secondaryIsMl === false && currentSlideSecondary
          ? currentSlideSecondary
          : undefined,
      snippetMl: primaryIsMl
        ? currentSlidePrimary
        : secondaryIsMl && currentSlideSecondary
          ? currentSlideSecondary
          : undefined,
    };
  }, [
    projectorState.contentKind,
    projectorState.songTitle,
    projectorState.slides,
    projectorState.slidesSecondary,
    safeSlideIndex,
    activeScriptureMeta,
    primaryBibleVersionId,
    secondaryBibleVersionId,
  ]);

  const activeRecentVerseId = activeLiveScripture?.id ?? null;

  const livePinCandidate = useMemo<LiveScripturePinCandidate | null>(() => {
    if (!activeLiveScripture) return null;
    const existing = recentVerses.find((v) => v.id === activeLiveScripture.id);
    return {
      id: activeLiveScripture.id,
      referenceEn: activeLiveScripture.referenceEn,
      referenceMl: activeLiveScripture.referenceMl,
      isPinned: Boolean(existing?.pinned),
    };
  }, [activeLiveScripture, recentVerses]);

  const recordRecentVerse = useCallback((input: UpsertRecentVerseInput) => {
    setRecentVerses((prev) => upsertRecentProjectorVerse(prev, input));
  }, []);

  const handleTogglePinRecentVerse = useCallback((id: string) => {
    setRecentVerses((prev) => togglePinRecentProjectorVerse(prev, id));
  }, []);

  const handleRemoveRecentVerse = useCallback((id: string) => {
    setRecentVerses((prev) => removeRecentProjectorVerse(prev, id));
  }, []);

  const handleClearUnpinnedRecentVerses = useCallback(() => {
    setRecentVerses((prev) => clearUnpinnedRecentProjectorVerses(prev));
  }, []);

  const handlePinLiveVerse = useCallback(() => {
    if (!activeLiveScripture) return;
    setRecentVerses((prev) => {
      const existing = prev.find((v) => v.id === activeLiveScripture.id);
      if (existing) {
        return togglePinRecentProjectorVerse(prev, existing.id);
      }
      return upsertRecentProjectorVerse(prev, {
        bookSlug: activeLiveScripture.bookSlug,
        chapter: activeLiveScripture.chapter,
        verse: activeLiveScripture.verse,
        endVerse: activeLiveScripture.endVerse,
        referenceEn: activeLiveScripture.referenceEn,
        referenceMl: activeLiveScripture.referenceMl,
        snippetEn: activeLiveScripture.snippetEn,
        snippetMl: activeLiveScripture.snippetMl,
        pinned: true,
      });
    });
  }, [activeLiveScripture]);

  const readinessReport = useMemo(
    () =>
      analyzeScheduleReadiness({
        state: projectorState,
        schedule,
        outputConnected,
      }),
    [projectorState, schedule, outputConnected]
  );

  const activeSongId =
    projectorState.contentKind === "song" ? (projectorState.songId ?? song?.id ?? null) : song?.id ?? null;

  const isInSetlist = useMemo(
    () => (activeSongId !== null ? setlist.some((item) => item.id === activeSongId) : true),
    [setlist, activeSongId]
  );

  const nextSetlistSong = useMemo(
    () => (activeSongId !== null ? getNextSetlistSong(setlist, activeSongId) : null),
    [setlist, activeSongId]
  );

  const nextScheduleItem = useMemo(
    () => getNextScheduleItem(schedule, activeScheduleId),
    [schedule, activeScheduleId]
  );

  const queuedSongIds = useMemo(() => {
    const ids = new Set<number>();
    for (const item of schedule) {
      if (item.kind === "song") ids.add(item.song.id);
    }
    return ids;
  }, [schedule]);

  const handleAddScheduleItem = useCallback(
    (item: WorshipScheduleItem) => {
      setSchedule((prev) => addScheduleItem(prev, item));
      if (item.kind === "song" && item.song.id > 0) {
        onAddSongToSetlist?.(item.song);
      }
    },
    [onAddSongToSetlist]
  );

  const handleRemoveScheduleItem = useCallback(
    (item: WorshipScheduleItem) => {
      setSchedule((prev) => removeScheduleItem(prev, item.id));
      if (item.kind === "song" && item.song.id > 0) {
        onRemoveFromSetlist(item.song.id);
      }
    },
    [onRemoveFromSetlist]
  );

  const handleMoveScheduleItem = useCallback(
    (itemId: string, dir: "up" | "down") => {
      setSchedule((prev) => moveScheduleItem(prev, itemId, dir));
    },
    []
  );

  const handleSelectAnySong = useCallback(
    async (summary: SongSummary) => {
      const customMatch = customSongs.find((c) => c.id === summary.id);
      if (customMatch) {
        setProjectorState((prev) => ({
          ...prev,
          ...buildProjectorSongPatch(customSongToDetail(customMatch)),
          updatedAt: nextMonotonicTimestamp(prev.updatedAt),
        }));
        return;
      }
      if (song && song.id === summary.id) {
        setProjectorState((prev) => ({
          ...prev,
          ...buildProjectorSongPatch(song),
          mode: "live",
          updatedAt: nextMonotonicTimestamp(prev.updatedAt),
        }));
        return;
      }
      setLoadingSongId(summary.id);
      try {
        if (onSelectSetlistSong) {
          await onSelectSetlistSong(summary);
          return;
        }
        const detail = await fetchSongDetailOfflineAware(summary.id);
        const normalizedDetail: SongDetail =
          detail.slides.length > 0 || detail.slidesSecondary.length > 0
            ? detail
            : {
                ...detail,
                slides: [summary.previewLine || summary.nativeTitle || summary.title],
              };
        setProjectorState((prev) => ({
          ...prev,
          ...buildProjectorSongPatch(normalizedDetail),
          mode: "live",
          updatedAt: nextMonotonicTimestamp(prev.updatedAt),
        }));
      } catch {
        // Keep current projector state if song fetch fails offline
      } finally {
        setLoadingSongId(null);
      }
    },
    [customSongs, song, onSelectSetlistSong]
  );

  const handleGoLiveSong = useCallback(
    (summary: SongSummary, customDetail?: SongDetail) => {
      setActiveScheduleId(`song-${summary.id}`);
      setEditingSlides(false);
      saveSongUsageLog(
        appendSongUsageLog(loadSongUsageLog(), {
          songId: summary.id,
          title: summary.title,
          nativeTitle: summary.nativeTitle || "",
          key: summary.key || "",
        })
      );
      if (customDetail) {
        setProjectorState((prev) => ({
          ...prev,
          ...buildProjectorSongPatch(customDetail),
          mode: "live",
          updatedAt: nextMonotonicTimestamp(prev.updatedAt),
        }));
      } else {
        void handleSelectAnySong(summary);
      }
      setLeftTab("cues");
    },
    [handleSelectAnySong]
  );

  const handleProjectScheduleItem = useCallback(
    (item: WorshipScheduleItem) => {
      setActiveScheduleId(item.id);
      setEditingSlides(false);
      if (item.kind === "song") {
        handleGoLiveSong(item.song);
        return;
      }
      if (item.kind === "scripture") {
        const parsedRef = parsePassageRefOrRange(item.reference, CANON_66);
        setActiveScriptureMeta(
          parsedRef
            ? {
                bookSlug: parsedRef.book.slug,
                chapter: parsedRef.chapter,
                verseSelection: item.reference.includes(":")
                  ? item.reference.split(":").slice(1).join(":").trim()
                  : undefined,
              }
            : null
        );
        setProjectorState((prev) => ({
          ...prev,
          ...buildProjectorScripturePatch({
            reference: item.reference,
            versionLabel: item.versionLabel,
            slides: item.slides,
            slidesSecondary: item.slidesSecondary,
          }),
          updatedAt: nextMonotonicTimestamp(prev.updatedAt),
        }));
      } else {
        const hasSec = Boolean(
          item.slidesSecondary && item.slidesSecondary.some((s) => s.trim().length > 0)
        );
        setProjectorState((prev) => ({
          ...prev,
          songId: null,
          contentKind: "custom",
          songTitle: item.title,
          songNativeTitle: item.title,
          songAuthor: "",
          songKey: "",
          slides: item.slides,
          slidesSecondary: item.slidesSecondary || [],
          slideIndex: 0,
          mode: "live",
          scriptMode: hasSec ? "both" : "primary",
          qrImageDataUrl: "",
          qrLabel: "",
          updatedAt: nextMonotonicTimestamp(prev.updatedAt),
        }));
      }
      setLeftTab("cues");
    },
    [handleGoLiveSong]
  );

  const handleOpenSlideEditor = useCallback(() => {
    setEditPrimaryDraft(projectorState.slides.join("\n\n"));
    setEditSecondaryDraft(projectorState.slidesSecondary.join("\n\n"));
    setEditingSlides(true);
  }, [projectorState.slides, projectorState.slidesSecondary]);

  const handleSaveSlideEdits = useCallback(() => {
    const nextSlides = splitLyricsToSlides(editPrimaryDraft);
    if (nextSlides.length === 0) return;
    const nextSecondary = editSecondaryDraft.trim()
      ? splitLyricsToSlides(editSecondaryDraft)
      : [];
    const totalSlidesCount = Math.max(nextSlides.length, nextSecondary.length);
    setProjectorState((prev) => ({
      ...prev,
      slides: nextSlides,
      slidesSecondary: nextSecondary,
      slideIndex: clampSlideIndex(prev.slideIndex, totalSlidesCount),
      scriptMode: nextSecondary.length === 0 ? "primary" : prev.scriptMode,
      updatedAt: nextMonotonicTimestamp(prev.updatedAt),
    }));
    if (projectorState.songId && projectorState.songId < 0) {
      setCustomSongs((prev) =>
        prev.map((c) =>
          c.id === projectorState.songId
            ? {
                ...c,
                slides: nextSlides,
                slidesSecondary: nextSecondary,
                updatedAt: Date.now(),
              }
            : c
        )
      );
    }
    setEditingSlides(false);
  }, [editPrimaryDraft, editSecondaryDraft, projectorState.songId]);

  const handleExportSchedule = useCallback(() => {
    const payload = JSON.stringify({ version: 1, items: schedule }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `worship-schedule-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [schedule]);

  const handleImportScheduleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      file
        .text()
        .then((text) => {
          const parsed = parseWorshipScheduleImport(text);
          if (!parsed || parsed.length === 0) {
            setScheduleImportStatus(
              isMl ? "സാധുവായ ഷെഡ്യൂൾ ഫയൽ അല്ല." : "Invalid schedule JSON file."
            );
            return;
          }
          setSchedule(parsed);
          setScheduleImportStatus(
            isMl ? `${parsed.length} ഇനങ്ങൾ ലോഡ് ചെയ്തു.` : `Loaded ${parsed.length} items.`
          );
          window.setTimeout(() => setScheduleImportStatus(null), 2500);
        })
        .catch(() => {
          setScheduleImportStatus(
            isMl ? "ഫയൽ വായിക്കാൻ കഴിഞ്ഞില്ല." : "Could not read file."
          );
        });
    },
    [isMl]
  );

  const activeBackdropInfo = useMemo(
    () => PROJECTOR_BACKDROPS.find((b) => b.id === projectorState.backdrop),
    [projectorState.backdrop]
  );

  const updateState = useCallback(
    (updater: (prev: ProjectorState) => ProjectorState, recordUndo = true) => {
      const snapshot = projectorStateRef.current;
      if (recordUndo) {
        setUndoStack((stack) => [...stack.slice(-19), snapshot]);
      }
      setProjectorState((prev) => ({
        ...updater(prev),
        updatedAt: nextMonotonicTimestamp(prev.updatedAt),
      }));
    },
    []
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    setProjectorState((prev) => ({
      ...previous,
      updatedAt: nextMonotonicTimestamp(prev.updatedAt),
    }));
  }, [undoStack]);

  const handleGoToSlide = useCallback(
    (index: number) => {
      updateState(
        (prev) => ({
          ...prev,
          slideIndex: clampSlideIndex(index, getSlideCountFromState(prev)),
          mode: "live",
        }),
        false
      );
    },
    [updateState]
  );

  const handleStepSlide = useCallback((delta: number) => {
    setProjectorState((prev) => stepProjectorSlide(prev, delta));
  }, []);

  const handleJumpToSectionKind = useCallback(
    (targetKind: "chorus" | "verse" | "bridge") => {
      const matching = slideSections.filter((s) => s.kind === targetKind);
      if (matching.length === 0) return;
      const nextAfter = matching.find((s) => s.slideIndex > safeSlideIndex);
      const target = nextAfter || matching[0];
      handleGoToSlide(target.slideIndex);
    },
    [slideSections, safeSlideIndex, handleGoToSlide]
  );

  const handleAutoSplitActiveSlides = useCallback(() => {
    updateState((prev) => {
      const nextPrimary = smartSplitLyricsToSlides(prev.slides.join("\n\n"), 4);
      const nextSec = prev.slidesSecondary.some((s) => s.trim().length > 0)
        ? smartSplitLyricsToSlides(prev.slidesSecondary.join("\n\n"), 4)
        : [];
      return {
        ...prev,
        slides: nextPrimary,
        slidesSecondary: nextSec,
        slideIndex: clampSlideIndex(prev.slideIndex, nextPrimary.length),
        mode: "live",
      };
    });
  }, [updateState]);

  const handleApplyReadinessFix = useCallback(
    (issue: ReadinessIssue) => {
      if (issue.fixType === "auto-split-slides") {
        handleAutoSplitActiveSlides();
      } else if (issue.fixType === "boost-readability") {
        updateState((p) => ({ ...p, textReadabilityBoost: true }));
      } else if (issue.fixType === "return-to-live") {
        updateState((p) => ({ ...p, mode: "live" }));
      } else if (issue.fixType === "add-schedule") {
        if (onAddCurrentToSetlist) {
          onAddCurrentToSetlist();
        } else if (projectorState.contentKind === "scripture" && projectorState.songTitle) {
          handleAddScheduleItem({
            id: `scripture-${Date.now()}`,
            kind: "scripture",
            reference: projectorState.songTitle,
            versionLabel: projectorState.songAuthor || "",
            slides: projectorState.slides,
            slidesSecondary: projectorState.slidesSecondary,
          });
        }
      } else if (issue.fixType === "jump-slide" && typeof issue.slideIndex === "number") {
        handleGoToSlide(issue.slideIndex);
      }
    },
    [
      handleAutoSplitActiveSlides,
      updateState,
      onAddCurrentToSetlist,
      handleAddScheduleItem,
      projectorState.contentKind,
      projectorState.songTitle,
      projectorState.songAuthor,
      projectorState.slides,
      projectorState.slidesSecondary,
      handleGoToSlide,
    ]
  );

  const handleApplyEmergencyDiagnosis = useCallback(
    (diag: EmergencyDiagnosis) => {
      if (diag.needsAutoSplit) {
        updateState((prev) => {
          const nextPrimary = smartSplitLyricsToSlides(prev.slides.join("\n\n"), 4);
          const nextSec = prev.slidesSecondary.some((s) => s.trim().length > 0)
            ? smartSplitLyricsToSlides(prev.slidesSecondary.join("\n\n"), 4)
            : [];
          return {
            ...prev,
            ...(diag.patch || {}),
            slides: nextPrimary,
            slidesSecondary: nextSec,
            slideIndex: clampSlideIndex(prev.slideIndex, nextPrimary.length),
            mode: "live",
          };
        });
        return;
      }
      if (diag.patch) {
        updateState((prev) => ({
          ...prev,
          ...diag.patch,
        }));
      }
    },
    [updateState]
  );

  const handleReturnToActiveSong = useCallback(() => {
    if (!song) return;
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorSongPatch(song),
      slideIndex: 0,
      updatedAt: nextMonotonicTimestamp(prev.updatedAt),
    }));
  }, [song]);

  const handleStartCountdown = useCallback(
    (minutes: number, switchToLogo = true) => {
      const safeMins = Math.max(0.5, Math.min(120, minutes));
      const endsAt = Date.now() + Math.round(safeMins * 60 * 1000);
      updateState((prev) => ({
        ...prev,
        countdownEndsAt: endsAt,
        countdownLabel: timerLabelDraft.trim() || "Worship Service Begins In",
        mode: switchToLogo ? "logo" : prev.mode,
      }));
      setDisplayMenuOpen(false);
    },
    [timerLabelDraft, updateState]
  );

  const handleStopCountdown = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      countdownEndsAt: null,
    }));
    setDisplayMenuOpen(false);
  }, [updateState]);

  const handleStartSpeakerTimer = useCallback(
    (minutes: number) => {
      const safeMins = Math.max(1, Math.min(120, minutes));
      const endsAt = Date.now() + Math.round(safeMins * 60 * 1000);
      updateState((prev) => ({
        ...prev,
        speakerTimerEndsAt: endsAt,
        speakerTimerLabel: speakerLabelDraft.trim() || "Sermon",
      }));
      setDisplayMenuOpen(false);
    },
    [speakerLabelDraft, updateState]
  );

  const handleStopSpeakerTimer = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      speakerTimerEndsAt: null,
    }));
    setDisplayMenuOpen(false);
  }, [updateState]);

  const handleApplyAlert = useCallback(
    (message: string) => {
      const cleaned = message.trim();
      setAlertDraft(cleaned);
      updateState((prev) => ({
        ...prev,
        alertBanner: cleaned,
        alertExpiresAt: null,
      }));
      setDisplayMenuOpen(false);
    },
    [updateState]
  );

  const handleSendTimedAlert = useCallback(
    (message: string, durationSeconds: number | null) => {
      const cleaned = message.trim();
      setAlertDraft(cleaned);
      updateState((prev) => ({
        ...prev,
        alertBanner: cleaned,
        alertExpiresAt:
          cleaned && typeof durationSeconds === "number" && durationSeconds > 0
            ? Date.now() + durationSeconds * 1000
            : null,
      }));
    },
    [updateState]
  );

  useEffect(() => {
    return () => {
      padEngineRef.current?.dispose();
      padEngineRef.current = null;
    };
  }, []);

  const padSyncedKey = useMemo(() => {
    if (!padFollowSongKey) return padKey;
    const transposed = projectorState.songKey?.trim()
      ? transposeMusicalKey(projectorState.songKey.trim(), projectorState.transposeSteps || 0)
      : "";
    return transposed ? normalizePadKey(transposed) : padKey;
  }, [padFollowSongKey, padKey, projectorState.songKey, projectorState.transposeSteps]);

  useEffect(() => {
    if (!padPlaying || !padEngineRef.current) return;
    padEngineRef.current.setKey(padSyncedKey);
  }, [padPlaying, padSyncedKey]);

  const handleTogglePadPlay = useCallback(() => {
    if (!padEngineRef.current) {
      padEngineRef.current = new AmbientWorshipPadEngine();
    }
    if (padPlaying) {
      padEngineRef.current.stop();
      setPadPlaying(false);
    } else {
      padEngineRef.current.start(padSyncedKey, padVolume);
      setPadPlaying(true);
    }
  }, [padPlaying, padSyncedKey, padVolume]);

  const handleSelectPadKey = useCallback((nextKey: PadKeyNote) => {
    setPadFollowSongKey(false);
    setPadKey(nextKey);
    if (padEngineRef.current && padPlaying) {
      padEngineRef.current.setKey(nextKey);
    }
  }, [padPlaying]);

  const handleChangePadVolume = useCallback((nextVol: number) => {
    setPadVolume(nextVol);
    padEngineRef.current?.setVolume(nextVol);
  }, []);

  const handleCopyOutputUrl = useCallback(
    (pathToCopy: string = outputPath) => {
      const url = `${window.location.origin}${pathToCopy}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    },
    [outputPath]
  );

  // Debounced Quick Find search for Songs tab
  useEffect(() => {
    if (!quickFindOpen || quickTab !== "songs") return;
    let cancelled = false;
    setQuickSongLoading(true);
    const timer = window.setTimeout(() => {
      searchSongsOfflineAware({
        category: "all",
        page: 1,
        limit: 18,
        query: quickSongQuery.trim() || undefined,
      })
        .then((data: { items?: SongSummary[] }) => {
          if (cancelled) return;
          setQuickSongResults(data.items || []);
          setQuickSongLoading(false);
        })
        .catch(() => {
          if (!cancelled) setQuickSongLoading(false);
        });
    }, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [quickFindOpen, quickTab, quickSongQuery]);

  // Debounced Quick Find search for Bible keywords / Manglish
  useEffect(() => {
    if (!quickFindOpen || quickTab !== "bible") return;
    const trimmed = bibleQuery.trim();
    if (trimmed.length < 2 || parsePassageRefOrRange(trimmed, CANON_66)) {
      setQuickBibleSearchResults([]);
      setQuickBibleSearchTotal(0);
      setQuickBibleSearching(false);
      return;
    }

    let cancelled = false;
    setQuickBibleSearching(true);
    const timer = window.setTimeout(() => {
      searchBibleOfflineAware({
        query: trimmed,
        scope: "all",
        limit: 25,
      })
        .then((data: BibleVerseSearchResult) => {
          if (cancelled) return;
          setQuickBibleSearchResults(data.items || []);
          setQuickBibleSearchTotal(data.total || 0);
          setQuickBibleSearching(false);
        })
        .catch(() => {
          if (!cancelled) {
            setQuickBibleSearchResults([]);
            setQuickBibleSearchTotal(0);
            setQuickBibleSearching(false);
          }
        });
    }, 160);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [quickFindOpen, quickTab, bibleQuery]);

  // Autofocus Quick Find search input when opened
  useEffect(() => {
    if (quickFindOpen && quickTab === "songs") {
      window.setTimeout(() => quickSearchInputRef.current?.focus(), 40);
    }
  }, [quickFindOpen, quickTab]);

  const applyBibleVersionPair = useCallback(
    async (nextPrimary: string, nextSecondary: string | null) => {
      const normalized = normalizeProjectorVersionPair(nextPrimary, nextSecondary);
      setPrimaryBibleVersionId(normalized.primaryVersionId);
      setSecondaryBibleVersionId(normalized.secondaryVersionId);

      // If Scripture is currently live and auto-sync is ON, re-project it seamlessly!
      // (When leftTab === "bible", ProjectorBibleNavigator handles full-chapter sync,
      // but single-verse / range selections still need syncing here.)
      if (
        autoSyncBibleLive &&
        (leftTab === "cues" || Boolean(activeScriptureMeta?.verseSelection)) &&
        projectorState.contentKind === "scripture" &&
        activeScriptureMeta
      ) {
        const book = CANON_66.find((b) => b.slug === activeScriptureMeta.bookSlug);
        if (!book) return;
        setLiveVersionSwitching(true);
        try {
          const versions = getVersionRequestList(
            normalized.primaryVersionId,
            normalized.secondaryVersionId
          );
          const data = await fetchBibleChapterOfflineAware(
            book.slug,
            activeScriptureMeta.chapter,
            versions
          );
          const tr = data.translations || {};
          let pVerses = tr[versions[0]]?.verses || [];
          let sVerses = versions[1] ? tr[versions[1]]?.verses || [] : [];

          const parsedSel = activeScriptureMeta.verseSelection
            ? parsePassageRefOrRange(
                `${book.nameEn} ${activeScriptureMeta.chapter}:${activeScriptureMeta.verseSelection}`,
                CANON_66
              )
            : null;
          if (parsedSel) {
            pVerses = pVerses.filter((v) => isVerseInSelection(v.verse, parsedSel.selection));
            sVerses = sVerses.filter((v) => isVerseInSelection(v.verse, parsedSel.selection));
          }

          if (pVerses.length === 0) return;
          const { slides, slidesSecondary } = buildBibleVerseSlides({
            primaryVerses: pVerses,
            secondaryVerses: sVerses,
            versesPerSlide,
          });
          const langMode = isMalayalamPrimary(normalized.primaryVersionId) ? "ml" : "en";
          const refDisplay = parsedSel
            ? formatPassageDisplay(
                book,
                activeScriptureMeta.chapter,
                parsedSel.selection,
                langMode
              )
            : `${langMode === "ml" ? book.nameMl : book.nameEn} ${activeScriptureMeta.chapter}`;
          const verLabel = formatProjectionVersionLabel(
            normalized.primaryVersionId,
            normalized.secondaryVersionId
          );
          setProjectorState((prev) => ({
            ...prev,
            ...buildProjectorScripturePatch({
              reference: refDisplay,
              versionLabel: verLabel,
              slides,
              slidesSecondary,
            }),
            slideIndex: clampSlideIndex(prev.slideIndex, slides.length),
            updatedAt: nextMonotonicTimestamp(prev.updatedAt),
          }));
        } finally {
          setLiveVersionSwitching(false);
        }
      }
    },
    [
      autoSyncBibleLive,
      leftTab,
      projectorState.contentKind,
      activeScriptureMeta,
      versesPerSlide,
    ]
  );

  async function projectSingleBibleHit(hit: BibleVerseSearchHit) {
    const pair = normalizeProjectorVersionPair(primaryBibleVersionId, secondaryBibleVersionId);
    const primaryIsMl = isMalayalamPrimary(pair.primaryVersionId);
    const refDisplay = primaryIsMl ? hit.referenceMl : hit.referenceEn;
    const versionLabel = formatProjectionVersionLabel(
      pair.primaryVersionId,
      pair.secondaryVersionId
    );
    const versions = getVersionRequestList(pair.primaryVersionId, pair.secondaryVersionId);
    const needsFetch = versions.some((v) => v !== "ml-irvmal" && v !== "en-web");

    let primaryText = primaryIsMl ? hit.textMl || hit.textEn : hit.textEn || hit.textMl;
    let secondaryText = pair.secondaryVersionId
      ? isMalayalamPrimary(pair.secondaryVersionId)
        ? hit.textMl
        : hit.textEn
      : "";

    if (needsFetch) {
      setBibleLoading(true);
      try {
        const data = await fetchBibleChapterOfflineAware(hit.bookSlug, hit.chapter, versions);
        const tr = data.translations || {};
        const pHit = tr[versions[0]]?.verses?.find((v) => v.verse === hit.verse);
        if (pHit?.text) primaryText = pHit.text;
        if (versions[1]) {
          const sHit = tr[versions[1]]?.verses?.find((v) => v.verse === hit.verse);
          if (sHit?.text) secondaryText = sHit.text;
        }
      } finally {
        setBibleLoading(false);
      }
    }

    setBibleNavSlug(hit.bookSlug);
    setBibleNavChapter(hit.chapter);
    setActiveScriptureMeta({
      bookSlug: hit.bookSlug,
      chapter: hit.chapter,
      verseSelection: String(hit.verse),
    });
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorScripturePatch({
        reference: refDisplay,
        versionLabel,
        slides: [`${hit.verse} ${primaryText}`],
        slidesSecondary: secondaryText ? [`${hit.verse} ${secondaryText}`] : [],
      }),
      updatedAt: nextMonotonicTimestamp(prev.updatedAt),
    }));
    recordRecentVerse({
      bookSlug: hit.bookSlug,
      chapter: hit.chapter,
      verse: hit.verse,
      referenceEn: hit.referenceEn,
      referenceMl: hit.referenceMl,
      snippetEn: hit.textEn,
      snippetMl: hit.textMl,
    });
    setBibleError(null);
    setQuickFindOpen(false);
  }

  async function handleProjectBiblePassage(refInput?: string) {
    const query = (refInput ?? bibleQuery).trim();
    const parsed = parsePassageRefOrRange(query, CANON_66);
    if (!parsed) {
      if (quickBibleSearchResults.length > 0 && !refInput) {
        await projectSingleBibleHit(quickBibleSearchResults[0]);
        return;
      }
      setBibleError(
        isMl
          ? "ദയവായി വാക്യ സൂചന (John 3:16) അല്ലെങ്കിൽ വാക്ക്/മംഗ്ലീഷ് (sneham, love) നൽകുക."
          : "Enter a reference (John 3:16) or search any word / Manglish (love, sneham)."
      );
      return;
    }

    setBibleLoading(true);
    setBibleError(null);

    const pair = normalizeProjectorVersionPair(primaryBibleVersionId, secondaryBibleVersionId);
    const versions = getVersionRequestList(pair.primaryVersionId, pair.secondaryVersionId);

    try {
      const data = await fetchBibleChapterOfflineAware(
        parsed.book.slug,
        parsed.chapter,
        versions
      );

      const translations = data.translations || {};
      const primaryKey = versions[0];
      const secondaryKey = versions[1];
      const allPrimary = translations[primaryKey]?.verses || [];
      const allSecondary = secondaryKey ? translations[secondaryKey]?.verses || [] : [];

      const matchedPrimary = allPrimary.filter((v) =>
        isVerseInSelection(v.verse, parsed.selection)
      );
      const matchedSecondary = allSecondary.filter((v) =>
        isVerseInSelection(v.verse, parsed.selection)
      );

      if (matchedPrimary.length === 0) {
        setBibleError(
          isMl
            ? "ഈ അധ്യായത്തിൽ തിരഞ്ഞെടുത്ത വാക്യങ്ങൾ ലഭ്യമല്ല."
            : "Selected verse numbers were not found in this chapter."
        );
        setBibleLoading(false);
        return;
      }

      const { slides, slidesSecondary } = buildBibleVerseSlides({
        primaryVerses: matchedPrimary,
        secondaryVerses: matchedSecondary,
        versesPerSlide,
      });

      const refDisplay = formatPassageDisplay(
        parsed.book,
        parsed.chapter,
        parsed.selection,
        isMalayalamPrimary(pair.primaryVersionId) ? "ml" : "en"
      );

      const versionLabel = formatProjectionVersionLabel(
        pair.primaryVersionId,
        pair.secondaryVersionId
      );

      const verseSelPart = query.includes(":") ? query.split(":").slice(1).join(":").trim() : undefined;
      setBibleNavSlug(parsed.book.slug);
      setBibleNavChapter(parsed.chapter);
      setActiveScriptureMeta({
        bookSlug: parsed.book.slug,
        chapter: parsed.chapter,
        verseSelection: verseSelPart,
      });
      setProjectorState((prev) => ({
        ...prev,
        ...buildProjectorScripturePatch({
          reference: refDisplay,
          versionLabel,
          slides,
          slidesSecondary,
        }),
        updatedAt: nextMonotonicTimestamp(prev.updatedAt),
      }));

      const recordedVerse = matchedPrimary[0]?.verse ?? 1;
      const recordedEndVerse =
        parsed.selection.mode === "range" && matchedPrimary.length > 1
          ? matchedPrimary[matchedPrimary.length - 1].verse
          : undefined;
      const primaryIsMl = isMalayalamPrimary(pair.primaryVersionId);
      const secondaryIsMl = pair.secondaryVersionId
        ? isMalayalamPrimary(pair.secondaryVersionId)
        : false;
      const firstPrimaryText = matchedPrimary[0]?.text;
      const firstSecondaryText = matchedSecondary.find((v) => v.verse === recordedVerse)?.text;
      recordRecentVerse({
        bookSlug: parsed.book.slug,
        chapter: parsed.chapter,
        verse: recordedVerse,
        endVerse: recordedEndVerse,
        referenceEn: formatRecentVerseReference(
          parsed.book.slug,
          parsed.chapter,
          recordedVerse,
          recordedEndVerse,
          "en"
        ),
        referenceMl: formatRecentVerseReference(
          parsed.book.slug,
          parsed.chapter,
          recordedVerse,
          recordedEndVerse,
          "ml"
        ),
        snippetEn: !primaryIsMl
          ? firstPrimaryText
          : !secondaryIsMl
            ? firstSecondaryText
            : undefined,
        snippetMl: primaryIsMl
          ? firstPrimaryText
          : secondaryIsMl
            ? firstSecondaryText
            : undefined,
      });

      setBibleLoading(false);
      setQuickFindOpen(false);
    } catch {
      setBibleError(
        isMl
          ? "ബൈബിൾ വാക്യങ്ങൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല."
          : "Could not load Bible passage right now."
      );
      setBibleLoading(false);
    }
  }

  async function handleProjectRecentVerse(entry: RecentProjectorVerse) {
    const refStr = formatRecentVerseReference(
      entry.bookSlug,
      entry.chapter,
      entry.verse,
      entry.endVerse,
      "en"
    );
    setLoadingRecentVerseId(entry.id);
    setBibleQuery(refStr);
    try {
      await handleProjectBiblePassage(refStr);
    } finally {
      setLoadingRecentVerseId(null);
    }
  }

  async function handleQueueRecentVerse(entry: RecentProjectorVerse) {
    const pair = normalizeProjectorVersionPair(primaryBibleVersionId, secondaryBibleVersionId);
    const versions = getVersionRequestList(pair.primaryVersionId, pair.secondaryVersionId);
    const versionLabel = formatProjectionVersionLabel(pair.primaryVersionId, pair.secondaryVersionId);
    const primaryIsMl = isMalayalamPrimary(pair.primaryVersionId);
    const refDisplay = primaryIsMl ? entry.referenceMl : entry.referenceEn;

    try {
      const data = await fetchBibleChapterOfflineAware(entry.bookSlug, entry.chapter, versions);
      const tr = data.translations || {};
      const allPrimary = tr[versions[0]]?.verses || [];
      const allSecondary = versions[1] ? tr[versions[1]]?.verses || [] : [];
      const endV = entry.endVerse ?? entry.verse;
      const matchedPrimary = allPrimary.filter((v) => v.verse >= entry.verse && v.verse <= endV);
      const matchedSecondary = allSecondary.filter((v) => v.verse >= entry.verse && v.verse <= endV);

      const { slides, slidesSecondary } =
        matchedPrimary.length > 0
          ? buildBibleVerseSlides({
              primaryVerses: matchedPrimary,
              secondaryVerses: matchedSecondary,
              versesPerSlide,
            })
          : {
              slides: [
                `${entry.verse} ${
                  (primaryIsMl ? entry.snippetMl || entry.snippetEn : entry.snippetEn || entry.snippetMl) ||
                  refDisplay
                }`,
              ],
              slidesSecondary: [] as string[],
            };

      const verSlug = pair.secondaryVersionId
        ? `${pair.primaryVersionId}-${pair.secondaryVersionId}`
        : pair.primaryVersionId;
      handleAddScheduleItem({
        id: `recent-verse-${entry.id}-${verSlug}`,
        kind: "scripture",
        reference: refDisplay,
        versionLabel,
        slides,
        slidesSecondary,
      });
    } catch {
      const fallbackText =
        (primaryIsMl ? entry.snippetMl || entry.snippetEn : entry.snippetEn || entry.snippetMl) ||
        refDisplay;
      handleAddScheduleItem({
        id: `recent-verse-${entry.id}`,
        kind: "scripture",
        reference: refDisplay,
        versionLabel,
        slides: [`${entry.verse} ${fallbackText}`],
        slidesSecondary: [],
      });
    }
  }

  function handleOpenRecentVerseChapter(entry: RecentProjectorVerse) {
    setBibleNavSlug(entry.bookSlug);
    setBibleNavChapter(entry.chapter);
    setLeftTab("bible");
    void handleProjectRecentVerse(entry);
  }

  async function handleQuickProjectStarter(refStr: string) {
    setLaunchpadLoadingRef(refStr);
    try {
      await handleProjectBiblePassage(refStr);
      setLeftTab("cues");
    } finally {
      setLaunchpadLoadingRef(null);
    }
  }

  async function projectQuickBibleJumpTarget(target: QuickBibleJumpTarget) {
    const refStr = target.verse
      ? `${target.book.nameEn} ${target.chapter}:${target.verse}${
          target.endVerse ? `-${target.endVerse}` : ""
        }`
      : `${target.book.nameEn} ${target.chapter}`;
    await handleProjectBiblePassage(refStr);
    setLeftTab("cues");
  }

  function handleProjectCustomSlide() {
    if (!customBody.trim() && !customTitle.trim()) return;
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorCustomPatch({
        title: customTitle,
        bodyText: customBody,
      }),
      updatedAt: nextMonotonicTimestamp(prev.updatedAt),
    }));
    setQuickFindOpen(false);
  }

  const handleLoadSundayTemplate = useCallback(() => {
    const tpl = buildSundayServiceTemplate();
    setSchedule((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const toAdd = tpl.filter((item) => !existingIds.has(item.id));
      return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
    });
    setScheduleImportStatus(
      isMl ? "ഞായറാഴ്ച ആരാധന ക്രമം ചേർത്തു." : "Sunday service plan template loaded."
    );
    window.setTimeout(() => setScheduleImportStatus(null), 2600);
  }, [isMl]);

  const handleVoiceQueueReference = useCallback(
    async (refStr: string) => {
      const parsed = parsePassageRefOrRange(refStr, CANON_66);
      if (!parsed) return;
      const pair = normalizeProjectorVersionPair(primaryBibleVersionId, secondaryBibleVersionId);
      const versions = getVersionRequestList(pair.primaryVersionId, pair.secondaryVersionId);
      const versionLabel = formatProjectionVersionLabel(
        pair.primaryVersionId,
        pair.secondaryVersionId
      );
      const primaryIsMl = isMalayalamPrimary(pair.primaryVersionId);
      const refDisplay = formatPassageDisplay(
        parsed.book,
        parsed.chapter,
        parsed.selection,
        primaryIsMl ? "ml" : "en"
      );
      try {
        const data = await fetchBibleChapterOfflineAware(
          parsed.book.slug,
          parsed.chapter,
          versions
        );
        const translations = data.translations || {};
        const matchedPrimary = (translations[versions[0]]?.verses || []).filter((v) =>
          isVerseInSelection(v.verse, parsed.selection)
        );
        const matchedSecondary = (versions[1] ? translations[versions[1]]?.verses || [] : []).filter(
          (v) => isVerseInSelection(v.verse, parsed.selection)
        );
        if (matchedPrimary.length === 0) return;
        const { slides, slidesSecondary } = buildBibleVerseSlides({
          primaryVerses: matchedPrimary,
          secondaryVerses: matchedSecondary,
          versesPerSlide,
        });
        handleAddScheduleItem({
          id: `voice-verse-${parsed.book.slug}-${parsed.chapter}-${Date.now()}`,
          kind: "scripture",
          reference: refDisplay,
          versionLabel,
          sectionId: "scripture",
          sectionLabel: "Scripture Reading",
          plannedMinutes: 4,
          slides,
          slidesSecondary,
        });
      } catch {
        // Ignore network failure while queueing
      }
    },
    [primaryBibleVersionId, secondaryBibleVersionId, versesPerSlide, handleAddScheduleItem]
  );

  const handleRecordTapTempo = useCallback(() => {
    const nextTap = recordTapTempo(tapTempoRef.current, Date.now());
    tapTempoRef.current = nextTap;
    setTapTempoState(nextTap);
    if (nextTap.bpm !== null) {
      setProjectorState((prev) => ({
        ...prev,
        bpm: nextTap.bpm,
        updatedAt: nextMonotonicTimestamp(prev.updatedAt),
      }));
    }
  }, []);

  const handleOpenOutputView = useCallback(
    (
      view: "projector" | "stage" | "broadcast" | "md" | "remote" = "projector",
      requestFs = true
    ) => {
      setActiveOutputView(view);
      setDisplayMenuOpen(false);
      setSingleFullscreenOpen(true);
      if (requestFs && view !== "remote" && !restrictedPreview) {
        const el = fullscreenStageRef.current;
        if (el && el.requestFullscreen) {
          el.requestFullscreen().catch(() => {
            // CSS fixed-viewport stage remains active as seamless fallback
          });
        }
      }
    },
    [restrictedPreview]
  );

  const handleEnterFullscreen = useCallback(() => {
    handleOpenOutputView("projector", true);
  }, [handleOpenOutputView]);

  const handleExitFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    setSingleFullscreenOpen(false);
    setActiveOutputView("projector");
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setSingleFullscreenOpen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Full-viewport settings modal manages backdrop click & Escape cleanly without pointerdown conflicts

  // Worship Operator Keyboard Shortcuts (including 1–9 direct slide jump, Home/End, / Quick Find)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        if (emergencyOpen) {
          e.preventDefault();
          setEmergencyOpen(false);
        } else if (readinessOpen) {
          e.preventDefault();
          setReadinessOpen(false);
        } else if (quickFindOpen) {
          e.preventDefault();
          setQuickFindOpen(false);
        } else if (displayMenuOpen) {
          e.preventDefault();
          setDisplayMenuOpen(false);
        } else if (singleFullscreenOpen) {
          e.preventDefault();
          handleExitFullscreen();
        } else {
          onClose();
        }
        return;
      }

      if (isEditing) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      } else if (e.key === "F9") {
        e.preventDefault();
        setEmergencyOpen((o) => !o);
      } else if (e.key === "/") {
        e.preventDefault();
        setQuickFindOpen((open) => !open);
      } else if (e.key === "?") {
        e.preventDefault();
        if (displayMenuOpen && settingsTab === "booth") {
          setDisplayMenuOpen(false);
        } else {
          setSettingsTab("booth");
          setDisplayMenuOpen(true);
        }
      } else if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        handleStepSlide(1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        handleStepSlide(-1);
      } else if (e.key === "Home") {
        e.preventDefault();
        handleGoToSlide(0);
      } else if (e.key === "End" && totalSlides > 0) {
        e.preventDefault();
        handleGoToSlide(totalSlides - 1);
      } else if (/^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx < totalSlides) {
          e.preventDefault();
          handleGoToSlide(idx);
        }
      } else if (e.key === "v" || e.key === "V") {
        e.preventDefault();
        handleJumpToSectionKind("verse");
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        handleJumpToSectionKind("chorus");
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        updateState((prev) => ({
          ...prev,
          mode: toggleProjectorMode(prev.mode, "black"),
        }));
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        updateState((prev) => ({
          ...prev,
          mode: toggleProjectorMode(prev.mode, "clear"),
        }));
      } else if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        updateState((prev) => ({
          ...prev,
          mode: toggleProjectorMode(prev.mode, "logo"),
        }));
      } else if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        handleRecordTapTempo();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        if (singleFullscreenOpen) {
          handleExitFullscreen();
        } else {
          handleEnterFullscreen();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleStepSlide,
    handleGoToSlide,
    handleUndo,
    handleJumpToSectionKind,
    handleRecordTapTempo,
    totalSlides,
    updateState,
    emergencyOpen,
    readinessOpen,
    quickFindOpen,
    displayMenuOpen,
    settingsTab,
    singleFullscreenOpen,
    handleEnterFullscreen,
    handleExitFullscreen,
    onClose,
  ]);

  const activeTitle =
    projectorState.contentKind === "song" && song && projectorState.songId === song.id
      ? song.nativeTitle && song.nativeTitle !== song.title
        ? `${song.nativeTitle} · ${song.title}`
        : song.title
      : projectorState.songTitle || (isMl ? "SBN ലൈവ്" : "SBN Live");

  const upNextSlideIndex = safeSlideIndex + 1;
  const hasUpNextSlide = upNextSlideIndex < totalSlides;
  const upNextPrimary = hasUpNextSlide
    ? stripChordProChords(projectorState.slides[upNextSlideIndex]?.trim() || "")
    : "";
  const isScriptureLive = projectorState.contentKind === "scripture" && totalSlides > 0;
  const activeVersionSig = useMemo(() => {
    const pair = normalizeProjectorVersionPair(primaryBibleVersionId, secondaryBibleVersionId);
    return getVersionRequestList(pair.primaryVersionId, pair.secondaryVersionId).join("+");
  }, [primaryBibleVersionId, secondaryBibleVersionId]);
  const activeScriptureSourceKey = useMemo(
    () => (activeLiveScripture ? buildScriptureSourceKey(activeLiveScripture) : null),
    [activeLiveScripture]
  );

  const resolveNextVerseFromBible = useCallback(
    async (current: NonNullable<typeof activeLiveScripture>) => {
      const pair = normalizeProjectorVersionPair(primaryBibleVersionId, secondaryBibleVersionId);
      const versions = getVersionRequestList(pair.primaryVersionId, pair.secondaryVersionId);
      const loadChapterPair = async (chapterNum: number) => {
        const cached = getCachedBibleChapterSync(current.bookSlug, chapterNum, versions);
        if (cached.hasAll) {
          return {
            p: cached.translations[versions[0]]?.verses || [],
            s: versions[1] ? cached.translations[versions[1]]?.verses || [] : [],
          };
        }
        const fetched = await fetchBibleChapterOfflineAware(
          current.bookSlug,
          chapterNum,
          versions
        );
        const tr = fetched.translations || {};
        return {
          p: tr[versions[0]]?.verses || [],
          s: versions[1] ? tr[versions[1]]?.verses || [] : [],
        };
      };

      const curChapter = await loadChapterPair(current.chapter);
      const firstPass = findNextVerseInChapters({
        current,
        chapterPrimary: curChapter.p,
        chapterSecondary: curChapter.s,
      });
      if (!firstPass.needsNextChapter || !firstPass.nextChapterNumber) {
        return {
          payload: firstPass.nextVerse,
          endOfBook: firstPass.endOfBook,
        };
      }
      const nextChapter = await loadChapterPair(firstPass.nextChapterNumber);
      const secondPass = findNextVerseInChapters({
        current,
        chapterPrimary: curChapter.p,
        chapterSecondary: curChapter.s,
        nextChapterPrimary: nextChapter.p,
        nextChapterSecondary: nextChapter.s,
      });
      return {
        payload: secondPass.nextVerse,
        endOfBook: secondPass.endOfBook,
      };
    },
    [primaryBibleVersionId, secondaryBibleVersionId]
  );

  useEffect(() => {
    if (!isScriptureLive || hasUpNextSlide || !activeLiveScripture || !activeScriptureSourceKey) {
      return;
    }
    if (
      nextVerseInfo &&
      nextVerseInfo.sourceKey === activeScriptureSourceKey &&
      nextVerseInfo.versionSig === activeVersionSig
    ) {
      return;
    }
    let cancelled = false;
    resolveNextVerseFromBible(activeLiveScripture)
      .then((res) => {
        if (cancelled) return;
        setNextVerseInfo({
          sourceKey: activeScriptureSourceKey,
          versionSig: activeVersionSig,
          payload: res.payload,
          endOfBook: res.endOfBook,
        });
      })
      .catch(() => {
        // Silent preload fallback; clicking Next Verse retries on demand
      });
    return () => {
      cancelled = true;
    };
  }, [
    isScriptureLive,
    hasUpNextSlide,
    activeLiveScripture,
    activeScriptureSourceKey,
    activeVersionSig,
    nextVerseInfo,
    resolveNextVerseFromBible,
  ]);

  const currentNextVerseInfo =
    isScriptureLive &&
    !hasUpNextSlide &&
    activeScriptureSourceKey &&
    nextVerseInfo &&
    nextVerseInfo.sourceKey === activeScriptureSourceKey &&
    nextVerseInfo.versionSig === activeVersionSig
      ? nextVerseInfo
      : null;

  const nextVerseAtBookEnd = Boolean(currentNextVerseInfo?.endOfBook);
  const preloadedNextVerse = currentNextVerseInfo?.payload ?? null;
  const showNextVerseAction = hasUpNextSlide || isScriptureLive;

  const handleAdvanceNextVerse = useCallback(async () => {
    if (hasUpNextSlide) {
      handleStepSlide(1);
      return;
    }
    if (!isScriptureLive || !activeLiveScripture) return;

    const applyNextVerse = (payload: NextBibleVersePayload) => {
      const pair = normalizeProjectorVersionPair(primaryBibleVersionId, secondaryBibleVersionId);
      const primaryIsMl = isMalayalamPrimary(pair.primaryVersionId);
      const versionLabel = formatProjectionVersionLabel(
        pair.primaryVersionId,
        pair.secondaryVersionId
      );
      const refDisplay = primaryIsMl ? payload.referenceMl : payload.referenceEn;

      setBibleNavSlug(payload.bookSlug);
      setBibleNavChapter(payload.chapter);
      setActiveScriptureMeta({
        bookSlug: payload.bookSlug,
        chapter: payload.chapter,
        verseSelection: String(payload.verse),
      });
      setProjectorState((prev) => ({
        ...prev,
        ...buildProjectorScripturePatch({
          reference: refDisplay,
          versionLabel,
          slides: [payload.slidePrimary],
          slidesSecondary: payload.slideSecondary ? [payload.slideSecondary] : [],
        }),
        updatedAt: nextMonotonicTimestamp(prev.updatedAt),
      }));
      recordRecentVerse({
        bookSlug: payload.bookSlug,
        chapter: payload.chapter,
        verse: payload.verse,
        referenceEn: payload.referenceEn,
        referenceMl: payload.referenceMl,
        snippetEn: !primaryIsMl ? payload.primaryText : payload.secondaryText || undefined,
        snippetMl: primaryIsMl ? payload.primaryText : payload.secondaryText || undefined,
      });
    };

    if (preloadedNextVerse) {
      applyNextVerse(preloadedNextVerse);
      return;
    }

    setNextVerseLoading(true);
    try {
      const res = await resolveNextVerseFromBible(activeLiveScripture);
      if (activeScriptureSourceKey) {
        setNextVerseInfo({
          sourceKey: activeScriptureSourceKey,
          versionSig: activeVersionSig,
          payload: res.payload,
          endOfBook: res.endOfBook,
        });
      }
      if (res.payload) {
        applyNextVerse(res.payload);
      }
    } finally {
      setNextVerseLoading(false);
    }
  }, [
    hasUpNextSlide,
    handleStepSlide,
    isScriptureLive,
    activeLiveScripture,
    preloadedNextVerse,
    resolveNextVerseFromBible,
    activeScriptureSourceKey,
    activeVersionSig,
    primaryBibleVersionId,
    secondaryBibleVersionId,
    recordRecentVerse,
  ]);
  const activePlanSummary = useMemo(
    () => summarizeActivePlanSection(schedule, activeScheduleId),
    [schedule, activeScheduleId]
  );
  const effectiveSongKey = projectorState.songKey?.trim()
    ? transposeMusicalKey(projectorState.songKey.trim(), projectorState.transposeSteps || 0)
    : "";
  const capoShapeKey =
    effectiveSongKey && (projectorState.songCapo || 0) > 0
      ? computeCapoShapeKey(effectiveSongKey, projectorState.songCapo)
      : "";
  const activeBpm = projectorState.bpm ?? tapTempoState.bpm;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isMl ? "SBN ലൈവ് പ്രൊജക്ടർ കൺസോൾ" : "SBN Live Projector Console"}
      data-testid="sbn-live-studio"
      className={`sbn-live-console fixed inset-0 z-50 h-dvh flex flex-col bg-[#07090e] text-[#f5f2eb] overflow-hidden ${
        isLight ? "sbn-live-light" : ""
      }`}
    >
      {/* Reactive Broadcast Ambient Background (compositor-friendly radial glows, no blur-3xl) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 sbn-studio-grid opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
        style={{
          background: isLight
            ? projectorState.mode === "black"
              ? "radial-gradient(ellipse 65% 45% at 15% 0%, rgba(244,63,94,0.09), transparent 65%), radial-gradient(ellipse 55% 40% at 88% 10%, rgba(225,29,72,0.06), transparent 65%)"
              : projectorState.mode === "clear"
                ? "radial-gradient(ellipse 65% 45% at 18% 0%, rgba(217,150,42,0.12), transparent 65%), radial-gradient(ellipse 50% 40% at 85% 15%, rgba(245,158,11,0.08), transparent 65%)"
                : projectorState.mode === "logo"
                  ? "radial-gradient(ellipse 65% 45% at 18% 0%, rgba(139,92,246,0.1), transparent 65%), radial-gradient(ellipse 55% 45% at 88% 12%, rgba(59,130,246,0.08), transparent 65%)"
                  : "radial-gradient(ellipse 60% 42% at 12% 0%, rgba(16,185,129,0.09), transparent 65%), radial-gradient(ellipse 55% 42% at 52% 0%, rgba(217,150,42,0.07), transparent 65%), radial-gradient(ellipse 50% 45% at 92% 18%, rgba(59,130,246,0.09), transparent 65%)"
            : projectorState.mode === "black"
              ? "radial-gradient(ellipse 65% 45% at 15% 0%, rgba(244,63,94,0.16), transparent 65%), radial-gradient(ellipse 55% 40% at 88% 10%, rgba(225,29,72,0.12), transparent 65%)"
              : projectorState.mode === "clear"
                ? "radial-gradient(ellipse 65% 45% at 18% 0%, rgba(212,180,123,0.18), transparent 65%), radial-gradient(ellipse 50% 40% at 85% 15%, rgba(245,158,11,0.12), transparent 65%)"
                : projectorState.mode === "logo"
                  ? "radial-gradient(ellipse 65% 45% at 18% 0%, rgba(139,92,246,0.18), transparent 65%), radial-gradient(ellipse 55% 45% at 88% 12%, rgba(56,189,248,0.12), transparent 65%)"
                  : "radial-gradient(ellipse 60% 42% at 12% 0%, rgba(16,185,129,0.15), transparent 65%), radial-gradient(ellipse 55% 42% at 52% 0%, rgba(212,180,123,0.10), transparent 65%), radial-gradient(ellipse 50% 45% at 92% 18%, rgba(56,189,248,0.14), transparent 65%)",
        }}
      />

      {/* 1. Unified Compact Sign & Icon Operator Toolbar */}
      <div
        ref={toolbarMenusRef}
        className="sbn-live-toolbar relative z-20 shrink-0 flex flex-wrap items-center justify-between gap-1 sm:gap-2 border-b border-white/[0.08] bg-[#0d111a]/95 px-2 py-1.5 sm:px-4 sm:py-2 text-xs"
      >
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          {/* Broadcast Mode & Output Connection Sign */}
          <div
            role="status"
            aria-label={`${activeTitle} — ${projectorState.mode.toUpperCase()} — ${
              outputConnected ? (isMl ? "കണക്റ്റഡ്" : "Connected") : isMl ? "തയ്യാർ" : "Ready"
            }`}
            title={`${activeTitle} • ${projectorState.mode.toUpperCase()} • ${
              outputConnected ? (isMl ? "കണക്റ്റഡ്" : "Connected") : isMl ? "തയ്യാർ" : "Ready"
            }`}
            className={`relative inline-flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-lg border shrink-0 transition-colors ${
              projectorState.mode === "live"
                ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
                : projectorState.mode === "black"
                  ? "border-rose-400/45 bg-rose-500/15 text-rose-300"
                  : projectorState.mode === "logo"
                    ? "border-violet-400/45 bg-violet-500/15 text-violet-300"
                    : "border-[#d4b47b]/45 bg-[#d4b47b]/15 text-[#f0d8a8]"
            }`}
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span
              data-testid="projector-output-status"
              aria-label={
                outputConnected ? (isMl ? "കണക്റ്റഡ്" : "Connected") : isMl ? "തയ്യാർ" : "Ready"
              }
              className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-[#0d111a] ${
                outputConnected ? "bg-emerald-400" : "bg-zinc-500"
              }`}
            />
          </div>

          {serverConnectedRemotes > 0 && (
            <span
              data-testid="projector-remote-count"
              aria-label={
                isMl
                  ? `${serverConnectedRemotes} ഫോൺ റിമോട്ട് കണക്റ്റഡ്`
                  : `${serverConnectedRemotes} remote connected`
              }
              title={
                isMl
                  ? `${serverConnectedRemotes} ഫോൺ റിമോട്ട് കണക്റ്റഡ്`
                  : `${serverConnectedRemotes} remote connected`
              }
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-violet-400/35 bg-violet-500/15 text-violet-300 shrink-0"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}

          {/* Spring-Animated Stage Mode Icon Segmented Control */}
          <div
            role="group"
            aria-label={isMl ? "സ്റ്റേജ് മോഡ്" : "Stage output mode"}
            className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#06090f] p-0.5 gap-0.5 shrink-0"
          >
            {(
              [
                {
                  id: "live" as const,
                  fullLabel: isMl ? "ലൈവ്" : "Live",
                  Icon: Play,
                  activeBg: "bg-gradient-to-r from-emerald-500 to-teal-400",
                  activeText: "text-[#051610]",
                  iconClass: "fill-current",
                  onClick: () => updateState((p) => ({ ...p, mode: "live" })),
                  testId: undefined,
                },
                {
                  id: "black" as const,
                  fullLabel: isMl ? "കറുപ്പ് (B)" : "Black (B)",
                  Icon: MonitorOff,
                  activeBg: "bg-gradient-to-r from-rose-600 to-pink-500",
                  activeText: "text-white",
                  iconClass: "",
                  onClick: () =>
                    updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "black") })),
                  testId: "projector-black-btn",
                },
                {
                  id: "clear" as const,
                  fullLabel: isMl ? "മായ്ക്കുക (C)" : "Clear (C)",
                  Icon: Eraser,
                  activeBg: "bg-gradient-to-r from-[#d4b47b] to-amber-400",
                  activeText: "text-[#14100b]",
                  iconClass: "",
                  onClick: () =>
                    updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "clear") })),
                  testId: "projector-clear-btn",
                },
                {
                  id: "logo" as const,
                  fullLabel: isMl ? "ലോഗോ (L)" : "Logo (L)",
                  Icon: Sparkles,
                  activeBg: "bg-gradient-to-r from-violet-500 to-indigo-500",
                  activeText: "text-white",
                  iconClass: "",
                  onClick: () =>
                    updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "logo") })),
                  testId: "projector-logo-btn",
                },
              ]
            ).map(({ id, fullLabel, Icon, activeBg, activeText, iconClass, onClick, testId }) => {
              const isSelected = projectorState.mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={testId}
                  title={fullLabel}
                  aria-label={fullLabel}
                  aria-pressed={isSelected}
                  onClick={onClick}
                  className={`relative inline-flex h-[22px] w-[24px] sm:h-7 sm:w-8 items-center justify-center rounded-md font-semibold shrink-0 cursor-pointer transition-colors ${
                    isSelected ? activeText : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="sbn-studio-mode-pill"
                      transition={{ type: "spring", stiffness: 520, damping: 36 }}
                      className={`absolute inset-0 rounded-md shadow-md ${activeBg}`}
                      aria-hidden="true"
                    />
                  )}
                  <Icon className={`relative z-10 h-3.5 w-3.5 ${iconClass}`} aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="projector-undo-btn"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title={isMl ? "പഴയപടിയാക്കുക (Ctrl+Z)" : "Undo last clear / change (Ctrl+Z)"}
            aria-label={isMl ? "പഴയപടിയാക്കുക" : "Undo last projector change"}
            className="inline-flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#06090f] text-zinc-300 hover:border-sky-400/40 hover:text-white disabled:opacity-30 shrink-0 cursor-pointer transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {song && projectorState.contentKind !== "song" && (
            <button
              type="button"
              onClick={handleReturnToActiveSong}
              title={isMl ? "ഗാനത്തിലേക്ക് മടങ്ങുക" : "Return to active song"}
              aria-label={isMl ? "ഗാനത്തിലേക്ക് മടങ്ങുക" : "Return to active song"}
              className="inline-flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-sky-400/35 bg-sky-500/12 text-sky-200 hover:border-sky-400/70 shrink-0 cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Right Icon Actions: Quick Timers/Pager, Quick Find, Settings, Output, Present, Close */}
        <div className="relative flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              data-testid="studio-timers-trigger-btn"
              aria-expanded={timersPopoverOpen}
              onClick={() => {
                setDisplayMenuOpen(false);
                setTimersPopoverOpen((o) => !o);
              }}
              aria-label={
                speakerTimer
                  ? speakerTimer.display
                  : countdownText
                    ? countdownText
                    : activeAlertText
                      ? activeAlertText
                      : isMl
                        ? "ടൈമറുകളും നഴ്സറി അലർട്ടും"
                        : "Booth Timers & Nursery Pager"
              }
              title={isMl ? "ടൈമറുകളും നഴ്സറി അലർട്ടും" : "Pre-Service Countdown, Speaker Timer & Nursery Pager"}
              className={`relative inline-flex h-[26px] sm:h-8 items-center justify-center gap-1 rounded-lg border px-2 shrink-0 cursor-pointer transition-colors ${
                countdownText || speakerTimer || activeAlertText
                  ? "border-amber-400/55 bg-amber-500/18 text-amber-100"
                  : timersPopoverOpen
                    ? "border-[#d4b47b]/70 bg-[#d4b47b]/15 text-[#f0dec0]"
                    : "border-white/[0.12] bg-[#090d16] text-zinc-200 hover:border-[#d4b47b]/55"
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              {(countdownText || speakerTimer) && (
                <span className="hidden md:inline font-mono-tabular text-[11px] font-bold">
                  {countdownText || speakerTimer?.display}
                </span>
              )}
              {!countdownText && !speakerTimer && (
                <span className="hidden xl:inline text-[11px] font-semibold text-zinc-200 whitespace-nowrap">
                  {isMl ? "ടൈമർ" : "Timers"}
                </span>
              )}
            </button>

            <BoothTimersAndPagerPopover
              open={timersPopoverOpen}
              isMl={isMl}
              countdownText={countdownText}
              speakerTimer={speakerTimer}
              activeAlertText={activeAlertText}
              alertExpiresAt={projectorState.alertExpiresAt}
              nowMs={nowMs}
              onClose={() => setTimersPopoverOpen(false)}
              onStartCountdown={(mins, switchToLogo) => {
                handleStartCountdown(mins, switchToLogo);
                setTimersPopoverOpen(false);
              }}
              onStopCountdown={handleStopCountdown}
              onStartSpeakerTimer={(mins) => {
                handleStartSpeakerTimer(mins);
                setTimersPopoverOpen(false);
              }}
              onStopSpeakerTimer={handleStopSpeakerTimer}
              onSendTimedAlert={handleSendTimedAlert}
              onClearAlert={() => handleSendTimedAlert("", null)}
            />
          </div>

          <button
            type="button"
            data-testid="sbn-live-theme-toggle-btn"
            onClick={handleToggleStudioTheme}
            title={
              isLight
                ? isMl
                  ? "ഡാർക്ക് മോഡിലേക്ക് മാറുക"
                  : "Switch Studio to Dark Color Mode"
                : isMl
                  ? "ലൈറ്റ് മോഡിലേക്ക് മാറുക"
                  : "Switch Studio to Light Color Mode"
            }
            aria-label={
              isLight ? "Switch Studio to Dark Color Mode" : "Switch Studio to Light Color Mode"
            }
            className="inline-flex h-[26px] sm:h-8 items-center justify-center gap-1 rounded-lg border border-white/[0.12] bg-[#090d16] px-2 text-zinc-200 hover:border-[#d4b47b]/55 shrink-0 cursor-pointer transition-colors"
          >
            {isLight ? (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-700 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline text-[11px] font-semibold whitespace-nowrap">
                  {isMl ? "ഡാർക്ക്" : "Dark"}
                </span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline text-[11px] font-semibold whitespace-nowrap">
                  {isMl ? "ലൈറ്റ്" : "Light"}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="projector-quick-find-btn"
            onClick={() => setQuickFindOpen(true)}
            title={isMl ? "തിരയുക (/)" : "Quick Find (/)"}
            aria-label={isMl ? "തിരയുക (/)" : "Quick Find (/)"}
            className="inline-flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-[#d4b47b]/35 bg-[#d4b47b]/[0.1] text-[#f3dfb6] hover:border-[#d4b47b]/75 hover:bg-[#d4b47b]/[0.18] shrink-0 cursor-pointer transition-colors"
          >
            <Search className="h-3.5 w-3.5 text-[#e5c990]" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="projector-display-options-btn"
            title={isMl ? "ക്രമീകരണങ്ങൾ & ടൂളുകൾ" : "Studio Settings, Themes, Tools & Screens"}
            aria-label={isMl ? "ക്രമീകരണങ്ങൾ" : "Settings"}
            aria-expanded={displayMenuOpen}
            aria-haspopup="dialog"
            onClick={() => {
              setTimersPopoverOpen(false);
              setAlertDraft(projectorState.alertBanner);
              setDisplayMenuOpen((open) => !open);
            }}
            className={`relative inline-flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-lg border shrink-0 cursor-pointer transition-all ${
              displayMenuOpen
                ? "border-[#d4b47b]/80 bg-gradient-to-br from-[#d4b47b]/25 to-sky-500/20 text-[#f5dfb3] shadow-[0_0_16px_-4px_rgba(212,180,123,0.55)]"
                : "border-white/[0.14] bg-[#090d16] text-zinc-200 hover:border-[#d4b47b]/55 hover:bg-[#121826] hover:text-white"
            }`}
          >
            <Settings
              className={`h-3.5 w-3.5 transition-transform duration-300 ${
                displayMenuOpen ? "rotate-90 text-[#e5c990]" : "text-[#d4b47b]"
              }`}
              aria-hidden="true"
            />
            {(countdownText || speakerTimer || projectorState.alertBanner.trim()) && (
              <span
                aria-hidden="true"
                className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-400"
              />
            )}
          </button>

          <a
            href={outputPath}
            target={restrictedPreview ? undefined : "_blank"}
            rel={restrictedPreview ? undefined : "noopener noreferrer"}
            data-testid="open-projector-window-link"
            onClick={(e) => {
              if (restrictedPreview) {
                e.preventDefault();
                handleOpenOutputView("projector", true);
              }
            }}
            aria-label={
              isMl
                ? "പ്രൊജക്ടർ ഔട്ട്പുട്ട് സ്ക്രീൻ തുറക്കുക"
                : "Open clean slide-only Projector Output screen"
            }
            title={
              isMl
                ? "പ്രൊജക്ടർ ഔട്ട്പുട്ട് സ്ക്രീൻ തുറക്കുക"
                : "Open clean slide-only Projector Output screen"
            }
            className="inline-flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-[#090c12] text-[#f5f2eb] hover:border-[#d4b47b]/55 hover:bg-white/[0.05] shrink-0 transition-colors"
          >
            <Monitor className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={handleEnterFullscreen}
            aria-label={isMl ? "ഫുൾസ്ക്രീൻ (F)" : "Present Fullscreen (F)"}
            title={isMl ? "ഫുൾസ്ക്രീൻ (F)" : "Present Fullscreen (F)"}
            className="inline-flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-gradient-to-r from-[#d4b47b] via-[#e2c286] to-amber-400 text-[#14100b] hover:from-[#e5c997] hover:to-amber-300 shadow-[0_6px_18px_-6px_rgba(212,180,123,0.45)] shrink-0 cursor-pointer transition-all sbn-btn-sheen"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={isMl ? "പ്രൊജക്ടർ കൺസോൾ അടയ്ക്കുക" : "Close projector console"}
            title={isMl ? "പ്രൊജക്ടർ കൺസോൾ അടയ്ക്കുക" : "Close projector console"}
            className="inline-flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.03] text-zinc-300 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-200 cursor-pointer shrink-0 transition-colors"
          >
            <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </button>

        </div>
      </div>

      {/* 3. Balanced Two-Column Rich Broadcast Studio Workspace */}
      <div className="sbn-live-workspace relative z-10 flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_396px] gap-2.5 sm:gap-3 p-2 sm:p-3 overflow-y-auto lg:overflow-hidden">
        {/* Left Pane: Color-Coded Animated Workspace Tabs */}
        <div className="sbn-live-content-panel order-2 lg:order-none shrink-0 lg:shrink lg:min-h-0 flex flex-col rounded-2xl border border-white/[0.1] bg-[#0e121b]/95 shadow-[0_16px_42px_-16px_rgba(0,0,0,0.75)] lg:overflow-hidden">
          {/* Underline Tab Bar + Inline Slide Tools */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0b0f17]/90 px-3 sm:px-4 pt-0.5 text-xs">
            <div
              role="tablist"
              aria-label="Projector workspace sources"
              className="sbn-live-source-tabs grid grid-cols-5 sm:flex sm:items-center gap-0.5 sm:gap-1 w-full sm:w-auto max-w-full"
            >
              {(
                [
                  { id: "home", en: "Home", enShort: "Home", ml: "ഹോം", mlShort: "ഹോം", Icon: Monitor, activeIcon: "text-sky-400", indicatorBg: "bg-sky-400" },
                  {
                    id: "cues",
                    en: `Live Cues (${totalSlides})`,
                    enShort: `Cues (${totalSlides})`,
                    ml: `സ്ലൈഡുകൾ (${totalSlides})`,
                    mlShort: `സ്ലൈഡ്`,
                    Icon: Play,
                    activeIcon: "text-emerald-400",
                    indicatorBg: "bg-gradient-to-r from-emerald-400 to-[#d4b47b]",
                  },
                  {
                    id: "bible",
                    en: "Bible (66)",
                    enShort: "Bible",
                    ml: "ബൈബിൾ",
                    mlShort: "ബൈബിൾ",
                    Icon: BookOpen,
                    activeIcon: "text-[#e5c990]",
                    indicatorBg: "bg-gradient-to-r from-[#d4b47b] to-amber-400",
                  },
                  {
                    id: "songs",
                    en: "Songs (4,936)",
                    enShort: "Songs",
                    ml: "ഗാനങ്ങൾ",
                    mlShort: "ഗാനം",
                    Icon: Music,
                    activeIcon: "text-sky-400",
                    indicatorBg: "bg-gradient-to-r from-sky-400 to-cyan-300",
                  },
                  {
                    id: "notes",
                    en: "Stage Notes",
                    enShort: "Notes",
                    ml: "കുറിപ്പുകൾ",
                    mlShort: "കുറിപ്പ്",
                    Icon: FileText,
                    activeIcon: "text-amber-400",
                    indicatorBg: "bg-gradient-to-r from-amber-400 to-violet-400",
                  },
                ] as const
              ).map(({ id, en, enShort, ml, mlShort, Icon, activeIcon, indicatorBg }) => {
                const active = leftTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`projector-source-tab-${id}`}
                    onClick={() => setLeftTab(id)}
                    className={`sbn-live-source-tab relative inline-flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap min-w-0 cursor-pointer transition-colors ${
                      active ? "text-white" : "text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 transition-colors ${active ? activeIcon : "text-zinc-500"}`}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">{isMl ? ml : en}</span>
                    <span className="sm:hidden truncate">{isMl ? mlShort : enShort}</span>
                    {active && (
                      <motion.span
                        layoutId="sbn-studio-tab-indicator"
                        transition={{ type: "spring", stiffness: 520, damping: 38 }}
                        className={`absolute bottom-0 left-1.5 right-1.5 h-[2.5px] rounded-full ${indicatorBg}`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pb-1">
              {(leftTab === "cues" || leftTab === "bible") && (
                <>
                  <button
                    type="button"
                    data-testid="projector-voice-verse-btn"
                    aria-expanded={voiceListenerOpen}
                    onClick={() => setVoiceListenerOpen((o) => !o)}
                    title={isMl ? "വോയിസ് ടു വേർസ്" : "Voice-to-Verse Sermon Detector"}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      voiceListenerOpen
                        ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-100"
                        : "border-white/[0.1] bg-[#0a0a0d] text-zinc-200 hover:border-emerald-400/50 hover:text-emerald-200"
                    }`}
                  >
                    <Mic className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                    <span>{isMl ? "വോയിസ്" : "Voice"}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="projector-quick-overlay-btn"
                    aria-expanded={quickOverlayOpen}
                    onClick={() => {
                      setQuickOverlayDraft(projectorState.quickTextOverlay || "");
                      setQuickOverlayOpen((o) => !o);
                    }}
                    title={isMl ? "അറിയിപ്പ് ഓവർലേ" : "Non-destructive Quick Text Overlay"}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      projectorState.quickTextOverlay?.trim()
                        ? "border-amber-400/75 bg-amber-500/20 text-amber-100"
                        : quickOverlayOpen
                          ? "border-[#d4b47b]/70 bg-[#d4b47b]/15 text-[#f0d8a8]"
                          : "border-white/[0.1] bg-[#0a0a0d] text-zinc-200 hover:border-amber-400/45"
                    }`}
                  >
                    <Megaphone className="h-3 w-3 text-amber-400" aria-hidden="true" />
                    <span>{isMl ? "ഓവർലേ" : "Overlay"}</span>
                  </button>
                </>
              )}

              {(leftTab === "cues" || leftTab === "songs" || leftTab === "bible") && (
                <button
                  type="button"
                  data-testid="studio-pad-toggle-btn"
                  aria-expanded={padOpen}
                  onClick={() => setPadOpen((o) => !o)}
                  title={isMl ? "ആംബിയന്റ് വർഷിപ്പ് പാഡ്" : "Continuous Ambient Worship Pad"}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    padPlaying
                      ? "border-emerald-400/80 bg-emerald-500/22 text-emerald-100"
                      : padOpen
                        ? "border-emerald-400/55 bg-emerald-500/12 text-emerald-200"
                        : "border-white/[0.1] bg-[#0a0a0d] text-zinc-200 hover:border-emerald-400/45"
                  }`}
                >
                  <Disc3
                    className={`h-3 w-3 text-emerald-400 ${padPlaying ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{padPlaying ? `Pad · ${padSyncedKey}` : "Pad"}</span>
                </button>
              )}

              {leftTab === "cues" && totalSlides > 0 && (
                <>
                  {projectorState.contentKind === "scripture" && activeScriptureMeta && (
                    <button
                      type="button"
                      data-testid="live-cues-versions-btn"
                      aria-expanded={liveVersionMenuOpen}
                      onClick={() => setLiveVersionMenuOpen((open) => !open)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        liveVersionMenuOpen
                          ? "border-[#d4b47b] bg-[#d4b47b]/16 text-[#f0dec0]"
                          : "border-white/[0.1] bg-[#0a0a0d] text-[#d4b47b] hover:border-[#d4b47b]/60"
                      }`}
                    >
                      {liveVersionSwitching ? (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      ) : (
                        <BookOpen className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span className="font-mono-tabular">{activeBibleVersionLabel}</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform ${
                          liveVersionMenuOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  )}

                  {!isInSetlist && onAddCurrentToSetlist && (
                    <button
                      type="button"
                      onClick={onAddCurrentToSetlist}
                      className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#0a0a0d] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-[#d4b47b]/50 cursor-pointer transition-colors"
                    >
                      <ListPlus className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
                      <span>{isMl ? "ക്രമത്തിൽ" : "+ Schedule"}</span>
                    </button>
                  )}

                  <div
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${
                      autoLoopSeconds > 0
                        ? "border-[#d4b47b]/50 bg-[#d4b47b]/12 text-[#f2d7a4]"
                        : "border-white/[0.1] bg-[#0a0a0d] text-zinc-300"
                    }`}
                  >
                    <Repeat className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                    <select
                      aria-label={isMl ? "ഓട്ടോ ലൂപ്പ്" : "Auto-advance slide loop"}
                      data-testid="projector-autoloop-select"
                      value={autoLoopSeconds}
                      onChange={(e) =>
                        setAutoLoopSeconds(Number(e.target.value) as 0 | 5 | 8 | 12)
                      }
                      className="bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value={0} className="bg-[#141418]">Loop: Off</option>
                      <option value={5} className="bg-[#141418]">Loop: 5s</option>
                      <option value={8} className="bg-[#141418]">Loop: 8s</option>
                      <option value={12} className="bg-[#141418]">Loop: 12s</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    data-testid="studio-arrange-toggle-btn"
                    aria-expanded={arrangeOpen}
                    onClick={() => setArrangeOpen((v) => !v)}
                    title={isMl ? "ഗാന ക്രമീകരണം" : "Reorder & repeat song sections live"}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      arrangeOpen
                        ? "border-sky-400/70 bg-sky-500/18 text-sky-100 font-semibold"
                        : "border-white/[0.1] bg-[#0a0a0d] text-zinc-200 hover:border-sky-400/45"
                    }`}
                  >
                    <Shuffle className="h-3 w-3 text-sky-400" aria-hidden="true" />
                    <span>{isMl ? "ക്രമം" : "Arrange"}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="projector-edit-slides-btn"
                    onClick={() => {
                      if (editingSlides) {
                        setEditingSlides(false);
                      } else {
                        handleOpenSlideEditor();
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                      editingSlides
                        ? "border-[#d4b47b] bg-[#d4b47b] text-[#14100b] font-semibold"
                        : "border-white/[0.1] bg-[#0a0a0d] text-zinc-200 hover:border-white/25"
                    }`}
                  >
                    <Edit3 className="h-3 w-3" aria-hidden="true" />
                    <span>{editingSlides ? (isMl ? "അടയ്ക്കുക" : "Done") : isMl ? "തിരുത്തുക" : "Edit"}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {leftTab === "cues" &&
            liveVersionMenuOpen &&
            projectorState.contentKind === "scripture" &&
            activeScriptureMeta && (
              <div className="shrink-0 border-b border-[#d4b47b]/25 bg-[#0e0e12] px-3.5 py-3">
                <ProjectorBibleVersionControls
                  locale={locale}
                  primaryVersionId={primaryBibleVersionId}
                  secondaryVersionId={secondaryBibleVersionId}
                  autoSyncLive={autoSyncBibleLive}
                  onChangePair={(p, s) => void applyBibleVersionPair(p, s)}
                  onToggleAutoSync={setAutoSyncBibleLive}
                />
              </div>
            )}

          {quickOverlayOpen && (
            <div
              data-testid="projector-quick-overlay-bar"
              className="shrink-0 border-b border-amber-400/25 bg-[#12100a] px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs"
            >
              <Megaphone className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <input
                type="text"
                data-testid="projector-quick-overlay-input"
                value={quickOverlayDraft}
                onChange={(e) => setQuickOverlayDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    updateState((p) => ({ ...p, quickTextOverlay: quickOverlayDraft.trim() }));
                    setQuickOverlayOpen(false);
                  }
                }}
                placeholder={
                  isMl
                    ? "സ്ലൈഡ് മായ്ക്കാതെ ഒരു അറിയിപ്പ് കാണിക്കുക..."
                    : "Show quick notice without clearing the active slide..."
                }
                aria-label="Quick text overlay message"
                className="flex-1 min-w-[180px] rounded-lg border border-white/15 bg-[#090b10] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400/70 focus:outline-none"
              />
              <button
                type="button"
                data-testid="projector-apply-overlay-btn"
                onClick={() => {
                  updateState((p) => ({ ...p, quickTextOverlay: quickOverlayDraft.trim() }));
                  setQuickOverlayOpen(false);
                }}
                className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#14100b] hover:bg-amber-300 cursor-pointer"
              >
                {isMl ? "കാണിക്കുക" : "Show"}
              </button>
              {projectorState.quickTextOverlay?.trim() && (
                <button
                  type="button"
                  data-testid="projector-clear-overlay-btn"
                  onClick={() => {
                    setQuickOverlayDraft("");
                    updateState((p) => ({ ...p, quickTextOverlay: "" }));
                    setQuickOverlayOpen(false);
                  }}
                  className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                >
                  {isMl ? "നീക്കുക" : "Clear"}
                </button>
              )}
            </div>
          )}

          <VoiceVerseListener
            open={voiceListenerOpen}
            locale={locale}
            onClose={() => setVoiceListenerOpen(false)}
            onGoLiveReference={async (refStr) => {
              await handleProjectBiblePassage(refStr);
              setLeftTab("cues");
            }}
            onQueueReference={handleVoiceQueueReference}
          />

          <AmbientPadControlBar
            open={padOpen}
            isMl={isMl}
            playing={padPlaying}
            activeKey={padSyncedKey}
            followSongKey={padFollowSongKey}
            volume={padVolume}
            effectiveSongKey={effectiveSongKey}
            onTogglePlay={handleTogglePadPlay}
            onSelectKey={handleSelectPadKey}
            onToggleFollowSongKey={() => setPadFollowSongKey((v) => !v)}
            onChangeVolume={handleChangePadVolume}
          />

          {/* Active Left Tab Body */}
          <div className="lg:flex-1 lg:min-h-0 flex flex-col p-3.5 gap-3 lg:overflow-hidden">
            {leftTab === "home" && <div className="overflow-y-auto min-h-0 flex-1"><SbnLiveHome
              locale={locale} room={roomId} connected={outputConnected} remotes={serverConnectedRemotes}
              title={activeTitle} mode={projectorState.mode} slides={totalSlides} queueCount={schedule.length}
              nextTitle={nextScheduleItem ? (nextScheduleItem.kind === "song" ? nextScheduleItem.song.title : nextScheduleItem.kind === "scripture" ? nextScheduleItem.reference : nextScheduleItem.title) : ""}
              loadingRef={launchpadLoadingRef}
              onBible={()=>setLeftTab("bible")} onSongs={()=>setLeftTab("songs")}
              onCustom={()=>{setQuickTab("custom");setQuickFindOpen(true);}}
              onQueue={()=>document.querySelector('[data-testid="projector-schedule-panel"]')?.scrollIntoView({behavior:"smooth",block:"nearest"})}
              onResume={()=>setLeftTab("cues")} onSettings={()=>{setSettingsTab("screens");setDisplayMenuOpen(true);}}
              onSunday={handleLoadSundayTemplate} onReference={ref=>void handleQuickProjectStarter(ref)}
              onOutput={view=>handleOpenOutputView(view,view==="projector")}
            ><HomeServiceLibrary ml={isMl} queue={schedule} recent={recentVerses}
              onAppend={items=>setSchedule(prev=>{const ids=new Set(prev.map(v=>v.id));return [...prev,...items.filter(v=>!ids.has(v.id))];})}
              onEmpty={()=>{if(!schedule.length||window.confirm("Start an empty service? The current queue will be cleared. Save it first if you want to keep it.")){setSchedule([]);setActiveScheduleId(null);}}}
              onVerse={v=>void handleProjectRecentVerse(v)} onPin={handleTogglePinRecentVerse}
              onSong={async id=>{const custom=customSongs.find(s=>s.id===id);const detail=custom?customSongToDetail(custom):await fetchSongDetailOfflineAware(id);setActiveScheduleId(`song-${id}`);setEditingSlides(false);setProjectorState(prev=>({...prev,...buildProjectorSongPatch(detail),mode:"live",updatedAt:nextMonotonicTimestamp(prev.updatedAt)}));saveSongUsageLog(appendSongUsageLog(loadSongUsageLog(),{songId:id,title:detail.title,nativeTitle:detail.nativeTitle||"",key:detail.key||""}));setLeftTab("cues");}}
              scenes={<LiveScenesStrip isMl={isMl} builtInScenes={BUILT_IN_LIVE_SCENES} customScenes={customScenes} activeSceneId={activeSceneId}
                onApplyScene={scene=>{setActiveSceneId(scene.id);updateState(prev=>applyLiveSceneMacro(prev,scene),true);}}
                onSaveCurrentScene={label=>{const scene: LiveSceneMacro={id:crypto.randomUUID(),label,labelMl:label,patch:extractLiveScenePatch(projectorStateRef.current)};setCustomScenes(prev=>[...prev,scene]);setActiveSceneId(scene.id);}}
                onDeleteCustomScene={id=>{setCustomScenes(prev=>prev.filter(s=>s.id!==id));setActiveSceneId(curr=>curr===id?null:curr);}}
              />}
            /></SbnLiveHome></div>}
            {leftTab === "cues" && (
              <>
                {editingSlides ? (
                  <div
                    data-testid="projector-slide-editor-panel"
                    className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-y-auto"
                  >
                    <p className="text-xs text-zinc-400">
                      {isMl
                        ? "സ്ലൈഡുകൾ തിരുത്തുക (ഒഴിഞ്ഞ വരി പുതിയ സ്ലൈഡ് തുടങ്ങും):"
                        : "Edit live slide text below (separate slides with a blank line):"}
                    </p>
                    <div className="flex-1 min-h-[200px] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <textarea
                        value={editPrimaryDraft}
                        onChange={(e) => setEditPrimaryDraft(e.target.value)}
                        aria-label="Edit primary slides"
                        className="h-full min-h-[180px] w-full rounded-lg border border-white/[0.1] bg-[#0d0d10] p-3 text-xs sm:text-sm text-white scripture-ml focus:border-[#d4b47b]/70 focus:outline-none"
                      />
                      <textarea
                        value={editSecondaryDraft}
                        onChange={(e) => setEditSecondaryDraft(e.target.value)}
                        aria-label="Edit secondary slides"
                        placeholder="Optional secondary language / Manglish slides..."
                        className="h-full min-h-[180px] w-full rounded-lg border border-white/[0.1] bg-[#0d0d10] p-3 text-xs sm:text-sm text-zinc-200 focus:border-[#d4b47b]/70 focus:outline-none"
                      />
                    </div>
                    <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        data-testid="projector-smart-split-btn"
                        onClick={() => {
                          setEditPrimaryDraft(
                            smartSplitLyricsToSlides(editPrimaryDraft, 4).join("\n\n")
                          );
                          if (editSecondaryDraft.trim()) {
                            setEditSecondaryDraft(
                              smartSplitLyricsToSlides(editSecondaryDraft, 4).join("\n\n")
                            );
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4b47b]/35 bg-[#d4b47b]/10 px-3 py-1.5 text-xs font-semibold text-[#f0dec0] hover:bg-[#d4b47b]/20 cursor-pointer transition-colors"
                      >
                        <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isMl ? "വരികൾ സ്വയം വിഭജിക്കുക" : "Auto-Split Dense Slides"}
                        </span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingSlides(false)}
                          className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.06] cursor-pointer"
                        >
                          {isMl ? "റദ്ദാക്കുക" : "Cancel"}
                        </button>
                        <button
                          type="button"
                          data-testid="projector-save-slides-btn"
                          onClick={handleSaveSlideEdits}
                          className="rounded-lg bg-[#d4b47b] px-4 py-1.5 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer transition-colors"
                        >
                          {isMl ? "അപ്ഡേറ്റ് ചെയ്യുക" : "Apply Live Edits"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Core Subject & Recent Verses Strip */}
                    <ProjectorRecentVersesStrip
                      locale={locale}
                      items={recentVerses}
                      activeVerseId={activeRecentVerseId}
                      livePinCandidate={livePinCandidate}
                      loadingVerseId={loadingRecentVerseId}
                      variant="live-cues"
                      onProjectVerse={(entry) => void handleProjectRecentVerse(entry)}
                      onOpenChapter={handleOpenRecentVerseChapter}
                      onQueueVerse={(entry) => void handleQueueRecentVerse(entry)}
                      onTogglePin={handleTogglePinRecentVerse}
                      onPinLiveVerse={handlePinLiveVerse}
                      onRemove={handleRemoveRecentVerse}
                      onClearUnpinned={handleClearUnpinnedRecentVerses}
                    />

                    {/* Music Director Live Bar (Key Transpose / Capo / Tap Tempo BPM) */}
                    {projectorState.contentKind === "song" && totalSlides > 0 && (
                      <div
                        data-testid="studio-music-bar"
                        className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-[#12100b]/90 px-3 py-1.5 text-[11px]"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 font-bold text-[#f0d8a8]">
                            <Music2 className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                            <span>Key: {effectiveSongKey || "—"}</span>
                          </span>
                          <div className="inline-flex items-center rounded-md border border-white/10 bg-black/40">
                            <button
                              type="button"
                              data-testid="studio-transpose-down-btn"
                              aria-label="Transpose key down"
                              onClick={() =>
                                updateState((p) => ({
                                  ...p,
                                  transposeSteps: Math.max(-6, (p.transposeSteps || 0) - 1),
                                }))
                              }
                              className="p-1 text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <span className="px-1.5 font-mono-tabular text-zinc-300">
                              {(projectorState.transposeSteps || 0) > 0
                                ? `+${projectorState.transposeSteps}`
                                : projectorState.transposeSteps || 0}
                            </span>
                            <button
                              type="button"
                              data-testid="studio-transpose-up-btn"
                              aria-label="Transpose key up"
                              onClick={() =>
                                updateState((p) => ({
                                  ...p,
                                  transposeSteps: Math.min(6, (p.transposeSteps || 0) + 1),
                                }))
                              }
                              className="p-1 text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="inline-flex items-center rounded-md border border-white/10 bg-black/40">
                            <button
                              type="button"
                              aria-label="Decrease capo"
                              onClick={() =>
                                updateState((p) => ({
                                  ...p,
                                  songCapo: Math.max(0, (p.songCapo || 0) - 1),
                                }))
                              }
                              className="p-1 text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <span className="px-1.5 font-mono-tabular text-sky-200">
                              Capo {projectorState.songCapo || 0}
                              {capoShapeKey ? ` · ${capoShapeKey}` : ""}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase capo"
                              onClick={() =>
                                updateState((p) => ({
                                  ...p,
                                  songCapo: Math.min(7, (p.songCapo || 0) + 1),
                                }))
                              }
                              className="p-1 text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid="studio-tap-tempo-btn"
                            onClick={handleRecordTapTempo}
                            title="Tap repeatedly or press T to set song BPM"
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer transition-colors"
                          >
                            <Activity className="h-3 w-3" aria-hidden="true" />
                            <span>Tap Beat (T)</span>
                            {activeBpm && (
                              <span className="font-mono-tabular text-white ml-0.5">
                                {activeBpm} BPM
                              </span>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    <SongArrangementBar
                      open={arrangeOpen && totalSlides > 0}
                      isMl={isMl}
                      slides={projectorState.slides}
                      slidesSecondary={projectorState.slidesSecondary}
                      onApplyOrder={(rebuilt) => {
                        updateState(
                          (prev) => ({
                            ...prev,
                            slides: rebuilt.slides,
                            slidesSecondary: rebuilt.slidesSecondary,
                            slideIndex: 0,
                          }),
                          true
                        );
                        setArrangeOpen(false);
                      }}
                      onClose={() => setArrangeOpen(false)}
                    />

                    {/* Section Jump Map (Verse / Chorus / Bridge) */}
                    {sectionShortcuts.length > 0 && (
                      <div
                        data-testid="projector-section-jump-bar"
                        className={`shrink-0 flex items-center gap-1.5 text-[11px] ${
                          sectionShortcuts.length > 8 ||
                          projectorState.contentKind === "scripture"
                            ? "flex-nowrap overflow-x-auto pb-1 pr-1"
                            : "flex-wrap"
                        }`}
                      >
                        <span className="shrink-0 text-zinc-500 font-semibold uppercase tracking-[0.12em] mr-1">
                          Jump:
                        </span>
                        {sectionShortcuts.map((sec) => {
                          const isCurrentSec =
                            projectorState.mode === "live" && sec.slideIndex === safeSlideIndex;
                          return (
                            <button
                              key={`${sec.shortLabel}-${sec.slideIndex}`}
                              type="button"
                              onClick={() => handleGoToSlide(sec.slideIndex)}
                              className={`shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 font-mono-tabular font-bold cursor-pointer transition-colors ${
                                isCurrentSec
                                  ? "border-[#d4b47b] bg-[#d4b47b] text-[#14100b]"
                                  : sec.kind === "chorus"
                                    ? "border-[#d4b47b]/45 bg-[#d4b47b]/12 text-[#f0dec0] hover:bg-[#d4b47b]/25"
                                    : sec.kind === "bridge"
                                      ? "border-emerald-400/40 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/25"
                                      : "border-white/[0.1] bg-white/[0.04] text-zinc-200 hover:border-[#d4b47b]/40 hover:text-white"
                              }`}
                            >
                              {projectorState.contentKind === "scripture" &&
                              sec.kind === "verse"
                                ? sec.shortLabel
                                : `${sec.shortLabel} · ${sec.label}`}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div
                      className={`pr-1 flex flex-col ${
                        totalSlides === 0
                          ? "lg:flex-1 lg:min-h-0 lg:overflow-y-auto"
                          : "max-h-[380px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto"
                      }`}
                    >
                      {loadingSongId !== null && totalSlides === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 gap-2 text-xs text-zinc-300">
                          <Loader2 className="h-5 w-5 animate-spin text-[#d4b47b]" />
                          <span>
                            {isMl ? "ഗാന സ്ലൈഡുകൾ ലോഡ് ചെയ്യുന്നു..." : "Loading worship slides..."}
                          </span>
                        </div>
                      ) : totalSlides === 0 ? (
                        <SbnLiveLaunchpad
                          locale={locale}
                          isLight={isLight}
                          loadingRef={launchpadLoadingRef}
                          onOpenBible={() => setLeftTab("bible")}
                          onOpenSongs={() => setLeftTab("songs")}
                          onOpenNotes={() => setLeftTab("notes")}
                          onQuickProjectRef={(refStr) => void handleQuickProjectStarter(refStr)}
                        />
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 content-start p-0.5">
                          {Array.from({ length: totalSlides }, (_, idx) => {
                            const active = idx === safeSlideIndex && projectorState.mode === "live";
                            const isNext = idx === safeSlideIndex + 1;
                            const rawPrimary = projectorState.slides[idx]?.trim() || "";
                            const primary = stripChordProChords(rawPrimary);
                            const slideHasChords = hasChordProMarkers(rawPrimary);
                            const secondary = stripChordProChords(
                              projectorState.slidesSecondary[idx]?.trim() || ""
                            );
                            const secTag = slideSections[idx];

                            return (
                              <motion.button
                                key={idx}
                                type="button"
                                whileHover={{ y: -2 }}
                                whileTap={{ scale: 0.985 }}
                                data-testid={`projector-slide-card-${idx}`}
                                onClick={() => handleGoToSlide(idx)}
                                className={`group relative overflow-hidden text-left rounded-xl border p-3.5 transition-colors duration-150 cursor-pointer flex flex-col justify-start gap-2 ${
                                  active
                                    ? "border-[#d4b47b] bg-gradient-to-br from-[#1f1c14] via-[#121f1a] to-[#111520] sbn-slide-active-glow"
                                    : isNext
                                      ? "border-amber-400/35 bg-gradient-to-br from-[#1b1713] to-[#12151f] hover:border-amber-400/70"
                                      : "border-white/[0.08] bg-[#131823]/90 hover:border-sky-400/40 hover:bg-[#171e2c]"
                                }`}
                              >
                                {active && (
                                  <>
                                    <span aria-hidden="true" className="pointer-events-none absolute top-1 left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-emerald-400/80 rounded-tl-sm" />
                                    <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-emerald-400/80 rounded-tr-sm" />
                                    <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#d4b47b]/80 rounded-bl-sm" />
                                    <span aria-hidden="true" className="pointer-events-none absolute bottom-1 right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#d4b47b]/80 rounded-br-sm" />
                                  </>
                                )}
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`font-mono-tabular text-xs font-bold ${
                                        active
                                          ? "text-[#f0d8a8]"
                                          : isNext
                                            ? "text-amber-300/90"
                                            : "text-zinc-500 group-hover:text-sky-300"
                                      }`}
                                    >
                                      {String(idx + 1).padStart(2, "0")}
                                    </span>
                                    {secTag && secTag.kind !== "slide" && (
                                      <span
                                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                          secTag.kind === "chorus"
                                            ? "bg-[#d4b47b]/25 text-[#f2d7a4]"
                                            : secTag.kind === "bridge"
                                              ? "bg-emerald-500/20 text-emerald-200"
                                              : "bg-sky-500/18 text-sky-200"
                                        }`}
                                      >
                                        {secTag.shortLabel}
                                      </span>
                                    )}
                                    {slideHasChords && (
                                      <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#f4cb77]">
                                        Chords
                                      </span>
                                    )}
                                  </div>
                                  {active ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                                      <Zap className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                                      <span>LIVE</span>
                                    </span>
                                  ) : isNext ? (
                                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-300/90">
                                      NEXT
                                    </span>
                                  ) : null}
                                </div>
                                <div className="space-y-1.5">
                                  {primary && (
                                    <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-[#f7f4ee] scripture-ml line-clamp-4">
                                      {primary}
                                    </p>
                                  )}
                                  {secondary && (
                                    <p className="whitespace-pre-line text-xs leading-snug text-zinc-400 line-clamp-3">
                                      {secondary}
                                    </p>
                                  )}
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Transport Bar with Live Progress Bar */}
                {totalSlides > 0 && (
                  <div className="shrink-0 space-y-2.5 border-t border-white/[0.08] pt-2.5">
                    <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
                      <motion.div
                        className="h-full origin-left bg-gradient-to-r from-emerald-400 via-[#d4b47b] to-sky-400"
                        initial={false}
                        animate={{ scaleX: Math.min(1, (safeSlideIndex + 1) / Math.max(1, totalSlides)) }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid="projector-prev-slide-btn"
                          disabled={safeSlideIndex <= 0}
                          onClick={() => handleStepSlide(-1)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0a0e16] px-3.5 py-2 text-xs sm:text-sm font-semibold text-zinc-200 hover:border-sky-400/50 hover:text-white disabled:opacity-30 whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          <span>{isMl ? "മുമ്പത്തെ" : "Previous"}</span>
                        </button>

                        {safeSlideIndex > 0 && (
                          <button
                            type="button"
                            onClick={() => handleGoToSlide(0)}
                            title={isMl ? "ആദ്യ സ്ലൈഡിലേക്ക് (Home)" : "Return to Slide 1 (Home)"}
                            aria-label={isMl ? "ആദ്യ സ്ലൈഡിലേക്ക്" : "Return to first slide"}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0a0e16] text-zinc-400 hover:text-sky-200 hover:border-sky-400/45 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono-tabular text-xs sm:text-sm font-bold text-white tabular-nums">
                          {String(safeSlideIndex + 1).padStart(2, "0")}{" "}
                          <span className="text-zinc-500">/</span>{" "}
                          <span className="text-zinc-300">{String(totalSlides).padStart(2, "0")}</span>
                        </span>
                        {nextScheduleItem && (
                          <button
                            type="button"
                            onClick={() => handleProjectScheduleItem(nextScheduleItem)}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/[0.1] px-2.5 py-1.5 text-xs font-medium text-sky-100 hover:border-sky-400/65 whitespace-nowrap cursor-pointer transition-colors max-w-[200px] truncate"
                          >
                            <span className="truncate">
                              {isMl ? "അടുത്തത്:" : "Next:"}{" "}
                              {nextScheduleItem.kind === "song"
                                ? nextScheduleItem.song.nativeTitle || nextScheduleItem.song.title
                                : nextScheduleItem.kind === "scripture"
                                  ? nextScheduleItem.reference
                                  : nextScheduleItem.title}
                            </span>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        data-testid="projector-next-slide-btn"
                        disabled={safeSlideIndex >= totalSlides - 1}
                        onClick={() => handleStepSlide(1)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#d4b47b] via-[#e2c286] to-amber-400 px-4 py-2 text-xs sm:text-sm font-bold text-[#14100b] hover:from-[#e5c997] hover:to-amber-300 shadow-[0_6px_18px_-6px_rgba(212,180,123,0.5)] disabled:opacity-35 whitespace-nowrap cursor-pointer transition-all sbn-btn-sheen"
                      >
                        <span>{isMl ? "അടുത്ത സ്ലൈഡ്" : "Next Slide"}</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {leftTab === "songs" && (
              <ProjectorSongsBrowserTab
                locale={locale}
                activeSongId={projectorState.songId}
                customSongs={customSongs}
                onSaveCustomSong={(rec) => setCustomSongs((prev) => [rec, ...prev])}
                onDeleteCustomSong={(id) =>
                  setCustomSongs((prev) => prev.filter((c) => c.id !== id))
                }
                onGoLiveSong={handleGoLiveSong}
                onQueueSong={(summary) =>
                  handleAddScheduleItem(createSongScheduleItem(summary))
                }
                queuedSongIds={queuedSongIds}
              />
            )}

            {leftTab === "bible" && (
              <ProjectorBibleNavigator
                locale={locale}
                activeTitle={projectorState.songTitle}
                activeSlideIndex={safeSlideIndex}
                isScriptureActive={projectorState.contentKind === "scripture"}
                primaryVersionId={primaryBibleVersionId}
                secondaryVersionId={secondaryBibleVersionId}
                versesPerSlide={versesPerSlide}
                autoSyncLive={autoSyncBibleLive}
                selectedSlug={bibleNavSlug}
                selectedChapter={bibleNavChapter}
                onSelectLocation={(nextSlug, nextChapter) => {
                  setBibleNavSlug(nextSlug);
                  setBibleNavChapter(nextChapter);
                }}
                onChangeVersionPair={(p, s) => {
                  const normalized = normalizeProjectorVersionPair(p, s);
                  setPrimaryBibleVersionId(normalized.primaryVersionId);
                  setSecondaryBibleVersionId(normalized.secondaryVersionId);
                }}
                onChangeVersesPerSlide={setVersesPerSlide}
                onChangeAutoSyncLive={setAutoSyncBibleLive}
                onProjectScripture={(patch, slideIdx = 0, meta) => {
                  if (meta) setActiveScriptureMeta(meta);
                  const total = Math.max(
                    patch.slides?.length ?? 0,
                    patch.slidesSecondary?.length ?? 0
                  );
                  setProjectorState((prev) => ({
                    ...prev,
                    ...patch,
                    slideIndex: clampSlideIndex(slideIdx, total),
                    updatedAt: nextMonotonicTimestamp(prev.updatedAt),
                  }));
                }}
                onAddScheduleItem={handleAddScheduleItem}
                recentVerses={recentVerses}
                activeVerseId={activeRecentVerseId}
                livePinCandidate={livePinCandidate}
                loadingRecentVerseId={loadingRecentVerseId}
                onRecordRecentVerse={recordRecentVerse}
                onProjectRecentVerse={(entry) => void handleProjectRecentVerse(entry)}
                onTogglePinRecentVerse={handleTogglePinRecentVerse}
                onPinLiveVerse={handlePinLiveVerse}
                onRemoveRecentVerse={handleRemoveRecentVerse}
                onClearUnpinnedRecentVerses={handleClearUnpinnedRecentVerses}
                onQueueRecentVerse={(entry) => void handleQueueRecentVerse(entry)}
                onSendToStage={(cueText) =>
                  updateState((prev) => ({ ...prev, stageNote: cueText }))
                }
              />
            )}

            {leftTab === "notes" && (
              <ProjectorStageNotesTab
                locale={locale}
                currentStageNote={projectorState.stageNote || ""}
                onSendStageWhisper={(note) =>
                  updateState((prev) => ({
                    ...prev,
                    stageNote: note,
                  }))
                }
                onProjectCustom={(patch) => {
                  setProjectorState((prev) => ({
                    ...prev,
                    qrImageDataUrl: "",
                    qrLabel: "",
                    ...patch,
                    updatedAt: nextMonotonicTimestamp(prev.updatedAt),
                  }));
                  setLeftTab("cues");
                }}
                onAddScheduleItem={handleAddScheduleItem}
              />
            )}
          </div>
        </div>

        {/* Right Inspector: Reactive Cinema Monitor + 1-Click Screen Dock + Backdrops + Queue */}
        <aside className="contents lg:min-h-0 lg:flex lg:flex-col lg:gap-3.5 lg:overflow-hidden">
          {/* 1. Live Output Monitor + 1-Click Screen Dock + Up Next + Backdrops */}
          <div
            className={`order-1 lg:order-none rounded-2xl border bg-[#0e121b]/95 overflow-hidden shrink-0 transition-shadow duration-300 ${
              projectorState.mode === "live"
                ? "border-emerald-400/30 sbn-monitor-frame-live"
                : projectorState.mode === "black"
                  ? "border-rose-400/35 sbn-monitor-frame-black"
                  : projectorState.mode === "logo"
                    ? "border-violet-400/35 sbn-monitor-frame-logo"
                    : "border-[#d4b47b]/35 sbn-monitor-frame-clear"
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0b0f17] px-3.5 py-2 text-xs">
              <div className="inline-flex items-center gap-1.5">
                <Monitor
                  className={`h-3.5 w-3.5 ${
                    projectorState.mode === "live"
                      ? "text-emerald-400"
                      : projectorState.mode === "black"
                        ? "text-rose-400"
                        : projectorState.mode === "logo"
                          ? "text-violet-300"
                          : "text-[#e5c990]"
                  }`}
                  aria-hidden="true"
                />
                <span className="font-bold text-white">
                  {isMl ? "തത്സമയ പ്രദർശനം" : "Live Output"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {autoLoopSeconds > 0 && (
                  <span className="font-mono-tabular text-[11px] font-semibold text-sky-300">
                    Loop {autoLoopSeconds}s
                  </span>
                )}
                <span
                  className={`rounded px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em] ${
                    projectorState.mode === "live"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : projectorState.mode === "black"
                        ? "bg-rose-500/20 text-rose-300"
                        : projectorState.mode === "logo"
                          ? "bg-violet-500/20 text-violet-200"
                          : "bg-[#d4b47b]/20 text-[#f2d7a4]"
                  }`}
                >
                  {projectorState.mode}
                </span>
              </div>
            </div>

            <div className="relative p-3 pb-2 bg-[#06090f]/80">
              <div className="relative">
                <div className="sbn-live-keep-dark relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.12] bg-black shadow-xl">
                  <ProjectorScreen state={projectorState} embedded />
                </div>
                <span aria-hidden="true" className="pointer-events-none absolute -top-1 -left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-white/40 rounded-tl-sm" />
                <span aria-hidden="true" className="pointer-events-none absolute -top-1 -right-1 h-2.5 w-2.5 border-t-2 border-r-2 border-white/40 rounded-tr-sm" />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 -left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-white/40 rounded-bl-sm" />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 -right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-white/40 rounded-br-sm" />
              </div>
            </div>

            {/* 1-Click Output Quick-Switch Dock */}
            {showOutputDock && (
              <div
                data-testid="output-quick-switch-dock"
                className="grid grid-cols-5 gap-1 px-3 pb-2.5 bg-[#06090f]/80"
              >
                {(
                  [
                    {
                      key: "projector" as const,
                      label: "Hall",
                      Icon: Monitor,
                      href: outputPath,
                      cls: "border-[#d4b47b]/30 bg-[#d4b47b]/[0.09] text-[#f0d8a8] hover:border-[#d4b47b]/75 hover:bg-[#d4b47b]/[0.18]",
                    },
                    {
                      key: "stage" as const,
                      label: "Stage",
                      Icon: Tv,
                      href: stageOutputPath,
                      cls: "border-emerald-400/30 bg-emerald-500/[0.09] text-emerald-200 hover:border-emerald-400/75 hover:bg-emerald-500/[0.18]",
                    },
                    {
                      key: "md" as const,
                      label: "MD",
                      Icon: Music2,
                      href: mdOutputPath,
                      cls: "border-amber-400/30 bg-amber-500/[0.09] text-amber-200 hover:border-amber-400/75 hover:bg-amber-500/[0.18]",
                    },
                    {
                      key: "broadcast" as const,
                      label: "OBS",
                      Icon: Radio,
                      href: broadcastOutputPath,
                      cls: "border-violet-400/30 bg-violet-500/[0.09] text-violet-200 hover:border-violet-400/75 hover:bg-violet-500/[0.18]",
                    },
                    {
                      key: "remote" as const,
                      label: "Remote",
                      Icon: Smartphone,
                      href: remoteControlPath,
                      cls: "border-sky-400/30 bg-sky-500/[0.09] text-sky-200 hover:border-sky-400/75 hover:bg-sky-500/[0.18]",
                    },
                  ]
                ).map(({ key, label, Icon, href, cls }) => (
                  <a
                    key={key}
                    href={href}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    data-testid={`output-dock-${key}-link`}
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        handleOpenOutputView(key, key === "projector");
                      }
                    }}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold transition-colors whitespace-nowrap ${cls}`}
                  >
                    <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </a>
                ))}
              </div>
            )}

            {/* Hairline Up Next Strip */}
            <div className="border-t border-white/[0.08] px-3.5 py-2 text-xs bg-[#0d111a]/70">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-zinc-400 truncate">
                  {hasUpNextSlide
                    ? isMl
                      ? `അടുത്ത സ്ലൈഡ് · ${upNextSlideIndex + 1}`
                      : `Up Next · Slide ${String(upNextSlideIndex + 1).padStart(2, "0")}`
                    : isScriptureLive
                      ? preloadedNextVerse
                        ? isMl
                          ? `അടുത്തത് · ${preloadedNextVerse.referenceMl}`
                          : `Up Next · ${preloadedNextVerse.referenceEn}`
                        : nextVerseAtBookEnd
                          ? isMl
                            ? "പുസ്തകത്തിന്റെ അവസാനം"
                            : "End of Book"
                          : isMl
                            ? "അടുത്ത വാക്യം"
                            : "Up Next"
                      : isMl
                        ? "കാത്തിരിക്കുന്നു"
                        : totalSlides === 0
                          ? "Standby"
                          : "Final Slide"}
                </span>
                {showNextVerseAction && (
                  <button
                    type="button"
                    data-testid="output-next-verse-btn"
                    disabled={
                      nextVerseLoading ||
                      (!hasUpNextSlide && (nextVerseAtBookEnd || !activeLiveScripture))
                    }
                    onClick={() => void handleAdvanceNextVerse()}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 hover:text-emerald-200 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {nextVerseLoading && (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {isScriptureLive
                        ? isMl
                          ? "അടുത്ത വാക്യം →"
                          : "Next Verse →"
                        : isMl
                          ? "പോകുക →"
                          : "Advance →"}
                    </span>
                  </button>
                )}
              </div>
              {hasUpNextSlide ? (
                <p className="mt-0.5 text-[11px] text-zinc-100 line-clamp-1 whitespace-pre-line scripture-ml">
                  {upNextPrimary}
                </p>
              ) : preloadedNextVerse ? (
                <p className="mt-0.5 text-[11px] text-zinc-100 line-clamp-1 scripture-ml">
                  {preloadedNextVerse.slidePrimary}
                </p>
              ) : nextScheduleItem ? (
                <button
                  type="button"
                  onClick={() => handleProjectScheduleItem(nextScheduleItem)}
                  className="mt-0.5 text-[11px] font-semibold text-[#e8d2a8] hover:underline text-left cursor-pointer truncate block w-full"
                >
                  {isMl ? "അടുത്ത ഇനം:" : "Queue Next:"}{" "}
                  {nextScheduleItem.kind === "song"
                    ? nextScheduleItem.song.nativeTitle || nextScheduleItem.song.title
                    : nextScheduleItem.kind === "scripture"
                      ? nextScheduleItem.reference
                      : nextScheduleItem.title}{" "}
                  →
                </button>
              ) : (
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {totalSlides === 0
                    ? isMl
                      ? "ബൈബിളിൽ നിന്നോ ഗാനങ്ങളിൽ നിന്നോ തിരഞ്ഞെടുക്കുക."
                      : "Pick a verse or song to go live."
                    : nextVerseAtBookEnd
                      ? isMl
                        ? "ഈ പുസ്തകത്തിന്റെ അവസാന വാക്യമാണിത്."
                        : "Final verse of this book."
                      : isMl
                        ? "ഈ ഇനത്തിന്റെ അവസാന സ്ലൈഡിലാണ്."
                        : "End of current item."}
                </p>
              )}
            </div>

            {/* 1-Click Favorite Backdrop Strip + Expand All */}
            {showBackdropStrip && (
              <div
                data-testid="live-output-backdrop-strip"
                className="border-t border-white/[0.08] px-3.5 py-2.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-zinc-400 truncate">
                    {isMl ? "പശ്ചാത്തലം:" : "Backdrop:"}{" "}
                    <strong className="font-semibold text-white">
                      {isMl ? activeBackdropInfo?.labelMl : activeBackdropInfo?.labelEn}
                    </strong>
                  </span>
                  <button
                    type="button"
                    data-testid="projector-backdrop-toggle-btn"
                    aria-expanded={backdropsExpanded}
                    onClick={() => setBackdropsExpanded((o) => !o)}
                    className="inline-flex items-center gap-0.5 font-semibold text-violet-300 hover:text-violet-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{backdropsExpanded ? (isMl ? "കുറവ്" : "Less") : isMl ? "എല്ലാം" : "More"}</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform ${backdropsExpanded ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div
                  role="group"
                  aria-label={isMl ? "പ്രൊജക്ടർ പശ്ചാത്തലം" : "Projector backdrop theme"}
                  className="sbn-live-keep-dark grid grid-cols-6 gap-1.5"
                >
                  {(backdropsExpanded ? PROJECTOR_BACKDROPS : PROJECTOR_BACKDROPS.slice(0, 6)).map(
                    (b) => {
                      const selected = projectorState.backdrop === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          title={isMl ? b.labelMl : b.labelEn}
                          aria-label={isMl ? b.labelMl : b.labelEn}
                          aria-pressed={selected}
                          onClick={() =>
                            updateState((p) => ({ ...p, backdrop: b.id as ProjectorBackdropId }))
                          }
                          className={`group relative aspect-video w-full overflow-hidden rounded-md border ${b.swatchClass} cursor-pointer transition-all ${
                            selected
                              ? "ring-2 ring-[#d4b47b] border-transparent scale-[1.03] shadow-[0_0_12px_-2px_rgba(212,180,123,0.65)]"
                              : "opacity-80 hover:opacity-100 hover:scale-[1.04] border-white/15"
                          }`}
                        >
                          {b.image && (
                            <img
                              src={b.image}
                              alt=""
                              aria-hidden="true"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                          )}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            )}

            {showLiveScenesStrip && (
              <LiveScenesStrip
                isMl={isMl}
                builtInScenes={BUILT_IN_LIVE_SCENES}
                customScenes={customScenes}
                activeSceneId={activeSceneId}
                onApplyScene={(scene) => {
                  setActiveSceneId(scene.id);
                  updateState((prev) => applyLiveSceneMacro(prev, scene), true);
                }}
                onSaveCurrentScene={(label) => {
                  const newScene: LiveSceneMacro = {
                    id: `custom-${Date.now()}`,
                    label,
                    labelMl: label,
                    patch: extractLiveScenePatch(projectorStateRef.current),
                  };
                  setCustomScenes((prev) => [...prev, newScene]);
                  setActiveSceneId(newScene.id);
                }}
                onDeleteCustomScene={(id) => {
                  setCustomScenes((prev) => prev.filter((s) => s.id !== id));
                  setActiveSceneId((curr) => (curr === id ? null : curr));
                }}
              />
            )}
          </div>

          {/* 2. Rich Multi-Accent Unified Worship Schedule Queue */}
          <div
            data-testid="projector-schedule-panel"
            className="sbn-live-queue-panel order-3 lg:order-none flex flex-col rounded-2xl border border-white/[0.1] bg-[#0e121b]/95 shadow-[0_14px_38px_-16px_rgba(0,0,0,0.75)] overflow-hidden shrink-0 lg:flex-1 lg:min-h-[180px]"
          >
            <div className="sbn-live-queue-header shrink-0 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-gradient-to-r from-[#121724] via-[#0e121b] to-[#151320] px-3.5 py-2 text-xs">
              <div className="inline-flex items-center gap-2 min-w-0">
                <ListPlus className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span className="font-bold text-white truncate">
                  {isMl ? `ആരാധന ക്രമം (${schedule.length})` : `Service Queue (${schedule.length})`}
                </span>
                {activePlanSummary && (
                  <span className="hidden xl:inline-flex items-center rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 truncate max-w-[115px]">
                    {activePlanSummary.sectionLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  data-testid="load-sunday-template-btn"
                  onClick={handleLoadSundayTemplate}
                  title={isMl ? "സൺഡേ സർവീസ് പ്ലാൻ ചേർക്കുക" : "Load ready-to-run Sunday service template"}
                  className="rounded-md border border-sky-400/30 bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-500/22 cursor-pointer transition-colors"
                >
                  {isMl ? "+ സൺഡേ" : "+ Sunday Plan"}
                </button>
                <input
                  ref={scheduleImportInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportScheduleFile}
                  className="hidden"
                  aria-label="Import worship schedule JSON"
                />
                <button
                  type="button"
                  onClick={() => scheduleImportInputRef.current?.click()}
                  title={isMl ? "ഷെഡ്യൂൾ ഇംപോർട്ട് ചെയ്യുക" : "Import schedule (.json)"}
                  aria-label={isMl ? "ഷെഡ്യൂൾ ഇംപോർട്ട്" : "Import schedule"}
                  className="rounded-md p-1 text-zinc-400 hover:bg-sky-500/15 hover:text-sky-200 cursor-pointer transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={schedule.length === 0}
                  onClick={handleExportSchedule}
                  title={isMl ? "ഷെഡ്യൂൾ എക്സ്പോർട്ട് ചെയ്യുക" : "Export schedule (.json)"}
                  aria-label={isMl ? "ഷെഡ്യൂൾ എക്സ്പോർട്ട്" : "Export schedule"}
                  className="rounded-md p-1 text-zinc-400 hover:bg-sky-500/15 hover:text-sky-200 disabled:opacity-30 cursor-pointer transition-colors"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {!isInSetlist && onAddCurrentToSetlist && (
                  <button
                    type="button"
                    onClick={onAddCurrentToSetlist}
                    className="text-[11px] font-bold text-[#e8d2a8] hover:text-white cursor-pointer pl-1.5"
                  >
                    {isMl ? "+ ഇപ്പോഴത്തേത്" : "+ Current"}
                  </button>
                )}
              </div>
            </div>

            {scheduleImportStatus && (
              <div className="border-b border-white/[0.07] bg-emerald-500/12 px-3.5 py-1.5 text-[11px] text-emerald-200">
                {scheduleImportStatus}
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.06]">
              {schedule.length === 0 ? (
                <div className="h-full min-h-[140px] flex flex-col items-center justify-center gap-3 px-5 py-5 text-center bg-[radial-gradient(ellipse_at_50%_0%,rgba(56,189,248,0.08),transparent_65%)]">
                  <div className="space-y-1.5">
                    <span className="mx-auto inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
                      <ListPlus className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="text-xs text-zinc-300 max-w-[240px] leading-relaxed">
                      {isMl
                        ? "സഭാ ആരാധനയ്ക്കായി ബൈബിൾ ഭാഗങ്ങളും ഗാനങ്ങളും ഇവിടെ ചേർക്കുക."
                        : "Build your service order by queueing Scripture, songs, or notes."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLeftTab("bible")}
                      className="rounded-lg border border-[#d4b47b]/35 bg-[#d4b47b]/12 px-2.5 py-1 text-[11px] font-semibold text-[#f0d8a8] hover:bg-[#d4b47b]/22 cursor-pointer transition-colors"
                    >
                      + Bible
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftTab("songs")}
                      className="rounded-lg border border-sky-400/35 bg-sky-500/12 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/22 cursor-pointer transition-colors"
                    >
                      + Song
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftTab("notes")}
                      className="rounded-lg border border-amber-400/35 bg-amber-500/12 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/22 cursor-pointer transition-colors"
                    >
                      + Note
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSundayTemplate}
                      className="rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/22 cursor-pointer transition-colors"
                    >
                      + Sunday Plan
                    </button>
                  </div>
                </div>
              ) : (
                schedule.map((item, idx) => {
                  const isCurrent = item.id === activeScheduleId;
                  const label =
                    item.kind === "song"
                      ? item.song.nativeTitle || item.song.title
                      : item.kind === "scripture"
                        ? item.reference
                        : item.title;
                  const subLabel =
                    item.kind === "song"
                      ? item.song.nativeTitle && item.song.nativeTitle !== item.song.title
                        ? `Song · ${item.song.title}`
                        : `Song · ${item.song.slideCount} slides`
                      : item.kind === "scripture"
                        ? `Scripture · ${item.versionLabel}`
                        : `Note · ${item.slides.length} slides`;
                  const KindIcon =
                    item.kind === "scripture"
                      ? BookOpen
                      : item.kind === "custom"
                        ? FileText
                        : Music;
                  const iconTileCls =
                    item.kind === "scripture"
                      ? "border-[#d4b47b]/35 bg-[#d4b47b]/15 text-[#f0d8a8]"
                      : item.kind === "custom"
                        ? "border-amber-400/35 bg-amber-500/15 text-amber-300"
                        : "border-sky-400/35 bg-sky-500/15 text-sky-300";

                  return (
                    <div
                      key={item.id}
                      className={`sbn-live-queue-item group flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition-colors ${
                        isCurrent
                          ? "bg-gradient-to-r from-emerald-500/[0.14] via-[#d4b47b]/[0.1] to-transparent"
                          : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleProjectScheduleItem(item)}
                        className="min-w-0 flex-1 flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border shrink-0 ${iconTileCls}`}
                        >
                          <KindIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p
                              className={`truncate font-medium ${
                                isCurrent ? "text-[#faf6ef] font-semibold" : "text-zinc-200"
                              }`}
                            >
                              <span className="font-mono-tabular text-zinc-500 mr-1.5">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              {label}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0">
                            {item.sectionLabel && (
                              <span className="rounded bg-white/[0.08] px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider text-amber-200 shrink-0">
                                {item.sectionLabel}
                              </span>
                            )}
                            {typeof item.plannedMinutes === "number" && (
                              <span className="font-mono-tabular text-[10px] text-zinc-500 shrink-0">
                                {item.plannedMinutes}m
                              </span>
                            )}
                            <p className="truncate text-[11px] text-zinc-500">{subLabel}</p>
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveScheduleItem(item.id, "up")}
                          aria-label="Move schedule item up"
                          className="p-1 text-zinc-400 hover:text-white disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === schedule.length - 1}
                          onClick={() => handleMoveScheduleItem(item.id, "down")}
                          aria-label="Move schedule item down"
                          className="p-1 text-zinc-400 hover:text-white disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveScheduleItem(item)}
                          aria-label="Remove from schedule"
                          className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Quick Find / Bible Verse / Custom Slide Modal */}
      {quickFindOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isMl ? "പ്രൊജക്ടർ ക്വിക്ക് സ്വിച്ചർ" : "Quick Projector Switcher"}
          data-testid="projector-quick-find-modal"
          className="fixed inset-0 z-[65] flex items-start justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-5 pt-4 sm:pt-8"
        >
          <div className="w-full max-w-5xl rounded-2xl border border-white/[0.14] bg-[#141418] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#111114] px-3 sm:px-6 py-2.5 sm:py-3">
              <div className="inline-flex items-center rounded-xl border border-white/[0.1] bg-[#0d0d10] p-1 min-w-0 overflow-x-auto">
                {(
                  [
                    { id: "songs", en: "Songs (4,936)", ml: "ഗാനങ്ങൾ", Icon: Music },
                    { id: "bible", en: "Bible Verse", ml: "ബൈബിൾ വാക്യം", Icon: BookOpen },
                    { id: "custom", en: "Custom Slide", ml: "പ്രത്യേക സ്ലൈഡ്", Icon: FileText },
                  ] as const
                ).map(({ id, en, ml, Icon }) => {
                  const active = quickTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`quick-tab-${id}`}
                      onClick={() => setQuickTab(id)}
                      className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-lg px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? "bg-[#d4b47b] text-[#09090b]"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                      <span>{isMl ? ml : en}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setQuickFindOpen(false)}
                aria-label="Close quick switcher"
                className="inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {quickTab === "songs" && (
                <>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 h-5 w-5 sm:h-6 sm:w-6 text-[#d4b47b]"
                      aria-hidden="true"
                    />
                    <input
                      ref={quickSearchInputRef}
                      type="text"
                      data-testid="quick-song-search-input"
                      value={quickSongQuery}
                      onChange={(e) => setQuickSongQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          if (quickSongBibleRef) {
                            e.preventDefault();
                            void projectQuickBibleJumpTarget(quickSongBibleRef);
                          } else if (quickSongResults.length > 0) {
                            e.preventDefault();
                            void handleGoLiveSong(quickSongResults[0]);
                            setQuickFindOpen(false);
                          }
                        }
                      }}
                      placeholder={
                        isMl
                          ? "ഗാനം, Manglish, അല്ലെങ്കിൽ ബൈബിൾ വാക്യം (John 3:16)..."
                          : "Search songs, Manglish, or Bible ref (Romans 8:28)..."
                      }
                      className="w-full rounded-2xl border-2 border-[#d4b47b]/35 bg-[#0a0b0f] pl-12 sm:pl-14 pr-12 sm:pr-14 py-4 sm:py-5 text-base sm:text-xl font-medium text-white placeholder:text-zinc-500 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.9)] focus:border-[#d4b47b] focus:ring-2 focus:ring-[#d4b47b]/25 focus:outline-none transition-colors"
                    />
                    {quickSongQuery && (
                      <button
                        type="button"
                        onClick={() => setQuickSongQuery("")}
                        aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear song search"}
                        className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {quickSongBibleRef && (
                    <div
                      data-testid="quick-find-bible-jump-banner"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d4b47b]/45 bg-[#d4b47b]/12 px-4 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BookOpen className="h-4 w-4 text-[#d4b47b] shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#faf6ef] truncate">
                            {isMl ? quickSongBibleRef.book.nameMl : quickSongBibleRef.book.nameEn}{" "}
                            {quickSongBibleRef.chapter}
                            {quickSongBibleRef.verse
                              ? `:${quickSongBibleRef.verse}${
                                  quickSongBibleRef.endVerse ? `-${quickSongBibleRef.endVerse}` : ""
                                }`
                              : ""}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {isMl ? "ബൈബിൾ പ്രൊജക്ഷൻ · Enter അമർത്തുക" : "Bible Passage · Press Enter to Go Live"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="quick-find-bible-jump-go-btn"
                        disabled={bibleLoading}
                        onClick={() => void projectQuickBibleJumpTarget(quickSongBibleRef)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4b47b] px-3.5 py-2 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {bibleLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        )}
                        <span>{isMl ? "പ്രൊജക്ട്" : "Go Live"}</span>
                      </button>
                    </div>
                  )}

                  {quickSongLoading ? (
                    <div className="flex items-center justify-center py-10 text-sm text-zinc-400 gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#d4b47b]" />
                      <span>{isMl ? "തിരയുന്നു..." : "Searching archive..."}</span>
                    </div>
                  ) : quickSongResults.length === 0 ? (
                    !quickSongBibleRef && (
                      <p className="py-10 text-center text-sm text-zinc-400">
                        {isMl ? "ഗാനങ്ങളൊന്നും കണ്ടെത്തിയില്ല." : "No matching songs found."}
                      </p>
                    )
                  ) : (
                    <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0d0d10] max-h-[52vh] overflow-y-auto">
                      {quickSongResults.map((item) => {
                        const queued = setlist.some((s) => s.id === item.id);
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-4 py-3 text-xs sm:text-sm hover:bg-white/[0.04]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-zinc-100 scripture-ml">
                                {item.nativeTitle || item.title}
                              </p>
                              {item.matchedLine && quickSongQuery.trim() && (
                                <p className="truncate text-xs text-[#f0dec0]/85 scripture-ml">
                                  {findHighlightedParts(
                                    item.matchedLine,
                                    quickSongQuery.trim(),
                                    hasMalayalamChars(item.matchedLine) ? "ml" : "en"
                                  ).map((seg, i) =>
                                    seg.highlight ? (
                                      <mark key={i} className="rounded bg-[#d4b47b]/25 px-0.5 text-[#f0dec0]">
                                        {seg.text}
                                      </mark>
                                    ) : (
                                      <span key={i}>{seg.text}</span>
                                    )
                                  )}
                                </p>
                              )}
                              <p className="truncate text-[11px] sm:text-xs text-zinc-400">
                                {item.nativeTitle && item.nativeTitle !== item.title
                                  ? `${item.title} · `
                                  : ""}
                                {isMl ? item.categoryLabelMl : item.categoryLabelEn} ·{" "}
                                {item.slideCount} slides
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {onAddSongToSetlist && (
                                <button
                                  type="button"
                                  disabled={queued}
                                  onClick={() => onAddSongToSetlist(item)}
                                  className="rounded-lg border border-white/[0.1] px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#d4b47b]/60 disabled:opacity-45 cursor-pointer"
                                >
                                  {queued ? (isMl ? "ചേർത്തു" : "Queued") : isMl ? "+ ക്രമം" : "+ Queue"}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  void handleGoLiveSong(item);
                                  setQuickFindOpen(false);
                                }}
                                className="rounded-lg bg-[#d4b47b] px-3 py-1.5 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer"
                              >
                                {isMl ? "പ്രൊജക്ട്" : "Go Live"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {quickTab === "bible" && (
                <div className="space-y-4">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 h-5 w-5 sm:h-6 sm:w-6 text-[#d4b47b]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      data-testid="quick-bible-ref-input"
                      value={bibleQuery}
                      onChange={(e) => {
                        setBibleError(null);
                        setBibleQuery(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void handleProjectBiblePassage();
                      }}
                      placeholder="John 3:16, love, sneham, nalla idayan..."
                      aria-label="Bible verse reference or keyword search"
                      className="w-full rounded-2xl border-2 border-[#d4b47b]/35 bg-[#0a0b0f] pl-12 sm:pl-14 pr-12 sm:pr-14 py-4 sm:py-5 text-base sm:text-xl font-medium text-white placeholder:text-zinc-500 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.9)] focus:border-[#d4b47b] focus:ring-2 focus:ring-[#d4b47b]/25 focus:outline-none transition-colors"
                    />
                    {bibleQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setBibleError(null);
                          setBibleQuery("");
                        }}
                        aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear Bible search"}
                        className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <ProjectorRecentVersesStrip
                    locale={locale}
                    items={recentVerses}
                    activeVerseId={activeRecentVerseId}
                    livePinCandidate={livePinCandidate}
                    loadingVerseId={loadingRecentVerseId}
                    variant="quick-find"
                    onProjectVerse={(entry) => void handleProjectRecentVerse(entry)}
                    onOpenChapter={(entry) => {
                      handleOpenRecentVerseChapter(entry);
                      setQuickFindOpen(false);
                    }}
                    onQueueVerse={(entry) => void handleQueueRecentVerse(entry)}
                    onTogglePin={handleTogglePinRecentVerse}
                    onPinLiveVerse={handlePinLiveVerse}
                    onRemove={handleRemoveRecentVerse}
                    onClearUnpinned={handleClearUnpinnedRecentVerses}
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    {POPULAR_VERSES.map((refStr) => (
                      <button
                        key={refStr}
                        type="button"
                        onClick={() => {
                          setBibleQuery(refStr);
                          handleProjectBiblePassage(refStr);
                        }}
                        className="rounded-lg border border-white/[0.1] bg-[#0d0d10] px-2.5 py-1 text-xs font-medium text-[#f0dec0] hover:border-[#d4b47b]/60 cursor-pointer transition-colors"
                      >
                        {refStr}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span>{isMl ? "ശ്രമിക്കാം:" : "Try:"}</span>
                    {QUICK_VERSE_SEARCH_SUGGESTIONS.slice(0, 4).map((s) => (
                      <button
                        key={s.query}
                        type="button"
                        onClick={() => {
                          setBibleError(null);
                          setBibleQuery(s.query);
                        }}
                        className="text-[#d4b47b] hover:text-[#f0dec0] hover:underline cursor-pointer"
                      >
                        {isMl ? s.labelMl : s.labelEn}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#0e0e12] p-3">
                    <ProjectorBibleVersionControls
                      locale={locale}
                      primaryVersionId={primaryBibleVersionId}
                      secondaryVersionId={secondaryBibleVersionId}
                      onChangePair={(p, s) => void applyBibleVersionPair(p, s)}
                      compact
                    />
                  </div>

                  {!parsePassageRefOrRange(bibleQuery.trim(), CANON_66) &&
                    bibleQuery.trim().length >= 2 && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#0d0d10] max-h-[42vh] overflow-y-auto divide-y divide-white/[0.06]">
                        {quickBibleSearching ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-xs text-zinc-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#d4b47b]" />
                            <span>Searching Bible verses...</span>
                          </div>
                        ) : quickBibleSearchResults.length === 0 ? (
                          <p className="py-5 text-center text-xs text-zinc-400">
                            No matching verses found for &ldquo;{bibleQuery}&rdquo;.
                          </p>
                        ) : (
                          <>
                            <div className="px-3 py-1.5 text-[11px] font-semibold text-[#d4b47b] bg-[#111114]">
                              {quickBibleSearchTotal} matching verses (top {quickBibleSearchResults.length})
                            </div>
                            {quickBibleSearchResults.map((hit) => {
                              const mlParts = findHighlightedParts(hit.textMl, bibleQuery, "ml");
                              const enParts = findHighlightedParts(hit.textEn, bibleQuery, "en");
                              return (
                                <button
                                  key={hit.verseKey}
                                  type="button"
                                  onClick={() => projectSingleBibleHit(hit)}
                                  className="w-full text-left px-3 py-2 hover:bg-white/[0.04] cursor-pointer space-y-1 transition-colors"
                                >
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-bold text-[#d4b47b]">
                                      {hit.referenceEn} · {hit.referenceMl}
                                    </span>
                                    <span className="text-[11px] font-semibold text-[#f0dec0]">
                                      Go Live →
                                    </span>
                                  </div>
                                  {hit.textMl && (
                                    <p className="text-xs text-zinc-100 line-clamp-2 scripture-ml">
                                      {mlParts.map((seg, i) =>
                                        seg.highlight ? (
                                          <mark key={i} className="rounded bg-[#d4b47b]/25 px-0.5 text-[#f0dec0]">
                                            {seg.text}
                                          </mark>
                                        ) : (
                                          <span key={i}>{seg.text}</span>
                                        )
                                      )}
                                    </p>
                                  )}
                                  {hit.textEn && (
                                    <p className="text-[11px] text-zinc-400 line-clamp-1">
                                      {enParts.map((seg, i) =>
                                        seg.highlight ? (
                                          <mark key={i} className="rounded bg-[#d4b47b]/25 px-0.5 text-[#f0dec0]">
                                            {seg.text}
                                          </mark>
                                        ) : (
                                          <span key={i}>{seg.text}</span>
                                        )
                                      )}
                                    </p>
                                  )}
                                </button>
                              );
                            })}
                          </>
                        )}
                      </div>
                    )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-xs text-zinc-300">
                      <span>{isMl ? "ഒരു സ്ലൈഡിൽ വാക്യങ്ങൾ:" : "Verses per slide:"}</span>
                      {([1, 2] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setVersesPerSlide(cnt)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                            versesPerSlide === cnt
                              ? "border-[#d4b47b]/70 bg-[#d4b47b]/20 text-[#f0dec0]"
                              : "border-white/[0.1] text-zinc-400 hover:text-white"
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      data-testid="quick-project-bible-btn"
                      disabled={bibleLoading}
                      onClick={() => handleProjectBiblePassage()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4b47b] px-4 py-2 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      {bibleLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>{isMl ? "വാക്യം പ്രൊജക്ട് ചെയ്യുക" : "Project Scripture"}</span>
                    </button>
                  </div>

                  {bibleError && <p className="text-xs text-rose-400">{bibleError}</p>}
                </div>
              )}

              {quickTab === "custom" && (
                <div className="space-y-3">
                  <input
                    type="text"
                    data-testid="quick-custom-title-input"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder={isMl ? "തലക്കെട്ട് (ഉദാ: സ്വാഗതം)" : "Slide Title (e.g. Announcements)"}
                    aria-label="Custom slide title"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#0d0d10] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                  />
                  <textarea
                    rows={5}
                    data-testid="quick-custom-body-input"
                    value={customBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                    placeholder={
                      isMl
                        ? "സ്ലൈഡ് വിവരങ്ങൾ നൽകുക (ഒഴിഞ്ഞ വരി പുതിയ സ്ലൈഡ് തുടങ്ങും)"
                        : "Enter announcement, benediction, or sermon outline (blank line creates a new slide)..."
                    }
                    aria-label="Custom slide body"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#0d0d10] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      data-testid="quick-project-custom-btn"
                      onClick={handleProjectCustomSlide}
                      className="rounded-xl bg-[#d4b47b] px-4 py-2 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer transition-colors"
                    >
                      {isMl ? "സ്ലൈഡ് പ്രൊജക്ട് ചെയ്യുക" : "Project Custom Slide"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Single-Screen Fullscreen Presentation & Output Overlay (Audience / Stage / Broadcast / Remote) */}
      {singleFullscreenOpen && (
        <div
          ref={fullscreenStageRef}
          data-testid="projector-inapp-output-stage"
          className="fixed inset-0 z-[70] h-dvh w-screen bg-[#070b11] flex flex-col overflow-hidden"
        >
          {/* Non-overlapping Top Stage Controls Bar */}
          <div className="sbn-live-output-toolbar shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#09090b] px-3 py-2 text-xs text-white">
            <div className="inline-flex items-center rounded-lg border border-white/10 bg-black/50 p-0.5 text-[11px]">
              {(
                [
                  { id: "projector", label: "Audience" },
                  { id: "stage", label: "Stage" },
                  { id: "md", label: "MD" },
                  { id: "broadcast", label: "OBS" },
                  { id: "remote", label: "Remote" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`inapp-output-tab-${tab.id}`}
                  onClick={() => setActiveOutputView(tab.id)}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer transition-colors ${
                    activeOutputView === tab.id
                      ? "bg-[#d4b47b] text-[#14100b]"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={safeSlideIndex <= 0}
                onClick={() => handleStepSlide(-1)}
                className="rounded-lg px-2 py-1 hover:bg-white/15 disabled:opacity-35 cursor-pointer"
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-tabular tabular-nums px-1 text-[11px]">
                {totalSlides > 0 ? `${safeSlideIndex + 1}/${totalSlides}` : "0/0"}
              </span>
              <button
                type="button"
                disabled={safeSlideIndex >= totalSlides - 1}
                onClick={() => handleStepSlide(1)}
                className="rounded-lg px-2 py-1 hover:bg-white/15 disabled:opacity-35 cursor-pointer"
                aria-label="Next slide"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "black") }))
                }
                title="Black (B)"
                className={`rounded-lg px-2 py-1 font-semibold cursor-pointer ${
                  projectorState.mode === "black" ? "bg-rose-600" : "hover:bg-white/15"
                }`}
              >
                B
              </button>
              <button
                type="button"
                onClick={() =>
                  updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "clear") }))
                }
                title="Clear Text (C)"
                className={`rounded-lg px-2 py-1 font-semibold cursor-pointer ${
                  projectorState.mode === "clear" ? "bg-[#d4b47b] text-[#09090b]" : "hover:bg-white/15"
                }`}
              >
                C
              </button>
              <button
                type="button"
                onClick={() =>
                  updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "logo") }))
                }
                title="Logo Screen (L)"
                className={`rounded-lg px-2 py-1 font-semibold cursor-pointer ${
                  projectorState.mode === "logo" ? "bg-white/25 text-white" : "hover:bg-white/15"
                }`}
              >
                L
              </button>
              {nextScheduleItem && (
                <button
                  type="button"
                  onClick={() => handleProjectScheduleItem(nextScheduleItem)}
                  title={`Next: ${
                    nextScheduleItem.kind === "song"
                      ? nextScheduleItem.song.nativeTitle || nextScheduleItem.song.title
                      : nextScheduleItem.kind === "scripture"
                        ? nextScheduleItem.reference
                        : nextScheduleItem.title
                  }`}
                  className="rounded-lg border border-[#d4b47b]/40 bg-[#d4b47b]/20 px-2 py-1 text-[11px] font-semibold text-[#f0dec0] hover:bg-[#d4b47b]/35 cursor-pointer max-w-[110px] truncate"
                >
                  Next →
                </button>
              )}
              {!restrictedPreview && activeOutputView !== "remote" && (
                <button
                  type="button"
                  onClick={() => {
                    const el = fullscreenStageRef.current;
                    if (document.fullscreenElement) {
                      document.exitFullscreen?.().catch(() => {});
                    } else if (el?.requestFullscreen) {
                      el.requestFullscreen().catch(() => {});
                    }
                  }}
                  title="Toggle browser fullscreen"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2 py-1 hover:bg-white/15 cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={handleExitFullscreen}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-semibold hover:bg-white/25 cursor-pointer"
              >
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Esc</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {activeOutputView === "remote" ? (
              <RemoteControllerView initialRoomId={roomId} embeddedPreview />
            ) : (
              <div className="h-full w-full sbn-live-keep-dark">
                <ProjectorScreen
                  state={projectorState}
                  viewMode={activeOutputView}
                  roomIdOverride={roomId}
                  hideFullscreenControls
                  onMusicMetaUpdated={(patch) =>
                    updateState((prev) => ({ ...prev, ...patch }), false)
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}
      <ProjectorSettingsModal
        open={displayMenuOpen}
        locale={locale}
        studioTheme={studioTheme}
        onChangeStudioTheme={handleSelectStudioTheme}
        showOutputDock={showOutputDock}
        onChangeShowOutputDock={handleChangeShowOutputDock}
        showBackdropStrip={showBackdropStrip}
        onChangeShowBackdropStrip={handleChangeShowBackdropStrip}
        showLiveScenesStrip={showLiveScenesStrip}
        onChangeShowLiveScenesStrip={handleChangeShowLiveScenesStrip}
        activeTab={settingsTab}
        onTabChange={setSettingsTab}
        onClose={() => setDisplayMenuOpen(false)}
        projectorState={projectorState}
        updateState={updateState}
        song={song}
        hasDualScript={hasDualScript}
        malayalamFontId={malayalamFontId}
        onMalayalamFontChange={setMalayalamFont}
        countdownText={countdownText}
        speakerTimer={speakerTimer}
        timerLabelDraft={timerLabelDraft}
        onTimerLabelDraftChange={setTimerLabelDraft}
        customMinutes={customMinutes}
        onCustomMinutesChange={setCustomMinutes}
        onStartCountdown={handleStartCountdown}
        onStopCountdown={handleStopCountdown}
        speakerLabelDraft={speakerLabelDraft}
        onSpeakerLabelDraftChange={setSpeakerLabelDraft}
        speakerMinutesDraft={speakerMinutesDraft}
        onSpeakerMinutesDraftChange={setSpeakerMinutesDraft}
        onStartSpeakerTimer={handleStartSpeakerTimer}
        onStopSpeakerTimer={handleStopSpeakerTimer}
        alertDraft={alertDraft}
        onAlertDraftChange={setAlertDraft}
        onApplyAlert={handleApplyAlert}
        quickAlerts={isMl ? QUICK_ALERTS_ML : QUICK_ALERTS_EN}
        roomId={roomId}
        displayStatus={displayStatus}
        restrictedPreview={restrictedPreview}
        outputPath={outputPath}
        stageOutputPath={stageOutputPath}
        broadcastOutputPath={broadcastOutputPath}
        mdOutputPath={mdOutputPath}
        remoteControlPath={remoteControlPath}
        onOpenOutputView={handleOpenOutputView}
        setupQrTarget={setupQrTarget}
        onSetupQrTargetChange={setSetupQrTarget}
        qrCodeDataUrl={qrCodeDataUrl}
        copiedLink={copiedLink}
        onCopyOutputUrl={handleCopyOutputUrl}
        readinessReport={readinessReport}
        onOpenReadiness={() => setReadinessOpen(true)}
        onOpenEmergency={() => setEmergencyOpen(true)}
      />

      <ProjectorReadinessModal
        open={readinessOpen}
        locale={locale}
        report={readinessReport}
        onApplyFix={handleApplyReadinessFix}
        onClose={() => setReadinessOpen(false)}
      />

      <ProjectorEmergencyModal
        open={emergencyOpen}
        locale={locale}
        state={projectorState}
        onApplyDiagnosis={handleApplyEmergencyDiagnosis}
        onClose={() => setEmergencyOpen(false)}
      />
    </div>
  );
}
