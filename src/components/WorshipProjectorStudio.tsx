import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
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
  Download,
  Edit3,
  Eraser,
  ExternalLink,
  FileText,
  Keyboard,
  LifeBuoy,
  ListPlus,
  Loader2,
  Lock,
  Maximize2,
  Megaphone,
  Minimize2,
  Monitor,
  MonitorOff,
  Music,
  Play,
  QrCode,
  Radio,
  Repeat,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Tv,
  Undo2,
  Unlock,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import type { Locale, VerseEntry } from "../types/bible";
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
import { SbnLiveLaunchpad } from "./projector/SbnLiveLaunchpad";
import {
  fetchBibleChapterOfflineAware,
  fetchSongDetailOfflineAware,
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
  CHURCH_NAME_DISPLAY,
  DEFAULT_PROJECTOR_STATE,
  PROJECTOR_PRESENCE_CHANNEL,
  addScheduleItem,
  buildBibleVerseSlides,
  buildProjectorCustomPatch,
  buildProjectorOutputPath,
  buildProjectorScripturePatch,
  buildProjectorSongPatch,
  clampSlideIndex,
  createSongScheduleItem,
  customSongToDetail,
  formatCountdownRemaining,
  formatSpeakerTimer,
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
  type ProjectorBroadcastTheme,
  type ProjectorLayoutPosition,
  type ProjectorScriptMode,
  type ProjectorState,
  type ProjectorTextScale,
  type ProjectorTransitionMode,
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

interface WorshipProjectorStudioProps {
  locale: Locale;
  song?: SongDetail | null;
  initialSlideIndex?: number;
  initialTab?: "cues" | "songs" | "bible" | "notes";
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
  song = null,
  initialSlideIndex = 0,
  initialTab,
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

  // Room-scoped Output URL, Stage View URL, Broadcast URL, Phone Remote URL & QR Pairing
  const roomId = useMemo(() => getOrCreateProjectorRoomId(), []);
  const restrictedPreview = useMemo(() => isRestrictedPreviewEnvironment(), []);
  const outputPath = useMemo(() => buildProjectorOutputPath(roomId, "projector"), [roomId]);
  const stageOutputPath = useMemo(() => buildProjectorOutputPath(roomId, "stage"), [roomId]);
  const broadcastOutputPath = useMemo(() => buildProjectorOutputPath(roomId, "broadcast"), [roomId]);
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
    "projector" | "stage" | "broadcast" | "remote"
  >("projector");
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const [timerMenuOpen, setTimerMenuOpen] = useState(false);
  const [alertMenuOpen, setAlertMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [setupGuideOpen, setSetupGuideOpen] = useState(false);
  const [backdropsExpanded, setBackdropsExpanded] = useState(false);
  const [quickFindOpen, setQuickFindOpen] = useState(false);
  const [readinessOpen, setReadinessOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [quickTab, setQuickTab] = useState<QuickSwitcherTab>("songs");
  const [leftTab, setLeftTab] = useState<"cues" | "songs" | "bible" | "notes">(() => {
    if (initialTab) return initialTab;
    return "cues";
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
  const [setupQrTarget, setSetupQrTarget] = useState<"remote" | "output">("remote");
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
  const setupGuideRef = useRef<HTMLDivElement | null>(null);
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

  // Honor initialTab when changed externally
  useEffect(() => {
    if (initialTab) {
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
        setProjectorState((prev) => {
          if (incoming.updatedAt <= prev.updatedAt) return prev;
          lastRemoteAppliedAtRef.current = incoming.updatedAt;
          return incoming;
        });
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

  // Generate real QR Code when 2-Screen Setup / QR Connect panel opens
  useEffect(() => {
    if (!setupGuideOpen || typeof window === "undefined") return;
    let cancelled = false;
    const targetPath = setupQrTarget === "remote" ? remoteControlPath : outputPath;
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
  }, [setupGuideOpen, setupQrTarget, remoteControlPath, outputPath]);

  const outputConnected =
    serverConnectedOutputs > 0 ||
    (lastOutputPongAt > 0 && nowMs - lastOutputPongAt < 9000);
  const countdownText = formatCountdownRemaining(projectorState.countdownEndsAt, nowMs);
  const speakerTimer = formatSpeakerTimer(projectorState.speakerTimerEndsAt, nowMs);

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
      setTimerMenuOpen(false);
    },
    [timerLabelDraft, updateState]
  );

  const handleStopCountdown = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      countdownEndsAt: null,
    }));
    setTimerMenuOpen(false);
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
      setTimerMenuOpen(false);
    },
    [speakerLabelDraft, updateState]
  );

  const handleStopSpeakerTimer = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      speakerTimerEndsAt: null,
    }));
    setTimerMenuOpen(false);
  }, [updateState]);

  const handleApplyAlert = useCallback(
    (message: string) => {
      const cleaned = message.trim();
      setAlertDraft(cleaned);
      updateState((prev) => ({
        ...prev,
        alertBanner: cleaned,
      }));
      setAlertMenuOpen(false);
    },
    [updateState]
  );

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

  const handleOpenOutputView = useCallback(
    (
      view: "projector" | "stage" | "broadcast" | "remote" = "projector",
      requestFs = true
    ) => {
      setActiveOutputView(view);
      setSetupGuideOpen(false);
      setSingleFullscreenOpen(true);
      if (requestFs && view !== "remote") {
        window.setTimeout(() => {
          const el = fullscreenStageRef.current;
          if (el && el.requestFullscreen) {
            el.requestFullscreen().catch(() => {
              // CSS fixed-viewport stage remains active as seamless fallback
            });
          }
        }, 20);
      }
    },
    []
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

  // Close open toolbar popovers on outside click
  useEffect(() => {
    if (!displayMenuOpen && !timerMenuOpen && !alertMenuOpen && !shortcutsOpen && !setupGuideOpen) {
      return;
    }
    function handleOutsidePointerDown(e: PointerEvent) {
      const target = e.target as Node;
      const inToolbar = toolbarMenusRef.current?.contains(target);
      const inSetup = setupGuideRef.current?.contains(target);
      if (!inToolbar) {
        setDisplayMenuOpen(false);
        setTimerMenuOpen(false);
        setAlertMenuOpen(false);
        setShortcutsOpen(false);
      }
      if (!inSetup) {
        setSetupGuideOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [displayMenuOpen, timerMenuOpen, alertMenuOpen, shortcutsOpen, setupGuideOpen]);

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
        } else if (displayMenuOpen || timerMenuOpen || alertMenuOpen || shortcutsOpen || setupGuideOpen) {
          e.preventDefault();
          setDisplayMenuOpen(false);
          setTimerMenuOpen(false);
          setAlertMenuOpen(false);
          setShortcutsOpen(false);
          setSetupGuideOpen(false);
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
        setShortcutsOpen((open) => !open);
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
    totalSlides,
    updateState,
    emergencyOpen,
    readinessOpen,
    quickFindOpen,
    displayMenuOpen,
    timerMenuOpen,
    alertMenuOpen,
    shortcutsOpen,
    setupGuideOpen,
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
  const upNextPrimary = hasUpNextSlide ? projectorState.slides[upNextSlideIndex]?.trim() : "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isMl ? "SBN ലൈവ് പ്രൊജക്ടർ കൺസോൾ" : "SBN Live Projector Console"}
      data-testid="sbn-live-studio"
      className="fixed inset-0 z-50 h-dvh flex flex-col bg-[#09090b] text-[#f5f2eb] overflow-hidden"
    >
      {/* 1. Calm Warm-Obsidian Broadcast Header */}
      <header className="shrink-0 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111114] px-3.5 py-2.5 sm:px-5">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <Radio className="h-4 w-4 text-[#d4b47b] shrink-0" aria-hidden="true" />
              <h2 className="truncate font-display text-sm sm:text-base font-bold tracking-tight text-[#faf6ef]">
                {activeTitle}
              </h2>
              {projectorState.contentKind === "song" && song && projectorState.songId === song.id && song.key ? (
                <span className="hidden sm:inline shrink-0 text-xs text-zinc-400">· Key {song.key}</span>
              ) : projectorState.contentKind === "scripture" && projectorState.songAuthor ? (
                <span className="hidden sm:inline shrink-0 text-xs text-zinc-400">· {projectorState.songAuthor}</span>
              ) : null}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5 pl-6">
              <span className="truncate">
                {projectorState.contentKind === "scripture"
                  ? isMl
                    ? "ബൈബിൾ പ്രൊജക്ഷൻ"
                    : "Scripture Projection"
                  : projectorState.contentKind === "custom"
                    ? isMl
                      ? "പ്രത്യേക സ്ലൈഡ്"
                      : "Custom Slide"
                    : isMl
                      ? "SBN ലൈവ് · ബൈബിൾ & ഗാനങ്ങൾ"
                      : "SBN Live Studio"}
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              {outputConnected ? (
                <span
                  data-testid="projector-output-status"
                  className="inline-flex items-center gap-1.5 font-medium text-emerald-400 whitespace-nowrap"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>{isMl ? "ഔട്ട്പുട്ട് കണക്റ്റഡ്" : "Connected"}</span>
                </span>
              ) : (
                <span data-testid="projector-output-status" className="text-zinc-400 whitespace-nowrap">
                  {isMl ? "കൺസോൾ തയ്യാർ" : "Ready"}
                </span>
              )}
              {serverConnectedRemotes > 0 && (
                <>
                  <span aria-hidden="true" className="text-zinc-600">·</span>
                  <span
                    data-testid="projector-remote-count"
                    className="inline-flex items-center gap-1 font-medium text-[#d4b47b] whitespace-nowrap"
                  >
                    <Smartphone className="h-3 w-3" aria-hidden="true" />
                    <span>{serverConnectedRemotes} Remote</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

          {/* Output Window + Copy + 3-Screen & Phone Remote QR Setup */}
          <div ref={setupGuideRef} className="relative inline-flex items-center">
            <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#0a0a0d] overflow-hidden">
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
                title={
                  restrictedPreview
                    ? isMl
                      ? "പ്രൊജക്ടർ ഔട്ട്പുട്ട് സ്ക്രീൻ തുറക്കുക"
                      : "Open clean slide-only Projector Output screen"
                    : isMl
                      ? "പ്രൊജക്ടർ സ്ക്രീനിലേക്ക് (Screen 2) മാറ്റാനുള്ള ഔട്ട്പുട്ട് വിൻഡോ തുറക്കുക"
                      : "Open clean slide-only output tab for Projector (Screen 2)"
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#f5f2eb] hover:bg-white/[0.06] whitespace-nowrap transition-colors"
              >
                <Monitor className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                <span className="hidden sm:inline">{isMl ? "ഔട്ട്പുട്ട്" : "Output"}</span>
                {!restrictedPreview && (
                  <ExternalLink className="h-3 w-3 opacity-60 hidden sm:inline" aria-hidden="true" />
                )}
              </a>
              <button
                type="button"
                onClick={() => handleCopyOutputUrl(outputPath)}
                title={isMl ? "പ്രൊജക്ടർ ലിങ്ക് പകർത്തുക" : "Copy projector output URL"}
                aria-label={isMl ? "പ്രൊജക്ടർ ലിങ്ക് പകർത്തുക" : "Copy projector output URL"}
                className="hidden sm:inline-flex border-l border-white/[0.08] px-2 py-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer transition-colors"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                data-testid="projector-setup-guide-btn"
                onClick={() => {
                  setSetupGuideOpen((o) => !o);
                  setDisplayMenuOpen(false);
                  setTimerMenuOpen(false);
                  setAlertMenuOpen(false);
                  setShortcutsOpen(false);
                }}
                aria-expanded={setupGuideOpen}
                title={isMl ? "3-സ്ക്രീൻ & ഫോൺ റിമോട്ട് QR" : "3-Screen Outputs & Phone Remote QR"}
                className={`inline-flex items-center gap-1 border-l border-white/[0.08] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  setupGuideOpen
                    ? "bg-[#d4b47b]/20 text-[#e8d2a8]"
                    : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{isMl ? "റിമോട്ട് / QR" : "Screens & QR"}</span>
              </button>
            </div>

            {setupGuideOpen && (
              <div
                data-testid="projector-setup-guide-panel"
                className="absolute right-0 top-full mt-2 z-40 w-[min(420px,calc(100vw-2rem))] rounded-xl border border-white/[0.12] bg-[#141418] p-4 shadow-[0_24px_56px_rgba(0,0,0,0.82)] space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4b47b]">
                    {isMl ? "3-സ്ക്രീൻ ഔട്ട്പുട്ട് & ഫോൺ റിമോട്ട്" : "3-Screen Outputs & Remote"}
                  </p>
                  <span
                    data-testid="projector-display-status-badge"
                    className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
                      displayStatus === "extended"
                        ? "text-emerald-400"
                        : displayStatus === "single-or-mirrored"
                          ? "text-amber-300"
                          : "text-zinc-400"
                    }`}
                  >
                    {displayStatus === "extended"
                      ? isMl
                        ? "Extended Ready"
                        : "2nd Screen Extended"
                      : displayStatus === "single-or-mirrored"
                        ? isMl
                          ? "Single / Mirror"
                          : "Single / Mirrored"
                        : `Room ${roomId}`}
                  </span>
                </div>

                {/* 3 Screens + Mobile Remote Quick Launch Grid */}
                {restrictedPreview && (
                  <div className="rounded-lg border border-amber-400/25 bg-amber-400/[0.07] px-2.5 py-2 text-[11px] leading-snug text-amber-200/95">
                    {isMl
                      ? "AI Studio പ്രിവ്യൂവിൽ പുതിയ ടാബുകളും ഫോൺ QR ലിങ്കുകളും 403 തടയാറുണ്ട്. താഴെയുള്ള സ്ക്രീനുകൾ ഇവിടെത്തന്നെ തുറക്കാം; 2-ാം സ്ക്രീനിനായി ആപ്പ് പബ്ലിഷ് (Publish) ചെയ്യുക."
                      : "AI Studio's private preview blocks separate browser tabs (403). Clicking any screen below opens it directly here; Publish the app for multi-window Screen 2 & Phone QR pairing."}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={outputPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        handleOpenOutputView("projector", true);
                      }
                    }}
                    className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0b0b0e] px-2.5 py-2 hover:border-[#d4b47b]/60 transition-colors"
                  >
                    <Monitor className="h-3.5 w-3.5 text-[#d4b47b] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#f5f2eb] truncate">1. Audience</p>
                      <p className="text-[10px] text-zinc-400 truncate">Main Hall Screen</p>
                    </div>
                  </a>
                  <a
                    href={stageOutputPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    data-testid="open-stage-monitor-link"
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        handleOpenOutputView("stage", false);
                      }
                    }}
                    className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0b0b0e] px-2.5 py-2 hover:border-emerald-400/70 transition-colors"
                  >
                    <Tv className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#f5f2eb] truncate">2. Stage Monitor</p>
                      <p className="text-[10px] text-zinc-400 truncate">Current + Next + Notes</p>
                    </div>
                  </a>
                  <a
                    href={broadcastOutputPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    data-testid="open-broadcast-stream-link"
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        handleOpenOutputView("broadcast", false);
                      }
                    }}
                    className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0b0b0e] px-2.5 py-2 hover:border-[#d4b47b]/60 transition-colors"
                  >
                    <Radio className="h-3.5 w-3.5 text-[#d4b47b] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#f5f2eb] truncate">3. Broadcast OBS</p>
                      <p className="text-[10px] text-zinc-400 truncate">Lower-3rd / Chroma</p>
                    </div>
                  </a>
                  <a
                    href={remoteControlPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    data-testid="open-phone-remote-link"
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        handleOpenOutputView("remote", false);
                      }
                    }}
                    className="flex items-center gap-2 rounded-lg border border-[#d4b47b]/35 bg-[#d4b47b]/[0.08] px-2.5 py-2 hover:border-[#d4b47b] transition-colors"
                  >
                    <Smartphone className="h-3.5 w-3.5 text-[#d4b47b] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#f5f2eb] truncate">4. Phone Remote</p>
                      <p className="text-[10px] text-zinc-300 truncate">Control from Mobile</p>
                    </div>
                  </a>
                </div>

                {/* Remote Access Lock Switch */}
                <div className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0b0b0e] px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {projectorState.remoteControlEnabled !== false ? (
                      <Unlock className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[#f5f2eb] truncate">
                        {isMl ? "ഫോൺ റിമോട്ട് അനുവദിക്കുക" : "Allow Phone Remote Control"}
                      </p>
                      <p className="text-[10px] text-zinc-400 truncate">
                        {projectorState.remoteControlEnabled !== false
                          ? "Paired phones can advance slides"
                          : "Locked — view only on paired phones"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-remote-lock-btn"
                    onClick={() =>
                      updateState((p) => ({
                        ...p,
                        remoteControlEnabled: p.remoteControlEnabled === false,
                      }))
                    }
                    className={`rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                      projectorState.remoteControlEnabled !== false
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                    }`}
                  >
                    {projectorState.remoteControlEnabled !== false ? "Unlocked" : "Locked"}
                  </button>
                </div>

                {/* QR Code Pairing Switcher (Phone Remote vs 2nd Display) */}
                <div className="flex items-center gap-3 border-t border-white/[0.08] pt-3">
                  {qrCodeDataUrl ? (
                    <img
                      src={qrCodeDataUrl}
                      alt={`QR Code for room ${roomId}`}
                      className="h-20 w-20 rounded-md bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div className="h-20 w-20 rounded-md bg-white/[0.05] flex items-center justify-center shrink-0">
                      <QrCode className="h-7 w-7 text-zinc-500" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="inline-flex rounded-md border border-white/[0.1] bg-[#0b0b0e] p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setSetupQrTarget("remote")}
                        className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                          setupQrTarget === "remote" ? "bg-[#d4b47b] text-[#14100b]" : "text-zinc-400"
                        }`}
                      >
                        Phone Remote QR
                      </button>
                      <button
                        type="button"
                        onClick={() => setSetupQrTarget("output")}
                        className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                          setupQrTarget === "output" ? "bg-[#d4b47b] text-[#14100b]" : "text-zinc-400"
                        }`}
                      >
                        Screen 2 QR
                      </button>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-snug">
                      {setupQrTarget === "remote"
                        ? "Scan on any phone to advance slides live:"
                        : "Scan on a 2nd projector laptop/tablet:"}
                    </p>
                    <p className="font-mono-tabular text-sm font-bold tracking-[0.2em] text-[#d4b47b]">
                      {roomId}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyOutputUrl(
                        setupQrTarget === "remote" ? remoteControlPath : outputPath
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-[#d4b47b]/50 cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {copiedLink
                        ? isMl
                          ? "പകർത്തി!"
                          : "Copied!"
                        : setupQrTarget === "remote"
                          ? "Copy Remote Link"
                          : "Copy Output URL"}
                    </span>
                  </button>
                  <a
                    href={broadcastOutputPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        handleOpenOutputView("broadcast", false);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d4b47b]/40 bg-[#d4b47b]/12 px-2.5 py-1.5 text-[11px] font-semibold text-[#e8d2a8] hover:bg-[#d4b47b]/20"
                  >
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>OBS Stream</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          <a
            href={stageOutputPath}
            target={restrictedPreview ? undefined : "_blank"}
            rel={restrictedPreview ? undefined : "noopener noreferrer"}
            data-testid="header-stage-view-link"
            onClick={(e) => {
              if (restrictedPreview) {
                e.preventDefault();
                handleOpenOutputView("stage", false);
              }
            }}
            title={
              isMl
                ? "ഗായകസംഘം / പാസ്റ്റർ സ്റ്റേജ് മോണിറ്റർ തുറക്കുക"
                : "Open Stage Confidence Monitor (Current + Up Next + Clock)"
            }
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0a0a0d] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-400/50 hover:text-white whitespace-nowrap shrink-0 transition-colors"
          >
            <Tv className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>{isMl ? "സ്റ്റേജ്" : "Stage"}</span>
          </a>

          <button
            type="button"
            onClick={handleEnterFullscreen}
            title={
              isMl
                ? "ഈ സ്ക്രീനിൽ മാത്രം ഫുൾസ്ക്രീൻ (F)"
                : "Fullscreen on THIS screen only (F)"
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4b47b] px-3 py-1.5 text-xs font-bold text-[#14100b] hover:bg-[#e5c997] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isMl ? "ഫുൾസ്ക്രീൻ (F)" : "Present (F)"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={isMl ? "പ്രൊജക്ടർ കൺസോൾ അടയ്ക്കുക" : "Close projector console"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] text-zinc-400 hover:bg-white/[0.08] hover:text-white cursor-pointer shrink-0 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* 2. Streamlined Live Operator Control Bar */}
      <div
        ref={toolbarMenusRef}
        className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#0d0d10] px-3.5 py-1.5 sm:px-5 text-xs"
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Unified Stage Mode Segmented Control */}
          <div
            role="group"
            aria-label={isMl ? "സ്റ്റേജ് മോഡ്" : "Stage output mode"}
            className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#08080a] p-0.5 gap-0.5"
          >
            <button
              type="button"
              title={isMl ? "ലൈവ്" : "Live"}
              aria-label={isMl ? "ലൈവ്" : "Live"}
              aria-pressed={projectorState.mode === "live"}
              onClick={() => updateState((p) => ({ ...p, mode: "live" }))}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
                projectorState.mode === "live"
                  ? "bg-emerald-500 text-[#07110c]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              <span className="hidden sm:inline">{isMl ? "ലൈവ്" : "Live"}</span>
            </button>

            <button
              type="button"
              data-testid="projector-black-btn"
              title={isMl ? "കറുപ്പ് (B)" : "Black (B)"}
              aria-label={isMl ? "കറുപ്പ് (B)" : "Black (B)"}
              aria-pressed={projectorState.mode === "black"}
              onClick={() =>
                updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "black") }))
              }
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
                projectorState.mode === "black"
                  ? "bg-rose-600 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <MonitorOff className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">{isMl ? "കറുപ്പ് (B)" : "Black (B)"}</span>
            </button>

            <button
              type="button"
              data-testid="projector-clear-btn"
              title={isMl ? "വാക്കുകൾ മായ്ക്കുക (C)" : "Clear Text (C)"}
              aria-label={isMl ? "വാക്കുകൾ മായ്ക്കുക (C)" : "Clear Text (C)"}
              aria-pressed={projectorState.mode === "clear"}
              onClick={() =>
                updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "clear") }))
              }
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
                projectorState.mode === "clear"
                  ? "bg-[#d4b47b] text-[#14100b]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Eraser className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">{isMl ? "മായ്ക്കുക (C)" : "Clear (C)"}</span>
            </button>

            <button
              type="button"
              data-testid="projector-logo-btn"
              title={isMl ? "ലോഗോ / സ്വാഗതം (L)" : "Logo Screen (L)"}
              aria-label={isMl ? "ലോഗോ / സ്വാഗതം (L)" : "Logo Screen (L)"}
              aria-pressed={projectorState.mode === "logo"}
              onClick={() =>
                updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "logo") }))
              }
              className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
                projectorState.mode === "logo"
                  ? "bg-white/[0.16] text-[#faf6ef]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">{isMl ? "ലോഗോ (L)" : "Logo (L)"}</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="projector-undo-btn"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title={isMl ? "പഴയപടിയാക്കുക (Ctrl+Z)" : "Undo last clear / change (Ctrl+Z)"}
            aria-label={isMl ? "പഴയപടിയാക്കുക" : "Undo last projector change"}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.08] bg-[#08080a] px-2 font-medium text-zinc-300 hover:border-white/20 hover:text-white disabled:opacity-30 cursor-pointer transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">{isMl ? "തിരികെ" : "Undo"}</span>
          </button>

          {song && projectorState.contentKind !== "song" && (
            <button
              type="button"
              onClick={handleReturnToActiveSong}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-2.5 font-medium text-[#e8d2a8] hover:border-[#d4b47b]/50 whitespace-nowrap cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{isMl ? "ഗാനത്തിലേക്ക്" : "Back to Song"}</span>
            </button>
          )}
        </div>

        {/* Right Popover Tools: Quick Jump, Timer, Alert, Display, Ready %, F9, Shortcuts */}
        <div className="relative flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="projector-quick-find-btn"
            onClick={() => setQuickFindOpen(true)}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#08080a] px-2.5 font-medium text-[#f5f2eb] hover:border-[#d4b47b]/60 hover:text-white whitespace-nowrap cursor-pointer transition-colors"
          >
            <Search className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
            <span>{isMl ? "തിരയുക (/)" : "Quick Find (/)"}</span>
          </button>

          {/* Countdown Timer Tool */}
          <div className="relative">
            <button
              type="button"
              data-testid="projector-timer-btn"
              aria-label={isMl ? "സർവീസ് ടൈമർ" : "Service timer"}
              onClick={() => {
                setTimerMenuOpen((o) => !o);
                setAlertMenuOpen(false);
                setDisplayMenuOpen(false);
                setShortcutsOpen(false);
              }}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 font-medium whitespace-nowrap cursor-pointer transition-colors ${
                countdownText
                  ? "border-[#d4b47b]/60 bg-[#d4b47b]/15 text-[#f2d7a4]"
                  : timerMenuOpen
                    ? "border-[#d4b47b]/60 bg-white/[0.08] text-white"
                    : "border-white/[0.08] bg-[#08080a] text-zinc-300 hover:border-white/20 hover:text-white"
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span className="font-mono-tabular tabular-nums">
                {speakerTimer
                  ? `${speakerTimer.display}`
                  : countdownText
                    ? countdownText
                    : isMl
                      ? "ടൈമർ"
                      : "Timer"}
              </span>
            </button>

            {timerMenuOpen && (
              <div
                data-testid="projector-timer-panel"
                className="absolute right-0 top-full mt-2 z-30 w-[min(320px,calc(100vw-2rem))] max-h-[75vh] overflow-y-auto rounded-xl border border-white/[0.12] bg-[#141418]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4b47b]">
                    {isMl ? "സർവീസ് കൗണ്ട്ഡൗൺ" : "Service Countdown"}
                  </p>
                  {countdownText && (
                    <button
                      type="button"
                      onClick={handleStopCountdown}
                      className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
                    >
                      {isMl ? "നിർത്തുക" : "Stop"}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {[3, 5, 10, 15].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handleStartCountdown(mins, true)}
                      className="rounded-lg border border-white/[0.1] bg-[#0d0d10] py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#d4b47b]/60 hover:text-white cursor-pointer transition-colors"
                    >
                      {mins}m
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={timerLabelDraft}
                  onChange={(e) => setTimerLabelDraft(e.target.value)}
                  placeholder="Worship Service Begins In"
                  aria-label="Countdown caption"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0d0d10] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                />

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    aria-label="Custom countdown minutes"
                    className="w-20 rounded-lg border border-white/[0.1] bg-[#0d0d10] px-2.5 py-1.5 text-xs font-mono-tabular text-zinc-100 focus:border-[#d4b47b]/70 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleStartCountdown(Number(customMinutes) || 5, true)}
                    className="flex-1 rounded-lg bg-[#d4b47b] px-3 py-1.5 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer transition-colors"
                  >
                    {isMl ? "ആരംഭിക്കുക" : "Start on Logo"}
                  </button>
                </div>

                {/* Speaker / Sermon Overtime Timer (Stage Monitor & Remote Only) */}
                <div className="border-t border-white/[0.08] pt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-400">
                      {isMl ? "പ്രസംഗ ടൈമർ (സ്റ്റേജ്)" : "Speaker Timer (Stage Only)"}
                    </p>
                    {speakerTimer && (
                      <button
                        type="button"
                        onClick={handleStopSpeakerTimer}
                        className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
                      >
                        {isMl ? "നിർത്തുക" : "Stop"}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[15, 25, 35].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        data-testid={`speaker-timer-${mins}m`}
                        onClick={() => handleStartSpeakerTimer(mins)}
                        className="rounded-lg border border-white/[0.1] bg-[#0d0d10] py-1.5 text-xs font-semibold text-zinc-200 hover:border-emerald-400/60 cursor-pointer transition-colors"
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={speakerLabelDraft}
                      onChange={(e) => setSpeakerLabelDraft(e.target.value)}
                      placeholder="Sermon"
                      aria-label="Speaker timer label"
                      className="flex-1 rounded-lg border border-white/[0.1] bg-[#0d0d10] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/70 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={speakerMinutesDraft}
                      onChange={(e) => setSpeakerMinutesDraft(e.target.value)}
                      aria-label="Speaker minutes"
                      className="w-16 rounded-lg border border-white/[0.1] bg-[#0d0d10] px-2 py-1.5 text-xs font-mono-tabular text-zinc-100 focus:border-emerald-400/70 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleStartSpeakerTimer(Number(speakerMinutesDraft) || 25)}
                      className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-bold text-[#09090b] hover:bg-emerald-400 cursor-pointer"
                    >
                      Go
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sanctuary Alert / Nursery Notice Tool */}
          <div className="relative">
            <button
              type="button"
              data-testid="projector-alert-btn"
              aria-label={isMl ? "പ്രൊജക്ടർ അറിയിപ്പ്" : "Stage alert banner"}
              onClick={() => {
                setAlertDraft(projectorState.alertBanner);
                setAlertMenuOpen((o) => !o);
                setTimerMenuOpen(false);
                setDisplayMenuOpen(false);
                setShortcutsOpen(false);
              }}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 font-medium whitespace-nowrap cursor-pointer transition-colors ${
                projectorState.alertBanner.trim()
                  ? "border-[#d4b47b] bg-[#d4b47b] text-[#09090b] font-semibold"
                  : alertMenuOpen
                    ? "border-[#d4b47b]/60 bg-[#d4b47b]/15 text-[#f0dec0]"
                    : "border-white/[0.08] bg-[#09090b] text-zinc-300 hover:border-white/[0.2] hover:text-white"
              }`}
            >
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {projectorState.alertBanner.trim()
                  ? isMl
                    ? "അറിയിപ്പ് സജീവം"
                    : "Alert On"
                  : isMl
                    ? "അറിയിപ്പ്"
                    : "Alert"}
              </span>
            </button>

            {alertMenuOpen && (
              <div
                data-testid="projector-alert-panel"
                className="absolute right-0 top-full mt-2 z-30 w-[min(320px,calc(100vw-2rem))] rounded-xl border border-white/[0.12] bg-[#141418]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4b47b]">
                    {isMl ? "പ്രൊജക്ടർ അറിയിപ്പ്" : "Stage Notice Banner"}
                  </p>
                  {projectorState.alertBanner.trim() && (
                    <button
                      type="button"
                      onClick={() => handleApplyAlert("")}
                      className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
                    >
                      {isMl ? "മായ്ക്കുക" : "Clear"}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {(isMl ? QUICK_ALERTS_ML : QUICK_ALERTS_EN).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleApplyAlert(preset)}
                      className="rounded-md border border-white/[0.1] bg-[#0d0d10] px-2 py-1 text-[11px] text-zinc-200 hover:border-[#d4b47b]/60 text-left cursor-pointer transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  data-testid="projector-alert-input"
                  value={alertDraft}
                  onChange={(e) => setAlertDraft(e.target.value)}
                  placeholder={
                    isMl ? "ഉദാ: നഴ്സറി / വാഹന നമ്പർ..." : "e.g. Nursery: Parent of #4"
                  }
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0d0d10] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyAlert(alertDraft)}
                    className="flex-1 rounded-lg bg-[#d4b47b] px-3 py-1.5 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer transition-colors"
                  >
                    {isMl ? "കാണിക്കുക" : "Show Banner"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyAlert("")}
                    className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-white/[0.06] cursor-pointer"
                  >
                    {isMl ? "നീക്കുക" : "Clear"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Display Settings Popover */}
          <div className="relative">
            <button
              type="button"
              data-testid="projector-display-options-btn"
              title={isMl ? "ഡിസ്പ്ലേ ക്രമീകരണങ്ങൾ" : "Display options"}
              aria-label={isMl ? "ഡിസ്പ്ലേ ക്രമീകരണങ്ങൾ" : "Display options"}
              aria-expanded={displayMenuOpen}
              aria-haspopup="true"
              onClick={() => {
                setDisplayMenuOpen((open) => !open);
                setTimerMenuOpen(false);
                setAlertMenuOpen(false);
                setShortcutsOpen(false);
              }}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 font-medium shrink-0 cursor-pointer transition-colors ${
                displayMenuOpen
                  ? "border-[#d4b47b]/60 bg-[#d4b47b]/15 text-[#f0dec0]"
                  : "border-white/[0.08] bg-[#09090b] text-zinc-300 hover:border-white/[0.2] hover:text-white"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span className="hidden sm:inline">{isMl ? "ഡിസ്പ്ലേ" : "Display"}</span>
            </button>

            {displayMenuOpen && (
              <div
                role="region"
                aria-label={isMl ? "പ്രൊജക്ടർ ഡിസ്പ്ലേ ക്രമീകരണങ്ങൾ" : "Projector display options"}
                data-testid="projector-display-options-panel"
                className="absolute right-0 top-full mt-2 z-30 w-[min(330px,calc(100vw-2rem))] max-h-[75vh] overflow-y-auto rounded-xl border border-white/[0.12] bg-[#141418]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-3"
              >
                {hasDualScript && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "ലിപി" : "Script"}
                    </p>
                    <div className="inline-flex w-full items-center rounded-lg border border-white/[0.1] bg-[#0d0d10] p-0.5">
                      {(
                        [
                          {
                            id: "primary",
                            en:
                              projectorState.contentKind === "scripture"
                                ? "Primary"
                                : song?.category === "malayalam"
                                  ? "Malayalam"
                                  : "Primary",
                            ml: "പ്രധാനം",
                          },
                          { id: "both", en: "Both", ml: "രണ്ടും" },
                          {
                            id: "secondary",
                            en:
                              projectorState.contentKind === "scripture"
                                ? "Secondary"
                                : "Manglish",
                            ml: "രണ്ടാം ലിപി",
                          },
                        ] as { id: ProjectorScriptMode; en: string; ml: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => updateState((p) => ({ ...p, scriptMode: m.id }))}
                          className={`flex-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            projectorState.scriptMode === m.id
                              ? "bg-[#d4b47b] text-[#09090b]"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {isMl ? m.ml : m.en}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    {isMl ? "അക്ഷര വലിപ്പം" : "Text Size"}
                  </p>
                  <div className="inline-flex w-full items-center rounded-lg border border-white/[0.1] bg-[#0d0d10] p-0.5">
                    {(["sm", "md", "lg", "xl"] as ProjectorTextScale[]).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => updateState((p) => ({ ...p, textScale: sc }))}
                        className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-mono-tabular font-semibold uppercase whitespace-nowrap cursor-pointer transition-colors ${
                          projectorState.textScale === sc
                            ? "bg-[#d4b47b] text-[#09090b]"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {sc}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    {isMl ? "സ്ലൈഡ് സ്ഥാനം" : "Text Position"}
                  </p>
                  <div className="inline-flex w-full items-center rounded-lg border border-white/[0.1] bg-[#0d0d10] p-0.5">
                    {(
                      [
                        { id: "center", en: "Center", ml: "നടുവിൽ" },
                        { id: "upper", en: "Upper", ml: "മുകളിൽ" },
                        { id: "lower-third", en: "Lower 3rd", ml: "താഴെ" },
                      ] as { id: ProjectorLayoutPosition; en: string; ml: string }[]
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        data-testid={`projector-position-${pos.id}`}
                        onClick={() => updateState((p) => ({ ...p, layoutPosition: pos.id }))}
                        className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          (projectorState.layoutPosition || "center") === pos.id
                            ? "bg-[#d4b47b] text-[#09090b]"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {isMl ? pos.ml : pos.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    {isMl ? "സ്ലൈഡ് മാറ്റം" : "Slide Transition"}
                  </p>
                  <div className="inline-flex w-full items-center rounded-lg border border-white/[0.1] bg-[#0d0d10] p-0.5">
                    {(
                      [
                        { id: "fade", en: "Smooth Fade", ml: "മൃദു മാറ്റം" },
                        { id: "instant", en: "Instant Cut", ml: "വേഗത്തിൽ" },
                      ] as { id: ProjectorTransitionMode; en: string; ml: string }[]
                    ).map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => updateState((p) => ({ ...p, transitionMode: tr.id }))}
                        className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          (projectorState.transitionMode || "fade") === tr.id
                            ? "bg-[#d4b47b] text-[#09090b]"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {isMl ? tr.ml : tr.en}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    {isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam Font"}
                  </span>
                  <select
                    data-testid="projector-ml-font-select"
                    aria-label={isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam font"}
                    value={malayalamFontId}
                    onChange={(e) => setMalayalamFont(e.target.value as MalayalamFontId)}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0d0d10] px-2.5 py-1.5 text-xs font-semibold text-zinc-100 focus:border-[#d4b47b]/70 focus:outline-none cursor-pointer"
                  >
                    {MALAYALAM_FONT_PRESETS.map((preset) => (
                      <option
                        key={preset.id}
                        value={preset.id}
                        className="bg-[#141418] text-zinc-100"
                      >
                        {isMl ? preset.labelMl : preset.labelEn}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0d0d10] px-3 py-2 text-xs font-semibold text-zinc-200 cursor-pointer hover:border-white/[0.16]">
                  <span>{isMl ? "സ്ലൈഡ് നമ്പർ കാണിക്കുക" : "Show Slide #"}</span>
                  <input
                    type="checkbox"
                    checked={projectorState.showSlideCounter}
                    onChange={(e) =>
                      updateState((p) => ({ ...p, showSlideCounter: e.target.checked }))
                    }
                    className="accent-[#d4b47b] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0d0d10] px-3 py-2 text-xs font-semibold text-zinc-200 cursor-pointer hover:border-white/[0.16]">
                  <span>{isMl ? "പശ്ചാത്തല ചലനം" : "Living Backdrop Motion"}</span>
                  <input
                    type="checkbox"
                    checked={projectorState.backdropMotion !== false}
                    onChange={(e) =>
                      updateState((p) => ({ ...p, backdropMotion: e.target.checked }))
                    }
                    className="accent-[#d4b47b] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0d0d10] px-3 py-2 text-xs font-semibold text-zinc-200 cursor-pointer hover:border-white/[0.16]">
                  <span>{isMl ? "കോൺട്രാസ്റ്റ് ബൂസ്റ്റ്" : "Text Readability Boost"}</span>
                  <input
                    type="checkbox"
                    data-testid="projector-readability-boost-toggle"
                    checked={Boolean(projectorState.textReadabilityBoost)}
                    onChange={(e) =>
                      updateState((p) => ({ ...p, textReadabilityBoost: e.target.checked }))
                    }
                    className="accent-[#d4b47b] rounded cursor-pointer"
                  />
                </label>

                <div className="space-y-1.5 pt-1 border-t border-white/[0.08]">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    {isMl ? "സ്ട്രീം ഔട്ട്പുട്ട് (OBS / vMix)" : "Broadcast Stream (OBS / vMix)"}
                  </p>
                  <div className="inline-flex w-full items-center rounded-lg border border-white/[0.1] bg-[#0d0d10] p-0.5">
                    {(
                      [
                        { id: "lower-third-dark", en: "Dark Bar" },
                        { id: "chroma-green", en: "Chroma Green" },
                        { id: "transparent-key", en: "Alpha Key" },
                      ] as { id: ProjectorBroadcastTheme; en: string }[]
                    ).map((bt) => (
                      <button
                        key={bt.id}
                        type="button"
                        data-testid={`broadcast-theme-${bt.id}`}
                        onClick={() => updateState((p) => ({ ...p, broadcastTheme: bt.id }))}
                        className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          (projectorState.broadcastTheme || "lower-third-dark") === bt.id
                            ? "bg-[#d4b47b] text-[#09090b]"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {bt.en}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1.5 pt-1 border-t border-white/[0.08]">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    {isMl ? "ചർച്ച് വെൽക്കം തലക്കെട്ട് (Logo Screen)" : "Church Welcome Header (Logo Screen)"}
                  </span>
                  <input
                    type="text"
                    data-testid="projector-church-header-input"
                    value={projectorState.churchHeader}
                    onChange={(e) =>
                      updateState((p) => ({ ...p, churchHeader: e.target.value }))
                    }
                    placeholder={CHURCH_NAME_DISPLAY}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0d0d10] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Operator Keyboard Shortcuts Reference */}
          <div className="relative">
            <button
              type="button"
              title={isMl ? "കീബോർഡ് ഷോർട്ട്കട്ടുകൾ (?)" : "Keyboard shortcuts (?)"}
              aria-label={isMl ? "കീബോർഡ് ഷോർട്ട്കട്ടുകൾ" : "Keyboard shortcuts"}
              onClick={() => {
                setShortcutsOpen((o) => !o);
                setDisplayMenuOpen(false);
                setTimerMenuOpen(false);
                setAlertMenuOpen(false);
              }}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border shrink-0 cursor-pointer transition-colors ${
                shortcutsOpen
                  ? "border-[#d4b47b]/60 bg-[#d4b47b]/15 text-[#f2d7a4]"
                  : "border-white/[0.08] bg-[#08080a] text-zinc-400 hover:border-white/20 hover:text-white"
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {shortcutsOpen && (
              <div className="absolute right-0 top-full mt-2 z-30 w-64 rounded-xl border border-white/[0.12] bg-[#141418]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d4b47b]">
                  {isMl ? "ഓപ്പറേറ്റർ കീകൾ" : "Operator Shortcuts"}
                </p>
                <div className="space-y-1.5 text-[11px]">
                  {[
                    ["Space / →", isMl ? "അടുത്ത സ്ലൈഡ്" : "Next Slide"],
                    ["←", isMl ? "മുമ്പത്തെ സ്ലൈഡ്" : "Previous Slide"],
                    ["R / V", isMl ? "പല്ലവി / വാക്യം" : "Jump Chorus / Verse"],
                    ["1 – 9", isMl ? "നേരിട്ട് സ്ലൈഡിലേക്ക്" : "Jump to Slide #"],
                    ["Ctrl+Z", isMl ? "പഴയപടിയാക്കുക" : "Undo Clear / Change"],
                    ["/", isMl ? "ഗാനം / ബൈബിൾ തിരയുക" : "Quick Find"],
                    ["B / C / L", isMl ? "കറുപ്പ് / മായ്ക്കുക / ലോഗോ" : "Black / Clear / Logo"],
                    ["F / F9", isMl ? "ഫുൾസ്ക്രീൻ / സഹായം" : "Present / F9 Help"],
                  ].map(([k, desc]) => (
                    <div key={k} className="flex items-center justify-between gap-2 text-zinc-300">
                      <span>{desc}</span>
                      <kbd className="rounded border border-white/[0.1] bg-[#0a0a0d] px-1.5 py-0.5 font-mono-tabular text-[10px] text-[#d4b47b]">
                        {k}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <span aria-hidden="true" className="hidden sm:inline h-4 w-px bg-white/[0.08] mx-0.5" />

          {/* Pre-Service Readiness Check & F9 Booth Help */}
          <button
            type="button"
            data-testid="projector-readiness-btn"
            onClick={() => setReadinessOpen(true)}
            title={isMl ? "സർവീസ് റെഡിനസ് ചെക്ക്" : "Pre-Service Readiness Check"}
            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              readinessReport.score >= 90
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                : "border-[#d4b47b]/35 bg-[#d4b47b]/10 text-[#e8d2a8] hover:bg-[#d4b47b]/20"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono-tabular">
              {isMl ? `${readinessReport.score}%` : `Ready ${readinessReport.score}%`}
            </span>
          </button>

          <button
            type="button"
            data-testid="projector-emergency-btn"
            onClick={() => setEmergencyOpen(true)}
            title={isMl ? "ബൂത്ത് സഹായം (F9)" : "Live Booth Troubleshooter (F9)"}
            aria-label="Live Booth Troubleshooter (F9)"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.08] bg-[#08080a] px-2 text-[11px] font-semibold text-rose-300 hover:border-rose-400/50 hover:bg-rose-500/10 cursor-pointer transition-colors"
          >
            <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">F9</span>
          </button>
        </div>
      </div>

      {/* 3. Balanced Two-Column Warm-Obsidian Studio Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_384px] gap-3.5 p-3 sm:p-4 overflow-y-auto lg:overflow-hidden">
        {/* Left Pane: Underline Workspace Tabs (Live Cues, Songs, Bible, Stage Notes) */}
        <div className="order-2 lg:order-none shrink-0 lg:shrink lg:min-h-0 flex flex-col rounded-xl border border-white/[0.08] bg-[#111114] lg:overflow-hidden">
          {/* Underline Tab Bar + Inline Slide Tools */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-3 sm:px-4 pt-1 text-xs">
            <div
              role="tablist"
              aria-label="Projector workspace sources"
              className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto max-w-full"
            >
              {(
                [
                  { id: "cues", en: `Live Cues (${totalSlides})`, ml: `സ്ലൈഡുകൾ (${totalSlides})`, Icon: Play },
                  { id: "bible", en: "Bible (66)", ml: "ബൈബിൾ", Icon: BookOpen },
                  { id: "songs", en: "Songs (4,936)", ml: "ഗാനങ്ങൾ", Icon: Music },
                  { id: "notes", en: "Stage Notes", ml: "കുറിപ്പുകൾ", Icon: FileText },
                ] as const
              ).map(({ id, en, ml, Icon }) => {
                const active = leftTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`projector-source-tab-${id}`}
                    onClick={() => setLeftTab(id)}
                    className={`inline-flex items-center gap-1.5 border-b-2 px-2.5 sm:px-3 py-2.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? "border-[#d4b47b] text-[#faf6ef]"
                        : "border-transparent text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${active ? "text-[#d4b47b]" : "text-zinc-500"}`}
                      aria-hidden="true"
                    />
                    <span>{isMl ? ml : en}</span>
                  </button>
                );
              })}
            </div>

            {leftTab === "cues" && totalSlides > 0 && (
              <div className="flex items-center gap-1.5 pb-1">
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
              </div>
            )}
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

          {/* Active Left Tab Body */}
          <div className="lg:flex-1 lg:min-h-0 flex flex-col p-3.5 gap-3 lg:overflow-hidden">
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
                          loadingRef={launchpadLoadingRef}
                          onOpenBible={() => setLeftTab("bible")}
                          onOpenSongs={() => setLeftTab("songs")}
                          onOpenNotes={() => setLeftTab("notes")}
                          onQuickProjectRef={(refStr) => void handleQuickProjectStarter(refStr)}
                        />
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 content-start">
                          {Array.from({ length: totalSlides }, (_, idx) => {
                            const active = idx === safeSlideIndex && projectorState.mode === "live";
                            const isNext = idx === safeSlideIndex + 1;
                            const primary = projectorState.slides[idx]?.trim() || "";
                            const secondary = projectorState.slidesSecondary[idx]?.trim() || "";
                            const secTag = slideSections[idx];

                            return (
                              <button
                                key={idx}
                                type="button"
                                data-testid={`projector-slide-card-${idx}`}
                                onClick={() => handleGoToSlide(idx)}
                                className={`group text-left rounded-xl border p-3.5 transition-all duration-150 cursor-pointer flex flex-col justify-start gap-2 ${
                                  active
                                    ? "border-[#d4b47b] bg-[#1e1912] ring-1 ring-inset ring-[#d4b47b]/35"
                                    : isNext
                                      ? "border-[#d4b47b]/30 bg-[#171614] hover:border-[#d4b47b]/60"
                                      : "border-white/[0.07] bg-[#151519] hover:border-white/20 hover:bg-[#1a1a20]"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`font-mono-tabular text-xs font-bold ${
                                        active
                                          ? "text-[#d4b47b]"
                                          : isNext
                                            ? "text-[#d4b47b]/75"
                                            : "text-zinc-500"
                                      }`}
                                    >
                                      {String(idx + 1).padStart(2, "0")}
                                    </span>
                                    {secTag && secTag.kind !== "slide" && (
                                      <span
                                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                          secTag.kind === "chorus"
                                            ? "bg-[#d4b47b]/20 text-[#f2d7a4]"
                                            : secTag.kind === "bridge"
                                              ? "bg-emerald-500/18 text-emerald-200"
                                              : "bg-white/[0.08] text-zinc-200"
                                        }`}
                                      >
                                        {secTag.shortLabel}
                                      </span>
                                    )}
                                  </div>
                                  {active ? (
                                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                                      LIVE
                                    </span>
                                  ) : isNext ? (
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#d4b47b]/80">
                                      NEXT
                                    </span>
                                  ) : null}
                                </div>
                                <div className="space-y-1.5">
                                  {primary && (
                                    <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-[#f5f2eb] scripture-ml line-clamp-4">
                                      {primary}
                                    </p>
                                  )}
                                  {secondary && (
                                    <p className="whitespace-pre-line text-xs leading-snug text-zinc-400 line-clamp-3">
                                      {secondary}
                                    </p>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Transport Bar — cleanly shown only when slides are loaded (prevents 01 / 00 state) */}
                {totalSlides > 0 && (
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="projector-prev-slide-btn"
                        disabled={safeSlideIndex <= 0}
                        onClick={() => handleStepSlide(-1)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#0a0a0d] px-3.5 py-2 text-xs sm:text-sm font-semibold text-zinc-200 hover:border-white/25 hover:text-white disabled:opacity-30 whitespace-nowrap cursor-pointer transition-colors"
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
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0a0a0d] text-zinc-400 hover:text-white hover:border-white/25 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-zinc-300 tabular-nums">
                        {String(safeSlideIndex + 1).padStart(2, "0")} /{" "}
                        {String(totalSlides).padStart(2, "0")}
                      </span>
                      {nextScheduleItem && (
                        <button
                          type="button"
                          onClick={() => handleProjectScheduleItem(nextScheduleItem)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#0a0a0d] px-2.5 py-1.5 text-xs font-medium text-[#e8d2a8] hover:border-[#d4b47b]/60 whitespace-nowrap cursor-pointer transition-colors max-w-[200px] truncate"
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4b47b] px-4 py-2 text-xs sm:text-sm font-bold text-[#14100b] hover:bg-[#e5c997] disabled:opacity-35 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <span>{isMl ? "അടുത്ത സ്ലൈഡ്" : "Next Slide"}</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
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

        {/* Right Inspector: Warm-Obsidian Live Output Monitor + 1-Click Backdrop Strip + Schedule */}
        <aside className="contents lg:min-h-0 lg:flex lg:flex-col lg:gap-3.5 lg:overflow-hidden">
          {/* 1. Live Output Monitor + Hairline Up Next + Always-Visible Backdrop Swatches */}
          <div className="order-1 lg:order-none rounded-xl border border-white/[0.08] bg-[#111114] overflow-hidden shrink-0">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3.5 py-2 text-xs">
              <span className="font-semibold text-[#f5f2eb]">
                {isMl ? "തത്സമയ പ്രദർശനം" : "Live Output"}
              </span>
              <div className="flex items-center gap-2">
                {autoLoopSeconds > 0 && (
                  <span className="font-mono-tabular text-[11px] font-medium text-[#d4b47b]">
                    Loop {autoLoopSeconds}s
                  </span>
                )}
                <span
                  className={`font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] ${
                    projectorState.mode === "live"
                      ? "text-emerald-400"
                      : projectorState.mode === "black"
                        ? "text-rose-400"
                        : "text-[#d4b47b]"
                  }`}
                >
                  {projectorState.mode}
                </span>
              </div>
            </div>

            <div className="p-3 pb-2.5 bg-[#09090b]/60">
              <div className="aspect-video w-full overflow-hidden rounded-lg border border-white/[0.1] bg-black shadow-lg">
                <ProjectorScreen state={projectorState} embedded />
              </div>
            </div>

            {/* Hairline Up Next Strip */}
            <div className="border-t border-white/[0.07] px-3.5 py-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-zinc-400">
                  {hasUpNextSlide
                    ? isMl
                      ? `അടുത്ത സ്ലൈഡ് · ${upNextSlideIndex + 1}`
                      : `Up Next · Slide ${String(upNextSlideIndex + 1).padStart(2, "0")}`
                    : isMl
                      ? "കാത്തിരിക്കുന്നു"
                      : totalSlides === 0
                        ? "Standby"
                        : "Final Slide"}
                </span>
                {hasUpNextSlide && (
                  <button
                    type="button"
                    onClick={() => handleStepSlide(1)}
                    className="text-[11px] font-semibold text-[#d4b47b] hover:text-[#e5c997] cursor-pointer"
                  >
                    {isMl ? "പോകുക →" : "Advance →"}
                  </button>
                )}
              </div>
              {hasUpNextSlide ? (
                <p className="mt-0.5 text-[11px] text-zinc-200 line-clamp-1 whitespace-pre-line scripture-ml">
                  {upNextPrimary}
                </p>
              ) : nextScheduleItem ? (
                <button
                  type="button"
                  onClick={() => handleProjectScheduleItem(nextScheduleItem)}
                  className="mt-0.5 text-[11px] font-medium text-[#d4b47b] hover:underline text-left cursor-pointer truncate block w-full"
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
                    : isMl
                      ? "ഈ ഇനത്തിന്റെ അവസാന സ്ലൈഡിലാണ്."
                      : "End of current item."}
                </p>
              )}
            </div>

            {/* 1-Click Favorite Backdrop Strip + Expand All */}
            <div className="border-t border-white/[0.07] px-3.5 py-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-zinc-400 truncate">
                  {isMl ? "പശ്ചാത്തലം:" : "Backdrop:"}{" "}
                  <strong className="font-medium text-[#f5f2eb]">
                    {isMl ? activeBackdropInfo?.labelMl : activeBackdropInfo?.labelEn}
                  </strong>
                </span>
                <button
                  type="button"
                  data-testid="projector-backdrop-toggle-btn"
                  aria-expanded={backdropsExpanded}
                  onClick={() => setBackdropsExpanded((o) => !o)}
                  className="inline-flex items-center gap-0.5 font-medium text-[#d4b47b] hover:text-[#e5c997] cursor-pointer whitespace-nowrap shrink-0"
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
                className="grid grid-cols-6 gap-1.5"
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
                        className={`relative aspect-video w-full overflow-hidden rounded border ${b.swatchClass} cursor-pointer transition-all ${
                          selected
                            ? "ring-2 ring-[#d4b47b] border-transparent"
                            : "opacity-75 hover:opacity-100 border-white/15"
                        }`}
                      >
                        {b.image && (
                          <img
                            src={b.image}
                            alt=""
                            aria-hidden="true"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          {/* 2. Spacious Unified Worship Schedule Queue */}
          <div
            data-testid="projector-schedule-panel"
            className="order-3 lg:order-none flex flex-col rounded-xl border border-white/[0.08] bg-[#111114] overflow-hidden shrink-0 lg:flex-1 lg:min-h-[180px]"
          >
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/[0.07] px-3.5 py-2 text-xs">
              <span className="font-semibold text-[#f5f2eb]">
                {isMl ? `ആരാധന ക്രമം (${schedule.length})` : `Service Queue (${schedule.length})`}
              </span>
              <div className="flex items-center gap-1">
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
                  className="rounded p-1 text-zinc-400 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={schedule.length === 0}
                  onClick={handleExportSchedule}
                  title={isMl ? "ഷെഡ്യൂൾ എക്സ്പോർട്ട് ചെയ്യുക" : "Export schedule (.json)"}
                  aria-label={isMl ? "ഷെഡ്യൂൾ എക്സ്പോർട്ട്" : "Export schedule"}
                  className="rounded p-1 text-zinc-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {!isInSetlist && onAddCurrentToSetlist && (
                  <button
                    type="button"
                    onClick={onAddCurrentToSetlist}
                    className="text-[11px] font-semibold text-[#d4b47b] hover:underline cursor-pointer pl-1.5"
                  >
                    {isMl ? "+ ഇപ്പോഴത്തേത്" : "+ Current"}
                  </button>
                )}
              </div>
            </div>

            {scheduleImportStatus && (
              <div className="border-b border-white/[0.07] bg-[#d4b47b]/10 px-3.5 py-1.5 text-[11px] text-[#f2d7a4]">
                {scheduleImportStatus}
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.06]">
              {schedule.length === 0 ? (
                <div className="h-full min-h-[140px] flex flex-col items-center justify-center gap-3 px-5 py-6 text-center">
                  <div className="space-y-1">
                    <ListPlus className="h-4 w-4 text-zinc-500 mx-auto" aria-hidden="true" />
                    <p className="text-xs text-zinc-400 max-w-[230px] leading-relaxed">
                      {isMl
                        ? "സഭാ ആരാധനയ്ക്കായി ബൈബിൾ ഭാഗങ്ങളും ഗാനങ്ങളും ഇവിടെ ചേർക്കുക."
                        : "Build your service order by queueing songs or Scripture readings."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLeftTab("bible")}
                      className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-[#d4b47b]/50 hover:text-[#d4b47b] cursor-pointer transition-colors"
                    >
                      + Bible
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftTab("songs")}
                      className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-[#d4b47b]/50 hover:text-[#d4b47b] cursor-pointer transition-colors"
                    >
                      + Song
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

                  return (
                    <div
                      key={item.id}
                      className={`group flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition-colors ${
                        isCurrent ? "bg-[#d4b47b]/[0.12]" : "hover:bg-white/[0.035]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleProjectScheduleItem(item)}
                        className="min-w-0 flex-1 flex items-start gap-2.5 text-left cursor-pointer"
                      >
                        <KindIcon
                          className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${
                            isCurrent
                              ? "text-[#d4b47b]"
                              : item.kind === "scripture"
                                ? "text-[#d4b47b]/75"
                                : item.kind === "custom"
                                  ? "text-emerald-400/75"
                                  : "text-zinc-500"
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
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
                          <p className="truncate text-[11px] text-zinc-500">{subLabel}</p>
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
          className="fixed inset-0 z-[65] flex items-start justify-center bg-black/65 backdrop-blur-xs p-4 pt-14 sm:pt-20"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-white/[0.12] bg-[#141418] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#111114] px-4 py-3">
              <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#0d0d10] p-0.5">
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
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? "bg-[#d4b47b] text-[#09090b]"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? ml : en}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setQuickFindOpen(false)}
                aria-label="Close quick switcher"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {quickTab === "songs" && (
                <>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#d4b47b]"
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
                      className="w-full rounded-xl border border-white/[0.1] bg-[#0d0d10] pl-9 pr-9 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                    />
                    {quickSongQuery && (
                      <button
                        type="button"
                        onClick={() => setQuickSongQuery("")}
                        aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear song search"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {quickSongBibleRef && (
                    <div
                      data-testid="quick-find-bible-jump-banner"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d4b47b]/45 bg-[#d4b47b]/12 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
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
                          <p className="text-[11px] text-zinc-400">
                            {isMl ? "ബൈബിൾ പ്രൊജക്ഷൻ · Enter അമർത്തുക" : "Bible Passage · Press Enter to Go Live"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="quick-find-bible-jump-go-btn"
                        disabled={bibleLoading}
                        onClick={() => void projectQuickBibleJumpTarget(quickSongBibleRef)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#d4b47b] px-3 py-1.5 text-[11px] font-bold text-[#09090b] hover:bg-[#e1c693] disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {bibleLoading ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                        )}
                        <span>{isMl ? "പ്രൊജക്ട്" : "Go Live"}</span>
                      </button>
                    </div>
                  )}

                  {quickSongLoading ? (
                    <div className="flex items-center justify-center py-8 text-xs text-zinc-400 gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#d4b47b]" />
                      <span>{isMl ? "തിരയുന്നു..." : "Searching archive..."}</span>
                    </div>
                  ) : quickSongResults.length === 0 ? (
                    !quickSongBibleRef && (
                      <p className="py-8 text-center text-xs text-zinc-400">
                        {isMl ? "ഗാനങ്ങളൊന്നും കണ്ടെത്തിയില്ല." : "No matching songs found."}
                      </p>
                    )
                  ) : (
                    <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0d0d10] max-h-80 overflow-y-auto">
                      {quickSongResults.map((item) => {
                        const queued = setlist.some((s) => s.id === item.id);
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs hover:bg-white/[0.04]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-zinc-100 scripture-ml">
                                {item.nativeTitle || item.title}
                              </p>
                              {item.matchedLine && quickSongQuery.trim() && (
                                <p className="truncate text-[11px] text-[#f0dec0]/85 scripture-ml">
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
                              <p className="truncate text-[11px] text-zinc-400">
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
                                  className="rounded-lg border border-white/[0.1] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:border-[#d4b47b]/60 disabled:opacity-45 cursor-pointer"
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
                                className="rounded-lg bg-[#d4b47b] px-2.5 py-1 text-[11px] font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer"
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
                <div className="space-y-3">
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

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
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
                    className="w-full rounded-xl border border-white/[0.1] bg-[#0d0d10] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                  />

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
                      <div className="rounded-xl border border-white/[0.08] bg-[#0d0d10] max-h-60 overflow-y-auto divide-y divide-white/[0.06]">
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
          className="fixed inset-0 z-[70] h-dvh w-screen bg-[#070b11] overflow-y-auto"
        >
          {activeOutputView === "remote" ? (
            <RemoteControllerView initialRoomId={roomId} />
          ) : (
            <ProjectorScreen
              state={projectorState}
              viewMode={activeOutputView}
              roomIdOverride={roomId}
            />
          )}

          {/* Floating Stage Controls Bar */}
          <div className="opacity-85 hover:opacity-100 transition-opacity fixed top-4 right-4 z-50 flex flex-wrap items-center gap-1.5 rounded-xl border border-white/15 bg-[#09090b]/88 px-2.5 py-1.5 text-xs text-white backdrop-blur-md">
            <div className="inline-flex items-center rounded-lg border border-white/10 bg-black/50 p-0.5 text-[11px] mr-1">
              {(
                [
                  { id: "projector", label: "Audience" },
                  { id: "stage", label: "Stage" },
                  { id: "broadcast", label: "OBS" },
                  { id: "remote", label: "Remote" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveOutputView(tab.id)}
                  className={`rounded-md px-2 py-0.5 font-semibold cursor-pointer transition-colors ${
                    activeOutputView === tab.id
                      ? "bg-[#d4b47b] text-[#14100b]"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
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
      )}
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
