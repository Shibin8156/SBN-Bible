import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Locale } from "../types/bible";
import type { SongCategoryInfo, SongDetail, SongSummary } from "../types/songs";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  ListMusic,
  ListPlus,
  Loader2,
  Monitor,
  Music,
  Play,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import charKingDavidHarpImg from "../assets/images/char_king_david_harp_1794761048316.jpg";
import { WorshipProjectorStudio } from "./WorshipProjectorStudio";
import { getSubtleEntrancePreset } from "../lib/entrance-motion";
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
import { useMalayalamFont } from "../hooks/useMalayalamFont";
import { MALAYALAM_FONT_PRESETS, type MalayalamFontId } from "../lib/malayalam-font";
import { findHighlightedParts, hasMalayalamChars } from "../lib/bible-search";

interface Props {
  locale: Locale;
  activeSection?: SongsNavSection;
  onChangeSection?: (section: SongsNavSection) => void;
  projectorLaunchNonce?: number;
  onCountsChange?: (counts: SongsNavCounts) => void;
}

type ScriptMode = "both" | "primary" | "secondary";

const FAVORITES_STORAGE_KEY = "sbn_song_favorites_v1";
const LETTERS = ["ALL", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), "#"];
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
  projectorLaunchNonce = 0,
  onCountsChange,
}: Props) {
  const isMl = locale === "ml";
  const prefersReducedMotion = useReducedMotion();
  const { fontId: malayalamFontId, setMalayalamFont } = useMalayalamFont();

  const [categories, setCategories] = useState<SongCategoryInfo[]>([]);
  const [totalArchiveCount, setTotalArchiveCount] = useState<number>(0);

  const [activeCategory, setActiveCategory] = useState<SongsCategoryFilter>(() =>
    deriveSongsNavUpdate(activeSection, "all").activeCategory
  );
  const [savedOnly, setSavedOnly] = useState<boolean>(
    () => deriveSongsNavUpdate(activeSection, "all").savedOnly
  );
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [activeLetter, setActiveLetter] = useState<string>("ALL");
  const [page, setPage] = useState<number>(1);

  const [listLoading, setListLoading] = useState<boolean>(true);
  const [listError, setListError] = useState<string | null>(null);
  const [items, setItems] = useState<SongSummary[]>([]);
  const [totalMatches, setTotalMatches] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);

  const [selectedSongId, setSelectedSongId] = useState<number | null>(null);
  const [selectedSong, setSelectedSong] = useState<SongDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(false);

  const [scriptMode, setScriptMode] = useState<ScriptMode>("both");
  const [fontSize, setFontSize] = useState<number>(18);
  const [copied, setCopied] = useState<boolean>(false);
  const [savedIds, setSavedIds] = useState<number[]>(() => loadSavedSongIds());
  const [worshipSetlist, setWorshipSetlist] = useState<SongSummary[]>(() => {
    const allowed = new Set(["malayalam", "sunday-school", "english"]);
    const loaded = loadWorshipSetlist();
    const filtered = loaded.filter((s) => allowed.has(s.category));
    if (filtered.length !== loaded.length) {
      saveWorshipSetlist(filtered);
    }
    return filtered;
  });
  const [showSetlistPanel, setShowSetlistPanel] = useState<boolean>(
    () => deriveSongsNavUpdate(activeSection, "all").showSetlistPanel
  );

  // Full Church Worship Projector Console
  const [projectorConsoleOpen, setProjectorConsoleOpen] = useState<boolean>(false);
  const [projectorStartSlide, setProjectorStartSlide] = useState<number>(0);
  const [pendingProjectorOpen, setPendingProjectorOpen] = useState<boolean>(false);

  useEffect(() => {
    const next = deriveSongsNavUpdate(activeSection, activeCategory);
    setActiveCategory(next.activeCategory);
    setSavedOnly(next.savedOnly);
    setShowSetlistPanel(next.showSetlistPanel);
    if (activeSection !== "setlist") {
      setPage(1);
    }
  }, [activeSection]);

  useEffect(() => {
    if (projectorLaunchNonce > 0) {
      setProjectorStartSlide(0);
      setPendingProjectorOpen(true);
    }
  }, [projectorLaunchNonce]);

  useEffect(() => {
    if (pendingProjectorOpen && selectedSong) {
      setProjectorConsoleOpen(true);
      setPendingProjectorOpen(false);
    }
  }, [pendingProjectorOpen, selectedSong]);

  useEffect(() => {
    onCountsChange?.({
      savedCount: savedIds.length,
      setlistCount: worshipSetlist.length,
    });
  }, [savedIds.length, worshipSetlist.length, onCountsChange]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 180);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/songs/categories?v=4936", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Failed to load song categories"))))
      .then((data: { totalSongs?: number; categories?: SongCategoryInfo[] }) => {
        if (cancelled) return;
        setTotalArchiveCount(data.totalSongs || 0);
        setCategories(data.categories || []);
      })
      .catch(() => {
        if (!cancelled) {
          setListError(
            isMl
              ? "ഗാന ശേഖരം ലഭ്യമാക്കുന്നതിൽ പിശക് സംഭവിച്ചു."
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
    setListLoading(true);
    setListError(null);

    const params = new URLSearchParams();
    params.set("v", "4936");
    params.set("category", activeCategory);
    params.set("page", String(page));
    params.set("limit", "40");
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (activeLetter !== "ALL") params.set("letter", activeLetter);
    if (savedOnly) params.set("ids", savedIds.join(","));

    fetch(`/api/songs/search?${params.toString()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Search request failed"))))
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
            setSelectedSongId((prev) =>
              prev && data.items.some((s) => s.id === prev) ? prev : data.items[0].id
            );
          } else if (savedOnly && savedIds.length === 0) {
            setSelectedSongId(null);
            setSelectedSong(null);
          }
        }
      )
      .catch(() => {
        if (!cancelled) {
          setListLoading(false);
          setListError(
            isMl ? "ഗാനങ്ങൾ തിരയുന്നതിൽ പിശക്." : "Unable to load songs right now."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, debouncedQuery, activeLetter, page, savedOnly, savedIds, isMl]);

  useEffect(() => {
    if (!selectedSongId) return;
    let cancelled = false;
    setDetailLoading(true);

    fetch(`/api/songs/${selectedSongId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Failed to load song"))))
      .then((data: { song: SongDetail }) => {
        if (cancelled) return;
        setSelectedSong(data.song);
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

  const handleToggleSongSummaryInSetlist = useCallback((summary: SongSummary) => {
    setWorshipSetlist((prev) => {
      const exists = prev.some((s) => s.id === summary.id);
      const next = exists
        ? removeSongFromSetlist(prev, summary.id)
        : addSongToSetlist(prev, summary);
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

  const handleOpenProjectorAtSlide = useCallback((slideIdx = 0) => {
    setProjectorStartSlide(slideIdx);
    setProjectorConsoleOpen(true);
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

    navigator.clipboard.writeText(`${header}\n\n${blocks.join("\n\n")}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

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

  return (
    <div className="mx-auto max-w-[1440px] px-3 sm:px-5 lg:px-6 py-4 sm:py-6 space-y-5">
      {/* SECTION 1: Architectural Worship Masthead (30% Powder Sky-Blue / Deep Navy), Collection Strip & A–Z Rail */}
      <motion.section
        aria-label={isMl ? "ഗാന തിരയൽ" : "Songs archive header"}
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: ARCHIVE_EASE }}
        className="relative overflow-hidden rounded-[26px] border border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-[#E3ECF7] dark:bg-[#13233B] text-[#0F213A] dark:text-[#F0F6FF] shadow-[0_18px_42px_-26px_rgba(15,33,58,0.20)] dark:shadow-[0_24px_60px_-26px_rgba(0,0,0,0.65)]"
      >
        {/* Subtle Architectural Watermark Plate + Blue Scrim (30% Structural Surface) */}
        <img
          src={charKingDavidHarpImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-[0.12] dark:opacity-[0.18] saturate-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#E3ECF7] via-[#E3ECF7]/92 to-[#E3ECF7]/72 dark:from-[#13233B] dark:via-[#13233B]/92 dark:to-[#13233B]/68"
        />
        {/* 10% Royal Blue Accent Top Rule */}
        <div
          aria-hidden="true"
          className="relative z-10 h-[2px] w-full bg-gradient-to-r from-transparent via-[#1D4ED8] to-transparent dark:via-[#38BDF8]"
        />

        <div className="relative z-10">
          {/* Upper Masthead Split: Title + Search & Stage Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-end px-4 py-4 sm:px-7 sm:py-6">
            <div className="lg:col-span-6 space-y-1.5 sm:space-y-2 min-w-0">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#1D4ED8] dark:bg-[#38BDF8]" aria-hidden="true" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8] dark:text-[#38BDF8]">
                  {isMl ? "SBN ആരാധനാ ഗാനശേഖരം" : "SBN Worship Songbook & Studio"}
                </p>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#0F213A] dark:text-[#F0F6FF] tracking-tight leading-[1.08] text-balance">
                {isMl ? "ക്രിസ്തീയ ഗാനങ്ങളും വരികളും" : "Worship & Sunday School Lyrics"}
              </h1>
              <p className="text-xs sm:text-sm text-[#445D7E] dark:text-[#9DB6D8] leading-relaxed tabular-nums">
                {totalArchiveCount > 0
                  ? isMl
                    ? `${totalArchiveCount.toLocaleString()} ഗാനങ്ങൾ · മലയാളം, സൺഡേ സ്കൂൾ & ഇംഗ്ലീഷ് · സഭാ പ്രൊജക്ടർ`
                    : `${totalArchiveCount.toLocaleString()} Curated Songs · Bilingual Lyrics & Church Projection`
                  : isMl
                    ? "ഗാന ശേഖരം തയ്യാറാക്കുന്നു..."
                    : "Loading song database..."}
              </p>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-2.5 sm:gap-3">
              {/* Integrated Search Bar (60% Dominant Surface inside 30% Structural Header) */}
              <div className="relative w-full">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1D4ED8]/75 dark:text-[#38BDF8]/80"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      setDebouncedQuery(searchInput.trim());
                      setPage(1);
                    }
                  }}
                  aria-label={
                    isMl
                      ? "ഗാനത്തിന്റെ പേര്, വരികൾ, അല്ലെങ്കിൽ രചയിതാവിനെ തിരയുക"
                      : "Search song title, Malayalam, Manglish, or lyrics"
                  }
                  placeholder={
                    isMl
                      ? "പേര്, വരികൾ, അല്ലെങ്കിൽ Manglish തിരയുക..."
                      : "Search title, Malayalam, Manglish, or lyrics..."
                  }
                  className="w-full rounded-xl border border-[#1E3A5F]/15 dark:border-[#93C5FD]/16 bg-[#FFFFFF] dark:bg-[#0D1829] pl-10 pr-9 py-2 sm:py-2.5 text-sm text-[#0F213A] dark:text-[#F0F6FF] placeholder:text-[#5B7597] dark:placeholder:text-[#7E99BC] focus:border-[#1D4ED8] dark:focus:border-[#38BDF8] focus:outline-none transition-colors"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput("")}
                    aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear song search"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10 hover:text-[#0F213A] dark:hover:text-white cursor-pointer transition-colors"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Quick Studio Toolbar Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const nextSaved = !savedOnly;
                      setSavedOnly(nextSaved);
                      setPage(1);
                      onChangeSection?.(nextSaved ? "saved" : activeCategory);
                    }}
                    aria-pressed={savedOnly}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                      savedOnly
                        ? "border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#071120] shadow-xs"
                        : "border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-[#F8FBFF]/85 dark:bg-white/[0.06] text-[#0F213A] dark:text-[#E2EEFD] hover:border-[#1D4ED8]/55 dark:hover:border-[#38BDF8]/55"
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? "fill-current" : ""}`} aria-hidden="true" />
                    <span className="tabular-nums">
                      {isMl ? `സൂക്ഷിച്ചവ (${savedIds.length})` : `Saved (${savedIds.length})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="toggle-setlist-drawer-btn"
                    onClick={() => {
                      const nextOpen = !showSetlistPanel;
                      setShowSetlistPanel(nextOpen);
                      if (nextOpen) {
                        onChangeSection?.("setlist");
                      } else {
                        onChangeSection?.(savedOnly ? "saved" : activeCategory);
                      }
                    }}
                    aria-expanded={showSetlistPanel}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                      showSetlistPanel
                        ? "border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#071120] shadow-xs"
                        : "border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-[#F8FBFF]/85 dark:bg-white/[0.06] text-[#0F213A] dark:text-[#E2EEFD] hover:border-[#1D4ED8]/55 dark:hover:border-[#38BDF8]/55"
                    }`}
                  >
                    <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      {isMl ? `ആരാധന ക്രമം (${worshipSetlist.length})` : `Setlist (${worshipSetlist.length})`}
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <a
                    href="/?projector=1"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1D4ED8]/30 dark:border-[#38BDF8]/35 bg-[#1D4ED8]/[0.08] dark:bg-[#38BDF8]/[0.12] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:bg-[#1D4ED8] hover:text-white dark:hover:bg-[#38BDF8] dark:hover:text-[#071120] whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? "പ്രൊജക്ടർ സ്ക്രീൻ" : "Projector Output"}</span>
                  </a>

                  {selectedSong && slideCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleOpenProjectorAtSlide(0)}
                      className="lg:hidden inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] px-3 py-1.5 text-xs font-bold text-white dark:text-[#071120] hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer transition-opacity shadow-xs"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>{isMl ? "കൺസോൾ" : "Console"}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Line-Divided Collection Selector Strip */}
          <div
            role="tablist"
            aria-label={isMl ? "ഭാഷാ വിഭാഗങ്ങൾ" : "Song collections"}
            className="grid grid-cols-2 sm:grid-cols-4 gap-px border-t border-[#1E3A5F]/12 dark:border-[#93C5FD]/12 bg-[#1E3A5F]/12 dark:bg-[#93C5FD]/12"
          >
            {collectionTabs.map((tab) => {
              const active = !savedOnly && activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSavedOnly(false);
                    setActiveCategory(tab.id);
                    setPage(1);
                    onChangeSection?.(tab.id);
                  }}
                  className={`group relative flex items-center justify-between gap-2 px-3.5 sm:px-6 py-2.5 sm:py-3 text-left cursor-pointer transition-colors ${
                    active
                      ? "bg-[#F8FBFF] dark:bg-[#192D4B] text-[#0F213A] dark:text-[#F0F6FF]"
                      : "bg-[#DBE6F4] dark:bg-[#101D32] text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#E5EEF9] dark:hover:bg-[#152540] hover:text-[#0F213A] dark:hover:text-white"
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs sm:text-sm font-semibold truncate ${
                        active
                          ? "text-[#1D4ED8] dark:text-[#38BDF8]"
                          : "text-[#0F213A] dark:text-[#E2EEFD]"
                      }`}
                    >
                      {tab.label}
                    </p>
                    <p className="text-[11px] text-[#5B7597] dark:text-[#7E99BC] truncate">
                      {tab.subtitle}
                    </p>
                  </div>
                  <span
                    className={`font-mono-tabular text-xs sm:text-base font-bold tabular-nums shrink-0 ${
                      active
                        ? "text-[#1D4ED8] dark:text-[#38BDF8]"
                        : "text-[#5B7597] dark:text-[#7E99BC] group-hover:text-[#0F213A] dark:group-hover:text-[#E2EEFD]"
                    }`}
                  >
                    {tab.count.toLocaleString()}
                  </span>
                  {active && (
                    <motion.span
                      layoutId="songsHeroCollectionRule"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 34 }
                      }
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1D4ED8] dark:bg-[#38BDF8]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Precision A–Z Index Rail */}
          <div className="flex items-center justify-between gap-2 border-t border-[#1E3A5F]/12 dark:border-[#93C5FD]/12 bg-[#D5E2F2] dark:bg-[#0D1829] px-4 sm:px-6 py-2">
            <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
              {LETTERS.map((l) => {
                const active = activeLetter === l;
                return (
                  <button
                    key={l}
                    type="button"
                    onClick={() => {
                      setActiveLetter(l);
                      setPage(1);
                    }}
                    className={`relative h-7 min-w-[28px] px-1.5 rounded-md text-[11px] font-mono-tabular font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? "text-white dark:text-[#071120]"
                        : "text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10 hover:text-[#0F213A] dark:hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="songsLetterHighlight"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 480, damping: 36 }
                        }
                        className="absolute inset-0 rounded-md bg-[#1D4ED8] dark:bg-[#38BDF8]"
                      />
                    )}
                    <span className="relative z-10">{l === "ALL" ? "A–Z" : l}</span>
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F]/15 dark:border-[#93C5FD]/16 bg-[#F8FBFF] dark:bg-white/[0.07] px-2.5 py-1 text-[11px] font-semibold text-[#0F213A] dark:text-[#E2EEFD] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>{isMl ? "പുനഃക്രമീകരിക്കുക" : "Reset"}</span>
              </button>
            )}
          </div>
        </div>
      </motion.section>

      {/* SECTION 2: Animated Service Setlist Studio Drawer (30% Structural Container) */}
      <AnimatePresence initial={false}>
        {showSetlistPanel && (
          <motion.section
            aria-label={isMl ? "സഭാ ആരാധന ക്രമം" : "Church Service Setlist"}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: ARCHIVE_EASE }}
            className="rounded-[22px] border border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-[#E3ECF7] dark:bg-[#13233B] p-4 sm:p-5 shadow-[0_14px_30px_-24px_rgba(15,33,58,0.22)] space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E3A5F]/12 dark:border-[#93C5FD]/12 pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="h-px w-5 bg-[#1D4ED8] dark:bg-[#38BDF8]" aria-hidden="true" />
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#1D4ED8] dark:text-[#38BDF8]">
                    {isMl ? "സഭാ ആരാധന ക്രമം (Service Setlist)" : "Church Service Setlist"}
                  </h2>
                </div>
                <p className="text-xs text-[#445D7E] dark:text-[#9DB6D8]">
                  {isMl
                    ? "ആരാധനയ്ക്കിടെ പ്രൊജക്ടറിൽ തുടർച്ചയായി കാണിക്കാൻ ഗാനങ്ങൾ ക്രമീകരിക്കുക."
                    : "Queue songs for today's service, adjust the worship order, or launch directly in the Projector Studio."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedSongSummary && !isSelectedInSetlist && (
                  <button
                    type="button"
                    onClick={() => handleAddSongSummaryToSetlist(selectedSongSummary)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A5F]/15 dark:border-[#93C5FD]/16 bg-[#FFFFFF] dark:bg-[#0D1829] px-3 py-1.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? "നിലവിലെ ഗാനം ചേർക്കുക" : "Add Current Song"}</span>
                  </button>
                )}
                {worshipSetlist.length > 0 && selectedSong && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSongId(worshipSetlist[0].id);
                      handleOpenProjectorAtSlide(0);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#071120] hover:opacity-90 cursor-pointer whitespace-nowrap transition-opacity"
                  >
                    <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? "ക്രമം പ്രൊജക്ട് ചെയ്യുക" : "Project Setlist"}</span>
                  </button>
                )}
              </div>
            </div>

            {worshipSetlist.length === 0 ? (
              <p className="text-xs text-[#445D7E] dark:text-[#9DB6D8] py-1">
                {isMl
                  ? "സെറ്റ്‌ലിസ്റ്റിൽ ഗാനങ്ങളൊന്നുമില്ല. പട്ടികയിലുള്ള ഏതെങ്കിലും ഗാനത്തിലെ + ബട്ടൺ അമർത്തുക."
                  : "Your setlist is empty. Click + on any song in the catalog or + Setlist in the lyrics folio to build your worship order."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {worshipSetlist.map((s, idx) => {
                  const isCurrent = selectedSongId === s.id;
                  return (
                    <motion.div
                      key={s.id}
                      layout={!prefersReducedMotion}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                        isCurrent
                          ? "border-[#1D4ED8] bg-[#FFFFFF] dark:border-[#38BDF8] dark:bg-[#0D1829] shadow-xs"
                          : "border-[#1E3A5F]/12 dark:border-[#93C5FD]/12 bg-[#F8FBFF]/90 dark:bg-[#0F1C31]/90 hover:border-[#1D4ED8]/45 dark:hover:border-[#38BDF8]/45"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSongId(s.id);
                          setMobileShowDetail(true);
                        }}
                        className="min-w-0 flex-1 flex items-start gap-2.5 text-left cursor-pointer"
                      >
                        <span className="font-mono-tabular text-[11px] font-bold text-[#1D4ED8] dark:text-[#38BDF8] pt-0.5 tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0F213A] dark:text-[#F0F6FF]">
                            {s.nativeTitle || s.title}
                          </p>
                          {s.nativeTitle && s.nativeTitle !== s.title && (
                            <p className="truncate text-[11px] text-[#445D7E] dark:text-[#9DB6D8]">
                              {s.title}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveSetlist(s.id, "up")}
                          aria-label={`Move ${s.title} up`}
                          className="p-1.5 rounded-md text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10 hover:text-[#0F213A] dark:hover:text-white disabled:opacity-30 cursor-pointer transition-colors"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === worshipSetlist.length - 1}
                          onClick={() => handleMoveSetlist(s.id, "down")}
                          aria-label={`Move ${s.title} down`}
                          className="p-1.5 rounded-md text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10 hover:text-[#0F213A] dark:hover:text-white disabled:opacity-30 cursor-pointer transition-colors"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFromSetlist(s.id)}
                          aria-label={`Remove ${s.title} from setlist`}
                          className="p-1.5 rounded-md text-[#445D7E] dark:text-[#9DB6D8] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* SECTION 3: Architectural Two-Column Hymnal Catalog + Lyrics Folio (60% Dominant Canvas + 30% Rail) */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-5 items-start">
        {/* Left Rail: Hymnal Catalog Ledger */}
        <section
          aria-label={isMl ? "ഗാനങ്ങളുടെ പട്ടിക" : "Song catalog list"}
          className={`${
            mobileShowDetail ? "hidden lg:flex" : "flex"
          } flex-col rounded-[24px] border border-[#1E3A5F]/12 dark:border-[#93C5FD]/12 bg-[#FAFBFD] dark:bg-[#0D1829] overflow-hidden shadow-[0_18px_40px_-26px_rgba(15,33,58,0.16)]`}
        >
          {/* 30% Structural Header Strip */}
          <div className="flex items-center justify-between gap-2 border-b border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#E3ECF7] dark:bg-[#13233B] px-4 py-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-[#0F213A] dark:text-[#F0F6FF] tabular-nums">
                {listLoading
                  ? isMl
                    ? "തിരയുന്നു..."
                    : "Searching..."
                  : isMl
                    ? `${totalMatches.toLocaleString()} ഗാനങ്ങൾ`
                    : `${totalMatches.toLocaleString()} Matches`}
              </span>
              {savedOnly && (
                <>
                  <span aria-hidden="true" className="text-[#1D4ED8] dark:text-[#38BDF8]">·</span>
                  <span className="font-medium text-[#1D4ED8] dark:text-[#38BDF8] truncate">
                    {isMl ? "സൂക്ഷിച്ചവ" : "Saved"}
                  </span>
                </>
              )}
              {activeLetter !== "ALL" && (
                <>
                  <span aria-hidden="true" className="text-[#1D4ED8] dark:text-[#38BDF8]">·</span>
                  <span className="font-mono-tabular font-semibold text-[#1D4ED8] dark:text-[#38BDF8]">
                    {activeLetter}
                  </span>
                </>
              )}
            </div>
            <span className="font-mono-tabular text-[#445D7E] dark:text-[#9DB6D8] tabular-nums shrink-0">
              {isMl ? `പേജ് ${page} / ${totalPages}` : `Page ${page} of ${totalPages}`}
            </span>
          </div>

          <div className="max-h-[68vh] overflow-y-auto divide-y divide-[#1E3A5F]/8 dark:divide-[#93C5FD]/10">
            {listError ? (
              <div className="p-6 text-center text-sm text-rose-700 dark:text-rose-300">
                {listError}
              </div>
            ) : listLoading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-xs text-[#445D7E] dark:text-[#9DB6D8]">
                <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8] dark:text-[#38BDF8]" />
                <span>{isMl ? "ഗാനങ്ങൾ ലഭ്യമാക്കുന്നു..." : "Loading songs..."}</span>
              </div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <Music className="h-7 w-7 mx-auto text-[#1D4ED8]/65 dark:text-[#38BDF8]/70" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#0F213A] dark:text-[#F0F6FF]">
                    {savedOnly
                      ? isMl
                        ? "സൂക്ഷിച്ച ഗാനങ്ങളൊന്നുമില്ല"
                        : "No saved songs yet"
                      : isMl
                        ? "പൊരുത്തപ്പെടുന്ന ഗാനങ്ങൾ കണ്ടെത്തിയില്ല"
                        : "No matching songs found"}
                  </p>
                  <p className="text-xs text-[#445D7E] dark:text-[#9DB6D8] max-w-xs mx-auto">
                    {savedOnly
                      ? isMl
                        ? "ഏതെങ്കിലും ഗാനത്തിൽ ബുക്ക്മാർക്ക് ഐക്കൺ അമർത്തി ഇവിടെ സൂക്ഷിക്കുക."
                        : "Tap the bookmark icon on any song to keep it ready for worship."
                      : isMl
                        ? "മറ്റൊരു പദമോ വിഭാഗമോ തിരഞ്ഞെടുത്ത് നോക്കുക."
                        : "Try another title keyword, Malayalam script, or reset active filters."}
                  </p>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A5F]/15 dark:border-[#93C5FD]/16 bg-[#E3ECF7] dark:bg-white/8 px-3 py-1.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] cursor-pointer transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? "എല്ലാം കാണിക്കുക" : "Show All Songs"}</span>
                  </button>
                )}
              </div>
            ) : (
              items.map((item, idx) => {
                const isSelected = selectedSongId === item.id;
                const isSaved = savedIds.includes(item.id);
                const inSetlist = worshipSetlist.some((s) => s.id === item.id);
                const rowIndex = (page - 1) * 40 + idx + 1;

                return (
                  <div
                    key={item.id}
                    className="relative flex items-start justify-between gap-2.5 px-4 py-3 transition-colors hover:bg-[#EDF3FB]/80 dark:hover:bg-white/[0.04]"
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="songsCatalogActiveRow"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 460, damping: 38 }
                        }
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[#1D4ED8]/[0.07] dark:bg-[#38BDF8]/[0.13]"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSongId(item.id);
                        setMobileShowDetail(true);
                      }}
                      className="relative z-10 min-w-0 flex-1 flex items-start gap-3 text-left cursor-pointer"
                    >
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold pt-0.5 tabular-nums shrink-0 ${
                          isSelected
                            ? "text-[#1D4ED8] dark:text-[#38BDF8]"
                            : "text-[#6D85A5] dark:text-[#6B85A8]"
                        }`}
                      >
                        {String(rowIndex).padStart(2, "0")}
                      </span>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        {item.nativeTitle && item.nativeTitle !== item.title ? (
                          <>
                            <p
                              className={`text-sm font-semibold leading-snug truncate ${
                                isSelected
                                  ? "text-[#1D4ED8] dark:text-[#7DD3FC]"
                                  : "text-[#0F213A] dark:text-[#F0F6FF]"
                              }`}
                            >
                              {item.nativeTitle}
                            </p>
                            <p className="text-xs font-medium text-[#445D7E] dark:text-[#9DB6D8] truncate">
                              {item.title}
                            </p>
                          </>
                        ) : (
                          <p
                            className={`text-sm font-semibold leading-snug truncate ${
                              isSelected
                                ? "text-[#1D4ED8] dark:text-[#7DD3FC]"
                                : "text-[#0F213A] dark:text-[#F0F6FF]"
                            }`}
                          >
                            {item.title}
                          </p>
                        )}
                        {item.matchedLine && debouncedQuery && (
                          <p className="text-[11px] text-[#1E3A5F] dark:text-[#BAE6FD] truncate scripture-ml">
                            {findHighlightedParts(
                              item.matchedLine,
                              debouncedQuery,
                              hasMalayalamChars(item.matchedLine) ? "ml" : "en"
                            ).map((seg, segIdx) =>
                              seg.highlight ? (
                                <mark
                                  key={segIdx}
                                  className="rounded bg-[#1D4ED8]/15 dark:bg-[#38BDF8]/25 px-0.5 text-[#0F213A] dark:text-[#F0F9FF] font-semibold"
                                >
                                  {seg.text}
                                </mark>
                              ) : (
                                <span key={segIdx}>{seg.text}</span>
                              )
                            )}
                          </p>
                        )}
                        <p className="text-[11px] text-[#5B7597] dark:text-[#7E99BC] truncate tabular-nums">
                          {isMl ? item.categoryLabelMl : item.categoryLabelEn}
                          {item.key ? ` · Key ${item.key}` : ""}
                          {item.author ? ` · ${item.author}` : ""}
                          {` · ${item.slideCount} ${isMl ? "ഭാഗങ്ങൾ" : "slides"}`}
                        </p>
                      </div>
                    </button>

                    <div className="relative z-10 flex items-center gap-1 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() => toggleSaveSong(item.id)}
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? isMl
                              ? `${item.title} ബുക്ക്മാർക്ക് നീക്കം ചെയ്യുക`
                              : `Remove ${item.title} from saved`
                            : isMl
                              ? `${item.title} സൂക്ഷിക്കുക`
                              : `Save ${item.title}`
                        }
                        title={isSaved ? "Saved" : "Save song"}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
                          isSaved
                            ? "border-[#1D4ED8]/35 bg-[#1D4ED8]/12 text-[#1D4ED8] dark:border-[#38BDF8]/45 dark:bg-[#38BDF8]/18 dark:text-[#38BDF8]"
                            : "border-transparent text-[#6D85A5] dark:text-[#7E99BC] hover:border-[#1E3A5F]/15 dark:hover:border-white/15 hover:text-[#0F213A] dark:hover:text-white"
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`}
                          aria-hidden="true"
                        />
                      </button>

                      <motion.button
                        type="button"
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                        onClick={() => handleToggleSongSummaryInSetlist(item)}
                        aria-pressed={inSetlist}
                        aria-label={
                          inSetlist
                            ? isMl
                              ? "സെറ്റ്‌ലിസ്റ്റിൽ നിന്ന് നീക്കം ചെയ്യുക"
                              : `Remove ${item.title} from worship setlist`
                            : isMl
                              ? "സെറ്റ്‌ലിസ്റ്റിലേക്ക് ചേർക്കുക"
                              : `Add ${item.title} to worship setlist`
                        }
                        title={inSetlist ? "In Setlist" : "Add to Setlist"}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                          inSetlist
                            ? "border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#071120]"
                            : "border-[#1E3A5F]/15 dark:border-[#93C5FD]/16 text-[#445D7E] dark:text-[#9DB6D8] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] hover:text-[#0F213A] dark:hover:text-white"
                        }`}
                      >
                        {inSetlist ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </motion.button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination Footer with 10% Accent Progress Rule */}
          {totalPages > 1 && (
            <div className="border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#E3ECF7] dark:bg-[#13233B]">
              <div className="h-[2px] w-full bg-[#1E3A5F]/10 dark:bg-white/8 overflow-hidden">
                <div
                  className="h-full bg-[#1D4ED8] dark:bg-[#38BDF8] transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.03, page / totalPages)})` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <button
                  type="button"
                  disabled={page <= 1 || listLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-[#FFFFFF] dark:bg-white/6 px-3 py-1.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] disabled:opacity-40 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isMl ? "മുമ്പത്തെ" : "Prev"}</span>
                </button>
                <span className="text-xs font-mono-tabular text-[#445D7E] dark:text-[#9DB6D8] tabular-nums">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages || listLoading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-[#FFFFFF] dark:bg-white/6 px-3 py-1.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] disabled:opacity-40 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <span>{isMl ? "അടുത്തത്" : "Next"}</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right Canvas: Editorial Lyrics Reading Folio (60% Dominant Reading Canvas) */}
        <section
          aria-label={isMl ? "ഗാനത്തിന്റെ വരികൾ" : "Song lyrics folio"}
          className={`${
            mobileShowDetail ? "block" : "hidden lg:block"
          } overflow-hidden rounded-[24px] border border-[#1E3A5F]/12 dark:border-[#93C5FD]/12 bg-[#FFFFFF] dark:bg-[#0D1829] shadow-[0_20px_48px_-26px_rgba(15,33,58,0.18)] min-h-[520px]`}
        >
          {/* 10% Accent Architectural Top Line */}
          <div
            aria-hidden="true"
            className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#1D4ED8] to-transparent dark:via-[#38BDF8]"
          />

          <div className="p-4 sm:p-7">
            {/* Mobile Back to Catalog Button */}
            <div className="lg:hidden mb-4 pb-3 border-b border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-[#E3ECF7] dark:bg-white/8 px-3 py-1.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMl ? "ഗാനങ്ങളുടെ പട്ടിക" : "All Songs"}</span>
              </button>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center gap-2 py-24 text-sm text-[#445D7E] dark:text-[#9DB6D8]">
                <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8] dark:text-[#38BDF8]" />
                <span>{isMl ? "വരികൾ ലോഡ് ചെയ്യുന്നു..." : "Loading song lyrics..."}</span>
              </div>
            ) : !selectedSong ? (
              <div className="py-20 text-center space-y-2.5 text-[#445D7E] dark:text-[#9DB6D8]">
                <Music className="h-8 w-8 mx-auto text-[#1D4ED8]/60 dark:text-[#38BDF8]/65" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#0F213A] dark:text-[#F0F6FF]">
                  {isMl
                    ? "വരികൾ വായിക്കാൻ ഒരു ഗാനം തിരഞ്ഞെടുക്കുക"
                    : "Select a song from the catalog to read its lyrics"}
                </p>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedSong.id}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: ARCHIVE_EASE }}
                  className="space-y-6"
                >
                  {/* Song Masthead & Unboxed Metadata */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#445D7E] dark:text-[#9DB6D8]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-[#38BDF8]">
                          {isMl ? selectedSong.categoryLabelMl : selectedSong.categoryLabelEn}
                        </span>
                        {selectedSong.key && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                              Key {selectedSong.key}
                            </span>
                          </>
                        )}
                        {selectedSong.author && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{selectedSong.author}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular tabular-nums">
                          {slideCount} {isMl ? "ഭാഗങ്ങൾ" : slideCount === 1 ? "Slide" : "Slides"}
                        </span>
                      </div>

                      {selectedSong.youtubeUrl && (
                        <a
                          href={selectedSong.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                        >
                          <span>{isMl ? "YouTube-ൽ കേൾക്കുക" : "Listen on YouTube"}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-bold text-[#0F213A] dark:text-[#F0F6FF] tracking-tight leading-tight text-balance">
                        {selectedSong.nativeTitle && selectedSong.nativeTitle !== selectedSong.title
                          ? selectedSong.nativeTitle
                          : selectedSong.title}
                      </h2>
                      {selectedSong.nativeTitle && selectedSong.nativeTitle !== selectedSong.title && (
                        <p className="text-sm sm:text-base font-medium text-[#445D7E] dark:text-[#9DB6D8]">
                          {selectedSong.title}
                        </p>
                      )}
                    </div>

                    {/* Hairline-Framed Action & Reading Bar (30% Structural Trays + 10% Primary CTA) */}
                    <div className="border-y border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 py-3 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {hasDualScript && (
                          <div
                            role="group"
                            aria-label={isMl ? "ലിപി തിരഞ്ഞെടുക്കുക" : "Script display mode"}
                            className="inline-flex items-center rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E3ECF7] dark:bg-[#13233B] p-0.5 text-xs font-semibold"
                          >
                            {(
                              [
                                { id: "both", en: "Side by Side", ml: "രണ്ടും" },
                                { id: "primary", en: "Native", ml: "മലയാളം/ലിപി" },
                                { id: "secondary", en: "Manglish", ml: "മംഗ്ലീഷ്" },
                              ] as const
                            ).map((m) => {
                              const active = scriptMode === m.id;
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setScriptMode(m.id)}
                                  className={`relative rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                    active
                                      ? "text-white dark:text-[#071120]"
                                      : "text-[#445D7E] dark:text-[#9DB6D8] hover:text-[#0F213A] dark:hover:text-white"
                                  }`}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="songsFolioScriptPill"
                                      transition={
                                        prefersReducedMotion
                                          ? { duration: 0 }
                                          : { type: "spring", stiffness: 460, damping: 36 }
                                      }
                                      className="absolute inset-0 rounded-lg bg-[#1D4ED8] dark:bg-[#38BDF8] shadow-xs"
                                    />
                                  )}
                                  <span className="relative z-10">{isMl ? m.ml : m.en}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="inline-flex items-center rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E3ECF7] dark:bg-[#13233B] p-0.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF]">
                          <button
                            type="button"
                            onClick={() => setFontSize((f) => Math.max(15, f - 2))}
                            aria-label="Decrease lyrics font size"
                            className="rounded-lg px-2.5 py-1 hover:bg-[#FFFFFF] dark:hover:bg-white/10 cursor-pointer transition-colors"
                          >
                            A-
                          </button>
                          <span className="px-1.5 font-mono-tabular tabular-nums text-[11px] text-[#445D7E] dark:text-[#9DB6D8]">
                            {fontSize}px
                          </span>
                          <button
                            type="button"
                            onClick={() => setFontSize((f) => Math.min(28, f + 2))}
                            aria-label="Increase lyrics font size"
                            className="rounded-lg px-2.5 py-1 hover:bg-[#FFFFFF] dark:hover:bg-white/10 cursor-pointer transition-colors"
                          >
                            A+
                          </button>
                        </div>

                        <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E3ECF7] dark:bg-[#13233B] px-2.5 py-1 text-xs font-semibold text-[#445D7E] dark:text-[#9DB6D8]">
                          <span className="text-[11px] text-[#5B7597] dark:text-[#7E99BC] whitespace-nowrap">
                            {isMl ? "ഫോണ്ട്:" : "ML Font:"}
                          </span>
                          <select
                            data-testid="songs-ml-font-select"
                            aria-label={isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam font"}
                            value={malayalamFontId}
                            onChange={(e) => setMalayalamFont(e.target.value as MalayalamFontId)}
                            className="bg-transparent text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] focus:outline-none cursor-pointer"
                          >
                            {MALAYALAM_FONT_PRESETS.map((preset) => (
                              <option
                                key={preset.id}
                                value={preset.id}
                                className="bg-[#FFFFFF] text-[#0F213A] dark:bg-[#13233B] dark:text-[#F0F6FF]"
                              >
                                {isMl ? preset.labelMl : preset.labelEn}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {selectedSongSummary && (
                          <button
                            type="button"
                            onClick={() => handleToggleSongSummaryInSetlist(selectedSongSummary)}
                            aria-pressed={isSelectedInSetlist}
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                              isSelectedInSetlist
                                ? "border-[#1D4ED8]/45 bg-[#1D4ED8]/12 text-[#1D4ED8] dark:border-[#38BDF8]/45 dark:bg-[#38BDF8]/18 dark:text-[#38BDF8]"
                                : "border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E3ECF7] dark:bg-[#13233B] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]/50 dark:hover:border-[#38BDF8]/50"
                            }`}
                          >
                            {isSelectedInSetlist ? (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {isSelectedInSetlist
                                ? isMl
                                  ? "സെറ്റ്‌ലിസ്റ്റിലുണ്ട്"
                                  : "In Setlist"
                                : isMl
                                  ? "+ സെറ്റ്‌ലിസ്റ്റ്"
                                  : "+ Setlist"}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleSaveSong(selectedSong.id)}
                          aria-pressed={isSelectedSaved}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            isSelectedSaved
                              ? "border-[#1D4ED8]/45 bg-[#1D4ED8]/12 text-[#1D4ED8] dark:border-[#38BDF8]/45 dark:bg-[#38BDF8]/18 dark:text-[#38BDF8]"
                              : "border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E3ECF7] dark:bg-[#13233B] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]/50 dark:hover:border-[#38BDF8]/50"
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${isSelectedSaved ? "fill-current" : ""}`}
                            aria-hidden="true"
                          />
                          <span>
                            {isSelectedSaved
                              ? isMl
                                ? "സൂക്ഷിച്ചു"
                                : "Saved"
                              : isMl
                                ? "സൂക്ഷിക്കുക"
                                : "Save"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCopyLyrics}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E3ECF7] dark:bg-[#13233B] px-3 py-1.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]/50 dark:hover:border-[#38BDF8]/50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          {copied ? (
                            <Check
                              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {copied ? (isMl ? "പകർത്തി" : "Copied") : isMl ? "പകർത്തുക" : "Copy"}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-testid="launch-projector-console-btn"
                          onClick={() => handleOpenProjectorAtSlide(0)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] px-3.5 py-1.5 text-xs font-semibold text-white dark:text-[#071120] hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer transition-opacity shadow-xs"
                        >
                          <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isMl ? "പ്രൊജക്ടർ കൺസോൾ" : "Projector Console"}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Stanza-by-Stanza Architectural Flow */}
                  <div className="space-y-5">
                    {Array.from({ length: slideCount }, (_, idx) => {
                      const primaryText = selectedSong.slides[idx]?.trim() || "";
                      const secondaryText = selectedSong.slidesSecondary[idx]?.trim() || "";
                      const showPrimary =
                        scriptMode === "both" || scriptMode === "primary" || !hasDualScript;
                      const showSecondary =
                        hasDualScript && (scriptMode === "both" || scriptMode === "secondary");

                      if (
                        (!showPrimary || !primaryText) &&
                        (!showSecondary || !secondaryText)
                      ) {
                        return null;
                      }

                      const entrance = getSubtleEntrancePreset(prefersReducedMotion, {
                        kind: "card",
                        index: idx,
                        maxStaggerIndex: 6,
                      });

                      return (
                        <motion.div
                          key={`${selectedSong.id}-stanza-${idx}`}
                          initial={entrance.initial}
                          animate={entrance.animate}
                          transition={entrance.transition}
                          className="group space-y-2.5 pb-5 border-b border-[#1E3A5F]/8 dark:border-[#93C5FD]/10 last:border-b-0 last:pb-0"
                        >
                          {/* Numbered Hairline Rule + Direct Slide Project Trigger */}
                          <div className="flex items-center gap-3">
                            <span className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-[#38BDF8] tabular-nums">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span
                              aria-hidden="true"
                              className="h-px flex-1 bg-gradient-to-r from-[#1D4ED8]/25 via-[#1E3A5F]/10 to-transparent dark:from-[#38BDF8]/28 dark:via-[#93C5FD]/10"
                            />
                            <button
                              type="button"
                              onClick={() => handleOpenProjectorAtSlide(idx)}
                              aria-label={
                                isMl
                                  ? `ഭാഗം ${idx + 1} പ്രൊജക്ടറിൽ തുറക്കുക`
                                  : `Project slide ${idx + 1}`
                              }
                              className="opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E3ECF7]/90 dark:bg-white/6 px-2 py-0.5 text-[11px] font-medium text-[#445D7E] dark:text-[#9DB6D8] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] cursor-pointer transition-all"
                            >
                              <Monitor className="h-3 w-3 text-[#1D4ED8] dark:text-[#38BDF8]" aria-hidden="true" />
                              <span>{isMl ? "പ്രൊജക്ട്" : "Project"}</span>
                            </button>
                          </div>

                          <div
                            className={`grid gap-4 sm:gap-6 ${
                              showPrimary && showSecondary && primaryText && secondaryText
                                ? "grid-cols-1 md:grid-cols-2 md:divide-x md:divide-[#1E3A5F]/10 dark:md:divide-[#93C5FD]/12"
                                : "grid-cols-1 max-w-2xl"
                            }`}
                          >
                            {showPrimary && primaryText && (
                              <div
                                style={{ fontSize: `${fontSize}px` }}
                                className={`whitespace-pre-line leading-relaxed text-[#0F213A] dark:text-[#F0F6FF] ${
                                  selectedSong.category === "malayalam"
                                    ? "scripture-serif-ml"
                                    : "font-serif-en"
                                }`}
                              >
                                {primaryText}
                              </div>
                            )}
                            {showSecondary && secondaryText && (
                              <div
                                style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                                className={`whitespace-pre-line leading-relaxed font-sans text-[#3E5878] dark:text-[#BDD0E8] ${
                                  showPrimary && primaryText ? "md:pl-6" : ""
                                }`}
                              >
                                {secondaryText}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {selectedSong.notes && (
                    <p className="pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 text-xs text-[#445D7E] dark:text-[#9DB6D8]">
                      {selectedSong.notes}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </section>
      </div>

      {/* Full Church Worship Projector Operator Console */}
      {projectorConsoleOpen && selectedSong && slideCount > 0 && (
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
      )}
    </div>
  );
}
