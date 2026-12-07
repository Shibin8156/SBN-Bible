import { useEffect, useMemo, useState } from "react";
import { ListPlus, Loader2, Play, Plus, Search, Trash2, X } from "lucide-react";
import type { Locale } from "../../types/bible";
import type { SongDetail, SongSummary } from "../../types/songs";
import {
  customSongToDetail,
  customSongToSummary,
  splitLyricsToSlides,
  type CustomSongRecord,
} from "../../lib/projector-sync";
import {
  cleanLatinSearchText,
  findHighlightedParts,
  hasMalayalamChars,
  malayalamToPhonetic,
  normalizeMalayalamSearchText,
  normalizePhoneticLatin,
} from "../../lib/bible-search";

interface ProjectorSongsBrowserTabProps {
  locale: Locale;
  activeSongId: number | null;
  customSongs: CustomSongRecord[];
  onSaveCustomSong: (song: CustomSongRecord) => void;
  onDeleteCustomSong: (id: number) => void;
  onGoLiveSong: (summary: SongSummary, customDetail?: SongDetail) => void;
  onQueueSong: (summary: SongSummary) => void;
  queuedSongIds: Set<number>;
}

type FilterCategory = "all" | "malayalam" | "sunday-school" | "english" | "custom";

export function ProjectorSongsBrowserTab({
  locale,
  activeSongId,
  customSongs,
  onSaveCustomSong,
  onDeleteCustomSong,
  onGoLiveSong,
  onQueueSong,
  queuedSongIds,
}: ProjectorSongsBrowserTabProps) {
  const isMl = locale === "ml";

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FilterCategory>("all");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SongSummary[]>([]);

  // Inline "+ New Custom Song" creator state
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newNativeTitle, setNewNativeTitle] = useState("");
  const [newKey, setNewKey] = useState("");
  const [newLyrics, setNewLyrics] = useState("");
  const [newLyricsSecondary, setNewLyricsSecondary] = useState("");

  useEffect(() => {
    if (category === "custom") {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const delayMs = query.trim() ? 150 : 0;
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        v: "4936",
        category,
        page: "1",
        limit: "28",
      });
      if (query.trim()) {
        params.set("q", query.trim());
      }
      fetch(`/api/songs/search?${params.toString()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Search failed"))))
        .then((data: { items?: SongSummary[] }) => {
          if (!cancelled) {
            setResults(data.items || []);
            setLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) setLoading(false);
        });
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, category]);

  const filteredCustomSummaries = useMemo(() => {
    const rawQ = query.trim();
    const qLower = rawQ.toLowerCase();
    const isMlQ = hasMalayalamChars(rawQ);
    const mlQ = isMlQ ? normalizeMalayalamSearchText(rawQ) : "";
    const enQ = cleanLatinSearchText(rawQ);
    const phQ = isMlQ ? malayalamToPhonetic(rawQ) : normalizePhoneticLatin(rawQ);
    const phTokens = phQ.split(/\s+/).filter((t) => t.length >= 2);
    const enTokens = enQ.split(/\s+/).filter((t) => t.length >= 2);

    const out: Array<{ record: CustomSongRecord; summary: SongSummary }> = [];
    for (const s of customSongs) {
      if (!rawQ) {
        out.push({ record: s, summary: customSongToSummary(s) });
        continue;
      }

      const titleCombined = `${s.title} ${s.nativeTitle}`;
      const titleMatch =
        titleCombined.toLowerCase().includes(qLower) ||
        (enQ.length >= 2 && cleanLatinSearchText(titleCombined).includes(enQ)) ||
        (phQ.length >= 3 &&
          normalizePhoneticLatin(
            hasMalayalamChars(titleCombined)
              ? malayalamToPhonetic(titleCombined)
              : titleCombined
          ).includes(phQ));

      let matchedLine: string | undefined;
      if (!titleMatch) {
        const allLines = [...s.slides, ...(s.slidesSecondary || [])]
          .flatMap((sl) => sl.split(/\r?\n/))
          .map((l) => l.trim())
          .filter(Boolean);

        for (const line of allLines) {
          const lineMl = normalizeMalayalamSearchText(line);
          const lineEn = cleanLatinSearchText(line);
          const linePh = hasMalayalamChars(line)
            ? malayalamToPhonetic(line)
            : normalizePhoneticLatin(line);

          if (
            line.toLowerCase().includes(qLower) ||
            (mlQ && lineMl.includes(mlQ)) ||
            (enQ.length >= 2 && lineEn.includes(enQ)) ||
            (phQ.length >= 3 && linePh.includes(phQ)) ||
            (enTokens.length > 0 && enTokens.every((t) => lineEn.includes(t))) ||
            (phTokens.length > 0 && phTokens.every((t) => linePh.includes(t)))
          ) {
            matchedLine = line;
            break;
          }
        }

        if (!matchedLine) {
          const fullText = allLines.join(" ");
          const fullEn = cleanLatinSearchText(fullText);
          const fullPh = hasMalayalamChars(fullText)
            ? malayalamToPhonetic(fullText)
            : normalizePhoneticLatin(fullText);
          const wholeMatch =
            (enTokens.length >= 2 && enTokens.every((t) => fullEn.includes(t))) ||
            (phTokens.length >= 2 && phTokens.every((t) => fullPh.includes(t)));
          if (!wholeMatch) continue;
          matchedLine = allLines.find((line) => {
            const lp = hasMalayalamChars(line)
              ? malayalamToPhonetic(line)
              : normalizePhoneticLatin(line);
            const le = cleanLatinSearchText(line);
            return phTokens.some((t) => lp.includes(t)) || enTokens.some((t) => le.includes(t));
          });
        }
      }

      const summary = customSongToSummary(s);
      if (matchedLine) summary.matchedLine = matchedLine;
      out.push({ record: s, summary });
    }
    return out;
  }, [customSongs, query]);

  function handleCreateSong(e: React.FormEvent) {
    e.preventDefault();
    const slides = splitLyricsToSlides(newLyrics);
    if (!newTitle.trim() || slides.length === 0) return;
    const slidesSecondary = newLyricsSecondary.trim()
      ? splitLyricsToSlides(newLyricsSecondary)
      : [];
    const rec: CustomSongRecord = {
      id: -Date.now(),
      title: newTitle.trim(),
      nativeTitle: newNativeTitle.trim() || newTitle.trim(),
      key: newKey.trim(),
      author: "Church Custom",
      slides,
      slidesSecondary,
      updatedAt: Date.now(),
    };
    onSaveCustomSong(rec);
    const summary = customSongToSummary(rec);
    onGoLiveSong(summary, customSongToDetail(rec));
    setNewTitle("");
    setNewNativeTitle("");
    setNewKey("");
    setNewLyrics("");
    setNewLyricsSecondary("");
    setCreatorOpen(false);
  }

  return (
    <div
      data-testid="projector-songs-browser"
      className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden"
    >
      {/* Search + Category Pills + New Song Button */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              data-testid="projector-tab-song-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isMl
                  ? "ഗാനത്തിന്റെ പേര്, Manglish അല്ലെങ്കിൽ വരികൾ തിരയുക..."
                  : "Search 4,936 songs, Manglish, Malayalam, or lyrics..."
              }
              className="w-full rounded-lg border border-slate-700 bg-[#0d121b] pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear song search"}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            data-testid="projector-new-custom-song-btn"
            onClick={() => setCreatorOpen((o) => !o)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              creatorOpen
                ? "border-amber-400 bg-amber-400 text-slate-950"
                : "border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
            }`}
          >
            {creatorOpen ? (
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isMl ? "പുതിയ ഗാനം" : "New Song"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: "all", en: "All", ml: "എല്ലാം" },
              { id: "malayalam", en: "Malayalam", ml: "മലയാളം" },
              { id: "sunday-school", en: "Sunday School", ml: "സൺഡേ സ്കൂൾ" },
              { id: "english", en: "English", ml: "ഇംഗ്ലീഷ്" },
              { id: "custom", en: `Custom (${customSongs.length})`, ml: `സ്വന്തം (${customSongs.length})` },
            ] as { id: FilterCategory; en: string; ml: string }[]
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                category === cat.id
                  ? "bg-sky-500 text-white"
                  : "border border-slate-800 bg-[#0d121b] text-slate-400 hover:text-white"
              }`}
            >
              {isMl ? cat.ml : cat.en}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Custom Song Creator */}
      {creatorOpen && (
        <form
          onSubmit={handleCreateSong}
          data-testid="projector-custom-song-form"
          className="shrink-0 rounded-xl border border-sky-500/40 bg-[#0d121b] p-3 space-y-2 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={isMl ? "ഗാനത്തിന്റെ പേര് *" : "Song Title *"}
              className="rounded-lg border border-slate-700 bg-[#121925] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <input
              type="text"
              value={newNativeTitle}
              onChange={(e) => setNewNativeTitle(e.target.value)}
              placeholder={isMl ? "മലയാളം പേര് (optional)" : "Malayalam Title (optional)"}
              className="rounded-lg border border-slate-700 bg-[#121925] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <input
              type="text"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              placeholder="Key (e.g. G)"
              className="rounded-lg border border-slate-700 bg-[#121925] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <textarea
              rows={3}
              required
              value={newLyrics}
              onChange={(e) => setNewLyrics(e.target.value)}
              placeholder={
                isMl
                  ? "വരികൾ നൽകുക (ഒഴിഞ്ഞ വരി പുതിയ സ്ലൈഡ് തുടങ്ങും) *"
                  : "Primary lyrics (blank line starts next slide) *"
              }
              className="rounded-lg border border-slate-700 bg-[#121925] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <textarea
              rows={3}
              value={newLyricsSecondary}
              onChange={(e) => setNewLyricsSecondary(e.target.value)}
              placeholder="Optional secondary script (Manglish / English)"
              className="rounded-lg border border-slate-700 bg-[#121925] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreatorOpen(false)}
              className="rounded-lg border border-slate-700 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              {isMl ? "റദ്ദാക്കുക" : "Cancel"}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-amber-400 px-3 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              {isMl ? "സേവ് ചെയ്ത് പ്രൊജക്ട് ചെയ്യുക" : "Save & Go Live"}
            </button>
          </div>
        </form>
      )}

      {/* Results List */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#0d121b]">
        {(category === "all" || category === "custom") &&
          filteredCustomSummaries.map(({ record, summary }) => {
            const isLive = activeSongId === summary.id;
            const queued = queuedSongIds.has(summary.id);
            return (
              <div
                key={summary.id}
                className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                  isLive ? "bg-[#1a2940]" : "hover:bg-slate-800/40"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-amber-200 scripture-ml">
                    {summary.nativeTitle || summary.title}
                  </p>
                  {summary.matchedLine && query.trim() && (
                    <p className="truncate text-[11px] text-sky-200 scripture-ml">
                      {findHighlightedParts(
                        summary.matchedLine,
                        query.trim(),
                        hasMalayalamChars(summary.matchedLine) ? "ml" : "en"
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
                    Custom · {summary.slideCount} slides
                    {summary.key ? ` · Key ${summary.key}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDeleteCustomSong(record.id)}
                    aria-label={`Delete ${record.title}`}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={queued}
                    onClick={() => onQueueSong(summary)}
                    className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-400 disabled:opacity-45 cursor-pointer"
                  >
                    {queued ? (isMl ? "ചേർത്തു" : "Queued") : "+ Schedule"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onGoLiveSong(summary, customSongToDetail(record))}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>{isMl ? "ലൈവ്" : "Go Live"}</span>
                  </button>
                </div>
              </div>
            );
          })}

        {category !== "custom" &&
          (loading ? (
            <div className="flex items-center justify-center py-10 text-xs text-slate-400 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
              <span>{isMl ? "ഗാനങ്ങൾ തിരയുന്നു..." : "Searching song archive..."}</span>
            </div>
          ) : results.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              {isMl ? "ഗാനങ്ങളൊന്നും കണ്ടെത്തിയില്ല." : "No matching songs found."}
            </p>
          ) : (
            results.map((item) => {
              const isLive = activeSongId === item.id;
              const queued = queuedSongIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                    isLive ? "bg-[#1a2940]" : "hover:bg-slate-800/40"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-100 scripture-ml">
                      {item.nativeTitle || item.title}
                    </p>
                    {item.matchedLine && query.trim() && (
                      <p className="truncate text-[11px] text-sky-200 scripture-ml">
                        {findHighlightedParts(
                          item.matchedLine,
                          query.trim(),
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
                    <button
                      type="button"
                      disabled={queued}
                      onClick={() => onQueueSong(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-400 disabled:opacity-45 cursor-pointer"
                    >
                      <ListPlus className="h-3 w-3 text-sky-400" aria-hidden="true" />
                      <span>{queued ? (isMl ? "ചേർത്തു" : "Queued") : isMl ? "ക്രമം" : "Schedule"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onGoLiveSong(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>{isMl ? "ലൈവ്" : "Go Live"}</span>
                    </button>
                  </div>
                </div>
              );
            })
          ))}
      </div>
    </div>
  );
}
