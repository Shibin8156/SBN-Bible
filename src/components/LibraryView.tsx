import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Locale, StudyResult } from "../types/bible";
import { UI_COPY } from "../data/i18n";
import { READING_PLANS } from "../data/encyclopedia";
import {
  offlineDb,
  type BookmarkRecord,
  type HighlightRecord,
  type NoteRecord,
  type PrayerEntryRecord,
  type ReadingPlanProgressRecord,
  type SavedStudyRecord,
} from "../lib/offline-db";
import { Check, CheckCircle2, CloudDownload, Download, HardDrive, Loader2, RefreshCw, Smartphone, Trash2 } from "lucide-react";
import { useOfflineBundles } from "../hooks/useOfflineBundles";
import { checkForAppUpdate, getOfflineScriptureStats } from "../lib/pwa-scripture-cache";
import { formatBytes } from "../lib/offline-helpers";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { PWAInstallGuideModal } from "./PWAInstallButton";

interface Props {
  locale: Locale;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
}

type LibTab = "bookmarks" | "highlights" | "notes" | "studies" | "plans" | "prayers" | "offline";

export function LibraryView({ locale, onOpenBibleRef }: Props) {
  const copy = UI_COPY[locale].library;
  const isOnline = useOnlineStatus();
  const { status: offlineStatus, downloadAll, clearAll } = useOfflineBundles();
  const {
    isInstallable: pwaInstallable,
    isInstalled: pwaInstalled,
    isInIframe: pwaInIframe,
    guideMode: pwaGuideMode,
    install: installPWA,
  } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [checkingAppUpdate, setCheckingAppUpdate] = useState(false);
  const [cachedChaptersCount, setCachedChaptersCount] = useState(0);
  const [tab, setTab] = useState<LibTab>("bookmarks");

  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [highlights, setHighlights] = useState<HighlightRecord[]>([]);
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [studies, setStudies] = useState<SavedStudyRecord[]>([]);
  const [prayers, setPrayers] = useState<PrayerEntryRecord[]>([]);
  const [planProgress, setPlanProgress] = useState<Record<string, ReadingPlanProgressRecord>>({});

  const [expandedStudy, setExpandedStudy] = useState<StudyResult | null>(null);
  const [newPrayer, setNewPrayer] = useState("");
  const [prayerCategory, setPrayerCategory] = useState("Thanksgiving");

  async function refreshAll() {
    const [b, h, n, s, p, pl] = await Promise.all([
      offlineDb.bookmarks.orderBy("createdAt").reverse().toArray(),
      offlineDb.highlights.orderBy("updatedAt").reverse().toArray(),
      offlineDb.notes.orderBy("updatedAt").reverse().toArray(),
      offlineDb.savedStudies.orderBy("createdAt").reverse().toArray(),
      offlineDb.prayers.orderBy("createdAt").reverse().toArray(),
      offlineDb.planProgress.toArray(),
    ]);
    setBookmarks(b);
    setHighlights(h);
    setNotes(n);
    setStudies(s);
    setPrayers(p);
    const map: Record<string, ReadingPlanProgressRecord> = {};
    pl.forEach((item) => (map[item.planId] = item));
    setPlanProgress(map);
  }

  useEffect(() => {
    refreshAll();
    void getOfflineScriptureStats().then((s) => setCachedChaptersCount(s.indexedDbChapters));
  }, [offlineStatus.lastSyncedAt]);

  async function togglePlanDay(planId: string, day: number) {
    const existing = planProgress[planId] || {
      planId,
      completedDays: [],
      startedAt: Date.now(),
      updatedAt: Date.now(),
    };
    const nextDays = existing.completedDays.includes(day)
      ? existing.completedDays.filter((d) => d !== day)
      : [...existing.completedDays, day].sort((a, b) => a - b);

    const record: ReadingPlanProgressRecord = {
      ...existing,
      completedDays: nextDays,
      updatedAt: Date.now(),
    };
    await offlineDb.planProgress.put(record);
    setPlanProgress((prev) => ({ ...prev, [planId]: record }));
  }

  async function addPrayer(e: React.FormEvent) {
    e.preventDefault();
    if (!newPrayer.trim()) return;
    await offlineDb.prayers.add({
      category: prayerCategory,
      entryText: newPrayer.trim(),
      answered: false,
      createdAt: Date.now(),
    });
    setNewPrayer("");
    refreshAll();
  }

  async function handleExportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      bookmarks,
      highlights,
      notes,
      savedStudies: studies,
      prayers,
      planProgress,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bible-explorer-library-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const tabs: Array<{ id: LibTab; label: string; count?: number }> = [
    { id: "bookmarks", label: copy.bookmarks, count: bookmarks.length },
    { id: "highlights", label: copy.highlights, count: highlights.length },
    { id: "notes", label: copy.notes, count: notes.length },
    { id: "studies", label: copy.studies, count: studies.length },
    { id: "plans", label: copy.plans },
    { id: "prayers", label: copy.prayers, count: prayers.length },
    { id: "offline", label: locale === "ml" ? "ഓഫ്‌ലൈൻ" : "Offline" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-5 py-4 sm:py-5 space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3">
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2563eb] dark:text-[#60a5fa]">
            {locale === "ml" ? "ഓഫ്‌ലൈൻ സ്വകാര്യ ശേഖരം" : "Local-First Personal Archive"}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white">
            {copy.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{copy.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 dark:border-white/12 bg-white/90 dark:bg-[#141923] px-3.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:border-[#3b82f6] dark:hover:border-[#60a5fa] cursor-pointer transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{copy.exportBackup}</span>
        </button>
      </header>

      {/* Segmented Tabs with Motion Sliding Indicator */}
      <div className="inline-flex flex-nowrap sm:flex-wrap gap-0.5 overflow-x-auto no-scrollbar rounded-full border border-slate-200/80 dark:border-white/10 bg-slate-200/55 dark:bg-[#11151e]/90 p-1 max-w-full">
        {tabs.map((t) => {
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums transition-colors ${
                isActive
                  ? "text-slate-950 dark:text-white"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="librarySubTabIndicator"
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  className="absolute inset-0 rounded-full bg-white dark:bg-[#1b2232] border border-slate-200/60 dark:border-white/12 shadow-sm"
                />
              )}
              <span className="relative z-10">
                {t.label}
                {typeof t.count === "number" ? ` (${t.count})` : ""}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Bookmarks */}
          {tab === "bookmarks" && (
            <div className="space-y-3">
              {bookmarks.length === 0 ? (
                <div className="surface-panel rounded-2xl p-6 text-sm text-slate-500 dark:text-slate-400">
                  Tap any verse in the Bible Reader to bookmark it here.
                </div>
              ) : (
                bookmarks.map((b) => (
                  <div
                    key={b.verseKey}
                    className="surface-panel flex items-start justify-between gap-4 rounded-2xl p-4 sm:p-5 shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenBibleRef(b.bookSlug, b.chapter, b.verse)}
                      className="text-left space-y-1 cursor-pointer"
                    >
                      <p className="font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline">
                        {b.label}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{b.previewText}</p>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await offlineDb.bookmarks.delete(b.verseKey);
                        refreshAll();
                      }}
                      aria-label="Remove bookmark"
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Highlights */}
          {tab === "highlights" && (
            <div className="space-y-3">
              {highlights.length === 0 ? (
                <div className="surface-panel rounded-2xl p-6 text-sm text-slate-500 dark:text-slate-400">
                  No highlighted verses yet.
                </div>
              ) : (
                highlights.map((h) => (
                  <div
                    key={h.verseKey}
                    className="surface-panel flex items-start justify-between gap-4 rounded-2xl p-4 sm:p-5 shadow-sm"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#9a7623] dark:text-[#d4af63]">
                        {h.label} · Color: {h.color}
                      </p>
                      <p className="text-sm text-slate-800 dark:text-slate-200">{h.previewText}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await offlineDb.highlights.delete(h.verseKey);
                        refreshAll();
                      }}
                      aria-label="Remove highlight"
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Private Notes */}
          {tab === "notes" && (
            <div className="space-y-3">
              {notes.length === 0 ? (
                <div className="surface-panel rounded-2xl p-6 text-sm text-slate-500 dark:text-slate-400">
                  No private notes written yet.
                </div>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="surface-panel flex items-start justify-between gap-4 rounded-2xl p-4 sm:p-5 shadow-sm"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#9a7623] dark:text-[#d4af63]">
                        {n.title} · Private Note
                      </p>
                      <p className="text-sm text-slate-800 dark:text-slate-200">{n.content}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (n.id) await offlineDb.notes.delete(n.id);
                        refreshAll();
                      }}
                      aria-label="Delete note"
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Saved Studies */}
          {tab === "studies" && (
            <div className="space-y-4">
              {studies.length === 0 ? (
                <div className="surface-panel rounded-2xl p-6 text-sm text-slate-500 dark:text-slate-400">
                  Generate a study in the Study Mentor and save it here for offline reading.
                </div>
              ) : (
                studies.map((s) => (
                  <div
                    key={s.id}
                    className="surface-panel rounded-2xl p-5 sm:p-6 space-y-2 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-mono-tabular text-xs font-semibold text-[#9a7623] dark:text-[#d4af63]">
                          {s.passageOrTopic} · {new Date(s.createdAt).toLocaleDateString()}
                        </p>
                        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
                          {s.title}
                        </h2>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedStudy(expandedStudy?.title === s.study.title ? null : s.study)
                          }
                          className="text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline cursor-pointer"
                        >
                          {expandedStudy?.title === s.study.title ? "Hide" : "Read Full Study"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (s.id) await offlineDb.savedStudies.delete(s.id);
                            refreshAll();
                          }}
                          aria-label="Delete study"
                          className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {expandedStudy?.title === s.study.title && (
                      <div className="border-t border-slate-200/80 dark:border-white/10 pt-3 text-sm space-y-2 text-slate-700 dark:text-slate-300">
                        <p><strong className="text-slate-900 dark:text-white">Author Intent:</strong> {s.study.interpretation.authorIntendedMeaning}</p>
                        <p><strong className="text-slate-900 dark:text-white">Personal Application:</strong> {s.study.practicalApplication.personal}</p>
                        <p><strong className="text-slate-900 dark:text-white">Key Verse:</strong> {s.study.meditationAndMemorization.keyVerseRef} — {s.study.meditationAndMemorization.keyVerseText}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Reading Plans */}
          {tab === "plans" && (
            <div className="grid gap-6 md:grid-cols-2">
              {READING_PLANS.map((plan) => {
                const done = planProgress[plan.id]?.completedDays || [];
                const pct = Math.round((done.length / plan.days.length) * 100);
                return (
                  <article
                    key={plan.id}
                    className="surface-panel rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between font-mono-tabular tabular-nums text-xs font-semibold text-[#9a7623] dark:text-[#d4af63]">
                        <span>{done.length} / {plan.days.length} days</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full bg-gradient-to-r from-[#2563eb] to-[#d4af63]"
                        />
                      </div>
                      <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                        {locale === "ml" ? plan.titleMl : plan.titleEn}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {locale === "ml" ? plan.descriptionMl : plan.descriptionEn}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {plan.days.map((d) => {
                        const checked = done.includes(d.day);
                        return (
                          <div
                            key={d.day}
                            className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f6f7fa]/60 dark:bg-[#090b10]/50 px-3.5 py-2.5 text-sm"
                          >
                            <button
                              type="button"
                              onClick={() => onOpenBibleRef(d.bookSlug, d.chapter)}
                              className="font-medium text-[#2563eb] dark:text-[#60a5fa] hover:underline cursor-pointer tabular-nums"
                            >
                              Day {d.day}: {d.refLabel}
                            </button>
                            <button
                              type="button"
                              onClick={() => togglePlanDay(plan.id, d.day)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                                checked
                                  ? "bg-[#b8933c] dark:bg-[#d4af63] text-white dark:text-[#090b10]"
                                  : "border border-slate-300/80 dark:border-white/12 hover:border-[#3b82f6]"
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                              <span>{checked ? "Done" : "Mark"}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Private Prayer Journal */}
          {tab === "prayers" && (
            <div className="space-y-6 max-w-2xl">
              <form onSubmit={addPrayer} className="surface-panel rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                    New Private Prayer Entry
                  </span>
                  <select
                    value={prayerCategory}
                    onChange={(e) => setPrayerCategory(e.target.value)}
                    className="rounded-lg border border-slate-300/80 dark:border-white/12 bg-[#f6f7fa] dark:bg-[#090b10] px-2.5 py-1 text-xs font-medium focus:border-[#3b82f6] focus:outline-none"
                  >
                    <option value="Thanksgiving">Thanksgiving</option>
                    <option value="Intercession">Intercession</option>
                    <option value="Confession">Confession</option>
                    <option value="Guidance">Guidance</option>
                  </select>
                </div>
                <textarea
                  value={newPrayer}
                  onChange={(e) => setNewPrayer(e.target.value)}
                  rows={3}
                  placeholder="Write a private prayer reflection..."
                  className="w-full rounded-xl border border-slate-300/80 dark:border-white/12 bg-[#f6f7fa] dark:bg-[#090b10] p-3 text-sm focus:border-[#3b82f6] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] dark:from-[#3b82f6] dark:to-[#2563eb] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/20 hover:brightness-110 cursor-pointer transition-all"
                >
                  Save Private Prayer
                </button>
              </form>

              <div className="space-y-3">
                {prayers.map((pr) => (
                  <div
                    key={pr.id}
                    className="surface-panel flex items-start justify-between gap-4 rounded-2xl p-4 sm:p-5 shadow-sm"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#9a7623] dark:text-[#d4af63]">
                        {pr.category} · {new Date(pr.createdAt).toLocaleDateString()} · Private
                      </p>
                      <p className="text-sm text-slate-800 dark:text-slate-200">{pr.entryText}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (pr.id) await offlineDb.prayers.delete(pr.id);
                        refreshAll();
                      }}
                      aria-label="Delete prayer entry"
                      className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Offline Storage */}
          {tab === "offline" && (
            <div className="space-y-4 max-w-2xl" data-testid="offline-storage-panel">
              <div className="surface-panel rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm" data-testid="offline-install-card">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#9a743b]/12 dark:bg-[#c7a46b]/18 text-[#9a743b] dark:text-[#d4b47b]">
                    <Smartphone className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {pwaInstalled
                        ? locale === "ml"
                          ? "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്തിരിക്കുന്നു"
                          : "App Installed on This Device"
                        : locale === "ml"
                          ? "SBN BIBLE ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക"
                          : "Install SBN BIBLE App"}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                      {pwaInstalled
                        ? locale === "ml"
                          ? "ഹോം സ്ക്രീനിൽ നിന്നോ ആപ്പ് ലിസ്റ്റിൽ നിന്നോ നേരിട്ട് തുറക്കാം."
                          : "You are running SBN BIBLE as an installed standalone app."
                        : pwaInIframe
                          ? locale === "ml"
                            ? "ഇൻസ്റ്റാൾ ചെയ്യാൻ ഈ ആപ്പ് Chrome, Edge അല്ലെങ്കിൽ Safari-യിൽ നേരിട്ട് തുറക്കുക."
                            : "Open this app directly in Chrome, Edge, or Safari (outside the preview frame) to install."
                          : locale === "ml"
                            ? "ഫോണിലോ കമ്പ്യൂട്ടറിലോ ഹോം സ്ക്രീൻ ആപ്പായി ചേർത്താൽ ഇന്റർനെറ്റ് ഇല്ലാതെ വേഗത്തിൽ തുറക്കാം."
                            : "Add SBN BIBLE to your home screen or desktop for instant full-screen offline access."}
                    </p>
                  </div>
                </div>
                {!pwaInstalled && (
                  <button
                    type="button"
                    data-testid="offline-install-btn"
                    onClick={() => {
                      if (pwaInstallable) {
                        void installPWA().then((res) => {
                          if (res === "unavailable" || res === "error") {
                            setShowInstallGuide(true);
                          }
                        });
                      } else {
                        setShowInstallGuide(true);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#9a743b] dark:bg-[#c7a46b] px-4 py-2 text-xs font-semibold text-white dark:text-[#1b1815] shadow-sm hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer transition-all"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {pwaInstallable
                        ? locale === "ml"
                          ? "ഇപ്പോൾ ഇൻസ്റ്റാൾ"
                          : "Install Now"
                        : locale === "ml"
                          ? "ഇൻസ്റ്റാൾ ചെയ്യേണ്ട വിധം"
                          : "How to Install"}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!isOnline || checkingAppUpdate}
                  data-testid="offline-check-app-update-btn"
                  onClick={() => {
                    setCheckingAppUpdate(true);
                    void checkForAppUpdate({ manual: true }).finally(() => {
                      setCheckingAppUpdate(false);
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-[#141923] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#9a743b] dark:hover:border-[#d4b47b] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checkingAppUpdate ? "animate-spin" : ""}`} aria-hidden="true" />
                  <span>
                    {locale === "ml" ? "ആപ്പ് പുതുക്കുക" : "Check & Refresh App"}
                  </span>
                </button>
              </div>

              <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#2563eb] dark:text-[#60a5fa]">
                      <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{locale === "ml" ? "ഓഫ്‌ലൈൻ സംഭരണം" : "Offline Storage"}</span>
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                      {locale === "ml"
                        ? "ഇന്റർനെറ്റ് ഇല്ലാതെ വായിക്കൂ"
                        : "Read Bible & Songs Offline"}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {locale === "ml"
                        ? "ഒരിക്കൽ ഡൗൺലോഡ് ചെയ്താൽ 66 പുസ്തകങ്ങളും 4,936 ഗാനങ്ങളും തിരയലും ഇന്റർനെറ്റ് ഇല്ലാതെ പ്രവർത്തിക്കും."
                        : "Once synced (~5.9 MB), all 66 Bible books (EN + ML), full verse & Manglish search, all 4,936 worship songs, and the Projector Console work without internet."}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f6f7fa]/70 dark:bg-[#090b10]/60 p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {locale === "ml" ? "സമ്പൂർണ്ണ ബൈബിൾ (EN + ML)" : "Full Bible (EN + ML)"}
                      </span>
                      {offlineStatus.bibleReady ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <CloudDownload className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {offlineStatus.bibleReady
                        ? `${locale === "ml" ? "തയ്യാർ" : "Ready"} · 66 books · ${formatBytes(offlineStatus.bibleSizeBytes || 3_450_000)}`
                        : locale === "ml"
                          ? "ഡൗൺലോഡ് ചെയ്തിട്ടില്ല (~3.3 MB)"
                          : "Not downloaded yet (~3.3 MB)"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f6f7fa]/70 dark:bg-[#090b10]/60 p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {locale === "ml" ? "ആരാധന ഗാനങ്ങൾ" : "Worship Songs"}
                      </span>
                      {offlineStatus.songsReady ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <CloudDownload className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {offlineStatus.songsReady
                        ? `${locale === "ml" ? "തയ്യാർ" : "Ready"} · 4,936 songs · ${formatBytes(offlineStatus.songsSizeBytes || 2_750_000)}`
                        : locale === "ml"
                          ? "ഡൗൺലോഡ് ചെയ്തിട്ടില്ല (~2.6 MB)"
                          : "Not downloaded yet (~2.6 MB)"}
                    </p>
                  </div>
                </div>

                {offlineStatus.downloading && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] tabular-nums">
                      <span>
                        {offlineStatus.phase === "bible"
                          ? locale === "ml"
                            ? "ബൈബിൾ ഡൗൺലോഡ് ചെയ്യുന്നു..."
                            : "Downloading full Bible..."
                          : locale === "ml"
                            ? "ഗാനങ്ങൾ ഡൗൺലോഡ് ചെയ്യുന്നു..."
                            : "Downloading worship songs..."}
                      </span>
                      <span>{offlineStatus.progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563eb] to-emerald-500 transition-all duration-150"
                        style={{ width: `${offlineStatus.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {offlineStatus.error && (
                  <p className="rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-500/30 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200">
                    {offlineStatus.error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={offlineStatus.downloading || !isOnline}
                      onClick={() => void downloadAll(offlineStatus.bibleReady && offlineStatus.songsReady)}
                      data-testid="offline-sync-btn"
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50 cursor-pointer transition-all"
                    >
                      {offlineStatus.downloading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : offlineStatus.bibleReady && offlineStatus.songsReady ? (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <CloudDownload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {offlineStatus.bibleReady && offlineStatus.songsReady
                          ? locale === "ml"
                            ? "പുതുക്കുക"
                            : "Re-sync Offline Data"
                          : locale === "ml"
                            ? "ഓഫ്‌ലൈനിൽ ഡൗൺലോഡ് ചെയ്യുക"
                            : "Download All for Offline"}
                      </span>
                    </button>

                    {(offlineStatus.bibleReady || offlineStatus.songsReady) && (
                      <button
                        type="button"
                        disabled={offlineStatus.downloading}
                        onClick={() => void clearAll()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-50 cursor-pointer transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{locale === "ml" ? "മായ്ക്കുക" : "Clear Pack"}</span>
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {locale === "ml"
                      ? `കാഷ് ചെയ്ത അധിക അധ്യായങ്ങൾ: ${cachedChaptersCount}`
                      : `Extra cached chapters: ${cachedChaptersCount}`}
                    {offlineStatus.lastSyncedAt
                      ? ` · ${new Date(offlineStatus.lastSyncedAt).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <PWAInstallGuideModal
        open={showInstallGuide}
        locale={locale}
        mode={pwaGuideMode}
        onClose={() => setShowInstallGuide(false)}
      />
    </div>
  );
}
