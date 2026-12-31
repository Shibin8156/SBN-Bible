import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, Columns2, Globe, WifiOff, X } from "lucide-react";
import type { Locale } from "../../types/bible";
import { TRANSLATIONS } from "../../data/canon";
import { offlineDb } from "../../lib/offline-db";

interface Props {
  open: boolean;
  locale: Locale;
  primaryId: string;
  compareId: string | null;
  bibleOfflineReady: boolean;
  onClose: () => void;
  onSelectPrimary: (translationId: string) => void;
  onToggleCompare: (translationId: string) => void;
}

export function ReaderVersionsSheet({
  open,
  locale,
  primaryId,
  compareId,
  bibleOfflineReady,
  onClose,
  onSelectPrimary,
  onToggleCompare,
}: Props) {
  const [langFilter, setLangFilter] = useState<"ALL" | "ml" | "en">("ALL");
  const [importedCounts, setImportedCounts] = useState<Record<string, number>>({});
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    let active = true;
    const licensedIds = TRANSLATIONS.filter((t) => t.requiresLicenseOrImport).map((t) => t.id);
    if (licensedIds.length > 0) {
      Promise.all(
        licensedIds.map(async (id) => {
          const count = await offlineDb.cachedChapters.where("translationId").equals(id).count();
          return [id, count] as const;
        })
      )
        .then((pairs) => {
          if (!active) return;
          const next: Record<string, number> = {};
          for (const [id, count] of pairs) {
            next[id] = count;
          }
          setImportedCounts(next);
        })
        .catch(() => {});
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const orderedEditions = useMemo(() => {
    const ml = TRANSLATIONS.filter((t) => t.languageCode === "ml");
    const en = TRANSLATIONS.filter((t) => t.languageCode === "en");
    if (langFilter === "ml") return ml;
    if (langFilter === "en") return en;
    return [...ml, ...en];
  }, [langFilter]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="scrim" onClick={onClose} aria-hidden="true"
          className="fixed inset-0 z-50 bg-[#060c24]/55 backdrop-blur-sm"
          initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}/>
      )}
      {open && (
        <motion.div key="versions"
          role="dialog"
          aria-modal="true"
          aria-label="Bible Versions"
          data-testid="reader-versions-sheet"
          initial={{ opacity: 0, x: 36 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 36 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="no-print fixed inset-0 z-50 flex flex-col bg-[#f6f7fc] dark:bg-[#090e1d] text-[#19223c] dark:text-[#eef2ff]"
        >
          {/* Header */}
          <div className="shrink-0 border-b border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc]/95 dark:bg-[#090e1d]/95 backdrop-blur-xl px-3 sm:px-6">
            <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Back to reading"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-[#19223c]/8 dark:hover:bg-white/10 cursor-pointer"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold leading-tight truncate">
                    {locale === "ml" ? "ബൈബിൾ പതിപ്പുകൾ" : "Versions"}
                  </h2>
                  <p className="text-[11px] text-[#56647e] dark:text-[#b0bed8]">
                    {TRANSLATIONS.length}{" "}
                    {locale === "ml" ? "പതിപ്പുകൾ · 2 ഭാഷകൾ" : "editions · 2 languages"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#19223c]/12 dark:border-white/12 text-[#56647e] dark:text-[#b0bed8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Language Filter */}
            <div className="mx-auto flex max-w-3xl items-center gap-2 pb-3">
              <Globe className="h-4 w-4 text-[#224869] dark:text-[#8ebae0] shrink-0" aria-hidden="true" />
              {(
                [
                  { id: "ALL", label: locale === "ml" ? "എല്ലാ ഭാഷകളും" : "All Languages" },
                  { id: "ml", label: "മലയാളം" },
                  { id: "en", label: "English" },
                ] as const
              ).map((item) => {
                const active = langFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLangFilter(item.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? "bg-[#1e3d59] text-white dark:bg-[#85b2d9] dark:text-[#0f1720]"
                        : "bg-[#e7edf3] dark:bg-[#19232d] text-[#274663] dark:text-[#bfd6ec] hover:bg-[#d7e3ef] dark:hover:bg-[#22303e]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editions List */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-6 py-4 pb-[calc(env(safe-area-inset-bottom)+24px)]">
            <div className="mx-auto max-w-3xl space-y-2.5">
              {compareId && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#295173]/25 dark:border-[#85b2d9]/25 bg-[#eaf0f6] dark:bg-[#131d27] px-4 py-2.5 text-xs">
                  <span className="font-semibold text-[#18354f] dark:text-[#d9ebfb]">
                    {locale === "ml" ? "സമാന്തര വായന സജീവമാണ്" : "Parallel compare is active"}:{" "}
                    {TRANSLATIONS.find((t) => t.id === primaryId)?.code} +{" "}
                    {TRANSLATIONS.find((t) => t.id === compareId)?.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(compareId)}
                    className="font-semibold text-[#1e3d59] dark:text-[#8ebae0] underline cursor-pointer shrink-0"
                  >
                    {locale === "ml" ? "നിർത്തുക" : "Turn off"}
                  </button>
                </div>
              )}

              {orderedEditions.map((meta) => {
                const isPrimary = meta.id === primaryId;
                const isCompared = meta.id === compareId;
                const isBundledOffline =
                  bibleOfflineReady && (meta.id === "ml-irvmal" || meta.id === "en-web");
                const importedChapterCount = importedCounts[meta.id] || 0;
                const isImportedLicensed = Boolean(meta.requiresLicenseOrImport && importedChapterCount > 0);

                return (
                  <div
                    key={meta.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${
                      isPrimary
                        ? "border-[#5948ca] dark:border-[#b7b0ff] bg-[#eeecff]/85 dark:bg-[#2a2851]"
                        : "border-[#19223c]/10 dark:border-white/10 bg-white dark:bg-[#141c31]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPrimary(meta.id);
                        onClose();
                      }}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 inline-flex h-10 min-w-[66px] shrink-0 items-center justify-center rounded-xl px-2 text-xs font-bold tracking-wide ${
                          isPrimary
                            ? "bg-[#5948ca] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                            : "bg-[#eeecff] dark:bg-[#1c2740] text-[#43399d] dark:text-[#d8d5ff]"
                        }`}
                      >
                        {meta.code}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold leading-snug text-[#19223c] dark:text-[#eef2ff]">
                          {meta.nativeName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#56647e] dark:text-[#b0bed8]">
                          <span>{meta.languageCode === "ml" ? "മലയാളം" : "English"}</span>
                          <span aria-hidden="true">·</span>
                          <span>{meta.licenseType}</span>
                          {isBundledOffline && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-semibold text-[#2e5a44] dark:text-[#7ec49f]">
                                <WifiOff className="h-3 w-3" aria-hidden="true" />
                                {locale === "ml" ? "ഓഫ്‌ലൈനിൽ ലഭ്യം" : "Offline ready"}
                              </span>
                            </>
                          )}
                          {meta.id === "ml-wp" && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#224869] dark:text-[#8ebae0]">
                                {locale === "ml" ? "66 പുസ്തകങ്ങൾ · ബണ്ടിൽ ചെയ്തത്" : "66 books bundled"}
                              </span>
                            </>
                          )}
                          {meta.id === "ml-fbi" && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#224869] dark:text-[#8ebae0]">
                                {locale === "ml" ? "ഓപ്പൺ ബൈബിൾ · 66 പുസ്തകങ്ങൾ" : "Open Bible · 66 books"}
                              </span>
                            </>
                          )}
                          {isImportedLicensed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-semibold text-[#2e5a44] dark:text-[#7ec49f]">
                                <WifiOff className="h-3 w-3" aria-hidden="true" />
                                {locale === "ml"
                                  ? `${importedChapterCount} അധ്യായം ഇംപോർട്ട് ചെയ്തു`
                                  : `Imported offline (${importedChapterCount} ch)`}
                              </span>
                            </>
                          )}
                          {meta.requiresLicenseOrImport && !isImportedLicensed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-[#5948ca] dark:text-[#b7b0ff]">
                                {locale === "ml"
                                  ? "BSI ലൈസൻസ് / USFM ഇംപോർട്ട്"
                                  : "Requires BSI license or file import"}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>

                    {isPrimary ? (
                      <span
                        aria-label="Selected"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#5948ca] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleCompare(meta.id);
                          onClose();
                        }}
                        aria-label={`Compare with ${meta.code}`}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          isCompared
                            ? "border-[#1e3d59] bg-[#1e3d59] text-white dark:border-[#85b2d9] dark:bg-[#85b2d9] dark:text-[#0f1720]"
                            : "border-[#295173]/28 dark:border-[#85b2d9]/28 text-[#1e3d59] dark:text-[#b4d4f0] hover:bg-[#eaf0f6] dark:hover:bg-[#192633]"
                        }`}
                      >
                        <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">
                          {isCompared
                            ? locale === "ml"
                              ? "സമാന്തരം"
                              : "Comparing"
                            : locale === "ml"
                              ? "താരതമ്യം"
                              : "Compare"}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
