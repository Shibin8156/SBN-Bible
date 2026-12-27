import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Locale } from "../types/bible";
import type { SongCategoryInfo, SongDetail, SongSummary } from "../types/songs";
import { Bookmark, ChevronLeft, ChevronRight, Loader2, Music, Search, Settings } from "lucide-react";
import sanctuaryBackdropImg from "../assets/images/songs_sanctuary_backdrop_1798267968074.jpg";
import { SongsSearchModal } from "./songs/SongsSearchModal";
import { SongsSettingsDrawer, type ScriptMode } from "./songs/SongsSettingsDrawer";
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

interface Props {
  locale: Locale;
  activeSection?: SongsNavSection;
  onChangeSection?: (section: SongsNavSection) => void;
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
  activeSection = "all",
  onChangeSection,
  homeOpenNonce = 0,
  searchOpenNonce = 0,
  browseOpenNonce = 0,
  onSearchModalOpenChange,
  onCountsChange,
}: Props) {
  const isMl = locale === "ml";
  const prefersReducedMotion = useReducedMotion();
  const { fontId: malayalamFontId, setMalayalamFont } = useMalayalamFont();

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

  const [selectedSongId, setSelectedSongId] = useState<number | null>(() => initialSongId);
  const [selectedSong, setSelectedSong] = useState<SongDetail | null>(() => initialSongDetail);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);

  const [scriptMode, setScriptMode] = useState<ScriptMode>("primary");
  const [fontSize, setFontSize] = useState<number>(21);
  const [copied, setCopied] = useState<boolean>(false);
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

  function handleResetFilters() {
    setSearchInput("");
    setDebouncedQuery("");
    setActiveLetter("ALL");
    setSavedOnly(false);
    setActiveCategory("all");
    setPage(1);
    onChangeSection?.("all");
  }

  function handleCopyLyrics() {
    if (!selectedSong) return;
    const header =
      selectedSong.nativeTitle && selectedSong.nativeTitle !== selectedSong.title
        ? `${selectedSong.nativeTitle} (${selectedSong.title})`
        : selectedSong.title;

    const blocks: string[] = [];
    for (let i = 0; i < slideCount; i++) {
      const p = selectedSong.slides[i]?.trim() || "";
      const s = selectedSong.slidesSecondary[i]?.trim() || "";
      if (scriptMode === "primary") {
        if (p) blocks.push(p);
      } else if (scriptMode === "secondary" && hasDualScript) {
        if (s) blocks.push(s);
      } else {
        const joined = [p, s].filter(Boolean).join("\n");
        if (joined) blocks.push(joined);
      }
    }

    navigator.clipboard
      ?.writeText(`${header}\n\n${blocks.join("\n\n")}`)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {
        setCopied(false);
      });
  }

  const isSelectedSaved = selectedSong ? savedIds.includes(selectedSong.id) : false;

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

  const songDetailFields = useMemo(
    () =>
      selectedSong
        ? buildSongDetailFields(selectedSong, slideCount, locale)
        : [],
    [selectedSong, slideCount, locale]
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
    <div className="relative min-h-[calc(100vh-56px)] overflow-x-clip">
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
      <div className="mx-auto max-w-4xl px-2 sm:px-6 lg:px-8 pt-3 sm:pt-7 pb-28 sm:pb-16">
        <article
          aria-label={isMl ? "ഗാനത്തിന്റെ വരികൾ" : "Song lyrics"}
          className="relative rounded-2xl sm:rounded-[28px] border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#FFFFFF]/96 dark:bg-[#0D1829]/95 shadow-[0_26px_70px_-28px_rgba(15,33,58,0.20)] dark:shadow-[0_30px_80px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          {/* Visual Art Crown — Sunlit Arched Limestone Sanctuary with Song Title & Project Button Inside */}
          <div className="relative min-h-[76px] sm:min-h-[104px] w-full bg-[#10213A] rounded-t-2xl sm:rounded-t-[28px]">
            <div className="absolute inset-0 overflow-hidden rounded-t-2xl sm:rounded-t-[28px]">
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
              {/* Bottom 10% accent hairline */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#60A5FA]/80 to-transparent"
              />
            </div>

            {/* Song Title & Far-Right Icon Actions (Save & Settings) inside the Sanctuary Image */}
            <div className="relative z-20 flex min-h-[76px] sm:min-h-[104px] items-end justify-between gap-2.5 sm:gap-4 pl-3.5 pr-2 py-2.5 sm:pl-10 sm:pr-3.5 sm:py-3.5">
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
                        window.scrollTo({ top: 0, behavior: "smooth" });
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
                        window.scrollTo({ top: 0, behavior: "smooth" });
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
                    {/* Rhythmic Stanza Layout — Uniform Aligned Lines */}
                    <div
                      data-testid="song-lyrics-body"
                      className="space-y-2.5 sm:space-y-3"
                      style={{ "--song-lyric-size": `${fontSize}px` } as CSSProperties}
                    >
                      {parsedStanzas.items.map((stanza, pos) => {
                        const { parsedPrimary, parsedSecondary } = stanza;
                        const isAltStanza = pos % 2 === 1;
                        const isDualColumn = Boolean(parsedPrimary && parsedSecondary);
                        return (
                          <div
                            key={`${selectedSong.id}-stanza-${stanza.idx}`}
                            data-stanza-parity={isAltStanza ? "alt" : "base"}
                            className={`grid gap-3 sm:gap-6 rounded-xl px-3.5 py-3 sm:px-6 sm:py-4 text-left transition-colors ${
                              isDualColumn
                                ? "grid-cols-1 md:grid-cols-2 md:divide-x md:divide-[#1E3A5F]/10 dark:md:divide-[#93C5FD]/12"
                                : "grid-cols-1"
                            } ${
                              isAltStanza
                                ? "bg-[#EEF4FC]/85 dark:bg-[#14253F]/80 border border-[#1D4ED8]/[0.09] dark:border-[#38BDF8]/[0.14]"
                                : "bg-[#FAFBFD]/70 dark:bg-[#101D32]/50 border border-[#1E3A5F]/[0.05] dark:border-[#93C5FD]/[0.06]"
                            }`}
                          >
                            {parsedPrimary && (
                              <p
                                className={`song-lyric-primary relative ${
                                  parsedStanzas.hasPrimaryNumbers ? "pl-7 sm:pl-9" : ""
                                } ${
                                  isDualColumn ? "md:pr-5" : ""
                                } ${
                                  isAltStanza
                                    ? "text-[#163B70] dark:text-[#CBE3FF]"
                                    : "text-[#0F213A] dark:text-[#F0F6FF]"
                                } ${
                                  selectedSong.category === "malayalam"
                                    ? "scripture-serif-ml"
                                    : "font-serif-en"
                                }`}
                              >
                                {parsedPrimary.stanzaNumber && (
                                  <span
                                    className={`absolute left-0 top-0 w-5 sm:w-7 text-right font-sans font-semibold tabular-nums select-none ${
                                      isAltStanza
                                        ? "text-[#0284C7] dark:text-[#7DD3FC]"
                                        : "text-[#1D4ED8] dark:text-[#38BDF8]"
                                    }`}
                                  >
                                    {parsedPrimary.stanzaNumber}.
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
                                className={`song-lyric-secondary relative font-sans ${
                                  isDualColumn
                                    ? parsedStanzas.hasSecondaryNumbers
                                      ? "pl-7 sm:pl-9 md:pl-[3.75rem]"
                                      : "md:pl-6"
                                    : parsedStanzas.hasSecondaryNumbers
                                      ? "pl-7 sm:pl-9"
                                      : ""
                                } ${
                                  isAltStanza
                                    ? "text-[#355A88] dark:text-[#A5C8ED]"
                                    : "text-[#3E5878] dark:text-[#BDD0E8]"
                                }`}
                              >
                                {parsedSecondary.stanzaNumber && (
                                  <span
                                    className={`absolute left-0 top-0 ${
                                      isDualColumn ? "md:left-6" : ""
                                    } w-5 sm:w-7 text-right font-semibold tabular-nums select-none ${
                                      isAltStanza
                                        ? "text-[#0284C7] dark:text-[#7DD3FC]"
                                        : "text-[#1D4ED8] dark:text-[#38BDF8]"
                                    }`}
                                  >
                                    {parsedSecondary.stanzaNumber}.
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

                    {/* Song Details Footer (excludes title; uses YouTube sign link) */}
                    <footer
                      data-testid="song-details-footer"
                      className="mt-5 sm:mt-7 pt-4 sm:pt-5 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/14 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#5B7597] dark:text-[#7E99BC]">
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
                            className="rounded-xl border border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#F8FAFD] dark:bg-[#112036]/70 px-3 py-2 min-w-0"
                          >
                            <dt className="text-[11px] font-medium text-[#5B7597] dark:text-[#7E99BC]">
                              {field.label}
                            </dt>
                            <dd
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
                          className="rounded-xl border border-[#1E3A5F]/8 dark:border-[#93C5FD]/10 bg-[#FAFBFD] dark:bg-[#101D32]/50 px-3 py-2 text-xs leading-relaxed text-[#445D7E] dark:text-[#9DB6D8]"
                        >
                          <span className="font-semibold text-[#0F213A] dark:text-[#F0F6FF] mr-1.5">
                            {isMl ? "കുറിപ്പ്:" : "Notes:"}
                          </span>
                          <span>{selectedSong.notes.trim()}</span>
                        </div>
                      )}
                    </footer>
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
                window.scrollTo({ top: 0, behavior: "smooth" });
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
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            aria-label={isMl ? "അടുത്ത ഗാനം" : "Next song"}
            className="sm:hidden fixed right-0 top-1/2 -translate-y-1/2 z-30 inline-flex h-14 w-7 items-center justify-center rounded-l-xl border-y border-l border-[#1E3A5F]/18 dark:border-[#93C5FD]/22 bg-[#F4F8FD]/35 dark:bg-[#0D1829]/35 text-[#0F213A]/80 dark:text-[#F0F6FF]/85 shadow-sm backdrop-blur-[1px] hover:bg-[#F4F8FD]/75 dark:hover:bg-[#13233B]/75 active:bg-[#1D4ED8]/80 active:text-white disabled:opacity-20 disabled:pointer-events-none cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <ChevronRight className="h-5 w-5 drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" strokeWidth={2.25} aria-hidden="true" />
          </button>
        </>
      )}

      {/* Song Settings Slide-over Drawer (opened from banner icon button) */}
      <SongsSettingsDrawer
        open={settingsDrawerOpen}
        onClose={() => setSettingsDrawerOpen(false)}
        locale={locale}
        selectedSong={selectedSong}
        slideCount={slideCount}
        hasDualScript={hasDualScript}
        scriptMode={scriptMode}
        onChangeScriptMode={setScriptMode}
        fontSize={fontSize}
        onChangeFontSize={setFontSize}
        malayalamFontId={malayalamFontId}
        onChangeMalayalamFont={setMalayalamFont}
        isSelectedSaved={isSelectedSaved}
        onToggleSaveCurrent={() => {
          if (selectedSong) toggleSaveSong(selectedSong.id);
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
