import { useEffect, useMemo, useState } from "react";
import { Check, Columns2, Copy, Loader2, Sparkles, X } from "lucide-react";
import type { CanonBook, Locale, VerseEntry } from "../../types/bible";
import { TRANSLATIONS } from "../../data/canon";
import { fetchBibleChapterOfflineAware } from "../../lib/local-api";
import {
  computeWordDiffTokens,
  formatMultiVersionCopyText,
} from "../../lib/verse-actions-helpers";

interface VerseComparePanelProps {
  locale: Locale;
  book: CanonBook;
  chapter: number;
  selectedVerses: number[];
  selectedRefLabel: string;
  primaryId: string;
  compareId: string | null;
  primaryText: string;
  onSelectParallelVersion: (translationId: string) => void;
  onClose: () => void;
}

type LangFilter = "all" | "ml" | "en";

export function VerseComparePanel({
  locale,
  book,
  chapter,
  selectedVerses,
  selectedRefLabel,
  primaryId,
  compareId,
  primaryText,
  onSelectParallelVersion,
  onClose,
}: VerseComparePanelProps) {
  const defaultFilter: LangFilter = primaryId.startsWith("ml-") ? "ml" : "en";
  const [langFilter, setLangFilter] = useState<LangFilter>("all");
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [versionTexts, setVersionTexts] = useState<Record<string, string>>({});
  const [versionNotes, setVersionNotes] = useState<Record<string, string>>({});

  const availableTranslations = useMemo(
    () => TRANSLATIONS.filter((t) => !t.requiresLicenseOrImport),
    []
  );

  const primaryMeta = useMemo(
    () => TRANSLATIONS.find((t) => t.id === primaryId),
    [primaryId]
  );

  const targetTranslations = useMemo(() => {
    const filtered =
      langFilter === "all"
        ? availableTranslations
        : availableTranslations.filter((t) => t.languageCode === langFilter);
    const primaryLang = primaryMeta?.languageCode;
    return [...filtered].sort((a, b) => {
      if (a.id === primaryId) return -1;
      if (b.id === primaryId) return 1;
      const aSame = a.languageCode === primaryLang ? 0 : 1;
      const bSame = b.languageCode === primaryLang ? 0 : 1;
      return aSame - bSame;
    });
  }, [availableTranslations, langFilter, primaryId, primaryMeta?.languageCode]);

  const sortedVersesKey = useMemo(
    () => [...selectedVerses].sort((a, b) => a - b).join(","),
    [selectedVerses]
  );

  useEffect(() => {
    let cancelled = false;
    const sortedVerses = sortedVersesKey
      .split(",")
      .map((n) => Number(n))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (sortedVerses.length === 0) return;

    const idsToLoad = availableTranslations.map((t) => t.id);
    setLoading(true);

    async function loadVersions() {
      const nextTexts: Record<string, string> = {};
      const nextNotes: Record<string, string> = {};

      if (primaryText.trim()) {
        nextTexts[primaryId] = primaryText.trim();
      }

      try {
        // Server endpoint caps each request at 4 translations; batch in chunks of 4
        const chunks: string[][] = [];
        for (let i = 0; i < idsToLoad.length; i += 4) {
          chunks.push(idsToLoad.slice(i, i + 4));
        }
        const responses = await Promise.all(
          chunks.map((chunk) =>
            fetchBibleChapterOfflineAware(book.slug, chapter, chunk).catch(() => null)
          )
        );
        if (cancelled) return;
        for (const res of responses) {
          if (!res?.translations) continue;
          for (const [tId, payload] of Object.entries(res.translations)) {
            const verses: VerseEntry[] = payload?.verses || [];
            const joined = sortedVerses
              .map((vNum) => verses.find((v) => v.verse === vNum)?.text?.trim() || "")
              .filter(Boolean)
              .join(" ");
            if (joined) {
              nextTexts[tId] = joined;
            }
            if (payload?.sourceNote) {
              nextNotes[tId] = payload.sourceNote;
            }
          }
        }
      } catch {
        // Keep whatever local/primary text is already available
      } finally {
        if (!cancelled) {
          setVersionTexts(nextTexts);
          setVersionNotes(nextNotes);
          setLoading(false);
        }
      }
    }

    void loadVersions();
    return () => {
      cancelled = true;
    };
  }, [availableTranslations, book.slug, chapter, primaryId, primaryText, sortedVersesKey]);

  const baseCompareText = useMemo(() => {
    if (primaryText.trim()) return primaryText.trim();
    return versionTexts[primaryId] || "";
  }, [primaryId, primaryText, versionTexts]);

  const visibleEntries = useMemo(
    () =>
      targetTranslations.map((meta) => ({
        meta,
        text:
          versionTexts[meta.id] ||
          (meta.id === primaryId ? primaryText.trim() : ""),
        note: versionNotes[meta.id] || "",
      })),
    [targetTranslations, versionTexts, versionNotes, primaryId, primaryText]
  );

  const loadedVisibleCount = useMemo(
    () => visibleEntries.filter((e) => e.text.length > 0).length,
    [visibleEntries]
  );

  function handleCopyOne(code: string, text: string, id: string) {
    navigator.clipboard.writeText(`${selectedRefLabel} (${code})\n${text}`);
    setCopiedKey(id);
    window.setTimeout(() => setCopiedKey(null), 1600);
  }

  function handleCopyAll() {
    const formatted = formatMultiVersionCopyText(
      selectedRefLabel,
      visibleEntries
        .filter((e) => e.text.length > 0)
        .map((e) => ({ code: e.meta.code, text: e.text })),
      locale
    );
    navigator.clipboard.writeText(formatted);
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1800);
  }

  return (
    <div
      data-testid="verse-compare-panel"
      className="rounded-lg border border-black/8 dark:border-white/10 bg-[#faf8f4] dark:bg-[#191816] p-2 space-y-1.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          <Columns2 className="h-3 w-3 shrink-0 text-[#9a743b] dark:text-[#d4b47b]" />
          <span className="text-[11px] font-semibold text-[#1b1815] dark:text-[#f4efe6] truncate">
            {locale === "ml" ? "വിവർത്തന താരതമ്യം" : "Compare Versions"}
          </span>
          {loadedVisibleCount > 0 && (
            <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 tabular-nums">
              · {loadedVisibleCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopyAll}
            disabled={loadedVisibleCount === 0}
            className="inline-flex h-6 items-center gap-1 rounded-md border border-black/10 dark:border-white/12 bg-white/80 dark:bg-white/[0.06] px-1.5 text-[10px] font-medium text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]/50 disabled:opacity-40 cursor-pointer transition-colors"
            title={locale === "ml" ? "എല്ലാം പകർത്തുക" : "Copy all compared versions"}
          >
            {copiedAll ? (
              <Check className="h-2.5 w-2.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="h-2.5 w-2.5" />
            )}
            <span className="hidden sm:inline">
              {copiedAll
                ? locale === "ml"
                  ? "പകർത്തി"
                  : "Copied"
                : locale === "ml"
                  ? "എല്ലാം"
                  : "Copy All"}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={locale === "ml" ? "താരതമ്യം അടയ്ക്കുക" : "Close compare panel"}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:text-[#1b1815] dark:hover:text-white cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Filters + Diff Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-1">
        <div className="inline-flex items-center rounded-md bg-black/[0.05] dark:bg-white/[0.07] p-0.5">
          {(
            [
              { id: "all", labelEn: "All", labelMl: "എല്ലാം" },
              { id: "ml", labelEn: "Malayalam", labelMl: "മലയാളം" },
              { id: "en", labelEn: "English", labelMl: "ഇംഗ്ലീഷ്" },
            ] as const
          ).map((tab) => {
            const active = langFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLangFilter(tab.id)}
                className={`rounded-sm px-2 py-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
                  active
                    ? "bg-white dark:bg-[#2a2723] text-[#1b1815] dark:text-[#f4efe6] shadow-2xs"
                    : "text-neutral-600 dark:text-neutral-400 hover:text-[#1b1815] dark:hover:text-white"
                }`}
              >
                {locale === "ml" ? tab.labelMl : tab.labelEn}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={highlightDiff}
          onClick={() => setHighlightDiff((prev) => !prev)}
          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
            highlightDiff
              ? "border-[#9a743b]/40 dark:border-[#d4b47b]/40 bg-[#9a743b]/10 dark:bg-[#d4b47b]/15 text-[#7d5721] dark:text-[#e5c78f]"
              : "border-black/10 dark:border-white/12 text-neutral-600 dark:text-neutral-400"
          }`}
          title={
            locale === "ml"
              ? `${primaryMeta?.code || ""} പതിപ്പിൽ നിന്നുള്ള പദ വ്യത്യാസങ്ങൾ കാണിക്കുക`
              : `Highlight wording differences vs ${primaryMeta?.code || defaultFilter.toUpperCase()}`
          }
        >
          <Sparkles className="h-2.5 w-2.5" />
          <span>{locale === "ml" ? "വ്യത്യാസങ്ങൾ" : "Word Diff"}</span>
        </button>
      </div>

      {/* Version Rows */}
      <div className="max-h-[28vh] overflow-y-auto space-y-1 pr-0.5">
        {loading && loadedVisibleCount <= 1 && (
          <div className="flex items-center justify-center gap-2 py-5 text-xs text-neutral-500 dark:text-neutral-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#9a743b] dark:text-[#d4b47b]" />
            <span>
              {locale === "ml"
                ? "മറ്റു ബൈബിൾ പതിപ്പുകൾ ലോഡ് ചെയ്യുന്നു..."
                : "Loading other Bible versions..."}
            </span>
          </div>
        )}

        {visibleEntries.map(({ meta, text, note }) => {
          const isPrimary = meta.id === primaryId;
          const isParallelActive = meta.id === compareId;
          const isSameLanguage = primaryMeta?.languageCode === meta.languageCode;
          const showDiffTokens =
            highlightDiff && !isPrimary && isSameLanguage && Boolean(baseCompareText) && Boolean(text);
          const diffTokens = showDiffTokens
            ? computeWordDiffTokens(baseCompareText, text)
            : null;
          const isMl = meta.languageCode === "ml";

          return (
            <div
              key={meta.id}
              data-testid={`compare-version-row-${meta.id}`}
              className={`rounded-lg border p-2 transition-colors ${
                isPrimary
                  ? "border-[#9a743b]/35 dark:border-[#d4b47b]/35 bg-[#9a743b]/[0.06] dark:bg-[#d4b47b]/[0.09]"
                  : "border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#111111]/80"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 mb-0.5">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[10.5px] font-bold tracking-wide text-[#1b1815] dark:text-[#f4efe6] shrink-0">
                    {meta.code}
                  </span>
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                    {meta.languageCode === "ml" ? meta.nativeName.split("(")[0].trim() : meta.fullName}
                  </span>
                  {isPrimary && (
                    <span className="text-[9.5px] font-semibold text-[#855e25] dark:text-[#d4b47b] shrink-0">
                      · {locale === "ml" ? "നിലവിലുള്ളത്" : "Current"}
                    </span>
                  )}
                </div>

                {text && (
                  <div className="flex items-center gap-1 shrink-0">
                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => onSelectParallelVersion(meta.id)}
                        className={`rounded-sm border px-1.5 py-0.5 text-[9.5px] font-semibold cursor-pointer transition-colors ${
                          isParallelActive
                            ? "border-[#2e5a44]/40 bg-[#2e5a44]/12 text-[#26513c] dark:text-[#88cca8]"
                            : "border-black/10 dark:border-white/12 text-neutral-600 dark:text-neutral-300 hover:border-[#9a743b]/50"
                        }`}
                      >
                        {isParallelActive
                          ? locale === "ml"
                            ? "സമാന്തരം ✓"
                            : "Parallel ✓"
                          : locale === "ml"
                            ? "സമാന്തരം"
                            : "Parallel"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopyOne(meta.code, text, meta.id)}
                      aria-label={`Copy ${meta.code}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-sm text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:text-[#1b1815] dark:hover:text-white cursor-pointer"
                    >
                      {copiedKey === meta.id ? (
                        <Check className="h-2.5 w-2.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-2.5 w-2.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              {text ? (
                <p
                  className={`text-[12px] leading-snug text-[#2a2520] dark:text-[#ece6dc] ${
                    isMl ? "font-ml" : "font-serif"
                  }`}
                >
                  {diffTokens
                    ? diffTokens.map((tok, idx) =>
                        tok.isDifferent ? (
                          <mark
                            key={idx}
                            className="rounded-xs bg-[#e9c46a]/35 dark:bg-[#d4b47b]/25 px-0.5 text-[#1b1815] dark:text-[#fff5dc]"
                          >
                            {tok.text}
                          </mark>
                        ) : (
                          <span key={idx}>{tok.text}</span>
                        )
                      )
                    : text}
                </p>
              ) : (
                <p className="text-[11px] italic text-neutral-400 dark:text-neutral-500">
                  {loading
                    ? locale === "ml"
                      ? "ലോഡ് ചെയ്യുന്നു..."
                      : "Loading..."
                    : note ||
                      (locale === "ml"
                        ? "ഈ പതിപ്പ് ഓഫ്‌ലൈനിൽ ലഭ്യമല്ല."
                        : "Unavailable for this verse offline.")}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
