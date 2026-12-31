import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Disc3,
  Languages,
  Loader2,
  Music2,
  Radio,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import type { SongCategoryInfo, SongSummary } from "../../types/songs";
import {
  fetchSongsCategoriesOfflineAware,
  getCachedSongsCategoriesSync,
  getCachedSongsSearchSync,
  searchSongsOfflineAware,
} from "../../lib/local-api";
import {
  getSongsCollectionTabs,
  type SongsCategoryFilter,
  type SongsNavCounts,
  type SongsNavSection,
} from "../../lib/songs-nav";
import homeWorshipStageImg from "../../assets/images/home_worship_concert_stage_1798517116155.jpg";

interface Props {
  locale: Locale;
  songsCounts: SongsNavCounts;
  onOpenSongbook: (section?: SongsNavSection, songId?: number) => void;
  onOpenSongSearch: () => void;
  onOpenSbnLive: (tab?: "cues" | "songs" | "bible") => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const FAVORITES_STORAGE_KEY = "sbn_song_favorites_v1";

function readSavedIds(): number[] {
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

export function SbnSongsSection({
  locale,
  songsCounts,
  onOpenSongbook,
  onOpenSongSearch,
  onOpenSbnLive,
}: Props) {
  const isMl = locale === "ml";
  const initialCategories = getCachedSongsCategoriesSync();

  const [categories, setCategories] = useState<SongCategoryInfo[]>(
    () => initialCategories?.categories || []
  );
  const [totalArchiveCount, setTotalArchiveCount] = useState<number>(
    () => initialCategories?.totalSongs || 4936
  );

  const [filterCategory, setFilterCategory] = useState<SongsCategoryFilter>("all");
  const [savedOnly, setSavedOnly] = useState(false);
  const [queryInput, setQueryInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [savedIds] = useState<number[]>(() => readSavedIds());

  const initialCacheHit = getCachedSongsSearchSync({
    category: "all",
    page: 1,
    limit: 8,
  });

  const [songs, setSongs] = useState<SongSummary[]>(() => initialCacheHit?.items || []);
  const [totalMatches, setTotalMatches] = useState<number>(
    () => initialCacheHit?.total || 4936
  );
  const [loading, setLoading] = useState<boolean>(() => !initialCacheHit);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = queryInput.trim();
    if (trimmed === debouncedQuery) return;
    const t = window.setTimeout(() => setDebouncedQuery(trimmed), 180);
    return () => window.clearTimeout(t);
  }, [queryInput, debouncedQuery]);

  useEffect(() => {
    let cancelled = false;
    fetchSongsCategoriesOfflineAware()
      .then((res) => {
        if (cancelled) return;
        if (res.totalSongs) setTotalArchiveCount(res.totalSongs);
        if (res.categories?.length) setCategories(res.categories);
      })
      .catch(() => {
        // Silent fallback to cached/default counts
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const opts = {
      category: filterCategory,
      page: 1,
      limit: 8,
      query: debouncedQuery || undefined,
      ids: savedOnly ? savedIds : undefined,
    };

    if (savedOnly && savedIds.length === 0) {
      setSongs([]);
      setTotalMatches(0);
      setLoading(false);
      setLoadError(null);
      return;
    }

    const syncHit = getCachedSongsSearchSync(opts);
    if (syncHit) {
      setSongs(syncHit.items || []);
      setTotalMatches(syncHit.total || 0);
      setLoading(false);
      setLoadError(null);
      return;
    }

    setLoading(true);
    setLoadError(null);
    searchSongsOfflineAware(opts)
      .then((res) => {
        if (cancelled) return;
        setSongs(res.items || []);
        setTotalMatches(res.total || 0);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setLoadError(
          isMl
            ? "ഗാനങ്ങൾ ലഭ്യമാക്കുന്നതിൽ തടസ്സം നേരിട്ടു."
            : "Could not load matching songs right now."
        );
      });
    return () => {
      cancelled = true;
    };
  }, [filterCategory, debouncedQuery, savedOnly, savedIds, isMl]);

  const collectionTabs = useMemo(
    () => getSongsCollectionTabs(locale, totalArchiveCount, categories),
    [locale, totalArchiveCount, categories]
  );

  const stageFeatures = [
    {
      title: isMl ? "ദ്വിഭാഷാ വരികൾ" : "Dual-Script Lyrics",
      desc: isMl
        ? "മലയാളം ലിപിയും ഇംഗ്ലീഷ് വരികളും വൃത്തിയായി ഒരുമിച്ച് വായിക്കാം."
        : "Read Malayalam lyrics alongside English transliteration line by line.",
      Icon: Languages,
      section: "malayalam" as SongsNavSection,
    },
    {
      title: isMl ? "സ്കെയിലും കാപ്പോയും" : "Live Key Transpose & Capo",
      desc: isMl
        ? "ഗാനങ്ങളുടെ ശ്രുതി (-6 മുതൽ +6 വരെ) തത്സമയം മാറ്റാം."
        : "Shift musical keys up or down with instant guitar Capo shapes.",
      Icon: SlidersHorizontal,
      section: "all" as SongsNavSection,
    },
    {
      title: isMl ? "സ്റ്റേജ് പ്രോംപ്റ്ററും മെട്രോനോമും" : "Auto-Scroll & BPM Metronome",
      desc: isMl
        ? "സ്ക്രീൻ അണയാതെ വേഗത ക്രമീകരിച്ച് വരികൾ സ്ക്രോൾ ചെയ്യാം."
        : "Hands-free smooth lyric scrolling, screen wake lock, and tap tempo.",
      Icon: Disc3,
      section: "all" as SongsNavSection,
    },
  ];

  return (
    <div className="mx-auto max-w-[1380px] px-4 sm:px-6 pt-5 sm:pt-8 pb-12 sm:pb-16 space-y-8">
      {/* 1. SBN SONGS HERO STAGE */}
      <motion.section
        aria-label={isMl ? "SBN ഗാനശേഖരം" : "SBN Songs Showcase"}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: EASE_OUT }}
        className="relative overflow-hidden rounded-[28px] border border-[#1D4ED8]/25 bg-[#071022] text-white shadow-[0_28px_72px_-26px_rgba(10,18,36,0.65)]"
      >
        <img
          src={homeWorshipStageImg}
          alt="Contemporary church worship stage illuminated in deep sapphire light"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#050B18]/96 via-[#08142B]/84 to-[#071128]/55"
        />

        <div className="relative z-10 p-6 sm:p-9 lg:p-11 max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#93C5FD]">
            {isMl ? "SBN ഗാനങ്ങൾ · മലയാളം & ഇംഗ്ലീഷ്" : "SBN Songs · Bilingual Worship Archive"}
          </p>

          <h1
            className={`font-display font-bold tracking-[-0.03em] text-white leading-[1.06] text-balance ${
              isMl
                ? "scripture-serif-ml text-3xl sm:text-4xl lg:text-5xl"
                : "text-3xl sm:text-5xl lg:text-[3.25rem]"
            }`}
          >
            {isMl
              ? "4,936 ആരാധനാ ഗാനങ്ങൾ ഒരിടത്ത്."
              : "4,936 Worship Songs Ready for Every Service."}
          </h1>

          <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-2xl">
            {isMl
              ? "മലയാളം ക്രിസ്തീയ ഗീതങ്ങൾ, സൺഡേ സ്കൂൾ ബാലഗീതങ്ങൾ, ഇംഗ്ലീഷ് ഗാനങ്ങൾ എന്നിവ തിരയാനും വായിക്കാനും ആരാധനയ്‌ക്കായി സൂക്ഷിക്കാനും."
              : "Search Malayalam hymns, Sunday School choruses, and English worship classics with clean stanza formatting, instant transpose, and saved favorites."}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              data-testid="sbn-songs-open-book-btn"
              onClick={() => onOpenSongbook("all")}
              className="sbn-btn-sheen inline-flex h-11 items-center gap-2.5 rounded-xl bg-white px-5 text-sm font-bold text-[#0A1224] shadow-[0_12px_28px_-10px_rgba(255,255,255,0.45)] hover:-translate-y-0.5 cursor-pointer transition-all whitespace-nowrap"
            >
              <Music2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>{isMl ? "ഗാനശേഖരം തുറക്കുക" : "Open Full Songbook"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="sbn-songs-hero-search-btn"
              onClick={onOpenSongSearch}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 backdrop-blur-md px-4 text-sm font-semibold text-white hover:bg-white/18 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Search className="h-4 w-4 text-[#93C5FD]" aria-hidden="true" />
              <span>{isMl ? "ഗാനം തിരയുക" : "Search Lyrics"}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSongbook("saved")}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/6 px-4 text-sm font-semibold text-blue-100 hover:bg-white/14 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Bookmark className="h-4 w-4 text-[#E4B65E]" aria-hidden="true" />
              <span>
                {isMl
                  ? `സൂക്ഷിച്ചവ (${songsCounts.savedCount})`
                  : `Saved (${songsCounts.savedCount})`}
              </span>
            </button>

            <button
              type="button"
              data-testid="sbn-songs-home-live-btn"
              onClick={() => onOpenSbnLive("songs")}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#E4B65E]/55 bg-[#E4B65E]/16 px-4 text-sm font-semibold text-[#F8DFAA] hover:bg-[#E4B65E] hover:text-[#0A1224] cursor-pointer transition-colors whitespace-nowrap"
            >
              <Radio className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isMl ? "SBN ലൈവ്" : "SBN Live"}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-white/12 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {collectionTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onOpenSongbook(tab.id)}
                className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#93C5FD] rounded-lg"
              >
                <p className="font-display tabular-nums text-2xl sm:text-3xl font-bold text-white group-hover:text-[#93C5FD] transition-colors">
                  {tab.count.toLocaleString()}
                </p>
                <p className="text-xs text-slate-300 group-hover:text-white transition-colors">
                  {tab.label}
                </p>
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 2. INTERACTIVE SONG FINDER & LIVE CATALOG BROWSER */}
      <section
        aria-label={isMl ? "ഗാന തിരച്ചിൽ" : "Browse & Filter Songs"}
        className="glass-card rounded-[26px] p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A1224] dark:text-white">
              {isMl ? "ഗാനങ്ങൾ തിരയുക" : "Find & Open Any Song"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isMl
                ? "വരികൾ വായിക്കാൻ ഏതെങ്കിലും ഗാനത്തിൽ ക്ലിക്ക് ചെയ്യുക."
                : "Filter by language or search by title, Manglish, or lyric line to open full lyrics."}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={isMl ? "ഗാന വിഭാഗങ്ങൾ" : "Songbook categories"}
            className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-slate-900/[0.08] dark:border-white/[0.12] bg-[#EEF3FB] dark:bg-[#0A1224] p-1"
          >
            {collectionTabs.map((tab) => {
              const active = !savedOnly && filterCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSavedOnly(false);
                    setFilterCategory(tab.id);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#1D4ED8] text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-[#0A1224] dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              role="tab"
              aria-selected={savedOnly}
              onClick={() => setSavedOnly((v) => !v)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                savedOnly
                  ? "bg-[#1D4ED8] text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#0A1224] dark:hover:text-white"
              }`}
            >
              {isMl ? `സൂക്ഷിച്ചവ (${savedIds.length})` : `Saved (${savedIds.length})`}
            </button>
          </div>
        </div>

        {/* Clean Live Search Input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            aria-label={isMl ? "ഗാനം തിരയുക" : "Search songs"}
            placeholder={
              isMl
                ? "ഗാനത്തിന്റെ പേര്, വരികൾ, അല്ലെങ്കിൽ നമ്പർ നൽകുക..."
                : "Search song title, Manglish (sthuthi), or lyric phrase..."
            }
            className="h-12 w-full rounded-2xl border border-slate-900/[0.1] dark:border-white/[0.14] bg-white dark:bg-[#080E1D] pl-11 pr-10 text-sm text-[#0A1224] dark:text-white placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
          />
          {queryInput && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQueryInput("");
                setDebouncedQuery("");
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-[#0A1224] dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Song Results Grid */}
        {loading ? (
          <div className="flex min-h-[180px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]" />
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-rose-500/25 bg-rose-50 dark:bg-rose-950/30 p-5 text-sm text-rose-800 dark:text-rose-200">
            {loadError}
          </div>
        ) : songs.length === 0 ? (
          <div className="rounded-2xl border border-slate-900/[0.08] dark:border-white/[0.1] bg-[#F8FAFD] dark:bg-[#0A1224] p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-[#0A1224] dark:text-white">
              {savedOnly
                ? isMl
                  ? "സൂക്ഷിച്ച ഗാനങ്ങൾ ഒന്നുമില്ല."
                  : "No saved songs yet."
                : isMl
                  ? "ഗാനങ്ങൾ ഒന്നും കണ്ടെത്തിയില്ല."
                  : "No matching songs found."}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {savedOnly
                ? isMl
                  ? "വായനാ സമയത്ത് ഗാനങ്ങൾ ബുക്ക്മാർക്ക് ചെയ്യാം."
                  : "Bookmark songs in the Songbook to access them quickly here."
                : isMl
                  ? "മറ്റൊരു വാക്ക് ഉപയോഗിച്ച് തിരയുക."
                  : "Try another title, lyric phrase, or switch categories."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {songs.map((song) => {
              const titleText =
                song.nativeTitle && song.nativeTitle !== song.title
                  ? song.nativeTitle
                  : song.title;
              const secondaryTitle =
                song.nativeTitle && song.nativeTitle !== song.title ? song.title : "";

              return (
                <button
                  key={song.id}
                  type="button"
                  onClick={() =>
                    onOpenSongbook(savedOnly ? "saved" : filterCategory, song.id)
                  }
                  className="group flex items-start justify-between gap-3 rounded-2xl border border-slate-900/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#0B1326] p-4 text-left hover:border-[#1D4ED8]/60 dark:hover:border-[#60A5FA]/50 hover:shadow-sm cursor-pointer transition-all"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                        #{song.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isMl ? song.categoryLabelMl : song.categoryLabelEn}
                      </span>
                      {song.key && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Key {song.key}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{song.slideCount} slides</span>
                    </div>

                    <h3
                      className={`font-semibold text-sm sm:text-base text-[#0A1224] dark:text-white truncate group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors ${
                        song.category === "malayalam"
                          ? "scripture-serif-ml"
                          : "font-display"
                      }`}
                    >
                      {titleText}
                    </h3>

                    {secondaryTitle && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {secondaryTitle}
                      </p>
                    )}

                    {song.previewLine && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 truncate pt-0.5">
                        {song.previewLine}
                      </p>
                    )}
                  </div>

                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FB] dark:bg-white/8 text-[#1D4ED8] dark:text-[#60A5FA] group-hover:bg-[#1D4ED8] group-hover:text-white transition-colors">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-900/[0.06] dark:border-white/[0.08]">
          <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            {isMl
              ? `കാണിക്കുന്നത് ${songs.length} / ${totalMatches.toLocaleString()} ഗാനങ്ങൾ`
              : `Showing ${songs.length} of ${totalMatches.toLocaleString()} matching songs`}
          </p>

          <button
            type="button"
            onClick={() => onOpenSongbook(savedOnly ? "saved" : filterCategory)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            <span>
              {isMl ? "മുഴുവൻ ഗാനശേഖരവും തുറക്കുക" : "Browse Complete Songbook"}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 3. WORSHIP STAGE CAPABILITIES (EXCLUSIVELY SONGS FEATURES) */}
      <section aria-label={isMl ? "ആരാധന സൗകര്യങ്ങൾ" : "Songbook Stage Tools"}>
        <div className="grid gap-4 md:grid-cols-3">
          {stageFeatures.map(({ title, desc, Icon, section }) => (
            <button
              key={title}
              type="button"
              onClick={() => onOpenSongbook(section)}
              className="glass-card group flex flex-col justify-between gap-4 rounded-2xl p-5 text-left hover:border-[#1D4ED8]/50 dark:hover:border-[#60A5FA]/50 cursor-pointer transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D4ED8]/10 dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <Sparkles className="h-4 w-4 text-slate-300 dark:text-slate-600 group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-[#0A1224] dark:text-white">
                  {title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
