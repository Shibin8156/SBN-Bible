import { useCallback, useEffect, useMemo, useState } from "react";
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
  Search,
  Trash2,
  X,
} from "lucide-react";
import { WorshipProjectorStudio } from "./WorshipProjectorStudio";
import {
  addSongToSetlist,
  loadWorshipSetlist,
  moveSetlistSong,
  removeSongFromSetlist,
  saveWorshipSetlist,
} from "../lib/projector-sync";

interface Props {
  locale: Locale;
}

type ScriptMode = "both" | "primary" | "secondary";

const FAVORITES_STORAGE_KEY = "sbn_song_favorites_v1";
const LETTERS = [
  "ALL",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
  "#",
];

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

export function SongsView({ locale }: Props) {
  const isMl = locale === "ml";

  const [categories, setCategories] = useState<SongCategoryInfo[]>([]);
  const [totalArchiveCount, setTotalArchiveCount] = useState<number>(0);

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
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
  const [showSetlistPanel, setShowSetlistPanel] = useState<boolean>(false);

  // Full Church Worship Projector Console
  const [projectorConsoleOpen, setProjectorConsoleOpen] = useState<boolean>(false);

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

  const hasDualScript = Boolean(
    selectedSong &&
      selectedSong.slidesSecondary.some((line) => line.trim().length > 0)
  );

  const slideCount = useMemo(() => {
    if (!selectedSong) return 0;
    return Math.max(selectedSong.slides.length, selectedSong.slidesSecondary.length);
  }, [selectedSong]);

  function handleCopyLyrics() {
    if (!selectedSong) return;
    const header = selectedSong.nativeTitle && selectedSong.nativeTitle !== selectedSong.title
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
    <div className="mx-auto max-w-[1440px] px-3 sm:px-5 lg:px-6 py-4 sm:py-5 space-y-4">
      {/* Archival Masthead & Search Bar */}
      <header className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2] dark:bg-[#191613] p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#855e25] dark:text-[#d4b47b]">
              {isMl ? "SBN ആരാധനാ ഗാനങ്ങളും പ്രൊജക്ടറും" : "SBN Worship Archive & Church Projector"}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1b1815] dark:text-[#f4efe6] tracking-tight text-balance">
              {isMl ? "ക്രിസ്തീയ ഗാനങ്ങളും വരികളും" : "Worship & Sunday School Lyrics"}
            </h1>
            <p className="text-xs text-[#574f46] dark:text-[#b7ac9e] tabular-nums">
              {totalArchiveCount > 0
                ? isMl
                  ? `${totalArchiveCount.toLocaleString()} ഗാനങ്ങൾ · മലയാളം, ഇംഗ്ലീഷ് & സൺഡേ സ്കൂൾ · ചർച്ച് പ്രൊജക്ടർ സൗകര്യം`
                  : `${totalArchiveCount.toLocaleString()} Songs · Malayalam, English & Sunday School · Dual-Screen Church Projector`
                : isMl
                  ? "ഗാന ശേഖരം തയ്യാറാക്കുന്നു..."
                  : "Loading song database..."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <button
              type="button"
              data-testid="toggle-setlist-drawer-btn"
              onClick={() => setShowSetlistPanel((s) => !s)}
              aria-expanded={showSetlistPanel}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                showSetlistPanel
                  ? "border-[#9a743b] bg-[#9a743b] text-[#faf7f2] dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#12100e]"
                  : "border-[#1b1815]/14 dark:border-white/14 bg-[#f3efe8] dark:bg-white/6 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]"
              }`}
            >
              <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                {isMl ? `ആരാധന ക്രമം (${worshipSetlist.length})` : `Setlist (${worshipSetlist.length})`}
              </span>
            </button>

            <a
              href="/?projector=1"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#295173]/30 dark:border-[#85b2d9]/30 bg-[#eaf0f6] dark:bg-[#131d27] px-3 py-2 text-xs font-semibold text-[#1e3d59] dark:text-[#a8cbe9] hover:border-[#295173] whitespace-nowrap shrink-0"
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isMl ? "പ്രൊജക്ടർ സ്ക്രീൻ" : "Projector Output"}</span>
            </a>

            <div className="relative flex-1 min-w-[220px] lg:w-[320px]">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6b6257] dark:text-[#a99f92]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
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
                className="w-full rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-[#f3efe8] dark:bg-[#12100e] pl-9 pr-8 py-2 text-sm text-[#1b1815] dark:text-[#f4efe6] placeholder:text-[#6b6257] dark:placeholder:text-[#9c9286] focus:border-[#9a743b] dark:focus:border-[#d4b47b] focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear song search"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded-full text-[#6b6257] hover:text-[#1b1815] dark:hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Language / Collection Filter Strip */}
        <div
          role="tablist"
          aria-label={isMl ? "ഭാഷാ വിഭാഗങ്ങൾ" : "Song categories"}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-[#1b1815]/8 dark:border-white/8"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!savedOnly && activeCategory === "all"}
            onClick={() => {
              setSavedOnly(false);
              setActiveCategory("all");
              setPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors tabular-nums ${
              !savedOnly && activeCategory === "all"
                ? "bg-[#1b1815] text-[#f3efe8] dark:bg-[#d4b47b] dark:text-[#12100e]"
                : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#eae3d7]/70 dark:hover:bg-white/8"
            }`}
          >
            {isMl ? `എല്ലാം (${totalArchiveCount.toLocaleString()})` : `All (${totalArchiveCount.toLocaleString()})`}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={savedOnly}
            onClick={() => {
              setSavedOnly((s) => !s);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors tabular-nums ${
              savedOnly
                ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#12100e]"
                : "text-[#7d5721] dark:text-[#e2c287] hover:bg-[#9a743b]/12 dark:hover:bg-white/8"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? `സൂക്ഷിച്ചവ (${savedIds.length})` : `Saved (${savedIds.length})`}</span>
          </button>

          {categories.map((cat) => {
            const active = !savedOnly && activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSavedOnly(false);
                  setActiveCategory(cat.id);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors tabular-nums ${
                  active
                    ? "bg-[#295173] text-[#faf7f2] dark:bg-[#85b2d9] dark:text-[#101820]"
                    : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#eae3d7]/70 dark:hover:bg-white/8"
                }`}
              >
                {isMl ? cat.labelMl : cat.labelEn} ({cat.count.toLocaleString()})
              </button>
            );
          })}
        </div>

        {/* Alphabetical Quick Index */}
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
                className={`h-7 min-w-[28px] px-1.5 rounded-md text-[11px] font-mono-tabular font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? "bg-[#9a743b]/18 text-[#7d5721] dark:bg-[#d4b47b]/24 dark:text-[#f2d9a8]"
                    : "text-[#6b6257] dark:text-[#a99f92] hover:bg-[#eae3d7]/65 dark:hover:bg-white/8"
                }`}
              >
                {l === "ALL" ? (isMl ? "All" : "A–Z") : l}
              </button>
            );
          })}
        </div>

        {/* Collapsible Church Service Setlist Panel */}
        {showSetlistPanel && (
          <div className="rounded-xl border border-[#9a743b]/25 dark:border-[#d4b47b]/25 bg-[#f5ecdc]/65 dark:bg-[#221c15] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#7d5721] dark:text-[#e2c287]">
                  {isMl ? "സഭാ ആരാധന ക്രമം (Service Setlist)" : "Church Service Setlist"}
                </h2>
                <p className="text-[11px] text-[#574f46] dark:text-[#b7ac9e]">
                  {isMl
                    ? "ആരാധനയ്ക്കിടെ പ്രൊജക്ടറിൽ തുടർച്ചയായി കാണിക്കാൻ ഗാനങ്ങൾ ക്രമീകരിക്കുക."
                    : "Queue songs for today's service, reorder them, or launch directly in the Projector Console."}
                </p>
              </div>
              {selectedSongSummary && !isSelectedInSetlist && (
                <button
                  type="button"
                  onClick={() => handleAddSongSummaryToSetlist(selectedSongSummary)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1b1815] dark:bg-[#d4b47b] px-2.5 py-1.5 text-xs font-semibold text-[#f3efe8] dark:text-[#12100e] cursor-pointer whitespace-nowrap"
                >
                  <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isMl ? "നിലവിലെ ഗാനം ചേർക്കുക" : "Add Current Song"}</span>
                </button>
              )}
            </div>

            {worshipSetlist.length === 0 ? (
              <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                {isMl
                  ? "സെറ്റ്‌ലിസ്റ്റിൽ ഗാനങ്ങളൊന്നുമില്ല. പട്ടികയിലുള്ള ഏതെങ്കിലും ഗാനത്തിലെ + ബട്ടൺ അമർത്തുക."
                  : "Your setlist is empty. Click + on any song below or + Setlist in the reading pane to build a worship order."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {worshipSetlist.map((s, idx) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                      selectedSongId === s.id
                        ? "border-[#9a743b] bg-[#faf7f2] dark:border-[#d4b47b] dark:bg-[#191613]"
                        : "border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/80 dark:bg-[#191613]/80"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSongId(s.id);
                        setMobileShowDetail(true);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="truncate font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                        {idx + 1}. {s.nativeTitle || s.title}
                      </p>
                      {s.nativeTitle && s.nativeTitle !== s.title && (
                        <p className="truncate text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                          {s.title}
                        </p>
                      )}
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSetlist(s.id, "up")}
                        aria-label="Move up"
                        className="p-1 text-[#574f46] dark:text-[#b7ac9e] hover:text-[#1b1815] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === worshipSetlist.length - 1}
                        onClick={() => handleMoveSetlist(s.id, "down")}
                        aria-label="Move down"
                        className="p-1 text-[#574f46] dark:text-[#b7ac9e] hover:text-[#1b1815] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromSetlist(s.id)}
                        aria-label="Remove song from setlist"
                        className="p-1 text-[#574f46] dark:text-[#b7ac9e] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main Two-Column Catalog + Reading Broadsheet */}
      <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-4 items-start">
        {/* Left Rail: Song Catalog List */}
        <section
          aria-label={isMl ? "ഗാനങ്ങളുടെ പട്ടിക" : "Song catalog list"}
          className={`${
            mobileShowDetail ? "hidden lg:flex" : "flex"
          } flex-col rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2] dark:bg-[#191613] overflow-hidden shadow-xs`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#1b1815]/10 dark:border-white/10 px-4 py-2.5 text-xs">
            <span className="font-semibold text-[#574f46] dark:text-[#c7bfb4] tabular-nums">
              {listLoading
                ? isMl
                  ? "തിരയുന്നു..."
                  : "Searching..."
                : isMl
                  ? `${totalMatches.toLocaleString()} ഗാനങ്ങൾ`
                  : `${totalMatches.toLocaleString()} Matches`}
            </span>
            <span className="font-mono-tabular text-[#6b6257] dark:text-[#a99f92] tabular-nums">
              {isMl ? `പേജ് ${page} / ${totalPages}` : `Page ${page} of ${totalPages}`}
            </span>
          </div>

          <div className="max-h-[66vh] overflow-y-auto divide-y divide-[#1b1815]/8 dark:divide-white/8">
            {listError ? (
              <div className="p-6 text-center text-sm text-rose-700 dark:text-rose-300">
                {listError}
              </div>
            ) : listLoading ? (
              <div className="flex items-center justify-center gap-2 py-14 text-xs text-[#6b6257] dark:text-[#a99f92]">
                <Loader2 className="h-4 w-4 animate-spin text-[#9a743b]" />
                <span>{isMl ? "ഗാനങ്ങൾ ലഭ്യമാക്കുന്നു..." : "Loading songs..."}</span>
              </div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <Music className="h-6 w-6 mx-auto text-[#9a743b]/60" aria-hidden="true" />
                <p className="text-sm font-medium text-[#1b1815] dark:text-[#f4efe6]">
                  {savedOnly
                    ? isMl
                      ? "സൂക്ഷിച്ച ഗാനങ്ങളൊന്നുമില്ല"
                      : "No saved songs yet"
                    : isMl
                      ? "പൊരുത്തപ്പെടുന്ന ഗാനങ്ങൾ കണ്ടെത്തിയില്ല"
                      : "No matching songs found"}
                </p>
                <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                  {savedOnly
                    ? isMl
                      ? "ഏതെങ്കിലും ഗാനത്തിൽ ബുക്ക്മാർക്ക് ഐക്കൺ അമർത്തി ഇവിടെ സൂക്ഷിക്കുക."
                      : "Tap the bookmark icon on any song to keep it in your worship setlist."
                    : isMl
                      ? "മറ്റൊരു പദമോ വിഭാഗമോ തിരഞ്ഞെടുത്ത് നോക്കുക."
                      : "Try another title keyword, Malayalam script, or clear the letter filter."}
                </p>
              </div>
            ) : (
              items.map((item) => {
                const isSelected = selectedSongId === item.id;
                const isSaved = savedIds.includes(item.id);
                const inSetlist = worshipSetlist.some((s) => s.id === item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex items-start justify-between gap-2 px-4 py-3 transition-colors ${
                      isSelected
                        ? "bg-[#f5ecdc] dark:bg-[#261f17]"
                        : "hover:bg-[#f3efe8]/75 dark:hover:bg-white/[0.03]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSongId(item.id);
                        setMobileShowDetail(true);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer space-y-0.5"
                    >
                      {item.nativeTitle && item.nativeTitle !== item.title ? (
                        <>
                          <p
                            className={`text-sm font-semibold leading-snug truncate ${
                              isSelected
                                ? "text-[#7d5721] dark:text-[#f2d9a8]"
                                : "text-[#1b1815] dark:text-[#f4efe6]"
                            }`}
                          >
                            {item.nativeTitle}
                          </p>
                          <p className="text-xs font-medium text-[#574f46] dark:text-[#b7ac9e] truncate">
                            {item.title}
                          </p>
                        </>
                      ) : (
                        <p
                          className={`text-sm font-semibold leading-snug truncate ${
                            isSelected
                              ? "text-[#7d5721] dark:text-[#f2d9a8]"
                              : "text-[#1b1815] dark:text-[#f4efe6]"
                          }`}
                        >
                          {item.title}
                        </p>
                      )}
                      <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92] truncate tabular-nums">
                        {isMl ? item.categoryLabelMl : item.categoryLabelEn}
                        {item.key ? ` · Key ${item.key}` : ""}
                        {item.author ? ` · ${item.author}` : ""}
                        {` · ${item.slideCount} ${isMl ? "ഭാഗങ്ങൾ" : "slides"}`}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      {isSaved && (
                        <Bookmark
                          className="h-3.5 w-3.5 fill-[#9a743b] text-[#9a743b] dark:fill-[#d4b47b] dark:text-[#d4b47b]"
                          aria-label="Saved song"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleSongSummaryInSetlist(item)}
                        aria-label={
                          inSetlist
                            ? isMl
                              ? "സെറ്റ്‌ലിസ്റ്റിൽ നിന്ന് നീക്കം ചെയ്യുക"
                              : "Remove from worship setlist"
                            : isMl
                              ? "സെറ്റ്‌ലിസ്റ്റിലേക്ക് ചേർക്കുക"
                              : "Add to worship setlist"
                        }
                        title={inSetlist ? "In Setlist" : "Add to Setlist"}
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                          inSetlist
                            ? "border-[#9a743b] bg-[#9a743b] text-[#faf7f2] dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#12100e]"
                            : "border-[#1b1815]/14 dark:border-white/14 text-[#6b6257] dark:text-[#a99f92] hover:border-[#9a743b] hover:text-[#1b1815] dark:hover:text-white"
                        }`}
                      >
                        {inSetlist ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ListPlus className="h-3 w-3" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-2 border-t border-[#1b1815]/10 dark:border-white/10 px-3 py-2 bg-[#f3efe8]/70 dark:bg-black/20">
              <button
                type="button"
                disabled={page <= 1 || listLoading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:bg-white/75 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer transition-colors whitespace-nowrap"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMl ? "മുമ്പത്തെ" : "Prev"}</span>
              </button>
              <span className="text-xs font-mono-tabular text-[#574f46] dark:text-[#c7bfb4] tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || listLoading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:bg-white/75 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer transition-colors whitespace-nowrap"
              >
                <span>{isMl ? "അടുത്തത്" : "Next"}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Right Canvas: Lyrics Reading Folio */}
        <section
          aria-label={isMl ? "ഗാനത്തിന്റെ വരികൾ" : "Song lyrics folio"}
          className={`${
            mobileShowDetail ? "block" : "hidden lg:block"
          } rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#fdfbf7] dark:bg-[#191613] p-4 sm:p-6 shadow-xs min-h-[460px]`}
        >
          {/* Mobile Back to Catalog Button */}
          <div className="lg:hidden mb-3 pb-2.5 border-b border-[#1b1815]/10 dark:border-white/10">
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1b1815]/14 dark:border-white/14 bg-[#f3efe8] dark:bg-white/8 px-3 py-1.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isMl ? "ഗാനങ്ങളുടെ പട്ടിക" : "All Songs"}</span>
            </button>
          </div>

          {detailLoading ? (
            <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#6b6257] dark:text-[#a99f92]">
              <Loader2 className="h-5 w-5 animate-spin text-[#9a743b]" />
              <span>{isMl ? "വരികൾ ലോഡ് ചെയ്യുന്നു..." : "Loading song lyrics..."}</span>
            </div>
          ) : !selectedSong ? (
            <div className="py-16 text-center space-y-2 text-[#6b6257] dark:text-[#a99f92]">
              <Music className="h-8 w-8 mx-auto text-[#9a743b]/60" aria-hidden="true" />
              <p className="text-sm font-medium text-[#1b1815] dark:text-[#f4efe6]">
                {isMl ? "വരികൾ വായിക്കാൻ ഒരു ഗാനം തിരഞ്ഞെടുക്കുക" : "Select a song from the catalog to read its lyrics"}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Song Masthead & Unboxed Metadata */}
              <div className="space-y-2 border-b border-[#1b1815]/10 dark:border-white/10 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b6257] dark:text-[#a99f92]">
                  <span>
                    {isMl ? selectedSong.categoryLabelMl : selectedSong.categoryLabelEn}
                    {selectedSong.key ? ` · Key: ${selectedSong.key}` : ""}
                    {selectedSong.author ? ` · ${selectedSong.author}` : ""}
                    {` · ${slideCount} ${isMl ? "ഭാഗങ്ങൾ" : slideCount === 1 ? "Slide" : "Slides"}`}
                  </span>
                  {selectedSong.youtubeUrl && (
                    <a
                      href={selectedSong.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#224869] dark:text-[#8ebae0] hover:underline whitespace-nowrap"
                    >
                      <span>{isMl ? "YouTube-ൽ കേൾക്കുക" : "Listen on YouTube"}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1b1815] dark:text-[#f4efe6] tracking-tight text-balance">
                  {selectedSong.nativeTitle && selectedSong.nativeTitle !== selectedSong.title
                    ? selectedSong.nativeTitle
                    : selectedSong.title}
                </h2>
                {selectedSong.nativeTitle && selectedSong.nativeTitle !== selectedSong.title && (
                  <p className="text-sm font-medium text-[#574f46] dark:text-[#b7ac9e]">
                    {selectedSong.title}
                  </p>
                )}

                {/* Folio Action Toolbar */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {hasDualScript && (
                      <div
                        role="group"
                        aria-label={isMl ? "ലിപി തിരഞ്ഞെടുക്കുക" : "Script display mode"}
                        className="inline-flex items-center rounded-xl border border-[#295173]/25 dark:border-[#85b2d9]/25 bg-[#eaf0f6] dark:bg-[#131d27] p-0.5 text-xs font-semibold"
                      >
                        {(
                          [
                            { id: "both", en: "Side by Side", ml: "രണ്ടും" },
                            { id: "primary", en: "Native", ml: "മലയാളം/ലിപി" },
                            { id: "secondary", en: "Manglish", ml: "മംഗ്ലീഷ്" },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setScriptMode(m.id)}
                            className={`rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                              scriptMode === m.id
                                ? "bg-[#1e3d59] text-[#faf7f2] dark:bg-[#85b2d9] dark:text-[#101820]"
                                : "text-[#224869] dark:text-[#a8cbe9] hover:bg-white/60 dark:hover:bg-white/8"
                            }`}
                          >
                            {isMl ? m.ml : m.en}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="inline-flex items-center rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#f3efe8] dark:bg-white/[0.05] p-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setFontSize((f) => Math.max(15, f - 2))}
                        aria-label="Decrease lyrics font size"
                        className="rounded-lg px-2.5 py-1 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                      >
                        A-
                      </button>
                      <span className="px-1.5 font-mono-tabular tabular-nums text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                        {fontSize}px
                      </span>
                      <button
                        type="button"
                        onClick={() => setFontSize((f) => Math.min(28, f + 2))}
                        aria-label="Increase lyrics font size"
                        className="rounded-lg px-2.5 py-1 hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                      >
                        A+
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedSongSummary && (
                      <button
                        type="button"
                        onClick={() => handleToggleSongSummaryInSetlist(selectedSongSummary)}
                        aria-pressed={isSelectedInSetlist}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isSelectedInSetlist
                            ? "border-[#295173] bg-[#295173] text-[#faf7f2] dark:border-[#85b2d9] dark:bg-[#85b2d9] dark:text-[#101820]"
                            : "border-[#1b1815]/14 dark:border-white/14 bg-[#f3efe8] dark:bg-white/6 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#295173]"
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
                          ? "border-[#9a743b] bg-[#9a743b] text-[#faf7f2] dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#12100e]"
                          : "border-[#9a743b]/30 bg-[#f5ecdc] text-[#7d5721] dark:border-[#d4b47b]/25 dark:bg-[#231c15] dark:text-[#e2c287] hover:border-[#9a743b]"
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isSelectedSaved ? "fill-current" : ""}`} aria-hidden="true" />
                      <span>{isSelectedSaved ? (isMl ? "സൂക്ഷിച്ചു" : "Saved") : isMl ? "സൂക്ഷിക്കുക" : "Save"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyLyrics}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-[#f3efe8] dark:bg-white/6 px-3 py-1.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{copied ? (isMl ? "പകർത്തി" : "Copied") : isMl ? "പകർത്തുക" : "Copy"}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="launch-projector-console-btn"
                      onClick={() => setProjectorConsoleOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b1815] dark:bg-[#f3efe8] px-3.5 py-1.5 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer transition-opacity"
                    >
                      <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? "പ്രൊജക്ടർ കൺസോൾ" : "Projector Console"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Stanza / Slide-by-Slide Lyrics Reading Canvas */}
              <div className="space-y-4">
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

                  return (
                    <div
                      key={idx}
                      className="border-b border-[#1b1815]/8 dark:border-white/8 pb-4 last:border-b-0 last:pb-0"
                    >
                      <p className="mb-1.5 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-[#855e25] dark:text-[#d4b47b]">
                        {String(idx + 1).padStart(2, "0")}
                      </p>
                      <div
                        className={`grid gap-4 ${
                          showPrimary && showSecondary && primaryText && secondaryText
                            ? "grid-cols-1 md:grid-cols-2"
                            : "grid-cols-1 max-w-2xl"
                        }`}
                      >
                        {showPrimary && primaryText && (
                          <div
                            style={{ fontSize: `${fontSize}px` }}
                            className={`whitespace-pre-line leading-relaxed text-[#1b1815] dark:text-[#f4efe6] ${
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
                            className="whitespace-pre-line leading-relaxed font-sans text-[#4a4136] dark:text-[#cfc7bc]"
                          >
                            {secondaryText}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedSong.notes && (
                <p className="pt-2 border-t border-[#1b1815]/10 dark:border-white/10 text-xs text-[#6b6257] dark:text-[#a99f92]">
                  {selectedSong.notes}
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Full Church Worship Projector Operator Console */}
      {projectorConsoleOpen && selectedSong && slideCount > 0 && (
        <WorshipProjectorStudio
          locale={locale}
          song={selectedSong}
          setlist={worshipSetlist}
          onSelectSetlistSong={(summary) => {
            setSelectedSongId(summary.id);
          }}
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
