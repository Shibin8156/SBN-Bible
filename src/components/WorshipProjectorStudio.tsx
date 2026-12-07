import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  Eraser,
  ExternalLink,
  FileText,
  HelpCircle,
  Keyboard,
  ListPlus,
  Loader2,
  Maximize2,
  Megaphone,
  Minimize2,
  Monitor,
  MonitorOff,
  Music,
  Play,
  QrCode,
  Repeat,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Tv,
  Upload,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import type { Locale, VerseEntry } from "../types/bible";
import type { SongDetail, SongSummary } from "../types/songs";
import { PROJECTOR_BACKDROPS, ProjectorScreen } from "./ProjectorScreen";
import { ProjectorBibleNavigator } from "./projector/ProjectorBibleNavigator";
import { ProjectorSongsBrowserTab } from "./projector/ProjectorSongsBrowserTab";
import { ProjectorStageNotesTab } from "./projector/ProjectorStageNotesTab";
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
  getDisplayExtensionStatus,
  getNextScheduleItem,
  getNextSetlistSong,
  getOrCreateProjectorRoomId,
  getSlideCountFromState,
  loadCustomWorshipSongs,
  loadWorshipSchedule,
  mergeSetlistIntoSchedule,
  moveScheduleItem,
  parseWorshipScheduleImport,
  publishProjectorState,
  readStoredProjectorState,
  removeScheduleItem,
  saveCustomWorshipSongs,
  saveWorshipSchedule,
  splitLyricsToSlides,
  stepProjectorSlide,
  toggleProjectorMode,
  type CustomSongRecord,
  type DisplayExtensionStatus,
  type ProjectorBackdropId,
  type ProjectorLayoutPosition,
  type ProjectorScriptMode,
  type ProjectorState,
  type ProjectorTextScale,
  type ProjectorTransitionMode,
  type WorshipScheduleItem,
} from "../lib/projector-sync";
import { useMalayalamFont } from "../hooks/useMalayalamFont";
import { MALAYALAM_FONT_PRESETS, type MalayalamFontId } from "../lib/malayalam-font";

interface WorshipProjectorStudioProps {
  locale: Locale;
  song: SongDetail;
  initialSlideIndex?: number;
  setlist: SongSummary[];
  onSelectSetlistSong: (summary: SongSummary) => Promise<void> | void;
  onAddSongToSetlist?: (summary: SongSummary) => void;
  onRemoveFromSetlist: (songId: number) => void;
  onMoveSetlistSong: (songId: number, direction: "up" | "down") => void;
  onAddCurrentToSetlist: () => void;
  onClose: () => void;
}

type QuickSwitcherTab = "songs" | "bible" | "custom";
type BibleVersionChoice = "en-ml" | "en-web" | "ml-irvmal" | "en-kjv";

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
  song,
  initialSlideIndex = 0,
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

  const [projectorState, setProjectorState] = useState<ProjectorState>(() => {
    const stored = readStoredProjectorState();
    const patch = buildProjectorSongPatch(song);
    const total = Math.max(song.slides.length, song.slidesSecondary.length);
    return {
      ...DEFAULT_PROJECTOR_STATE,
      ...stored,
      ...patch,
      slideIndex: clampSlideIndex(initialSlideIndex, total),
    };
  });

  const [singleFullscreenOpen, setSingleFullscreenOpen] = useState(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const [timerMenuOpen, setTimerMenuOpen] = useState(false);
  const [alertMenuOpen, setAlertMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [setupGuideOpen, setSetupGuideOpen] = useState(false);
  const [setupStripDismissed, setSetupStripDismissed] = useState(false);
  const [quickFindOpen, setQuickFindOpen] = useState(false);
  const [quickTab, setQuickTab] = useState<QuickSwitcherTab>("songs");
  const [leftTab, setLeftTab] = useState<"cues" | "songs" | "bible" | "notes">("cues");

  // VerseView Unified Schedule, Custom Songs, Slide Editor & Auto-Loop
  const [schedule, setSchedule] = useState<WorshipScheduleItem[]>(() =>
    mergeSetlistIntoSchedule(loadWorshipSchedule(), setlist)
  );
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(() => `song-${song.id}`);
  const [customSongs, setCustomSongs] = useState<CustomSongRecord[]>(() =>
    loadCustomWorshipSongs()
  );
  const [editingSlides, setEditingSlides] = useState(false);
  const [editPrimaryDraft, setEditPrimaryDraft] = useState("");
  const [editSecondaryDraft, setEditSecondaryDraft] = useState("");
  const [autoLoopSeconds, setAutoLoopSeconds] = useState<0 | 5 | 8 | 12>(0);
  const [scheduleImportStatus, setScheduleImportStatus] = useState<string | null>(null);

  // Room-scoped Output URL, Stage View URL, QR Pairing & Real Connection Presence
  const roomId = useMemo(() => getOrCreateProjectorRoomId(), []);
  const outputPath = useMemo(() => buildProjectorOutputPath(roomId, "projector"), [roomId]);
  const stageOutputPath = useMemo(() => buildProjectorOutputPath(roomId, "stage"), [roomId]);
  const [displayStatus, setDisplayStatus] = useState<DisplayExtensionStatus>(() =>
    getDisplayExtensionStatus(typeof window !== "undefined" ? window.screen : null)
  );
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [lastOutputPongAt, setLastOutputPongAt] = useState<number>(0);
  const [serverConnectedOutputs, setServerConnectedOutputs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [copiedLink, setCopiedLink] = useState(false);

  // Quick Find: Songs Search
  const [quickSongQuery, setQuickSongQuery] = useState("");
  const [quickSongLoading, setQuickSongLoading] = useState(false);
  const [quickSongResults, setQuickSongResults] = useState<SongSummary[]>([]);

  // Quick Find: Bible Scripture Projection & Keyword/Manglish Search
  const [bibleQuery, setBibleQuery] = useState("John 3:16");
  const [bibleVersion, setBibleVersion] = useState<BibleVersionChoice>("en-ml");
  const [versesPerSlide, setVersesPerSlide] = useState<1 | 2>(1);
  const [bibleLoading, setBibleLoading] = useState(false);
  const [bibleError, setBibleError] = useState<string | null>(null);
  const [quickBibleSearchResults, setQuickBibleSearchResults] = useState<BibleVerseSearchHit[]>([]);
  const [quickBibleSearchTotal, setQuickBibleSearchTotal] = useState(0);
  const [quickBibleSearching, setQuickBibleSearching] = useState(false);

  // Quick Find: Custom Slide / Announcement
  const [customTitle, setCustomTitle] = useState("Welcome to Worship");
  const [customBody, setCustomBody] = useState(
    "Welcome to MCC Athinilam Worship Service\n\nPlease silence your mobile phones and prepare your hearts for worship."
  );

  // Timer & Alert Drafts
  const [customMinutes, setCustomMinutes] = useState("5");
  const [timerLabelDraft, setTimerLabelDraft] = useState("Worship Service Begins In");
  const [alertDraft, setAlertDraft] = useState("");

  const fullscreenStageRef = useRef<HTMLDivElement | null>(null);
  const toolbarMenusRef = useRef<HTMLDivElement | null>(null);
  const setupGuideRef = useRef<HTMLDivElement | null>(null);
  const quickSearchInputRef = useRef<HTMLInputElement | null>(null);
  const scheduleImportInputRef = useRef<HTMLInputElement | null>(null);

  // Sync whenever song prop or requested initial slide index changes
  useEffect(() => {
    const total = Math.max(song.slides.length, song.slidesSecondary.length);
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorSongPatch(song),
      slideIndex: clampSlideIndex(initialSlideIndex, total),
    }));
    setActiveScheduleId(`song-${song.id}`);
    setEditingSlides(false);
  }, [song, initialSlideIndex]);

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
          updatedAt: Date.now(),
        };
      });
    }, autoLoopSeconds * 1000);
    return () => window.clearInterval(id);
  }, [autoLoopSeconds]);

  // Broadcast live projector state to room SSE relay, /?projector=1 window & localStorage
  useEffect(() => {
    publishProjectorState(projectorState, roomId);
  }, [projectorState, roomId]);

  // Real BroadcastChannel presence ping-pong with open /?projector=1 tabs
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(PROJECTOR_PRESENCE_CHANNEL);
      bc.onmessage = (event) => {
        if (event.data?.type === "pong") {
          setLastOutputPongAt(Date.now());
        }
      };
      bc.postMessage({ type: "ping", timestamp: Date.now() });
      const interval = window.setInterval(() => {
        bc?.postMessage({ type: "ping", timestamp: Date.now() });
      }, 4000);
      return () => {
        window.clearInterval(interval);
        bc?.close();
      };
    } catch {
      return;
    }
  }, []);

  // Poll server room SSE client count so cross-partition / separate browser output windows show Connected
  useEffect(() => {
    let cancelled = false;
    const pollStatus = () => {
      fetch(`/api/projector/status?room=${encodeURIComponent(roomId)}`, {
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { connectedOutputs?: number } | null) => {
          if (!cancelled && data && typeof data.connectedOutputs === "number") {
            setServerConnectedOutputs(data.connectedOutputs);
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
    const fullUrl = `${window.location.origin}${outputPath}`;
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
  }, [setupGuideOpen, outputPath]);

  const outputConnected =
    serverConnectedOutputs > 0 ||
    (lastOutputPongAt > 0 && nowMs - lastOutputPongAt < 9000);
  const countdownText = formatCountdownRemaining(projectorState.countdownEndsAt, nowMs);

  const totalSlides = getSlideCountFromState(projectorState);
  const safeSlideIndex = clampSlideIndex(projectorState.slideIndex, totalSlides);
  const hasDualScript = useMemo(
    () => projectorState.slidesSecondary.some((line) => line.trim().length > 0),
    [projectorState.slidesSecondary]
  );

  const isInSetlist = useMemo(
    () => setlist.some((item) => item.id === song.id),
    [setlist, song.id]
  );

  const nextSetlistSong = useMemo(
    () => getNextSetlistSong(setlist, song.id),
    [setlist, song.id]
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

  const handleGoLiveSong = useCallback(
    (summary: SongSummary, customDetail?: SongDetail) => {
      setActiveScheduleId(`song-${summary.id}`);
      setEditingSlides(false);
      if (customDetail) {
        setProjectorState((prev) => ({
          ...prev,
          ...buildProjectorSongPatch(customDetail),
          updatedAt: Date.now(),
        }));
      } else {
        const customMatch = customSongs.find((c) => c.id === summary.id);
        if (customMatch) {
          setProjectorState((prev) => ({
            ...prev,
            ...buildProjectorSongPatch(customSongToDetail(customMatch)),
            updatedAt: Date.now(),
          }));
        } else {
          onSelectSetlistSong(summary);
        }
      }
      setLeftTab("cues");
    },
    [customSongs, onSelectSetlistSong]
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
          updatedAt: Date.now(),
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
          updatedAt: Date.now(),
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
    setProjectorState((prev) => ({
      ...prev,
      slides: nextSlides,
      slidesSecondary: nextSecondary,
      slideIndex: clampSlideIndex(prev.slideIndex, nextSlides.length),
      updatedAt: Date.now(),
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
    (updater: (prev: ProjectorState) => ProjectorState) => {
      setProjectorState((prev) => ({
        ...updater(prev),
        updatedAt: Date.now(),
      }));
    },
    []
  );

  const handleGoToSlide = useCallback(
    (index: number) => {
      updateState((prev) => ({
        ...prev,
        slideIndex: clampSlideIndex(index, getSlideCountFromState(prev)),
        mode: "live",
      }));
    },
    [updateState]
  );

  const handleStepSlide = useCallback((delta: number) => {
    setProjectorState((prev) => stepProjectorSlide(prev, delta));
  }, []);

  const handleReturnToActiveSong = useCallback(() => {
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorSongPatch(song),
      slideIndex: 0,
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

  const handleCopyOutputUrl = useCallback(() => {
    const url = `${window.location.origin}${outputPath}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  }, [outputPath]);

  // Debounced Quick Find search for Songs tab
  useEffect(() => {
    if (!quickFindOpen || quickTab !== "songs") return;
    let cancelled = false;
    setQuickSongLoading(true);
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        v: "4936",
        category: "all",
        page: "1",
        limit: "18",
      });
      if (quickSongQuery.trim()) {
        params.set("q", quickSongQuery.trim());
      }
      fetch(`/api/songs/search?${params.toString()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Search failed"))))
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
      const params = new URLSearchParams({
        q: trimmed,
        scope: "all",
        limit: "25",
      });
      fetch(`/api/bible/search?${params.toString()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Bible search failed"))))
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

  function projectSingleBibleHit(hit: BibleVerseSearchHit) {
    const isMlOnly = bibleVersion === "ml-irvmal";
    const isEnOnly = bibleVersion === "en-web" || bibleVersion === "en-kjv";
    const refDisplay = isMlOnly ? hit.referenceMl : hit.referenceEn;
    const versionLabel = isMlOnly ? "IRVMAL" : isEnOnly ? "WEB" : "WEB · IRVMAL";
    const primaryLine = isMlOnly
      ? `${hit.verse} ${hit.textMl || hit.textEn}`
      : `${hit.verse} ${hit.textEn || hit.textMl}`;
    const secondaryLine = !isMlOnly && !isEnOnly && hit.textMl ? `${hit.verse} ${hit.textMl}` : "";

    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorScripturePatch({
        reference: refDisplay,
        versionLabel,
        slides: [primaryLine],
        slidesSecondary: secondaryLine ? [secondaryLine] : [],
      }),
      updatedAt: Date.now(),
    }));
    setBibleError(null);
    setQuickFindOpen(false);
  }

  async function handleProjectBiblePassage(refInput?: string) {
    const query = (refInput ?? bibleQuery).trim();
    const parsed = parsePassageRefOrRange(query, CANON_66);
    if (!parsed) {
      if (quickBibleSearchResults.length > 0 && !refInput) {
        projectSingleBibleHit(quickBibleSearchResults[0]);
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

    const versions =
      bibleVersion === "en-ml"
        ? ["en-web", "ml-irvmal"]
        : [bibleVersion];

    try {
      const resp = await fetch(
        `/api/bible/chapter?book=${encodeURIComponent(parsed.book.slug)}&chapter=${parsed.chapter}&versions=${encodeURIComponent(versions.join(","))}`
      );
      if (!resp.ok) throw new Error("Bible fetch failed");
      const data = (await resp.json()) as {
        translations?: Record<string, { verses: VerseEntry[] }>;
      };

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
        bibleVersion === "ml-irvmal" ? "ml" : "en"
      );

      const versionLabel =
        bibleVersion === "en-ml"
          ? "WEB · IRVMAL"
          : bibleVersion === "ml-irvmal"
            ? "IRVMAL"
            : bibleVersion === "en-kjv"
              ? "KJV"
              : "WEB";

      setProjectorState((prev) => ({
        ...prev,
        ...buildProjectorScripturePatch({
          reference: refDisplay,
          versionLabel,
          slides,
          slidesSecondary,
        }),
        updatedAt: Date.now(),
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

  function handleProjectCustomSlide() {
    if (!customBody.trim() && !customTitle.trim()) return;
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorCustomPatch({
        title: customTitle,
        bodyText: customBody,
      }),
      updatedAt: Date.now(),
    }));
    setQuickFindOpen(false);
  }

  const handleEnterFullscreen = useCallback(() => {
    setSingleFullscreenOpen(true);
    window.setTimeout(() => {
      const el = fullscreenStageRef.current;
      if (el && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          // CSS fixed-viewport stage remains active as seamless fallback
        });
      }
    }, 20);
  }, []);

  const handleExitFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    setSingleFullscreenOpen(false);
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
        if (quickFindOpen) {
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

      if (e.key === "/") {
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
    totalSlides,
    updateState,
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
    projectorState.contentKind === "song"
      ? song.nativeTitle && song.nativeTitle !== song.title
        ? `${song.nativeTitle} · ${song.title}`
        : song.title
      : projectorState.songTitle;

  const upNextSlideIndex = safeSlideIndex + 1;
  const hasUpNextSlide = upNextSlideIndex < totalSlides;
  const upNextPrimary = hasUpNextSlide ? projectorState.slides[upNextSlideIndex]?.trim() : "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isMl ? "ചർച്ച് പ്രൊജക്ടർ കൺസോൾ" : "Church Worship Projector Console"}
      className="fixed inset-0 z-50 h-dvh flex flex-col bg-[#0d121b] text-slate-100 overflow-hidden"
    >
      {/* Top Broadcast Header */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800/90 bg-[#121925] px-4 py-2.5 sm:px-5">
        <div className="min-w-[200px] flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-400">
            <span>{CHURCH_NAME_DISPLAY}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400">
              {projectorState.contentKind === "scripture"
                ? isMl
                  ? "ബൈബിൾ പ്രൊജക്ഷൻ"
                  : "Scripture Projection"
                : projectorState.contentKind === "custom"
                  ? isMl
                    ? "പ്രത്യേക സ്ലൈഡ്"
                    : "Custom Slide"
                  : isMl
                    ? "വർഷിപ്പ് പ്രൊജക്ടർ"
                    : "Worship Projector"}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            {outputConnected ? (
              <span
                data-testid="projector-output-status"
                className="inline-flex items-center gap-1.5 text-emerald-400"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                <span>{isMl ? "ഔട്ട്പുട്ട് കണക്റ്റഡ്" : "Output Connected"}</span>
              </span>
            ) : (
              <span data-testid="projector-output-status" className="text-slate-500">
                {isMl ? "മോണിറ്റർ റെഡി" : "Monitor Ready"}
              </span>
            )}
          </div>
          <h2 className="truncate text-sm sm:text-base font-bold text-white">
            {activeTitle}
            {projectorState.contentKind === "song" && song.key ? (
              <span className="ml-2 text-xs font-medium text-slate-400">· Key {song.key}</span>
            ) : projectorState.contentKind === "scripture" && projectorState.songAuthor ? (
              <span className="ml-2 text-xs font-medium text-slate-400">
                · {projectorState.songAuthor}
              </span>
            ) : null}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            data-testid="projector-quick-find-btn"
            onClick={() => setQuickFindOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Search className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>{isMl ? "വേഗത്തിൽ തിരയുക (/)" : "Switch / Bible (/)"}</span>
          </button>

          {!isInSetlist && (
            <button
              type="button"
              onClick={onAddCurrentToSetlist}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-500/60 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ListPlus className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>{isMl ? "+ സെറ്റ്‌ലിസ്റ്റ്" : "+ Setlist"}</span>
            </button>
          )}

          <div className="inline-flex items-center rounded-lg border border-sky-500/40 bg-sky-500/12 overflow-hidden shrink-0">
            <a
              href={outputPath}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="open-projector-window-link"
              title={
                isMl
                  ? "പ്രൊജക്ടർ സ്ക്രീനിലേക്ക് (Screen 2) മാറ്റാനുള്ള ഔട്ട്പുട്ട് വിൻഡോ തുറക്കുക"
                  : "Open clean slide-only output tab to drag onto Projector (Screen 2)"
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 whitespace-nowrap transition-colors"
            >
              <Monitor className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>{isMl ? "ഔട്ട്പുട്ട് വിൻഡോ" : "Open Output"}</span>
              <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={handleCopyOutputUrl}
              title={isMl ? "പ്രൊജക്ടർ ലിങ്ക് പകർത്തുക" : "Copy projector output URL"}
              aria-label={isMl ? "പ്രൊജക്ടർ ലിങ്ക് പകർത്തുക" : "Copy projector output URL"}
              className="border-l border-sky-500/30 px-2 py-1.5 text-sky-300 hover:bg-sky-500/25 cursor-pointer transition-colors"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* 2-Screen Extend & Projector Setup Guide */}
          <div ref={setupGuideRef} className="relative shrink-0">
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
              title={isMl ? "രണ്ട് സ്ക്രീൻ സജ്ജീകരണ സഹായി" : "2-Screen Projector Setup Guide"}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                setupGuideOpen
                  ? "border-sky-400/70 bg-sky-500/25 text-sky-100"
                  : "border-slate-700 bg-slate-800/80 text-slate-300 hover:border-sky-500/50 hover:text-white"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>{isMl ? "2-സ്ക്രീൻ ഗൈഡ്" : "2-Screen Setup"}</span>
            </button>

            {setupGuideOpen && (
              <div
                data-testid="projector-setup-guide-panel"
                className="absolute right-0 top-full mt-2 z-40 w-[min(410px,calc(100vw-2rem))] rounded-xl border border-slate-600/80 bg-[#141c2b] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.8)] space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-400">
                    {isMl ? "രണ്ട് സ്ക്രീനിൽ പ്രൊജക്ട് ചെയ്യാൻ" : "Dual-Screen & Wireless Setup"}
                  </p>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                      displayStatus === "extended"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : displayStatus === "single-or-mirrored"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          : "bg-slate-800 text-slate-300 border border-slate-700"
                    }`}
                  >
                    {displayStatus === "extended"
                      ? isMl
                        ? "Extended Ready ✓"
                        : "2nd Screen Extended ✓"
                      : displayStatus === "single-or-mirrored"
                        ? isMl
                          ? "Single / Mirror Mode"
                          : "Single / Mirrored"
                        : `Code: ${roomId}`}
                  </span>
                </div>

                <ol className="space-y-2 text-slate-200 leading-relaxed list-decimal pl-4">
                  <li>
                    <span className="font-semibold text-white">
                      {isMl ? "Extend മോഡ്:" : "Use Extend Display:"}
                    </span>{" "}
                    {isMl
                      ? "Windows-ൽ Win + P → Extend (Mac-ൽ Extended Display) തിരഞ്ഞെടുക്കുക."
                      : "Press Win + P → Extend on Windows (or System Settings → Displays → Extended on Mac)."}
                  </li>
                  <li>
                    <span className="font-semibold text-white">
                      {isMl ? "Open Output → Screen 2:" : "Open Output & drag to Screen 2:"}
                    </span>{" "}
                    {isMl
                      ? "Open Output തുറന്ന് ആ ടാബ്/വിൻഡോ പ്രൊജക്ടർ സ്ക്രീനിലേക്ക് (Screen 2) നീക്കുക."
                      : "Click Open Output above, pull the new tab out, and drag it onto your Projector screen."}
                  </li>
                  <li>
                    <span className="font-semibold text-white">
                      {isMl ? "Double-Click / F:" : "Double-click anywhere (or F):"}
                    </span>{" "}
                    {isMl
                      ? "പ്രൊജക്ടർ വിൻഡോയിൽ ഡബിൾ-ക്ലിക്ക് ചെയ്താൽ ഉടൻ ഫുൾസ്ക്രീൻ ആകും."
                      : "Double-click anywhere on the projector window to go full screen cleanly."}
                  </li>
                </ol>

                {/* Wireless / 2nd Laptop / Tablet QR Pairing Card */}
                <div className="flex items-center gap-3 rounded-lg border border-slate-700/80 bg-[#0d121b] p-2.5">
                  {qrCodeDataUrl ? (
                    <img
                      src={qrCodeDataUrl}
                      alt={`QR Code for room ${roomId}`}
                      className="h-20 w-20 rounded-md bg-white p-1 shrink-0"
                    />
                  ) : (
                    <div className="h-20 w-20 rounded-md bg-slate-800 flex items-center justify-center shrink-0">
                      <QrCode className="h-8 w-8 text-slate-500" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[11px] font-semibold text-white">
                      {isMl ? "മറ്റൊരു ലാപ്ടോപ്പ് / ടാബ്‌ലെറ്റ്" : "Or Pair Another Laptop / Tablet"}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {isMl
                        ? "QR സ്കാൻ ചെയ്യുക അല്ലെങ്കിൽ Output വിൻഡോയിൽ ഈ കോഡ് നൽകുക:"
                        : "Scan QR or enter this Room Code on the projector device:"}
                    </p>
                    <p className="font-mono-tabular text-sm font-bold tracking-[0.2em] text-amber-300">
                      {roomId}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={handleCopyOutputUrl}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {copiedLink
                        ? isMl
                          ? "ലിങ്ക് പകർത്തി!"
                          : "Copied URL!"
                        : isMl
                          ? "ലിങ്ക് പകർത്തുക"
                          : "Copy URL"}
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={stageOutputPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="open-stage-monitor-link"
                      title={
                        isMl
                          ? "ഗായകസംഘത്തിനും പാസ്റ്റർക്കുമുള്ള Stage Confidence Monitor തുറക്കുക"
                          : "Open Stage Confidence Monitor (Current + Next Slide + Clock)"
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <Tv className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? "സ്റ്റേജ് വ്യൂ" : "Stage View"}</span>
                    </a>
                    <a
                      href={outputPath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
                    >
                      <span>{isMl ? "ഔട്ട്പുട്ട് തുറക്കുക" : "Launch Output"}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>

          <a
            href={stageOutputPath}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-stage-view-link"
            title={
              isMl
                ? "ഗായകസംഘം / പാസ്റ്റർ സ്റ്റേജ് മോണിറ്റർ തുറക്കുക (Current + Up Next + Clock)"
                : "Open Stage Confidence Monitor (for Worship Team / Pastor tablet)"
            }
            className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 whitespace-nowrap shrink-0 transition-colors"
          >
            <Tv className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>{isMl ? "സ്റ്റേജ്" : "Stage"}</span>
          </a>

          <button
            type="button"
            onClick={handleEnterFullscreen}
            title={
              isMl
                ? "ഈ സ്ക്രീനിൽ മാത്രം ഫുൾസ്ക്രീൻ (F) — പ്രൊജക്ടറിന് 'ഔട്ട്പുട്ട് വിൻഡോ' ഉപയോഗിക്കുക"
                : "Fullscreen on THIS screen only (F). For a second projector screen, use Open Output."
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? "ഈ സ്ക്രീൻ (F)" : "This Screen (F)"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={isMl ? "പ്രൊജക്ടർ കൺസോൾ അടയ്ക്കുക" : "Close projector console"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 cursor-pointer shrink-0 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Stage Modes & Quick Tools Toolbar */}
      <div
        ref={toolbarMenusRef}
        className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#101621] px-4 py-2 sm:px-5 text-xs"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            title={isMl ? "ലൈവ്" : "Live"}
            aria-label={isMl ? "ലൈവ്" : "Live"}
            aria-pressed={projectorState.mode === "live"}
            onClick={() => updateState((p) => ({ ...p, mode: "live" }))}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "live"
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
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
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "black"
                ? "bg-rose-600 text-white shadow-xs"
                : "border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <MonitorOff className="h-3.5 w-3.5" aria-hidden="true" />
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
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "clear"
                ? "bg-amber-400 text-slate-950 shadow-xs"
                : "border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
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
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "logo"
                ? "bg-sky-600 text-white shadow-xs"
                : "border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isMl ? "ലോഗോ (L)" : "Logo (L)"}</span>
          </button>

          {projectorState.contentKind !== "song" && (
            <button
              type="button"
              onClick={handleReturnToActiveSong}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 font-semibold text-sky-200 hover:bg-sky-500/25 whitespace-nowrap cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isMl ? "ഗാനത്തിലേക്ക്" : "Back to Song"}</span>
            </button>
          )}
        </div>

        {/* Right Popover Tools: Countdown Timer, Alert Banner, Shortcuts, Display Options */}
        <div className="relative flex flex-wrap items-center gap-1.5">
          {/* Countdown Timer Tool */}
          <div className="relative">
            <button
              type="button"
              data-testid="projector-timer-btn"
              onClick={() => {
                setTimerMenuOpen((o) => !o);
                setAlertMenuOpen(false);
                setDisplayMenuOpen(false);
                setShortcutsOpen(false);
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                countdownText
                  ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                  : timerMenuOpen
                    ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
                    : "border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-slate-500 hover:text-white"
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span className="font-mono-tabular tabular-nums">
                {countdownText ? countdownText : isMl ? "ടൈമർ" : "Timer"}
              </span>
            </button>

            {timerMenuOpen && (
              <div
                data-testid="projector-timer-panel"
                className="absolute right-0 top-full mt-2 z-30 w-[min(300px,calc(100vw-2rem))] rounded-xl border border-slate-700/90 bg-[#121925]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-400">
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
                      className="rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400 hover:text-white cursor-pointer"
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
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0d121b] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    aria-label="Custom countdown minutes"
                    className="w-20 rounded-lg border border-slate-700/80 bg-[#0d121b] px-2.5 py-1.5 text-xs font-mono-tabular text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleStartCountdown(Number(customMinutes) || 5, true)}
                    className="flex-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    {isMl ? "ആരംഭിക്കുക" : "Start on Logo"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sanctuary Alert / Nursery Notice Tool */}
          <div className="relative">
            <button
              type="button"
              data-testid="projector-alert-btn"
              onClick={() => {
                setAlertDraft(projectorState.alertBanner);
                setAlertMenuOpen((o) => !o);
                setTimerMenuOpen(false);
                setDisplayMenuOpen(false);
                setShortcutsOpen(false);
              }}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                projectorState.alertBanner.trim()
                  ? "border-amber-400/70 bg-amber-400 text-slate-950"
                  : alertMenuOpen
                    ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
                    : "border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-slate-500 hover:text-white"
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
                className="absolute right-0 top-full mt-2 z-30 w-[min(320px,calc(100vw-2rem))] rounded-xl border border-slate-700/90 bg-[#121925]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-400">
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
                      className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-400 text-left cursor-pointer"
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
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0d121b] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyAlert(alertDraft)}
                    className="flex-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    {isMl ? "കാണിക്കുക" : "Show Banner"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyAlert("")}
                    className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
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
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-semibold shrink-0 cursor-pointer transition-colors ${
                displayMenuOpen
                  ? "border-sky-400/70 bg-sky-500/20 text-sky-200 shadow-xs"
                  : "border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-slate-500 hover:text-white"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span className="hidden sm:inline">{isMl ? "ഡിസ്പ്ലേ" : "Display"}</span>
            </button>

            {displayMenuOpen && (
              <div
                role="region"
                aria-label={isMl ? "പ്രൊജക്ടർ ഡിസ്പ്ലേ ക്രമീകരണങ്ങൾ" : "Projector display options"}
                data-testid="projector-display-options-panel"
                className="absolute right-0 top-full mt-2 z-30 w-[min(330px,calc(100vw-2rem))] max-h-[75vh] overflow-y-auto rounded-xl border border-slate-700/90 bg-[#121925]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-3"
              >
                {hasDualScript && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                      {isMl ? "ലിപി" : "Script"}
                    </p>
                    <div className="inline-flex w-full items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5">
                      {(
                        [
                          {
                            id: "primary",
                            en:
                              projectorState.contentKind === "scripture"
                                ? "Primary"
                                : song.category === "malayalam"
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
                              ? "bg-sky-500 text-white"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {isMl ? m.ml : m.en}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {isMl ? "അക്ഷര വലിപ്പം" : "Text Size"}
                  </p>
                  <div className="inline-flex w-full items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5">
                    {(["sm", "md", "lg", "xl"] as ProjectorTextScale[]).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => updateState((p) => ({ ...p, textScale: sc }))}
                        className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-mono-tabular font-semibold uppercase whitespace-nowrap cursor-pointer transition-colors ${
                          projectorState.textScale === sc
                            ? "bg-amber-400 text-slate-950"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {sc}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {isMl ? "സ്ലൈഡ് സ്ഥാനം" : "Text Position"}
                  </p>
                  <div className="inline-flex w-full items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5">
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
                            ? "bg-sky-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {isMl ? pos.ml : pos.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {isMl ? "സ്ലൈഡ് മാറ്റം" : "Slide Transition"}
                  </p>
                  <div className="inline-flex w-full items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5">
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
                            ? "bg-sky-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {isMl ? tr.ml : tr.en}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam Font"}
                  </span>
                  <select
                    data-testid="projector-ml-font-select"
                    aria-label={isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam font"}
                    value={malayalamFontId}
                    onChange={(e) => setMalayalamFont(e.target.value as MalayalamFontId)}
                    className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-sky-400 focus:outline-none cursor-pointer"
                  >
                    {MALAYALAM_FONT_PRESETS.map((preset) => (
                      <option
                        key={preset.id}
                        value={preset.id}
                        className="bg-[#121925] text-slate-100"
                      >
                        {isMl ? preset.labelMl : preset.labelEn}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs font-semibold text-slate-200 cursor-pointer hover:border-slate-600">
                  <span>{isMl ? "സ്ലൈഡ് നമ്പർ കാണിക്കുക" : "Show Slide #"}</span>
                  <input
                    type="checkbox"
                    checked={projectorState.showSlideCounter}
                    onChange={(e) =>
                      updateState((p) => ({ ...p, showSlideCounter: e.target.checked }))
                    }
                    className="accent-sky-400 rounded cursor-pointer"
                  />
                </label>

                <label className="block space-y-1.5 pt-1 border-t border-slate-800/90">
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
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
                    className="w-full rounded-lg border border-slate-700/80 bg-[#0d121b] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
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
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shrink-0 cursor-pointer transition-colors ${
                shortcutsOpen
                  ? "border-sky-400/70 bg-sky-500/20 text-sky-200"
                  : "border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white"
              }`}
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {shortcutsOpen && (
              <div className="absolute right-0 top-full mt-2 z-30 w-64 rounded-xl border border-slate-700/90 bg-[#121925]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-400">
                  {isMl ? "ഓപ്പറേറ്റർ കീകൾ" : "Operator Shortcuts"}
                </p>
                <div className="space-y-1.5 text-[11px]">
                  {[
                    ["Space / →", isMl ? "അടുത്ത സ്ലൈഡ്" : "Next Slide"],
                    ["←", isMl ? "മുമ്പത്തെ സ്ലൈഡ്" : "Previous Slide"],
                    ["1 – 9", isMl ? "നേരിട്ട് സ്ലൈഡിലേക്ക്" : "Jump to Slide #"],
                    ["Home / End", isMl ? "ആദ്യം / അവസാനം" : "First / Last Slide"],
                    ["/", isMl ? "ഗാനം / ബൈബിൾ തിരയുക" : "Switch Song / Bible"],
                    ["B / C / L", isMl ? "കറുപ്പ് / മായ്ക്കുക / ലോഗോ" : "Black / Clear / Logo"],
                    ["F", isMl ? "ഫുൾസ്ക്രീൻ" : "Fullscreen Output"],
                  ].map(([k, desc]) => (
                    <div key={k} className="flex items-center justify-between gap-2 text-slate-300">
                      <span>{desc}</span>
                      <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono-tabular text-[10px] text-sky-300">
                        {k}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Auto-Hiding Dual-Screen Readiness Bar (vanishes once Output connects) */}
      {!outputConnected && !setupStripDismissed && (
        <div
          data-testid="projector-guided-strip"
          className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/25 bg-[#0e1929] px-4 py-2 sm:px-5 text-xs"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span
              data-testid="projector-display-status-badge"
              className={`inline-flex items-center gap-1.5 font-medium ${
                displayStatus === "extended"
                  ? "text-emerald-300"
                  : displayStatus === "single-or-mirrored"
                    ? "text-amber-300"
                    : "text-slate-300"
              }`}
            >
              <span
                className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                  displayStatus === "extended"
                    ? "bg-emerald-500/25 text-emerald-300"
                    : "bg-amber-400/20 text-amber-300"
                }`}
              >
                {displayStatus === "extended" ? "✓" : "1"}
              </span>
              {displayStatus === "extended"
                ? isMl
                  ? "Extend ഡിസ്പ്ലേ തയ്യാറാണ്"
                  : "2nd Screen Extended"
                : displayStatus === "single-or-mirrored"
                  ? isMl
                    ? "Mirror/Single സ്ക്രീൻ — Win+P → Extend നൽകുക"
                    : "Single/Mirrored — Press Win + P → Extend"
                  : isMl
                    ? "Win+P → Extend നൽകുക"
                    : "Set Display to Extend (Win + P)"}
            </span>

            <span className="inline-flex items-center gap-1.5 text-slate-200">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500/25 text-[10px] font-bold text-sky-300">
                2
              </span>
              <a
                href={outputPath}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-sky-300 underline decoration-sky-400/50 underline-offset-2 hover:text-sky-200"
              >
                {isMl ? "Open Output തുറക്കുക ↗" : "Open Output ↗"}
              </a>
              <span className="text-slate-500">·</span>
              <button
                type="button"
                onClick={() => setSetupGuideOpen(true)}
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span>{isMl ? `QR / കോഡ്: ${roomId}` : `QR / Code: ${roomId}`}</span>
              </button>
            </span>

            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-700 text-[10px] font-bold text-slate-200">
                3
              </span>
              <span>
                {isMl
                  ? "Screen 2-ലേക്ക് മാറ്റി Double-Click ചെയ്യുക"
                  : "Drag tab to Screen 2 & double-click for Fullscreen"}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSetupStripDismissed(true)}
            aria-label={isMl ? "സഹായ ബാർ മറയ്ക്കുക" : "Dismiss setup guide bar"}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isMl ? "മറയ്ക്കുക" : "Dismiss"}</span>
          </button>
        </div>
      )}

      {/* Balanced Two-Column Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-3.5 p-3.5 sm:p-4 overflow-y-auto lg:overflow-hidden">
        {/* Left Column: VerseView 4-Tab Workspace (Live Cues, Songs, Bible, Stage Notes) + Bottom Transport */}
        <div className="lg:min-h-0 flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#121925] p-3.5">
          {/* Source Switcher Tab Bar + Inline Slide Tools */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-2.5 text-xs">
            <div
              role="tablist"
              aria-label="Projector workspace sources"
              className="inline-flex flex-wrap items-center rounded-lg border border-slate-700/80 bg-[#0d121b] p-0.5 gap-0.5"
            >
              {(
                [
                  { id: "cues", en: `Live Cues (${totalSlides})`, ml: `സ്ലൈഡുകൾ (${totalSlides})`, Icon: Play },
                  { id: "songs", en: "Songs (4,936)", ml: "ഗാനങ്ങൾ", Icon: Music },
                  { id: "bible", en: "Bible (66)", ml: "ബൈബിൾ", Icon: BookOpen },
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
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? "bg-sky-500 text-white shadow-xs"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? ml : en}</span>
                  </button>
                );
              })}
            </div>

            {leftTab === "cues" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <div
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                    autoLoopSeconds > 0
                      ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                      : "border-slate-700/80 bg-slate-900/80 text-slate-300"
                  }`}
                >
                  <Repeat className="h-3 w-3 text-sky-400" aria-hidden="true" />
                  <select
                    aria-label={isMl ? "ഓട്ടോ ലൂപ്പ്" : "Auto-advance slide loop"}
                    data-testid="projector-autoloop-select"
                    value={autoLoopSeconds}
                    onChange={(e) =>
                      setAutoLoopSeconds(Number(e.target.value) as 0 | 5 | 8 | 12)
                    }
                    className="bg-transparent focus:outline-none cursor-pointer"
                  >
                    <option value={0} className="bg-[#121925]">Loop: Off</option>
                    <option value={5} className="bg-[#121925]">Loop: 5s</option>
                    <option value={8} className="bg-[#121925]">Loop: 8s</option>
                    <option value={12} className="bg-[#121925]">Loop: 12s</option>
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
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                    editingSlides
                      ? "border-amber-400 bg-amber-400 text-slate-950"
                      : "border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400"
                  }`}
                >
                  <Edit3 className="h-3 w-3" aria-hidden="true" />
                  <span>{editingSlides ? (isMl ? "അടയ്ക്കുക" : "Close Editor") : isMl ? "വരികൾ തിരുത്തുക" : "Edit Slides"}</span>
                </button>
              </div>
            )}
          </div>

          {/* Active Left Tab Body */}
          {leftTab === "cues" && (
            <>
              {editingSlides ? (
                <div
                  data-testid="projector-slide-editor-panel"
                  className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-y-auto"
                >
                  <p className="text-xs text-slate-400">
                    {isMl
                      ? "സ്ലൈഡുകൾ തിരുത്തുക (ഒഴിഞ്ഞ വരി പുതിയ സ്ലൈഡ് തുടങ്ങും):"
                      : "Edit live slide text below (separate slides with a blank line):"}
                  </p>
                  <div className="flex-1 min-h-[200px] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <textarea
                      value={editPrimaryDraft}
                      onChange={(e) => setEditPrimaryDraft(e.target.value)}
                      aria-label="Edit primary slides"
                      className="h-full min-h-[180px] w-full rounded-xl border border-slate-700 bg-[#0d121b] p-3 text-xs sm:text-sm text-white scripture-ml focus:border-sky-400 focus:outline-none"
                    />
                    <textarea
                      value={editSecondaryDraft}
                      onChange={(e) => setEditSecondaryDraft(e.target.value)}
                      aria-label="Edit secondary slides"
                      placeholder="Optional secondary language / Manglish slides..."
                      className="h-full min-h-[180px] w-full rounded-xl border border-slate-700 bg-[#0d121b] p-3 text-xs sm:text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div className="shrink-0 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingSlides(false)}
                      className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      {isMl ? "റദ്ദാക്കുക" : "Cancel"}
                    </button>
                    <button
                      type="button"
                      data-testid="projector-save-slides-btn"
                      onClick={handleSaveSlideEdits}
                      className="rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      {isMl ? "അപ്ഡേറ്റ് ചെയ്യുക" : "Apply Live Edits"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="max-h-[280px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 content-start">
                    {Array.from({ length: totalSlides }, (_, idx) => {
                      const active = idx === safeSlideIndex && projectorState.mode === "live";
                      const isNext = idx === safeSlideIndex + 1;
                      const primary = projectorState.slides[idx]?.trim() || "";
                      const secondary = projectorState.slidesSecondary[idx]?.trim() || "";

                      return (
                        <button
                          key={idx}
                          type="button"
                          data-testid={`projector-slide-card-${idx}`}
                          onClick={() => handleGoToSlide(idx)}
                          className={`group text-left rounded-xl border p-3 transition-all cursor-pointer flex flex-col justify-start gap-2 ${
                            active
                              ? "border-sky-400 bg-[#1a2940] shadow-[0_0_0_1px_rgba(56,189,248,0.35)]"
                              : isNext
                                ? "border-amber-400/35 bg-[#172133] hover:border-amber-400/60"
                                : "border-slate-800 bg-[#161f2e] hover:border-slate-600 hover:bg-[#1a2436]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-mono-tabular text-xs font-bold ${
                                active
                                  ? "text-sky-300"
                                  : isNext
                                    ? "text-amber-300"
                                    : "text-slate-400"
                              }`}
                            >
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            {active ? (
                              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                                LIVE
                              </span>
                            ) : isNext ? (
                              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-300/85">
                                NEXT
                              </span>
                            ) : null}
                          </div>
                          <div className="space-y-1.5">
                            {primary && (
                              <p className="whitespace-pre-line text-sm font-medium leading-snug text-slate-100 scripture-ml line-clamp-4">
                                {primary}
                              </p>
                            )}
                            {secondary && (
                              <p className="whitespace-pre-line text-xs leading-snug text-slate-400 line-clamp-3">
                                {secondary}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Transport Bar */}
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="projector-prev-slide-btn"
                    disabled={safeSlideIndex <= 0}
                    onClick={() => handleStepSlide(-1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-35 whitespace-nowrap cursor-pointer transition-colors"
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
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/60 text-slate-300 hover:text-white hover:bg-slate-700 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-slate-300 tabular-nums">
                    {String(safeSlideIndex + 1).padStart(2, "0")} /{" "}
                    {String(totalSlides).padStart(2, "0")}
                  </span>
                  {nextScheduleItem && (
                    <button
                      type="button"
                      onClick={() => handleProjectScheduleItem(nextScheduleItem)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 whitespace-nowrap cursor-pointer transition-colors max-w-[200px] truncate"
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-35 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span>{isMl ? "അടുത്ത സ്ലൈഡ്" : "Next Slide"}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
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
              onProjectScripture={(patch, slideIdx = 0) => {
                setProjectorState((prev) => ({
                  ...prev,
                  ...patch,
                  slideIndex: clampSlideIndex(slideIdx, patch.slides?.length ?? 1),
                  updatedAt: Date.now(),
                }));
              }}
              onAddScheduleItem={handleAddScheduleItem}
            />
          )}

          {leftTab === "notes" && (
            <ProjectorStageNotesTab
              locale={locale}
              onProjectCustom={(patch) => {
                setProjectorState((prev) => ({
                  ...prev,
                  ...patch,
                  updatedAt: Date.now(),
                }));
                setLeftTab("cues");
              }}
              onAddScheduleItem={handleAddScheduleItem}
            />
          )}
        </div>

        {/* Right Control Inspector: Live Monitor + Up Next + Backdrop Grid + Unified Worship Schedule */}
        <aside className="min-h-0 flex flex-col gap-3 lg:overflow-y-auto pr-0.5">
          {/* 1. Live Output Monitor + Compact Up Next Preview */}
          <div className="rounded-xl border border-slate-800 bg-[#121925] p-3 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-sky-400">
                {isMl ? "തത്സമയ പ്രദർശനം" : "Live Output Monitor"}
              </span>
              <div className="flex items-center gap-2">
                {autoLoopSeconds > 0 && (
                  <span className="font-mono-tabular text-[10px] font-bold uppercase text-amber-300">
                    Loop {autoLoopSeconds}s
                  </span>
                )}
                <span className="font-mono-tabular text-[11px] font-semibold uppercase text-emerald-400">
                  {projectorState.mode}
                </span>
              </div>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-700/80 bg-black shadow-inner">
              <ProjectorScreen state={projectorState} embedded />
            </div>

            {/* Up Next Cue Strip */}
            <div className="rounded-lg border border-slate-800 bg-[#0d121b] px-2.5 py-2 text-xs">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
                  {hasUpNextSlide
                    ? isMl
                      ? `അടുത്ത സ്ലൈഡ് (${upNextSlideIndex + 1})`
                      : `Up Next · Slide ${String(upNextSlideIndex + 1).padStart(2, "0")}`
                    : isMl
                      ? "അവസാന സ്ലൈഡ്"
                      : "Final Slide"}
                </span>
                {hasUpNextSlide && (
                  <button
                    type="button"
                    onClick={() => handleStepSlide(1)}
                    className="text-[11px] font-semibold text-sky-300 hover:underline cursor-pointer"
                  >
                    {isMl ? "പോകുക →" : "Advance →"}
                  </button>
                )}
              </div>
              {hasUpNextSlide ? (
                <p className="text-[11px] text-slate-300 line-clamp-2 whitespace-pre-line scripture-ml">
                  {upNextPrimary}
                </p>
              ) : nextScheduleItem ? (
                <button
                  type="button"
                  onClick={() => handleProjectScheduleItem(nextScheduleItem)}
                  className="text-[11px] text-sky-300 hover:underline text-left cursor-pointer"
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
                <p className="text-[11px] text-slate-400">
                  {isMl
                    ? "ഈ ഇനത്തിന്റെ അവസാന സ്ലൈഡിലാണ്."
                    : "At the end of this item."}
                </p>
              )}
            </div>
          </div>

          {/* 2. Organized Projector Backgrounds Grid (6x2) */}
          <div className="rounded-xl border border-slate-800 bg-[#121925] p-3 space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-sky-400">
                {isMl ? "പശ്ചാത്തലങ്ങൾ" : "Projector Backdrops"}
              </span>
              <span className="truncate text-[11px] font-medium text-slate-300">
                {isMl ? activeBackdropInfo?.labelMl : activeBackdropInfo?.labelEn}
              </span>
            </div>

            <div
              role="group"
              aria-label={isMl ? "പ്രൊജക്ടർ പശ്ചാത്തലം" : "Projector backdrop theme"}
              className="grid grid-cols-6 gap-1.5"
            >
              {PROJECTOR_BACKDROPS.map((b) => {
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
                    className={`relative aspect-video w-full overflow-hidden rounded-md border ${b.swatchClass} cursor-pointer transition-all ${
                      selected
                        ? "ring-2 ring-amber-400 scale-[1.03]"
                        : "opacity-80 hover:opacity-100 hover:border-slate-400"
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
              })}
            </div>
          </div>

          {/* 3. Unified VerseView Worship Schedule Queue (Songs + Scripture + Custom Notes) */}
          <div
            data-testid="projector-schedule-panel"
            className="flex flex-col rounded-xl border border-slate-800 bg-[#121925] overflow-hidden shrink-0 lg:flex-1 lg:min-h-[140px]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-3 py-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-sky-400">
                {isMl ? `ആരാധന ക്രമം (${schedule.length})` : `Worship Schedule (${schedule.length})`}
              </span>
              <div className="flex items-center gap-1.5">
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
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={schedule.length === 0}
                  onClick={handleExportSchedule}
                  title={isMl ? "ഷെഡ്യൂൾ എക്സ്പോർട്ട് ചെയ്യുക" : "Export schedule (.json)"}
                  aria-label={isMl ? "ഷെഡ്യൂൾ എക്സ്പോർട്ട്" : "Export schedule"}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-35 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {!isInSetlist && (
                  <button
                    type="button"
                    onClick={onAddCurrentToSetlist}
                    className="text-[11px] font-semibold text-amber-300 hover:underline cursor-pointer pl-1"
                  >
                    {isMl ? "+ ഇപ്പോഴത്തേത്" : "+ Current"}
                  </button>
                )}
              </div>
            </div>

            {scheduleImportStatus && (
              <div className="border-b border-slate-800 bg-sky-500/10 px-3 py-1 text-[11px] text-sky-200">
                {scheduleImportStatus}
              </div>
            )}

            <div className="overflow-y-auto divide-y divide-slate-800/80">
              {schedule.length === 0 ? (
                <div className="px-3 py-3 text-xs text-slate-400">
                  {isMl
                    ? "ഗാനങ്ങളോ ബൈബിൾ ഭാഗങ്ങളോ കുറിപ്പുകളോ + Schedule വഴി ചേർക്കുക."
                    : "Queue songs, Bible readings, or announcements from the tabs on the left."}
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
                        ? item.song.title
                        : `${item.song.slideCount} slides`
                      : item.kind === "scripture"
                        ? item.versionLabel
                        : `${item.slides.length} slides`;
                  const kindTag =
                    item.kind === "song" ? "SONG" : item.kind === "scripture" ? "BIBLE" : "NOTE";

                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                        isCurrent ? "bg-[#1a2940]" : "hover:bg-slate-800/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleProjectScheduleItem(item)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-bold tracking-wider ${
                              item.kind === "scripture"
                                ? "bg-amber-400/20 text-amber-300"
                                : item.kind === "custom"
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-sky-500/20 text-sky-300"
                            }`}
                          >
                            {kindTag}
                          </span>
                          <p
                            className={`truncate font-semibold ${
                              isCurrent ? "text-sky-300" : "text-slate-100"
                            }`}
                          >
                            {idx + 1}. {label}
                          </p>
                        </div>
                        <p className="truncate text-[11px] text-slate-400 pl-0.5">{subLabel}</p>
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveScheduleItem(item.id, "up")}
                          aria-label="Move schedule item up"
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === schedule.length - 1}
                          onClick={() => handleMoveScheduleItem(item.id, "down")}
                          aria-label="Move schedule item down"
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveScheduleItem(item)}
                          aria-label="Remove from schedule"
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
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
          <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-[#121925] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
              <div className="inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5">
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
                          ? "bg-sky-500 text-white"
                          : "text-slate-400 hover:text-white"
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {quickTab === "songs" && (
                <>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      ref={quickSearchInputRef}
                      type="text"
                      data-testid="quick-song-search-input"
                      value={quickSongQuery}
                      onChange={(e) => setQuickSongQuery(e.target.value)}
                      placeholder={
                        isMl
                          ? "ഗാനത്തിന്റെ പേര്, Manglish അല്ലെങ്കിൽ വരികൾ തിരയുക..."
                          : "Search song title, Malayalam, Manglish, or lyrics..."
                      }
                      className="w-full rounded-xl border border-slate-700 bg-[#0d121b] pl-9 pr-9 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                    {quickSongQuery && (
                      <button
                        type="button"
                        onClick={() => setQuickSongQuery("")}
                        aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear song search"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {quickSongLoading ? (
                    <div className="flex items-center justify-center py-8 text-xs text-slate-400 gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                      <span>{isMl ? "തിരയുന്നു..." : "Searching archive..."}</span>
                    </div>
                  ) : quickSongResults.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      {isMl ? "ഗാനങ്ങളൊന്നും കണ്ടെത്തിയില്ല." : "No matching songs found."}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#0d121b] max-h-80 overflow-y-auto">
                      {quickSongResults.map((item) => {
                        const queued = setlist.some((s) => s.id === item.id);
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs hover:bg-slate-800/40"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-slate-100 scripture-ml">
                                {item.nativeTitle || item.title}
                              </p>
                              {item.matchedLine && quickSongQuery.trim() && (
                                <p className="truncate text-[11px] text-sky-200 scripture-ml">
                                  {findHighlightedParts(
                                    item.matchedLine,
                                    quickSongQuery.trim(),
                                    hasMalayalamChars(item.matchedLine) ? "ml" : "en"
                                  ).map((seg, i) =>
                                    seg.highlight ? (
                                      <mark key={i} className="rounded bg-amber-400/25 px-0.5 text-amber-200">
                                        {seg.text}
                                      </mark>
                                    ) : (
                                      <span key={i}>{seg.text}</span>
                                    )
                                  )}
                                </p>
                              )}
                              <p className="truncate text-[11px] text-slate-400">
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
                                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-400 disabled:opacity-45 cursor-pointer"
                                >
                                  {queued ? (isMl ? "ചേർത്തു" : "Queued") : isMl ? "+ ക്രമം" : "+ Queue"}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectSetlistSong(item);
                                  setQuickFindOpen(false);
                                }}
                                className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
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
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-sky-200 hover:border-sky-400 cursor-pointer"
                      >
                        {refStr}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_VERSE_SEARCH_SUGGESTIONS.slice(0, 4).map((s) => (
                      <button
                        key={s.query}
                        type="button"
                        onClick={() => {
                          setBibleError(null);
                          setBibleQuery(s.query);
                        }}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-sky-200 hover:border-sky-400 cursor-pointer"
                      >
                        {isMl ? s.labelMl : s.labelEn}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      data-testid="quick-bible-ref-input"
                      value={bibleQuery}
                      onChange={(e) => {
                        setBibleError(null);
                        setBibleQuery(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleProjectBiblePassage();
                      }}
                      placeholder="John 3:16, love, sneham, nalla idayan..."
                      aria-label="Bible verse reference or keyword search"
                      className="sm:col-span-2 rounded-xl border border-slate-700 bg-[#0d121b] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                    <select
                      value={bibleVersion}
                      onChange={(e) => setBibleVersion(e.target.value as BibleVersionChoice)}
                      aria-label="Bible translation"
                      className="rounded-xl border border-slate-700 bg-[#0d121b] px-3 py-2 text-xs font-semibold text-slate-100 focus:border-sky-400 focus:outline-none"
                    >
                      <option value="en-ml">EN + ML Parallel</option>
                      <option value="en-web">English (WEB)</option>
                      <option value="ml-irvmal">Malayalam (IRVMAL)</option>
                      <option value="en-kjv">English (KJV)</option>
                    </select>
                  </div>

                  {!parsePassageRefOrRange(bibleQuery.trim(), CANON_66) &&
                    bibleQuery.trim().length >= 2 && (
                      <div className="rounded-xl border border-slate-800 bg-[#0d121b] max-h-60 overflow-y-auto divide-y divide-slate-800/80">
                        {quickBibleSearching ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                            <span>Searching Bible verses...</span>
                          </div>
                        ) : quickBibleSearchResults.length === 0 ? (
                          <p className="py-5 text-center text-xs text-slate-400">
                            No matching verses found for &ldquo;{bibleQuery}&rdquo;.
                          </p>
                        ) : (
                          <>
                            <div className="px-3 py-1.5 text-[11px] font-semibold text-sky-300 bg-[#0b1018]">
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
                                  className="w-full text-left px-3 py-2 hover:bg-slate-800/60 cursor-pointer space-y-1 transition-colors"
                                >
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-bold text-amber-300">
                                      {hit.referenceEn} · {hit.referenceMl}
                                    </span>
                                    <span className="text-[11px] font-semibold text-sky-300">
                                      Go Live →
                                    </span>
                                  </div>
                                  {hit.textMl && (
                                    <p className="text-xs text-slate-100 line-clamp-2 scripture-ml">
                                      {mlParts.map((seg, i) =>
                                        seg.highlight ? (
                                          <mark key={i} className="rounded bg-amber-400/25 px-0.5 text-amber-200">
                                            {seg.text}
                                          </mark>
                                        ) : (
                                          <span key={i}>{seg.text}</span>
                                        )
                                      )}
                                    </p>
                                  )}
                                  {hit.textEn && (
                                    <p className="text-[11px] text-slate-400 line-clamp-1">
                                      {enParts.map((seg, i) =>
                                        seg.highlight ? (
                                          <mark key={i} className="rounded bg-amber-400/25 px-0.5 text-amber-200">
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
                    <div className="inline-flex items-center gap-2 text-xs text-slate-300">
                      <span>{isMl ? "ഒരു സ്ലൈഡിൽ വാക്യങ്ങൾ:" : "Verses per slide:"}</span>
                      {([1, 2] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setVersesPerSlide(cnt)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                            versesPerSlide === cnt
                              ? "border-sky-400 bg-sky-500/25 text-white"
                              : "border-slate-700 text-slate-400"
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
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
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
                    className="w-full rounded-xl border border-slate-700 bg-[#0d121b] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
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
                    className="w-full rounded-xl border border-slate-700 bg-[#0d121b] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      data-testid="quick-project-custom-btn"
                      onClick={handleProjectCustomSlide}
                      className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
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

      {/* Single-Screen Fullscreen Presentation Stage (works both via Fullscreen API & CSS viewport overlay) */}
      {singleFullscreenOpen && (
        <div
          ref={fullscreenStageRef}
          className="fixed inset-0 z-[70] h-dvh w-screen bg-black overflow-hidden"
        >
          <ProjectorScreen state={projectorState} />

          {/* Floating Stage Controls Bar */}
          <div className="opacity-85 hover:opacity-100 transition-opacity fixed top-4 right-4 z-50 flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-1.5 text-xs text-white backdrop-blur-md">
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
              {safeSlideIndex + 1}/{totalSlides}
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
                projectorState.mode === "clear" ? "bg-amber-400 text-slate-950" : "hover:bg-white/15"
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
                projectorState.mode === "logo" ? "bg-sky-600" : "hover:bg-white/15"
              }`}
            >
              L
            </button>
            {nextSetlistSong && (
              <button
                type="button"
                onClick={() => onSelectSetlistSong(nextSetlistSong)}
                title={`Next Song: ${nextSetlistSong.nativeTitle || nextSetlistSong.title}`}
                className="rounded-lg border border-sky-400/40 bg-sky-500/20 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/35 cursor-pointer max-w-[110px] truncate"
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
    </div>
  );
}
