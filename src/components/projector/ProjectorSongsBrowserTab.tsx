import { useEffect, useMemo, useRef, useState, type UIEvent } from "react";
import { FileUp, ListPlus, Loader2, Play, Plus, Search, Trash2, X } from "lucide-react";
import type { Locale } from "../../types/bible";
import type { SongDetail, SongSummary } from "../../types/songs";
import { parseChordProSongSheet } from "../../lib/chordpro";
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
import {
  INITIAL_SCROLL_HIDE_STATE,
  nextScrollHideState,
  type ScrollHideState,
} from "../../lib/scroll-hide";
import { searchSongsOfflineAware } from "../../lib/local-api";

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
  const [sheetImporterOpen, setSheetImporterOpen] = useState(false);
  const [rawSheetDraft, setRawSheetDraft] = useState("");
  const sheetFileInputRef = useRef<HTMLInputElement | null>(null);

  const [scrollHide, setScrollHide] = useState<ScrollHideState>(
    INITIAL_SCROLL_HIDE_STATE
  );
  const listScrollRef = useRef<HTMLDivElement | null>(null);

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
      searchSongsOfflineAware({
        category,
        page: 1,
        limit: 28,
        query: query.trim() || undefined,
      })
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
    setSheetImporterOpen(false);
    setRawSheetDraft("");
    setCreatorOpen(false);
  }

  function applyImportedSheetText(rawText: string) {
    const parsed = parseChordProSongSheet(rawText);
    if (parsed.title && !newTitle.trim()) setNewTitle(parsed.title);
    else if (parsed.title) setNewTitle(parsed.title);
    if (parsed.key) setNewKey(parsed.key);
    if (parsed.slides.length > 0) {
      setNewLyrics(parsed.slides.join("\n\n"));
    }
    setSheetImporterOpen(false);
    setRawSheetDraft("");
  }

  function handleSheetFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        applyImportedSheetText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  const hasVisibleSongs =
    !creatorOpen &&
    ((category !== "custom" && !loading && results.length > 0) ||
      ((category === "all" || category === "custom") && filteredCustomSummaries.length > 0));
  const controlsHidden = hasVisibleSongs && scrollHide.hidden;

  useEffect(() => {
    setScrollHide(INITIAL_SCROLL_HIDE_STATE);
    if (listScrollRef.current) {
      listScrollRef.current.scrollTop = 0;
    }
  }, [query, category, creatorOpen]);

  function handleListScroll(e: UIEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    setScrollHide((prev) =>
      nextScrollHideState({
        state: prev,
        scrollTop: el.scrollTop,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        enabled: hasVisibleSongs,
        nowMs: performance.now(),
      })
    );
  }

  return (
    <div
      data-testid="projector-songs-browser"
      className={`flex-1 min-h-0 flex flex-col overflow-hidden ${
        controlsHidden ? "gap-0" : "gap-2.5"
      }`}
    >
      {/* Search + Segmented Category Filter + New Song Button */}
      <div
        data-testid="projector-songs-search-controls"
        aria-hidden={controlsHidden || undefined}
        className={`shrink-0 transition-all duration-200 ease-out ${
          controlsHidden
            ? "max-h-0 opacity-0 pointer-events-none overflow-hidden pb-0 border-b-0"
            : "max-h-[240px] opacity-100 space-y-2 border-b border-white/[0.07] pb-2.5"
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#d4b47b]"
              aria-hidden="true"
            />
            <input
              type="text"
              tabIndex={controlsHidden ? -1 : undefined}
              data-testid="projector-tab-song-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isMl
                  ? "ഗാനത്തിന്റെ പേര്, Manglish അല്ലെങ്കിൽ വരികൾ തിരയുക..."
                  : "Search 4,936 songs, Manglish, Malayalam, or lyrics..."
              }
              className="w-full rounded-lg border border-white/[0.1] bg-[#0a0a0d] pl-8 pr-8 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                tabIndex={controlsHidden ? -1 : undefined}
                onClick={() => setQuery("")}
                aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear song search"}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.08] hover:text-white cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            tabIndex={controlsHidden ? -1 : undefined}
            data-testid="projector-new-custom-song-btn"
            onClick={() => setCreatorOpen((o) => !o)}
            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
              creatorOpen
                ? "border-[#d4b47b] bg-[#d4b47b] text-[#14100b] font-semibold"
                : "border-white/[0.1] bg-white/[0.03] text-zinc-200 hover:border-[#d4b47b]/50 hover:text-white"
            }`}
          >
            {creatorOpen ? (
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
            )}
            <span>{isMl ? "പുതിയ ഗാനം" : "New Song"}</span>
          </button>
        </div>

        <div className="inline-flex flex-wrap items-center rounded-lg border border-white/[0.08] bg-[#0a0a0d] p-0.5 gap-0.5">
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
              tabIndex={controlsHidden ? -1 : undefined}
              onClick={() => setCategory(cat.id)}
              className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                category === cat.id
                  ? "bg-sky-500/20 text-sky-200 border border-sky-400/40 font-semibold"
                  : "border border-transparent text-zinc-400 hover:text-sky-200 hover:bg-sky-500/[0.08]"
              }`}
            >
              {isMl ? cat.ml : cat.en}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Custom Song Creator + ChordPro / Text Sheet Importer */}
      {creatorOpen && (
        <form
          onSubmit={handleCreateSong}
          data-testid="projector-custom-song-form"
          className="shrink-0 rounded-xl border border-[#d4b47b]/25 bg-[#0c0c0f] p-3.5 space-y-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/[0.06]">
            <span className="font-semibold text-[#e6c993]">
              {isMl ? "സ്വന്തം ഗാനം ചേർക്കുക" : "Create Song or Import ChordPro"}
            </span>
            <div className="flex items-center gap-1.5">
              <input
                ref={sheetFileInputRef}
                type="file"
                accept=".cho,.chordpro,.crd,.txt,.pro,text/plain"
                onChange={handleSheetFileUpload}
                className="hidden"
                aria-label="Upload ChordPro or lyric text file"
              />
              <button
                type="button"
                onClick={() => sheetFileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-[#141418] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-[#d4b47b]/55 cursor-pointer"
              >
                <FileUp className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
                <span>.cho / .txt File</span>
              </button>
              <button
                type="button"
                data-testid="toggle-chordpro-importer-btn"
                onClick={() => setSheetImporterOpen((o) => !o)}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  sheetImporterOpen
                    ? "border-sky-400 bg-sky-500/20 text-sky-100"
                    : "border-sky-400/35 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20"
                }`}
              >
                <span>Paste ChordPro</span>
              </button>
            </div>
          </div>

          {sheetImporterOpen && (
            <div
              data-testid="chordpro-paste-importer"
              className="rounded-lg border border-sky-400/25 bg-[#090d14] p-2.5 space-y-2"
            >
              <textarea
                rows={4}
                data-testid="chordpro-paste-textarea"
                value={rawSheetDraft}
                onChange={(e) => setRawSheetDraft(e.target.value)}
                placeholder="{title: Way Maker}&#10;{key: E}&#10;{tempo: 68}&#10;&#10;[Verse 1]&#10;[E]You are here [B]moving in our midst"
                aria-label="Paste ChordPro or song sheet text"
                className="w-full rounded-md border border-white/10 bg-[#0d1118] px-2.5 py-2 text-[11px] font-mono text-zinc-100 placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSheetImporterOpen(false)}
                  className="rounded px-2.5 py-1 text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="chordpro-parse-fill-btn"
                  disabled={!rawSheetDraft.trim()}
                  onClick={() => applyImportedSheetText(rawSheetDraft)}
                  className="rounded-md bg-sky-400 px-3 py-1 text-[11px] font-bold text-[#06121d] hover:bg-sky-300 disabled:opacity-40 cursor-pointer"
                >
                  Parse & Fill Form
                </button>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={isMl ? "ഗാനത്തിന്റെ പേര് *" : "Song Title *"}
              className="rounded-lg border border-white/[0.1] bg-[#141418] px-2.5 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
            />
            <input
              type="text"
              value={newNativeTitle}
              onChange={(e) => setNewNativeTitle(e.target.value)}
              placeholder={isMl ? "മലയാളം പേര് (optional)" : "Malayalam Title (optional)"}
              className="rounded-lg border border-white/[0.1] bg-[#141418] px-2.5 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
            />
            <input
              type="text"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              placeholder="Key (e.g. G)"
              className="rounded-lg border border-white/[0.1] bg-[#141418] px-2.5 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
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
              className="rounded-lg border border-white/[0.1] bg-[#141418] px-2.5 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
            />
            <textarea
              rows={3}
              value={newLyricsSecondary}
              onChange={(e) => setNewLyricsSecondary(e.target.value)}
              placeholder="Optional secondary script (Manglish / English)"
              className="rounded-lg border border-white/[0.1] bg-[#141418] px-2.5 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreatorOpen(false)}
              className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-[11px] font-medium text-zinc-300 hover:bg-white/[0.06] cursor-pointer"
            >
              {isMl ? "റദ്ദാക്കുക" : "Cancel"}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#d4b47b] px-3.5 py-1.5 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer"
            >
              {isMl ? "സേവ് ചെയ്ത് പ്രൊജക്ട് ചെയ്യുക" : "Save & Go Live"}
            </button>
          </div>
        </form>
      )}

      {/* Results List */}
      <div
        ref={listScrollRef}
        onScroll={handleListScroll}
        data-testid="projector-songs-results-list"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 divide-y divide-white/[0.06]"
      >
        {(category === "all" || category === "custom") &&
          filteredCustomSummaries.map(({ record, summary }) => {
            const isLive = activeSongId === summary.id;
            const queued = queuedSongIds.has(summary.id);
            return (
              <div
                key={summary.id}
                className={`flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs rounded-lg transition-colors ${
                  isLive ? "bg-[#d4b47b]/[0.12]" : "hover:bg-white/[0.035]"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[#e6c993] scripture-ml">
                    {summary.nativeTitle || summary.title}
                  </p>
                  {summary.matchedLine && query.trim() && (
                    <p className="truncate text-[11px] text-zinc-300 scripture-ml">
                      {findHighlightedParts(
                        summary.matchedLine,
                        query.trim(),
                        hasMalayalamChars(summary.matchedLine) ? "ml" : "en"
                      ).map((seg, i) =>
                        seg.highlight ? (
                          <mark key={i} className="rounded bg-[#d4b47b]/25 px-0.5 text-[#f2d7a4]">
                            {seg.text}
                          </mark>
                        ) : (
                          <span key={i}>{seg.text}</span>
                        )
                      )}
                    </p>
                  )}
                  <p className="truncate text-[11px] text-zinc-500">
                    Custom · {summary.slideCount} slides
                    {summary.key ? ` · Key ${summary.key}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDeleteCustomSong(record.id)}
                    aria-label={`Delete ${record.title}`}
                    className="p-1.5 text-zinc-500 hover:text-rose-400 cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={queued}
                    onClick={() => onQueueSong(summary)}
                    className="rounded-md border border-white/[0.1] bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-[#d4b47b]/50 disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    {queued ? (isMl ? "ചേർത്തു" : "Queued") : "+ Queue"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onGoLiveSong(summary, customSongToDetail(record))}
                    className="inline-flex items-center gap-1 rounded-md bg-[#d4b47b] px-2.5 py-1.5 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer transition-colors"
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
            <div className="flex items-center justify-center py-12 text-xs text-zinc-400 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#d4b47b]" />
              <span>{isMl ? "ഗാനങ്ങൾ തിരയുന്നു..." : "Searching song archive..."}</span>
            </div>
          ) : results.length === 0 ? (
            <p className="py-12 text-center text-xs text-zinc-400">
              {isMl ? "ഗാനങ്ങളൊന്നും കണ്ടെത്തിയില്ല." : "No matching songs found."}
            </p>
          ) : (
            results.map((item) => {
              const isLive = activeSongId === item.id;
              const queued = queuedSongIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs rounded-lg transition-colors ${
                    isLive
                      ? "bg-emerald-500/[0.14] ring-1 ring-inset ring-emerald-400/45"
                      : "hover:bg-sky-500/[0.06]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[#f5f2eb] scripture-ml">
                      {item.nativeTitle || item.title}
                    </p>
                    {item.matchedLine && query.trim() && (
                      <p className="truncate text-[11px] text-zinc-300 scripture-ml">
                        {findHighlightedParts(
                          item.matchedLine,
                          query.trim(),
                          hasMalayalamChars(item.matchedLine) ? "ml" : "en"
                        ).map((seg, i) =>
                          seg.highlight ? (
                            <mark key={i} className="rounded bg-sky-500/25 px-0.5 text-sky-200">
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
                      <span className="text-sky-300/85">
                        {isMl ? item.categoryLabelMl : item.categoryLabelEn}
                      </span>{" "}
                      · <span className="font-mono-tabular">{item.slideCount}</span> slides
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={queued}
                      onClick={() => onQueueSong(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-sky-400/25 bg-sky-500/[0.08] px-2.5 py-1.5 text-[11px] font-medium text-sky-100 hover:border-sky-400/60 hover:bg-sky-500/[0.16] disabled:opacity-40 cursor-pointer transition-colors"
                    >
                      <ListPlus className="h-3 w-3 text-sky-300" aria-hidden="true" />
                      <span>{queued ? (isMl ? "ചേർത്തു" : "Queued") : isMl ? "ക്രമം" : "Queue"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onGoLiveSong(item)}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                        isLive
                          ? "bg-emerald-500 text-[#05140d]"
                          : "bg-sky-500/20 border border-sky-400/40 text-sky-100 hover:bg-sky-400 hover:text-[#06121d]"
                      }`}
                    >
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>{isLive ? "LIVE" : isMl ? "ലൈവ്" : "Go Live"}</span>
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
