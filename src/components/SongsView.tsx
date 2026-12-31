import "./songs/songbook.css";
import { LibraryBig, ScanText, Settings2, ChevronsDown } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Locale, ThemeMode } from "../types/bible";
import type { SongCategoryInfo, SongDetail, SongSummary } from "../types/songs";
import { Bookmark, ChevronLeft, ChevronRight, Loader2, Music, Pause, Play, Radio, Search, Settings, X } from "lucide-react";
import sanctuaryBackdropImg from "../assets/images/songs_sanctuary_backdrop_1798267968074.jpg";
import { SongsSearchModal } from "./songs/SongsSearchModal";
import { SongsSettingsDrawer } from "./songs/SongsSettingsDrawer";
import { YouTubeSignLink } from "./songs/YouTubeSignLink";
import {
  fetchSongDetailOfflineAware,
  fetchSongsCategoriesOfflineAware,
  getCachedSongDetailSync,
  getCachedSongsCategoriesSync,
  getCachedSongsSearchSync,
  searchSongsOfflineAware,
} from "../lib/local-api";

const WorshipProjectorStudio = lazy(() =>
  import("./WorshipProjectorStudio").then((m) => ({
    default: m.WorshipProjectorStudio,
  }))
);
import {
  addSongToSetlist,
  loadWorshipSetlist,
  moveSetlistSong,
  removeSongFromSetlist,
  saveWorshipSetlist,
} from "../lib/projector-sync";
import {
  deriveSongsNavUpdate,
  getSongsCollectionTabs,
  type SongsCategoryFilter,
  type SongsNavCounts,
  type SongsNavSection,
} from "../lib/songs-nav";
import { parseSongStanza } from "../lib/songs-stanza";
import { buildSongDetailFields } from "../lib/songs-details";
import { useMalayalamFont } from "../hooks/useMalayalamFont";
import {
  DEFAULT_SONGS_PREFERENCES,
  buildSongsBackupJson,
  computeCapoShapeKey,
  formatSongLyricsForCopy,
  getLineHeightForSpacing,
  loadSongsPreferences,
  loadStageAdjustmentsMap,
  parseSongsBackupJson,
  resolveSongsThemeTokens,
  saveSongsPreferences,
  saveStageAdjustmentsMap,
  transposeMusicalKey,
  type SongStageAdjustment,
  type SongsUserPreferences,
} from "../lib/songs-settings";

interface Props {
  locale: Locale;
  appTheme?: ThemeMode;
  activeSection?: SongsNavSection;
  onChangeSection?: (section: SongsNavSection) => void;
  requestedSong?: { id: number; nonce: number } | null;
  homeOpenNonce?: number;
  searchOpenNonce?: number;
  browseOpenNonce?: number;
  onSearchModalOpenChange?: (open: boolean) => void;
  onCountsChange?: (counts: SongsNavCounts) => void;
}

const FAVORITES_STORAGE_KEY = "sbn_song_favorites_v1";
const ARCHIVE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function loadSavedSongIds(): number[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((n): n is number => typeof n === "number" && Number.isFinite(n))
      : [];
  } catch {
    return [];
  }
}

export function SongsView({
  locale,
  appTheme = "light",
  activeSection = "all",
  onChangeSection,
  requestedSong = null,
  homeOpenNonce = 0,
  searchOpenNonce = 0,
  browseOpenNonce = 0,
  onSearchModalOpenChange,
  onCountsChange,
}: Props) {
  const isMl = locale === "ml";
  const prefersReducedMotion = useReducedMotion();
  const { fontId: malayalamFontId, setMalayalamFont } = useMalayalamFont();

  const [preferences, setPreferences] = useState<SongsUserPreferences>(() =>
    loadSongsPreferences()
  );
  const [stageAdjustmentsMap, setStageAdjustmentsMap] = useState<
    Record<string, SongStageAdjustment>
  >(() => loadStageAdjustmentsMap());
  const [autoScrollActive, setAutoScrollActive] = useState<boolean>(false);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const wakeLockSupported =
    typeof navigator !== "undefined" && "wakeLock" in navigator;
  const [metronomeActive, setMetronomeActive] = useState<boolean>(false);
  const [metronomeBeat, setMetronomeBeat] = useState<number>(0);
  const [metronomeSoundOn, setMetronomeSoundOn] = useState<boolean>(true);
  const [importStatus, setImportStatus] = useState<"idle" | "success" | "error">("idle");
  const tapTimestampsRef = useRef<number[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stanzaRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const [savedIds, setSavedIds] = useState<number[]>(() => loadSavedSongIds());
  const initialNavState = useMemo(
    () => deriveSongsNavUpdate(activeSection, "all"),
    // Only compute initial state on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const initialCategories = getCachedSongsCategoriesSync();

  const [categories, setCategories] = useState<SongCategoryInfo[]>(
    () => initialCategories?.categories || []
  );
  const [totalArchiveCount, setTotalArchiveCount] = useState<number>(
    () => initialCategories?.totalSongs || 0
  );

  const [activeCategory, setActiveCategory] = useState<SongsCategoryFilter>(
    () => initialNavState.activeCategory
  );
  const [savedOnly, setSavedOnly] = useState<boolean>(
    () => initialNavState.savedOnly
  );
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [activeLetter, setActiveLetter] = useState<string>("ALL");
  const [page, setPage] = useState<number>(1);

  const initialListHit = getCachedSongsSearchSync({
    category: initialNavState.activeCategory,
    page: 1,
    limit: 40,
    ids: initialNavState.savedOnly ? savedIds : undefined,
  });
  const initialSongId = initialListHit?.items?.[0]?.id ?? null;
  const initialSongDetail = initialSongId ? getCachedSongDetailSync(initialSongId) : null;

  const [listLoading, setListLoading] = useState<boolean>(() => !initialListHit);
  const [listError, setListError] = useState<string | null>(null);
  const [items, setItems] = useState<SongSummary[]>(() => initialListHit?.items || []);
  const [totalMatches, setTotalMatches] = useState<number>(() => initialListHit?.total || 0);
  const [totalPages, setTotalPages] = useState<number>(() => initialListHit?.totalPages || 1);

  const [selectedSongId, setSelectedSongId] = useState<number | null>(
    () => requestedSong?.id ?? initialSongId
  );
  const [selectedSong, setSelectedSong] = useState<SongDetail | null>(() =>
    requestedSong?.id ? getCachedSongDetailSync(requestedSong.id) ?? initialSongDetail : initialSongDetail
  );
  const [detailLoading, setDetailLoading] = useState<boolean>(false);

  const scriptMode = preferences.scriptMode;
  const fontSize = preferences.fontSize;
  const [copied, setCopied] = useState<boolean>(false);

  const updatePreferences = useCallback((patch: Partial<SongsUserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      saveSongsPreferences(next);
      return next;
    });
  }, []);

  const resetDisplayPreferences = useCallback(() => {
    updatePreferences({
      scriptMode: DEFAULT_SONGS_PREFERENCES.scriptMode,
      fontSize: DEFAULT_SONGS_PREFERENCES.fontSize,
      textAlign: DEFAULT_SONGS_PREFERENCES.textAlign,
      lineSpacing: DEFAULT_SONGS_PREFERENCES.lineSpacing,
      fontWeight: DEFAULT_SONGS_PREFERENCES.fontWeight,
      readerTheme: DEFAULT_SONGS_PREFERENCES.readerTheme,
      cardStyle: DEFAULT_SONGS_PREFERENCES.cardStyle,
      focusHeader: DEFAULT_SONGS_PREFERENCES.focusHeader,
      showStanzaNumbers: DEFAULT_SONGS_PREFERENCES.showStanzaNumbers,
      showVerseJumpBar: DEFAULT_SONGS_PREFERENCES.showVerseJumpBar,
    });
  }, [updatePreferences]);

  const resetAllPreferences = useCallback(() => {
    const fresh = { ...DEFAULT_SONGS_PREFERENCES };
    setPreferences(fresh);
    saveSongsPreferences(fresh);
    setAutoScrollActive(false);
    setMetronomeActive(false);
  }, []);
  const [worshipSetlist, setWorshipSetlist] = useState<SongSummary[]>(() => {
    const allowed = new Set(["malayalam", "sunday-school", "english"]);
    const loaded = loadWorshipSetlist();
    const filtered = loaded.filter((s) => allowed.has(s.category));
    if (filtered.length !== loaded.length) {
      saveWorshipSetlist(filtered);
    }
    return filtered;
  });

  // Clean overlays — lyrics stay completely uncluttered
  const [searchModalOpen, setSearchModalOpen] = useState<boolean>(false);
  const [settingsDrawerOpen, setSettingsDrawerOpen] = useState<boolean>(false);

  // Full Church Worship Projector Console
  const [projectorConsoleOpen, setProjectorConsoleOpen] = useState<boolean>(false);
  const [projectorStartSlide, setProjectorStartSlide] = useState<number>(0);

  useEffect(() => {
    const next = deriveSongsNavUpdate(activeSection, activeCategory);
    setActiveCategory(next.activeCategory);
    setSavedOnly(next.savedOnly);
    if (activeSection !== "setlist") {
      setPage(1);
    }
  }, [activeSection]);

  // Keep parent header nav highlight synced with whether the Search/Browse modal is open
  useEffect(() => {
    onSearchModalOpenChange?.(searchModalOpen);
  }, [searchModalOpen, onSearchModalOpenChange]);

  const prevHomeNonceRef = useRef(homeOpenNonce);
  const prevSearchNonceRef = useRef(searchOpenNonce);
  const prevBrowseNonceRef = useRef(browseOpenNonce);
  const prevRequestedSongNonceRef = useRef(requestedSong?.nonce ?? 0);

  useEffect(() => {
    if (requestedSong && requestedSong.nonce !== prevRequestedSongNonceRef.current) {
      prevRequestedSongNonceRef.current = requestedSong.nonce;
      setSelectedSongId(requestedSong.id);
      setSearchModalOpen(false);
    }
  }, [requestedSong]);

  useEffect(() => {
    if (homeOpenNonce !== prevHomeNonceRef.current) {
      prevHomeNonceRef.current = homeOpenNonce;
      if (homeOpenNonce > 0) {
        setSearchModalOpen(false);
        setSettingsDrawerOpen(false);
      }
    }
  }, [homeOpenNonce]);

  useEffect(() => {
    if (searchOpenNonce !== prevSearchNonceRef.current) {
      prevSearchNonceRef.current = searchOpenNonce;
      if (searchOpenNonce > 0) {
        setSettingsDrawerOpen(false);
        setSearchModalOpen(true);
      }
    }
  }, [searchOpenNonce]);

  useEffect(() => {
    if (browseOpenNonce !== prevBrowseNonceRef.current) {
      prevBrowseNonceRef.current = browseOpenNonce;
      if (browseOpenNonce > 0) {
        setSettingsDrawerOpen(false);
        setSearchModalOpen(true);
      }
    }
  }, [browseOpenNonce]);

  // Global keyboard shortcut: Cmd/Ctrl+K or '/' opens song search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (projectorConsoleOpen) return;
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSettingsDrawerOpen(false);
        setSearchModalOpen(true);
      } else if (e.key === "/" && !inInput && !searchModalOpen) {
        e.preventDefault();
        setSettingsDrawerOpen(false);
        setSearchModalOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [projectorConsoleOpen, searchModalOpen]);

  // Screen Wake Lock when keeping screen awake on stage
  useEffect(() => {
    if (!preferences.keepScreenAwake || !wakeLockSupported) {
      setWakeLockActive(false);
      return;
    }
    let released = false;
    let sentinel: WakeLockSentinel | null = null;
    const navWithWake = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinel> };
    };

    const requestLock = async () => {
      try {
        if (!navWithWake.wakeLock) return;
        sentinel = await navWithWake.wakeLock.request("screen");
        if (!released) {
          setWakeLockActive(true);
        } else {
          void sentinel.release().catch(() => undefined);
        }
      } catch {
        if (!released) setWakeLockActive(false);
      }
    };

    void requestLock();
    const onVisibility = () => {
      if (document.visibilityState === "visible" && preferences.keepScreenAwake) {
        void requestLock();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVisibility);
      setWakeLockActive(false);
      if (sentinel) {
        void sentinel.release().catch(() => undefined);
      }
    };
  }, [preferences.keepScreenAwake, wakeLockSupported]);

  // Smooth Auto-Scroll Prompter Loop
  useEffect(() => {
    if (!autoScrollActive) return;
    let rafId = 0;
    let lastTs = performance.now();
    let carry = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      const pxPerSec = 34 * preferences.autoScrollSpeed;
      carry += pxPerSec * dt;
      if (carry >= 1) {
        const step = Math.floor(carry);
        carry -= step;
        const maxY = document.documentElement.scrollHeight - window.innerHeight;
        if (window.scrollY >= maxY - 2) {
          setAutoScrollActive(false);
          return;
        }
        window.scrollBy(0, step);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoScrollActive, preferences.autoScrollSpeed]);

  // Stop auto-scroll when switching songs
  useEffect(() => {
    setAutoScrollActive(false);
  }, [selectedSongId]);

  useEffect(() => {
    onCountsChange?.({
      savedCount: savedIds.length,
      setlistCount: worshipSetlist.length,
    });
  }, [savedIds.length, worshipSetlist.length, onCountsChange]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedQuery) return;
    const t = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
      setPage(1);
    }, 180);
    return () => window.clearTimeout(t);
  }, [searchInput, debouncedQuery]);

  useEffect(() => {
    let cancelled = false;
    fetchSongsCategoriesOfflineAware()
      .then((data: { totalSongs?: number; categories?: SongCategoryInfo[] }) => {
        if (cancelled) return;
        setTotalArchiveCount(data.totalSongs || 0);
        setCategories(data.categories || []);
      })
      .catch(() => {
        if (!cancelled) {
          setListError(
            isMl
              ? typeof navigator !== "undefined" && !navigator.onLine
                ? "ഓഫ്‌ലൈൻ ഗാനങ്ങൾ ലഭിക്കാൻ ലൈബ്രറിയിൽ ഡാറ്റ ഡൗൺലോഡ് ചെയ്യുക."
                : "ഗാന ശേഖരം ലഭ്യമാക്കുന്നതിൽ പിശക് സംഭവിച്ചു."
              : typeof navigator !== "undefined" && !navigator.onLine
                ? "Connect once or download the offline pack in Library to browse all 4,936 songs offline."
                : "Could not load the song catalog."
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isMl]);

  useEffect(() => {
    let cancelled = false;
    const queryOptions = {
      category: activeCategory,
      page,
      limit: 40,
      query: debouncedQuery || undefined,
      letter: activeLetter !== "ALL" ? activeLetter : undefined,
      ids: savedOnly ? savedIds : undefined,
    };
    const syncHit = getCachedSongsSearchSync(queryOptions);
    if (syncHit) {
      setItems(syncHit.items || []);
      setTotalMatches(syncHit.total || 0);
      setTotalPages(syncHit.totalPages || 1);
      setListLoading(false);
      setListError(null);
      if (syncHit.items && syncHit.items.length > 0) {
        setSelectedSongId((prev) => prev ?? syncHit.items[0].id);
      }
      return;
    }

    setListLoading(true);
    setListError(null);

    searchSongsOfflineAware(queryOptions)
      .then(
        (data: {
          total: number;
          page: number;
          totalPages: number;
          items: SongSummary[];
        }) => {
          if (cancelled) return;
          setItems(data.items || []);
          setTotalMatches(data.total || 0);
          setTotalPages(data.totalPages || 1);
          setListLoading(false);

          if (data.items && data.items.length > 0) {
            setSelectedSongId((prev) => prev ?? data.items[0].id);
          }
        }
      )
      .catch(() => {
        if (!cancelled) {
          setListLoading(false);
          setListError(
            isMl
              ? typeof navigator !== "undefined" && !navigator.onLine
                ? "ഓഫ്‌ലൈൻ ഗാന ശേഖരം ലഭ്യമല്ല — ലൈബ്രറിയിൽ നിന്ന് ഡൗൺലോഡ് ചെയ്യുക."
                : "ഗാനങ്ങൾ തിരയുന്നതിൽ പിശക്."
              : typeof navigator !== "undefined" && !navigator.onLine
                ? "Offline songs bundle not downloaded yet. Download it in Library."
                : "Unable to load songs right now."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, debouncedQuery, activeLetter, page, savedOnly, savedIds, isMl]);

  useEffect(() => {
    if (!selectedSongId) return;
    const syncDetail = getCachedSongDetailSync(selectedSongId);
    if (syncDetail) {
      setSelectedSong(syncDetail);
      setDetailLoading(false);
      return;
    }

    let cancelled = false;
    setDetailLoading(true);

    fetchSongDetailOfflineAware(selectedSongId)
      .then((song: SongDetail) => {
        if (cancelled) return;
        setSelectedSong(song);
        setDetailLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setDetailLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSongId]);

  const toggleSaveSong = useCallback((id: number) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleAddSongSummaryToSetlist = useCallback((summary: SongSummary) => {
    setWorshipSetlist((prev) => {
      const next = addSongToSetlist(prev, summary);
      saveWorshipSetlist(next);
      return next;
    });
  }, []);

  const handleRemoveFromSetlist = useCallback((songId: number) => {
    setWorshipSetlist((prev) => {
      const next = removeSongFromSetlist(prev, songId);
      saveWorshipSetlist(next);
      return next;
    });
  }, []);

  const handleMoveSetlist = useCallback((songId: number, direction: "up" | "down") => {
    setWorshipSetlist((prev) => {
      const next = moveSetlistSong(prev, songId, direction);
      saveWorshipSetlist(next);
      return next;
    });
  }, []);

  const hasDualScript = Boolean(
    selectedSong &&
      selectedSong.slidesSecondary.some((line) => line.trim().length > 0)
  );

  const slideCount = useMemo(() => {
    if (!selectedSong) return 0;
    return Math.max(selectedSong.slides.length, selectedSong.slidesSecondary.length);
  }, [selectedSong]);

  const collectionTabs = useMemo(
    () => getSongsCollectionTabs(locale, totalArchiveCount, categories),
    [locale, totalArchiveCount, categories]
  );

  const hasActiveFilters = Boolean(debouncedQuery || activeLetter !== "ALL" || savedOnly);

  const currentSongIndex = useMemo(
    () => items.findIndex((s) => s.id === selectedSongId),
    [items, selectedSongId]
  );
  const prevSongItem = currentSongIndex > 0 ? items[currentSongIndex - 1] : null;
  const nextSongItem =
    currentSongIndex >= 0 && currentSongIndex < items.length - 1
      ? items[currentSongIndex + 1]
      : null;

  const activeStageAdjustment: SongStageAdjustment = useMemo(() => {
    if (!selectedSongId) return { transpose: 0, capo: 0, bpm: 92 };
    const stored = stageAdjustmentsMap[String(selectedSongId)];
    return {
      transpose: stored?.transpose ?? 0,
      capo: stored?.capo ?? 0,
      bpm: stored?.bpm ?? 92,
    };
  }, [selectedSongId, stageAdjustmentsMap]);

  const updateStageAdjustment = useCallback(
    (patch: Partial<SongStageAdjustment>) => {
      if (!selectedSongId) return;
      setStageAdjustmentsMap((prev) => {
        const key = String(selectedSongId);
        const current = prev[key] || { transpose: 0, capo: 0, bpm: 92 };
        const nextMap = {
          ...prev,
          [key]: { ...current, ...patch },
        };
        saveStageAdjustmentsMap(nextMap);
        return nextMap;
      });
    },
    [selectedSongId]
  );

  const resetStageAdjustment = useCallback(() => {
    updateStageAdjustment({ transpose: 0, capo: 0 });
  }, [updateStageAdjustment]);

  const metronomeBpm = activeStageAdjustment.bpm ?? 92;

  const playMetronomeClick = useCallback(
    (accent: boolean) => {
      if (!metronomeSoundOn || typeof window === "undefined") return;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new Ctx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          void ctx.resume().catch(() => undefined);
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(accent ? 1050 : 760, ctx.currentTime);
        gain.gain.setValueAtTime(accent ? 0.18 : 0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      } catch {
        // Ignore audio playback errors if blocked by autoplay policy
      }
    },
    [metronomeSoundOn]
  );

  useEffect(() => {
    if (!metronomeActive) {
      setMetronomeBeat(0);
      return;
    }
    let beatIdx = 0;
    setMetronomeBeat(0);
    playMetronomeClick(true);
    const intervalMs = Math.max(250, Math.round(60000 / metronomeBpm));
    const timer = window.setInterval(() => {
      beatIdx = (beatIdx + 1) % 4;
      setMetronomeBeat(beatIdx);
      playMetronomeClick(beatIdx === 0);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [metronomeActive, metronomeBpm, playMetronomeClick]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
    };
  }, []);

  const handleTapTempo = useCallback(() => {
    const now = performance.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 2400);
    recent.push(now);
    tapTimestampsRef.current = recent.slice(-6);
    if (recent.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < recent.length; i++) {
        intervals.push(recent[i] - recent[i - 1]);
      }
      const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const nextBpm = Math.max(40, Math.min(200, Math.round(60000 / avgMs)));
      updateStageAdjustment({ bpm: nextBpm });
    }
  }, [updateStageAdjustment]);

  // Keyboard Arrow Navigation between Previous / Next Song
  useEffect(() => {
    if (!preferences.keyboardArrowNav) return;
    const onArrowKey = (e: KeyboardEvent) => {
      if (searchModalOpen || settingsDrawerOpen || projectorConsoleOpen) return;
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (inInput) return;

      if (e.key === "ArrowLeft" && prevSongItem) {
        e.preventDefault();
        setSelectedSongId(prevSongItem.id);
        if (preferences.autoScrollTopOnNav) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else if (e.key === "ArrowRight" && nextSongItem) {
        e.preventDefault();
        setSelectedSongId(nextSongItem.id);
        if (preferences.autoScrollTopOnNav) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    };
    window.addEventListener("keydown", onArrowKey);
    return () => window.removeEventListener("keydown", onArrowKey);
  }, [
    preferences.keyboardArrowNav,
    preferences.autoScrollTopOnNav,
    searchModalOpen,
    settingsDrawerOpen,
    projectorConsoleOpen,
    prevSongItem,
    nextSongItem,
  ]);

  function handleResetFilters() {
    setSearchInput("");
    setDebouncedQuery("");
    setActiveLetter("ALL");
    setSavedOnly(false);
    setActiveCategory("all");
    setPage(1);
    onChangeSection?.("all");
  }

  const effectiveSongKey = useMemo(() => {
    const rawKey = selectedSong?.key?.trim() || "";
    if (!rawKey) return "";
    const sounded = transposeMusicalKey(rawKey, activeStageAdjustment.transpose);
    if (activeStageAdjustment.capo > 0) {
      const shape = computeCapoShapeKey(sounded, activeStageAdjustment.capo);
      return `${sounded} · Capo ${activeStageAdjustment.capo} (${shape})`;
    }
    return sounded;
  }, [selectedSong?.key, activeStageAdjustment.transpose, activeStageAdjustment.capo]);

  function handleCopyLyrics() {
    if (!selectedSong) return;
    const text = formatSongLyricsForCopy(selectedSong, {
      scriptMode,
      copyFormat: preferences.copyFormat,
      hasDualScript,
      effectiveKey: effectiveSongKey || selectedSong.key,
    });

    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        setCopied(false);
      });
  }

  const handleExportBackup = useCallback(() => {
    const json = buildSongsBackupJson(savedIds, preferences);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sbn-songs-backup.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [savedIds, preferences]);

  const handleImportBackupFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const parsed = parseSongsBackupJson(text);
      if (!parsed) {
        setImportStatus("error");
        return;
      }
      setSavedIds(parsed.savedIds);
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(parsed.savedIds));
      } catch {
        // Ignore storage errors
      }
      if (parsed.preferences) {
        setPreferences((prev) => {
          const next = { ...prev, ...parsed.preferences };
          saveSongsPreferences(next);
          return next;
        });
      }
      setImportStatus("success");
      window.setTimeout(() => setImportStatus("idle"), 3500);
    };
    reader.onerror = () => setImportStatus("error");
    reader.readAsText(file);
  }, []);

  const isSelectedSaved = selectedSong ? savedIds.includes(selectedSong.id) : false;
  const isSelectedInSetlist = selectedSong
    ? worshipSetlist.some((s) => s.id === selectedSong.id)
    : false;

  const selectedSongSummary: SongSummary | null = selectedSong
    ? {
        id: selectedSong.id,
        title: selectedSong.title,
        nativeTitle: selectedSong.nativeTitle,
        author: selectedSong.author,
        category: selectedSong.category,
        categoryLabelEn: selectedSong.categoryLabelEn,
        categoryLabelMl: selectedSong.categoryLabelMl,
        key: selectedSong.key,
        slideCount,
        hasDualScript,
        hasYoutube: Boolean(selectedSong.youtubeUrl),
        previewLine: selectedSong.slides[0]?.split("\n")[0]?.trim() || "",
      }
    : null;

  const displayTitle = selectedSong
    ? selectedSong.nativeTitle && selectedSong.nativeTitle !== selectedSong.title
      ? selectedSong.nativeTitle
      : selectedSong.title
    : "";

  const activeSongNumber = selectedSong
    ? activeCategory === "all"
      ? (selectedSong.catalogNumber ??
          selectedSong.songNumber ??
          (currentSongIndex >= 0 ? (page - 1) * 40 + currentSongIndex + 1 : null))
      : (selectedSong.songNumber ??
          (currentSongIndex >= 0 ? (page - 1) * 40 + currentSongIndex + 1 : null))
    : null;

  const songDetailFields = useMemo(() => {
    if (!selectedSong) return [];
    const adjustedSong =
      effectiveSongKey && selectedSong.key
        ? { ...selectedSong, key: effectiveSongKey }
        : selectedSong;
    return buildSongDetailFields(adjustedSong, slideCount, locale);
  }, [selectedSong, effectiveSongKey, slideCount, locale]);

  const themeTokens = useMemo(
    () => resolveSongsThemeTokens(preferences.readerTheme, appTheme),
    [preferences.readerTheme, appTheme]
  );

  const visibleStanzas = useMemo(() => {
    if (!selectedSong) return [];
    const list: Array<{ idx: number; primaryText: string; secondaryText: string }> = [];
    for (let idx = 0; idx < slideCount; idx++) {
      const primaryText = (selectedSong.slides[idx] || "")
        .replace(/[ \t]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{2,}/g, "\n")
        .trim();
      const secondaryText = (selectedSong.slidesSecondary[idx] || "")
        .replace(/[ \t]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{2,}/g, "\n")
        .trim();
      const showPrimary =
        scriptMode === "both" || scriptMode === "primary" || !hasDualScript;
      const showSecondary =
        hasDualScript && (scriptMode === "both" || scriptMode === "secondary");

      if ((!showPrimary || !primaryText) && (!showSecondary || !secondaryText)) {
        continue;
      }
      list.push({
        idx,
        primaryText: showPrimary ? primaryText : "",
        secondaryText: showSecondary ? secondaryText : "",
      });
    }
    return list;
  }, [selectedSong, slideCount, scriptMode, hasDualScript]);

  const parsedStanzas = useMemo(() => {
    const items = visibleStanzas.map((stanza) => ({
      idx: stanza.idx,
      parsedPrimary: stanza.primaryText ? parseSongStanza(stanza.primaryText) : null,
      parsedSecondary: stanza.secondaryText ? parseSongStanza(stanza.secondaryText) : null,
    }));
    const hasPrimaryNumbers = items.some((s) => Boolean(s.parsedPrimary?.stanzaNumber));
    const hasSecondaryNumbers = items.some((s) => Boolean(s.parsedSecondary?.stanzaNumber));
    return { items, hasPrimaryNumbers, hasSecondaryNumbers };
  }, [visibleStanzas]);

  return (
    <div className="songbook relative min-h-[calc(100vh-56px)] overflow-x-clip">
      {/* Subtle Ambient Architectural Sanctuary Arch & Acoustic Linework (Zero Text Clutter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 flex items-center justify-center overflow-hidden opacity-[0.38] dark:opacity-[0.22]"
      >
        <svg
          viewBox="0 0 1200 800"
          fill="none"
          className="h-full w-full max-w-[1400px] text-[#1D4ED8]/10 dark:text-[#38BDF8]/12"
        >
          <path
            d="M160 800V340C160 152 356 40 600 40C844 40 1040 152 1040 340V800"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M220 800V356C220 198 390 92 600 92C810 92 980 198 980 356V800"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeDasharray="4 6"
          />
          <circle cx="600" cy="210" r="140" stroke="currentColor" strokeWidth="0.75" />
          <path
            d="M60 440C240 410 380 470 600 440C820 410 960 470 1140 440"
            stroke="currentColor"
            strokeWidth="0.75"
          />
          <path
            d="M60 456C240 426 380 486 600 456C820 426 960 486 1140 456"
            stroke="currentColor"
            strokeWidth="0.6"
          />
        </svg>
      </div>

      {/* Main Centered Editorial Lyrics Sanctuary */}
      <div className="songbook-layout">
        <aside className="song-tools" aria-label={isMl ? "ഗാന ഉപകരണങ്ങൾ" : "Song tools"}>
          <div className="song-cover"><Music aria-hidden="true"/><strong>SBN Songs</strong></div>
          <button onClick={() => setSearchModalOpen(true)}><LibraryBig/>{isMl ? "ഗാനം കണ്ടെത്തുക" : "Find a song"}</button>
          <button aria-pressed={preferences.focusHeader} onClick={() => updatePreferences({focusHeader: !preferences.focusHeader})}><ScanText/>{isMl ? "ചെറിയ തലക്കെട്ട്" : "Compact header"}</button>
          <button disabled={!selectedSong} aria-pressed={autoScrollActive} onClick={() => setAutoScrollActive(!autoScrollActive)}><ChevronsDown/>{isMl ? "ഓട്ടോ സ്ക്രോൾ" : "Auto-scroll"}</button>
          <button onClick={() => setSettingsDrawerOpen(true)}><Settings2/>{isMl ? "ക്രമീകരണങ്ങൾ" : "Settings"}</button>
        </aside>
        <article
          aria-label={isMl ? "ഗാനത്തിന്റെ വരികൾ" : "Song lyrics"}
          data-reader-theme={preferences.readerTheme}
          data-card-style={preferences.cardStyle}
          data-text-align={preferences.textAlign}
          style={themeTokens.articleStyle}
          className="relative rounded-2xl sm:rounded-[28px] border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#FFFFFF]/96 dark:bg-[#0D1829]/95 shadow-[0_26px_70px_-28px_rgba(15,33,58,0.20)] dark:shadow-[0_30px_80px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-colors"
        >
          {/* Visual Art Crown — Sunlit Arched Limestone Sanctuary (or Compact Focus Strip) */}
          <div
            data-testid="songs-hero-header"
            className={`relative w-full bg-[#10213A] rounded-t-2xl sm:rounded-t-[28px] transition-all ${
              preferences.focusHeader
                ? "min-h-[54px] sm:min-h-[64px]"
                : "min-h-[76px] sm:min-h-[104px]"
            }`}
          >
            <div className="absolute inset-0 overflow-hidden rounded-t-2xl sm:rounded-t-[28px]">
              {!preferences.focusHeader && (
                <>
                  <img
                    src={sanctuaryBackdropImg}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover object-center scale-[1.02] transition-transform duration-700"
                  />
                  {/* Measured atmospheric scrim ensuring crisp AA/AAA white text contrast */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081222]/90 via-[#0E203C]/55 to-[#0B1930]/35"
                  />
                  {/* Delicate geometric stave & arch vector overlay */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 800 120"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full text-white/15"
                  >
                    <path
                      d="M0 84 Q 200 54, 400 84 T 800 84"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                    <path
                      d="M0 94 Q 200 64, 400 94 T 800 94"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="0.75"
                    />
                  </svg>
                </>
              )}
              {/* Bottom 10% accent hairline */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#60A5FA]/80 to-transparent"
              />
            </div>

            {/* Song Title & Far-Right Icon Actions (Save & Settings) inside the Sanctuary Image */}
            <div
              className={`relative z-20 flex items-end justify-between gap-2.5 sm:gap-4 pl-3.5 pr-2 sm:pl-10 sm:pr-3.5 ${
                preferences.focusHeader
                  ? "min-h-[54px] sm:min-h-[64px] py-2 sm:py-2.5 items-center"
                  : "min-h-[76px] sm:min-h-[104px] py-2.5 sm:py-3.5"
              }`}
            >
              {selectedSong ? (
                <h1
                  data-testid="song-active-title"
                  className={`min-w-0 flex-1 text-lg sm:text-3xl lg:text-4xl font-bold text-white tracking-tight leading-[1.28] sm:leading-[1.2] text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] ${
                    selectedSong.category === "malayalam"
                      ? "scripture-serif-ml"
                      : "font-display"
                  }`}
                >
                  {activeSongNumber !== null && (
                    <span
                      data-testid="song-active-number"
                      className="font-mono-tabular tabular-nums text-[#93C5FD] mr-2 sm:mr-3"
                    >
                      {activeSongNumber}.
                    </span>
                  )}
                  <span>{displayTitle}</span>
                </h1>
              ) : (
                <div className="flex-1" />
              )}

              <div className="relative ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
                {selectedSong && slideCount > 0 && (
                  <button
                    type="button"
                    data-testid="songs-header-sbn-live-btn"
                    onClick={() => {
                      setProjectorStartSlide(0);
                      setProjectorConsoleOpen(true);
                    }}
                    title={isMl ? "SBN ലൈവ് പ്രൊജക്ഷൻ തുറക്കുക" : "Launch SBN Live Projection"}
                    aria-label={isMl ? "SBN ലൈവ് പ്രൊജക്ഷൻ തുറക്കുക" : "Launch SBN Live Projection"}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E4B65E]/55 bg-[#0A1224]/78 px-3 sm:px-3.5 text-xs font-semibold text-[#F8DFAA] shadow-sm backdrop-blur-md hover:bg-[#E4B65E] hover:text-[#0A1224] cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4B65E]"
                  >
                    <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">{isMl ? "SBN ലൈവ്" : "SBN Live"}</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="songs-header-search-btn"
                  onClick={() => setSearchModalOpen(true)}
                  title={isMl ? "ഗാനം തിരയുക" : "Search songs"}
                  aria-label={isMl ? "ഗാനം തിരയുക" : "Search songs"}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#081222]/55 text-white shadow-sm backdrop-blur-md hover:bg-[#1D4ED8]/80 hover:border-white/40 cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#93C5FD]"
                >
                  <Search className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
                {selectedSong && (
                  <button
                    type="button"
                    data-testid="songs-header-save-btn"
                    onClick={() => toggleSaveSong(selectedSong.id)}
                    aria-pressed={isSelectedSaved}
                    title={
                      isSelectedSaved
                        ? isMl
                          ? "സൂക്ഷിച്ചവയിൽ നിന്ന് നീക്കം ചെയ്യുക"
                          : "Remove from saved songs"
                        : isMl
                          ? "ഗാനം സൂക്ഷിക്കുക"
                          : "Save song"
                    }
                    aria-label={
                      isSelectedSaved
                        ? isMl
                          ? "സൂക്ഷിച്ചവയിൽ നിന്ന് നീക്കം ചെയ്യുക"
                          : "Remove from saved songs"
                        : isMl
                          ? "ഗാനം സൂക്ഷിക്കുക"
                          : "Save song"
                    }
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-sm backdrop-blur-md cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#93C5FD] ${
                      isSelectedSaved
                        ? "border-[#93C5FD]/65 bg-[#1D4ED8]/85 text-white hover:bg-[#1D4ED8]"
                        : "border-white/25 bg-[#081222]/55 text-white hover:bg-[#1D4ED8]/80 hover:border-white/40"
                    }`}
                  >
                    <Bookmark
                      className={`h-[18px] w-[18px] shrink-0 ${isSelectedSaved ? "fill-current text-[#BFDBFE]" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                )}

                <button
                  type="button"
                  data-testid="songs-settings-btn"
                  onClick={() => setSettingsDrawerOpen(true)}
                  aria-expanded={settingsDrawerOpen}
                  title={isMl ? "ക്രമീകരണങ്ങൾ" : "Settings"}
                  aria-label={isMl ? "ക്രമീകരണങ്ങൾ" : "Settings"}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#081222]/55 text-white shadow-sm backdrop-blur-md hover:bg-[#1D4ED8]/80 hover:border-white/40 cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#93C5FD]"
                >
                  <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Pure Lyrics Area with Middle Prev/Next Song Buttons */}
          <div className="relative py-4 sm:py-5">
            {detailLoading || (listLoading && !selectedSong) ? (
              <div className="flex min-h-[32vh] items-center justify-center px-5">
                <Loader2
                  className="h-6 w-6 animate-spin text-[#1D4ED8] dark:text-[#38BDF8]"
                  aria-label={isMl ? "ലോഡ് ചെയ്യുന്നു..." : "Loading lyrics"}
                />
              </div>
            ) : !selectedSong ? (
              <div className="flex min-h-[32vh] flex-col items-center justify-center gap-4 px-5 text-center">
                <Music
                  className="h-8 w-8 text-[#1D4ED8]/60 dark:text-[#38BDF8]/65"
                  aria-hidden="true"
                />
                {listError ? (
                  <p className="text-sm text-rose-700 dark:text-rose-300 max-w-sm">
                    {listError}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSearchModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] dark:bg-[#38BDF8] px-5 py-2.5 text-sm font-semibold text-white dark:text-[#071120] hover:opacity-90 cursor-pointer transition-opacity"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>{isMl ? "ഗാനം തിരയുക" : "Search Songs"}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="relative px-3 sm:px-14">
                {/* Middle-Positioned Previous Song Button (<) — Desktop/Tablet */}
                <div className="pointer-events-none absolute inset-y-2 left-1 sm:left-3 z-10 hidden sm:flex items-start">
                  <button
                    type="button"
                    data-testid="song-prev-btn"
                    disabled={!prevSongItem}
                    onClick={() => {
                      if (prevSongItem) {
                        setSelectedSongId(prevSongItem.id);
                        if (preferences.autoScrollTopOnNav) {
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      }
                    }}
                    aria-label={isMl ? "മുമ്പത്തെ ഗാനം" : "Previous song"}
                    className="pointer-events-auto sticky top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#1E3A5F]/14 dark:border-[#93C5FD]/18 bg-[#F4F8FD]/90 dark:bg-[#13233B]/90 text-[#0F213A] dark:text-[#F0F6FF] shadow-sm backdrop-blur-sm hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] disabled:opacity-25 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {/* Middle-Positioned Next Song Button (>) — Desktop/Tablet */}
                <div className="pointer-events-none absolute inset-y-2 right-1 sm:right-3 z-10 hidden sm:flex items-start">
                  <button
                    type="button"
                    data-testid="song-next-btn"
                    disabled={!nextSongItem}
                    onClick={() => {
                      if (nextSongItem) {
                        setSelectedSongId(nextSongItem.id);
                        if (preferences.autoScrollTopOnNav) {
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      }
                    }}
                    aria-label={isMl ? "അടുത്ത ഗാനം" : "Next song"}
                    className="pointer-events-auto sticky top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#1E3A5F]/14 dark:border-[#93C5FD]/18 bg-[#F4F8FD]/90 dark:bg-[#13233B]/90 text-[#0F213A] dark:text-[#F0F6FF] shadow-sm backdrop-blur-sm hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] disabled:opacity-25 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedSong.id}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: ARCHIVE_EASE }}
                  >
                    {/* Optional Stanza Quick-Jump Bar & Stage Key Readout */}
                    {(preferences.showVerseJumpBar && parsedStanzas.items.length > 1) ||
                    activeStageAdjustment.transpose !== 0 ||
                    activeStageAdjustment.capo > 0 ? (
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                        {preferences.showVerseJumpBar && parsedStanzas.items.length > 1 ? (
                          <div
                            data-testid="song-verse-jump-bar"
                            className="flex flex-wrap items-center gap-1.5"
                          >
                            {parsedStanzas.items.map((stanza, pos) => {
                              const label = stanza.parsedPrimary?.stanzaNumber
                                ? `V${stanza.parsedPrimary.stanzaNumber}`
                                : pos === 0
                                  ? isMl
                                    ? "പല്ലവി"
                                    : "Chorus"
                                  : `S${pos + 1}`;
                              return (
                                <button
                                  key={stanza.idx}
                                  type="button"
                                  onClick={() => {
                                    stanzaRefs.current[stanza.idx]?.scrollIntoView({
                                      behavior: "smooth",
                                      block: "center",
                                    });
                                  }}
                                  className="rounded-lg border border-[#1E3A5F]/15 dark:border-[#93C5FD]/18 bg-[#F4F8FD] dark:bg-[#13233B] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8] hover:text-white dark:hover:bg-[#38BDF8] dark:hover:text-[#071120] cursor-pointer transition-colors"
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <span />
                        )}

                        {(activeStageAdjustment.transpose !== 0 ||
                          activeStageAdjustment.capo > 0) && (
                          <button
                            type="button"
                            data-testid="song-stage-key-indicator"
                            onClick={() => setSettingsDrawerOpen(true)}
                            className="font-mono-tabular text-xs font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline cursor-pointer tabular-nums"
                          >
                            {effectiveSongKey ||
                              `${activeStageAdjustment.transpose > 0 ? `+${activeStageAdjustment.transpose}` : activeStageAdjustment.transpose} st${
                                activeStageAdjustment.capo > 0
                                  ? ` · Capo ${activeStageAdjustment.capo}`
                                  : ""
                              }`}
                          </button>
                        )}
                      </div>
                    ) : null}

                    {/* Rhythmic Stanza Layout — Uniform Aligned Lines */}
                    <div
                      data-testid="song-lyrics-body"
                      className={
                        preferences.cardStyle === "minimal"
                          ? "divide-y divide-[#1E3A5F]/10 dark:divide-[#93C5FD]/12"
                          : "space-y-2.5 sm:space-y-3"
                      }
                      style={
                        {
                          "--song-lyric-size": `${fontSize}px`,
                          "--song-lyric-line-height": String(
                            getLineHeightForSpacing(preferences.lineSpacing)
                          ),
                          "--song-lyric-weight":
                            preferences.fontWeight === "semibold" ? "600" : "400",
                        } as CSSProperties
                      }
                    >
                      {parsedStanzas.items.map((stanza, pos) => {
                        const { parsedPrimary, parsedSecondary } = stanza;
                        const isAltStanza = pos % 2 === 1;
                        const isDualColumn = Boolean(parsedPrimary && parsedSecondary);
                        const isCentered = preferences.textAlign === "center";
                        const showNumbers = preferences.showStanzaNumbers;

                        const cardSurfaceClass =
                          preferences.cardStyle === "minimal"
                            ? "px-2 py-3.5 sm:px-4 sm:py-4 border-transparent bg-transparent rounded-none"
                            : preferences.cardStyle === "contrast"
                              ? `rounded-xl px-3.5 py-3 sm:px-6 sm:py-4 border-2 ${
                                  isAltStanza
                                    ? "bg-[#E6EFFB]/95 dark:bg-[#172A47] border-[#1D4ED8]/28 dark:border-[#38BDF8]/35"
                                    : "bg-white dark:bg-[#0B1524] border-[#1E3A5F]/20 dark:border-[#93C5FD]/25"
                                }`
                              : `rounded-xl px-3.5 py-3 sm:px-6 sm:py-4 ${
                                  isAltStanza
                                    ? "bg-[#EEF4FC]/85 dark:bg-[#14253F]/80 border border-[#1D4ED8]/[0.09] dark:border-[#38BDF8]/[0.14]"
                                    : "bg-[#FAFBFD]/70 dark:bg-[#101D32]/50 border border-[#1E3A5F]/[0.05] dark:border-[#93C5FD]/[0.06]"
                                }`;

                        const inlineCardStyle = themeTokens.isForcedTheme
                          ? preferences.cardStyle === "minimal"
                            ? { backgroundColor: "transparent" }
                            : isAltStanza
                              ? themeTokens.altCardStyle
                              : themeTokens.baseCardStyle
                          : undefined;

                        return (
                          <div
                            key={`${selectedSong.id}-stanza-${stanza.idx}`}
                            ref={(el) => {
                              stanzaRefs.current[stanza.idx] = el;
                            }}
                            data-stanza-parity={isAltStanza ? "alt" : "base"}
                            style={inlineCardStyle}
                            className={`grid gap-3 sm:gap-6 transition-colors ${
                              isCentered ? "text-center" : "text-left"
                            } ${
                              isDualColumn
                                ? "grid-cols-1 md:grid-cols-2 md:divide-x md:divide-[#1E3A5F]/10 dark:md:divide-[#93C5FD]/12"
                                : "grid-cols-1"
                            } ${cardSurfaceClass}`}
                          >
                            {parsedPrimary && (
                              <p
                                style={
                                  themeTokens.isForcedTheme && themeTokens.primaryTextColor
                                    ? { color: themeTokens.primaryTextColor }
                                    : undefined
                                }
                                className={`song-lyric-primary relative ${
                                  showNumbers &&
                                  !isCentered &&
                                  parsedStanzas.hasPrimaryNumbers
                                    ? "pl-7 sm:pl-9"
                                    : ""
                                } ${
                                  isDualColumn && !isCentered ? "md:pr-5" : ""
                                } ${
                                  themeTokens.isForcedTheme
                                    ? ""
                                    : isAltStanza
                                      ? "text-[#163B70] dark:text-[#CBE3FF]"
                                      : "text-[#0F213A] dark:text-[#F0F6FF]"
                                } ${
                                  selectedSong.category === "malayalam"
                                    ? "scripture-serif-ml"
                                    : "font-serif-en"
                                }`}
                              >
                                {showNumbers && parsedPrimary.stanzaNumber && (
                                  <span
                                    style={
                                      themeTokens.isForcedTheme && themeTokens.numberAccentColor
                                        ? { color: themeTokens.numberAccentColor }
                                        : undefined
                                    }
                                    className={`${
                                      isCentered
                                        ? "block mb-1 font-sans text-xs font-bold tracking-wider"
                                        : "absolute left-0 top-0 w-5 sm:w-7 text-right font-sans font-semibold"
                                    } tabular-nums select-none ${
                                      themeTokens.isForcedTheme
                                        ? ""
                                        : isAltStanza
                                          ? "text-[#0284C7] dark:text-[#7DD3FC]"
                                          : "text-[#1D4ED8] dark:text-[#38BDF8]"
                                    }`}
                                  >
                                    {isCentered
                                      ? `— ${parsedPrimary.stanzaNumber} —`
                                      : `${parsedPrimary.stanzaNumber}.`}
                                  </span>
                                )}
                                {parsedPrimary.lines.map((line, lineIdx) => (
                                  <span key={lineIdx} className="song-lyric-line">
                                    {line}
                                  </span>
                                ))}
                              </p>
                            )}
                            {parsedSecondary && (
                              <p
                                style={
                                  themeTokens.isForcedTheme && themeTokens.secondaryTextColor
                                    ? { color: themeTokens.secondaryTextColor }
                                    : undefined
                                }
                                className={`song-lyric-secondary relative font-sans ${
                                  isCentered
                                    ? isDualColumn
                                      ? "md:pl-5"
                                      : ""
                                    : isDualColumn
                                      ? showNumbers && parsedStanzas.hasSecondaryNumbers
                                        ? "pl-7 sm:pl-9 md:pl-[3.75rem]"
                                        : "md:pl-6"
                                      : showNumbers && parsedStanzas.hasSecondaryNumbers
                                        ? "pl-7 sm:pl-9"
                                        : ""
                                } ${
                                  themeTokens.isForcedTheme
                                    ? ""
                                    : isAltStanza
                                      ? "text-[#355A88] dark:text-[#A5C8ED]"
                                      : "text-[#3E5878] dark:text-[#BDD0E8]"
                                }`}
                              >
                                {showNumbers && parsedSecondary.stanzaNumber && (
                                  <span
                                    style={
                                      themeTokens.isForcedTheme && themeTokens.numberAccentColor
                                        ? { color: themeTokens.numberAccentColor }
                                        : undefined
                                    }
                                    className={`${
                                      isCentered
                                        ? "block mb-1 text-xs font-bold tracking-wider"
                                        : `absolute left-0 top-0 ${
                                            isDualColumn ? "md:left-6" : ""
                                          } w-5 sm:w-7 text-right font-semibold`
                                    } tabular-nums select-none ${
                                      themeTokens.isForcedTheme
                                        ? ""
                                        : isAltStanza
                                          ? "text-[#0284C7] dark:text-[#7DD3FC]"
                                          : "text-[#1D4ED8] dark:text-[#38BDF8]"
                                    }`}
                                  >
                                    {isCentered
                                      ? `— ${parsedSecondary.stanzaNumber} —`
                                      : `${parsedSecondary.stanzaNumber}.`}
                                  </span>
                                )}
                                {parsedSecondary.lines.map((line, lineIdx) => (
                                  <span key={lineIdx} className="song-lyric-line">
                                    {line}
                                  </span>
                                ))}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Song Details Footer (configurable via Settings, excludes title; uses YouTube sign link) */}
                    {preferences.showSongDetails && (
                      <footer
                        data-testid="song-details-footer"
                        className="mt-5 sm:mt-7 pt-4 sm:pt-5 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/14 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h2
                            style={
                              themeTokens.isForcedTheme && themeTokens.secondaryTextColor
                                ? { color: themeTokens.secondaryTextColor }
                                : undefined
                            }
                            className="text-xs font-bold uppercase tracking-[0.12em] text-[#5B7597] dark:text-[#7E99BC]"
                          >
                            {isMl ? "ഗാന വിവരങ്ങൾ" : "Song Details"}
                          </h2>
                          <YouTubeSignLink
                            url={selectedSong.youtubeUrl}
                            locale={locale}
                            testId="song-youtube-link"
                          />
                        </div>

                        <dl className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(135px,1fr))] gap-2 sm:gap-2.5 text-xs">
                          {songDetailFields.map((field) => (
                            <div
                              key={field.id}
                              data-testid={`song-detail-${field.id}`}
                              style={
                                themeTokens.isForcedTheme ? themeTokens.baseCardStyle : undefined
                              }
                              className="rounded-xl border border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#F8FAFD] dark:bg-[#112036]/70 px-3 py-2 min-w-0"
                            >
                              <dt
                                style={
                                  themeTokens.isForcedTheme && themeTokens.secondaryTextColor
                                    ? { color: themeTokens.secondaryTextColor }
                                    : undefined
                                }
                                className="text-[11px] font-medium text-[#5B7597] dark:text-[#7E99BC]"
                              >
                                {field.label}
                              </dt>
                              <dd
                                style={
                                  themeTokens.isForcedTheme && themeTokens.primaryTextColor
                                    ? { color: themeTokens.primaryTextColor }
                                    : undefined
                                }
                                className={`mt-0.5 truncate font-semibold text-[#0F213A] dark:text-[#F0F6FF] ${
                                  field.mono ? "font-mono-tabular tabular-nums" : ""
                                }`}
                                title={field.value}
                              >
                                {field.value}
                              </dd>
                            </div>
                          ))}
                        </dl>

                        {selectedSong.notes?.trim() && (
                          <div
                            data-testid="song-detail-notes"
                            style={
                              themeTokens.isForcedTheme ? themeTokens.baseCardStyle : undefined
                            }
                            className="rounded-xl border border-[#1E3A5F]/8 dark:border-[#93C5FD]/10 bg-[#FAFBFD] dark:bg-[#101D32]/50 px-3 py-2 text-xs leading-relaxed text-[#445D7E] dark:text-[#9DB6D8]"
                          >
                            <span
                              style={
                                themeTokens.isForcedTheme && themeTokens.primaryTextColor
                                  ? { color: themeTokens.primaryTextColor }
                                  : undefined
                              }
                              className="font-semibold text-[#0F213A] dark:text-[#F0F6FF] mr-1.5"
                            >
                              {isMl ? "കുറിപ്പ്:" : "Notes:"}
                            </span>
                            <span
                              style={
                                themeTokens.isForcedTheme && themeTokens.secondaryTextColor
                                  ? { color: themeTokens.secondaryTextColor }
                                  : undefined
                              }
                            >
                              {selectedSong.notes.trim()}
                            </span>
                          </div>
                        )}
                      </footer>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </div>
        </article>
      </div>

      {/* Edge-Docked Translucent Middle Prev/Next Buttons (<, >) — Mobile Only (keeps lyrics full-width and readable underneath) */}
      {selectedSong && !searchModalOpen && !settingsDrawerOpen && !projectorConsoleOpen && (
        <>
          <button
            type="button"
            data-testid="song-prev-btn-mobile"
            disabled={!prevSongItem}
            onClick={() => {
              if (prevSongItem) {
                setSelectedSongId(prevSongItem.id);
                if (preferences.autoScrollTopOnNav) {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }
            }}
            aria-label={isMl ? "മുമ്പത്തെ ഗാനം" : "Previous song"}
            className="sm:hidden fixed left-0 top-1/2 -translate-y-1/2 z-30 inline-flex h-14 w-7 items-center justify-center rounded-r-xl border-y border-r border-[#1E3A5F]/18 dark:border-[#93C5FD]/22 bg-[#F4F8FD]/35 dark:bg-[#0D1829]/35 text-[#0F213A]/80 dark:text-[#F0F6FF]/85 shadow-sm backdrop-blur-[1px] hover:bg-[#F4F8FD]/75 dark:hover:bg-[#13233B]/75 active:bg-[#1D4ED8]/80 active:text-white disabled:opacity-20 disabled:pointer-events-none cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <ChevronLeft className="h-5 w-5 drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" strokeWidth={2.25} aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="song-next-btn-mobile"
            disabled={!nextSongItem}
            onClick={() => {
              if (nextSongItem) {
                setSelectedSongId(nextSongItem.id);
                if (preferences.autoScrollTopOnNav) {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }
            }}
            aria-label={isMl ? "അടുത്ത ഗാനം" : "Next song"}
            className="sm:hidden fixed right-0 top-1/2 -translate-y-1/2 z-30 inline-flex h-14 w-7 items-center justify-center rounded-l-xl border-y border-l border-[#1E3A5F]/18 dark:border-[#93C5FD]/22 bg-[#F4F8FD]/35 dark:bg-[#0D1829]/35 text-[#0F213A]/80 dark:text-[#F0F6FF]/85 shadow-sm backdrop-blur-[1px] hover:bg-[#F4F8FD]/75 dark:hover:bg-[#13233B]/75 active:bg-[#1D4ED8]/80 active:text-white disabled:opacity-20 disabled:pointer-events-none cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <ChevronRight className="h-5 w-5 drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" strokeWidth={2.25} aria-hidden="true" />
          </button>
        </>
      )}

      {/* Floating Mini Stage Bar — only appears while Auto-Scroll or Metronome is active */}
      {(autoScrollActive || metronomeActive) && !settingsDrawerOpen && !projectorConsoleOpen && (
        <div
          data-testid="songs-floating-stage-bar"
          className="fixed bottom-[4.75rem] md:bottom-[4.9rem] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full border border-[#1E3A5F]/18 dark:border-[#93C5FD]/22 bg-[#FAFBFD]/95 dark:bg-[#0D1829]/95 px-3 py-1.5 shadow-xl backdrop-blur-md"
        >
          {autoScrollActive && (
            <>
              <button
                type="button"
                onClick={() => setAutoScrollActive((v) => !v)}
                aria-label={autoScrollActive ? "Pause auto-scroll" : "Resume auto-scroll"}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1D4ED8] dark:bg-[#38BDF8] px-3 text-xs font-semibold text-white dark:text-[#071120] cursor-pointer"
              >
                {autoScrollActive ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="font-mono-tabular tabular-nums">
                  {preferences.autoScrollSpeed.toFixed(1)}x
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  updatePreferences({
                    autoScrollSpeed: Math.max(0.4, preferences.autoScrollSpeed - 0.2),
                  })
                }
                aria-label="Slower scroll"
                className="h-7 w-7 rounded-full border border-[#1E3A5F]/15 dark:border-[#93C5FD]/20 text-xs font-bold text-[#0F213A] dark:text-[#F0F6FF] cursor-pointer"
              >
                -
              </button>
              <button
                type="button"
                onClick={() =>
                  updatePreferences({
                    autoScrollSpeed: Math.min(3.0, preferences.autoScrollSpeed + 0.2),
                  })
                }
                aria-label="Faster scroll"
                className="h-7 w-7 rounded-full border border-[#1E3A5F]/15 dark:border-[#93C5FD]/20 text-xs font-bold text-[#0F213A] dark:text-[#F0F6FF] cursor-pointer"
              >
                +
              </button>
            </>
          )}

          {metronomeActive && (
            <button
              type="button"
              onClick={() => setMetronomeActive(false)}
              aria-label="Stop metronome"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  metronomeBeat === 0 ? "bg-rose-600 scale-125" : "bg-rose-400"
                }`}
              />
              <span className="font-mono-tabular tabular-nums">{metronomeBpm} BPM</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Song Settings Slide-over Drawer (opened from banner icon button) */}
      <SongsSettingsDrawer
        open={settingsDrawerOpen}
        onClose={() => setSettingsDrawerOpen(false)}
        locale={locale}
        appTheme={appTheme}
        selectedSong={selectedSong}
        slideCount={slideCount}
        hasDualScript={hasDualScript}
        preferences={preferences}
        onUpdatePreferences={updatePreferences}
        onResetDisplayPreferences={resetDisplayPreferences}
        onResetAllPreferences={resetAllPreferences}
        malayalamFontId={malayalamFontId}
        onChangeMalayalamFont={setMalayalamFont}
        stageAdjustment={activeStageAdjustment}
        onUpdateStageAdjustment={updateStageAdjustment}
        onResetStageAdjustment={resetStageAdjustment}
        autoScrollActive={autoScrollActive}
        onToggleAutoScroll={() => setAutoScrollActive((v) => !v)}
        wakeLockSupported={wakeLockSupported}
        wakeLockActive={wakeLockActive}
        metronomeActive={metronomeActive}
        metronomeBpm={metronomeBpm}
        metronomeBeat={metronomeBeat}
        metronomeSoundOn={metronomeSoundOn}
        onToggleMetronome={() => setMetronomeActive((v) => !v)}
        onChangeMetronomeBpm={(bpm) => updateStageAdjustment({ bpm })}
        onTapTempo={handleTapTempo}
        onToggleMetronomeSound={() => setMetronomeSoundOn((v) => !v)}
        isSelectedSaved={isSelectedSaved}
        onToggleSaveCurrent={() => {
          if (selectedSong) toggleSaveSong(selectedSong.id);
        }}
        isSelectedInSetlist={isSelectedInSetlist}
        onToggleCurrentInSetlist={() => {
          if (!selectedSongSummary) return;
          if (isSelectedInSetlist) {
            handleRemoveFromSetlist(selectedSongSummary.id);
          } else {
            handleAddSongSummaryToSetlist(selectedSongSummary);
          }
        }}
        setlistCount={worshipSetlist.length}
        savedCount={savedIds.length}
        onLaunchProjector={() => {
          if (selectedSong && slideCount > 0) {
            setProjectorStartSlide(0);
            setProjectorConsoleOpen(true);
          }
        }}
        copied={copied}
        onCopyLyrics={handleCopyLyrics}
        onOpenSearch={() => setSearchModalOpen(true)}
        collectionTabs={collectionTabs}
        activeCategory={activeCategory}
        savedOnly={savedOnly}
        onSelectCategory={(cat) => {
          setSavedOnly(false);
          setActiveCategory(cat);
          setPage(1);
          onChangeSection?.(cat);
        }}
        onToggleSavedOnly={() => {
          const nextSaved = !savedOnly;
          setSavedOnly(nextSaved);
          setPage(1);
          onChangeSection?.(nextSaved ? "saved" : activeCategory);
        }}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        onExportBackup={handleExportBackup}
        onImportBackupFile={handleImportBackupFile}
        importStatus={importStatus}
        worshipSetlist={worshipSetlist}
      />

      {/* Search & Browse Modal (triggered from Navigation Bar Search Button) */}
      <SongsSearchModal
        open={searchModalOpen}
        locale={locale}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSubmitSearch={(val) => {
          setDebouncedQuery(val);
          setPage(1);
        }}
        debouncedQuery={debouncedQuery}
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setSavedOnly(false);
          setActiveCategory(cat);
          setPage(1);
          onChangeSection?.(cat);
        }}
        savedOnly={savedOnly}
        onToggleSavedOnly={() => {
          const nextSaved = !savedOnly;
          setSavedOnly(nextSaved);
          setPage(1);
          onChangeSection?.(nextSaved ? "saved" : activeCategory);
        }}
        savedCount={savedIds.length}
        collectionTabs={collectionTabs}
        activeLetter={activeLetter}
        onSelectLetter={(letter) => {
          setActiveLetter(letter);
          setPage(1);
        }}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        listLoading={listLoading}
        listError={listError}
        items={items}
        totalMatches={totalMatches}
        page={page}
        totalPages={totalPages}
        onChangePage={setPage}
        selectedSongId={selectedSongId}
        savedIds={savedIds}
        onToggleSaveSong={toggleSaveSong}
        onSelectSong={(summary) => {
          setSelectedSongId(summary.id);
          setSearchModalOpen(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onClose={() => setSearchModalOpen(false)}
      />

      {/* Full Church Worship Projector Operator Console */}
      {projectorConsoleOpen && selectedSong && slideCount > 0 && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#071120]/70 backdrop-blur-xs">
              <Loader2 className="h-6 w-6 animate-spin text-[#38BDF8]" />
            </div>
          }
        >
          <WorshipProjectorStudio
            locale={locale}
            appTheme={appTheme}
            song={selectedSong}
            initialSlideIndex={projectorStartSlide}
            setlist={worshipSetlist}
            onSelectSetlistSong={(summary) => {
              setProjectorStartSlide(0);
              setSelectedSongId(summary.id);
            }}
            onAddSongToSetlist={handleAddSongSummaryToSetlist}
            onRemoveFromSetlist={handleRemoveFromSetlist}
            onMoveSetlistSong={handleMoveSetlist}
            onAddCurrentToSetlist={() => {
              if (selectedSongSummary) {
                handleAddSongSummaryToSetlist(selectedSongSummary);
              }
            }}
            onClose={() => setProjectorConsoleOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
