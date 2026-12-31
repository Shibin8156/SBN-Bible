import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { Locale, ThemeMode } from "../types/bible";
import type { ArkMode } from "../lib/ark-nav";
import type { SongsNavCounts, SongsNavSection } from "../lib/songs-nav";
import { UI_COPY } from "../data/i18n";
import { offlineDb } from "../lib/offline-db";
import { CANON_66, TRANSLATIONS } from "../data/canon";
import {
  formatResumeReadingLabel,
  LAST_READING_STATE_STORAGE_KEY,
  loadLastReadingState,
  normalizeLastReadingState,
  type LastReadingState,
} from "../lib/reader-helpers";
import { DailyVerseCard, getDailyVerseEntry } from "./DailyVerseCard";
import { CurvedBibleArchiveHero } from "./CurvedBibleArchiveHero";
import { SbnLiveShowcaseSection } from "./SbnLiveShowcaseSection";
import { SbnSongsSection } from "./home/SbnSongsSection";
import { SbnArkHomepage } from "./home/SbnArkHomepage";
import { getDateSeedKey } from "../data/daily-verses";
import {
  ArrowRight,
  BookOpenText,
  Cast,
  Headphones,
  Languages,
  Monitor,
  Radio,
  ScrollText,
} from "lucide-react";

interface Props {
  locale: Locale;
  appTheme?: ThemeMode;
  arkMode: ArkMode;
  songsCounts: SongsNavCounts;
  onSelectArkMode: (mode: ArkMode) => void;
  onOpenBible: (bookSlug: string, chapter: number, verse?: number) => void;
  onResumeBible?: () => void;
  onOpenSongbook: (section?: SongsNavSection, songId?: number) => void;
  onOpenSongSearch: () => void;
  onOpenSbnLive: (tab?: "cues" | "songs" | "bible") => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const VIEWPORT_ONCE = { once: true, amount: 0.08 } as const;
const VALID_TRANSLATION_IDS = new Set(TRANSLATIONS.map((t) => t.id));

export function HomeView({
  locale,
  appTheme = "light",
  arkMode,
  songsCounts,
  onSelectArkMode,
  onOpenBible,
  onResumeBible,
  onOpenSongbook,
  onOpenSongSearch,
  onOpenSbnLive,
}: Props) {
  const isMl = locale === "ml";
  const copy = UI_COPY[locale].home;
  const [lastReading, setLastReading] = useState<LastReadingState | null>(() =>
    loadLastReadingState(CANON_66, VALID_TRANSLATION_IDS)
  );
  const [dailyVerseOffset, setDailyVerseOffset] = useState(0);
  const [dateSeed, setDateSeed] = useState(() => getDateSeedKey());

  useEffect(() => {
    let cancelled = false;
    offlineDb.readingPosition
      .get("last_position")
      .then((pos) => {
        if (cancelled || !pos) return;
        const normalized = normalizeLastReadingState(
          pos,
          CANON_66,
          VALID_TRANSLATION_IDS
        );
        if (!normalized) return;
        setLastReading((prev) =>
          !prev || normalized.updatedAt > prev.updatedAt ? normalized : prev
        );
      })
      .catch(() => {});

    const onSync = () => {
      const latest = loadLastReadingState(CANON_66, VALID_TRANSLATION_IDS);
      if (latest) setLastReading(latest);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === LAST_READING_STATE_STORAGE_KEY) onSync();
    };
    window.addEventListener("focus", onSync);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onSync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1
    );
    const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());
    const timer = window.setTimeout(() => {
      setDateSeed(getDateSeedKey(new Date()));
      setDailyVerseOffset(0);
    }, msUntilMidnight);
    return () => window.clearTimeout(timer);
  }, [dateSeed]);

  const lastBook = lastReading
    ? CANON_66.find((b) => b.slug === lastReading.bookSlug)
    : undefined;
  const lastPrimaryMeta = lastReading
    ? TRANSLATIONS.find((t) => t.id === lastReading.primaryId)
    : undefined;
  const lastCompareMeta = lastReading?.compareId
    ? TRANSLATIONS.find((t) => t.id === lastReading.compareId)
    : undefined;

  const resumeButtonLabel =
    lastBook && lastReading
      ? formatResumeReadingLabel({
          bookName: isMl ? lastBook.nameMl : lastBook.nameEn,
          chapter: lastReading.chapter,
          verse: lastReading.verse,
          primaryCode: lastPrimaryMeta?.code,
          compareCode: lastCompareMeta?.code,
          prefix: copy.continueReading,
        })
      : copy.primaryCta;

  const activeDailyVerse = getDailyVerseEntry(
    new Date(`${dateSeed}T12:00:00`),
    dailyVerseOffset
  );

  function handleOpenReader() {
    if (onResumeBible) {
      onResumeBible();
    } else {
      onOpenBible(lastReading?.bookSlug || "john", lastReading?.chapter || 4);
    }
  }

  const scriptureQuickJumps = [
    {
      kicker: isMl ? "പഴയനിയമം · 39 പുസ്തകങ്ങൾ" : "Old Testament · 39 Books",
      title: isMl ? "ഉല്പത്തി 1" : "Genesis 1",
      desc: isMl
        ? "നിയമവും ഇസ്രായേലിന്റെ ചരിത്രവും പ്രവാചകന്മാരും"
        : "Torah, History & Prophets from Creation",
      bookSlug: "genesis",
      chapter: 1,
    },
    {
      kicker: isMl ? "കീർത്തനവും ജ്ഞാനവും" : "Poetry & Wisdom",
      title: isMl ? "സങ്കീർത്തനങ്ങൾ 23" : "Psalm 23",
      desc: isMl
        ? "ദൈനംദിന ധ്യാനത്തിനും പ്രാർത്ഥനയ്ക്കുമുള്ള ഗീതങ്ങൾ"
        : "Songs of comfort, lament, and praise",
      bookSlug: "psalms",
      chapter: 23,
    },
    {
      kicker: isMl ? "സുവിശേഷങ്ങൾ · പുതിയനിയമം" : "The Gospels · New Testament",
      title: isMl ? "യോഹന്നാൻ 1" : "John 1",
      desc: isMl
        ? "യേശുക്രിസ്തുവിന്റെ ജീവിതവും ഉപദേശങ്ങളും"
        : "Walk through the four Gospel narratives",
      bookSlug: "john",
      chapter: 1,
    },
    {
      kicker: isMl ? "ലേഖനങ്ങൾ · ആദിമ സഭ" : "Epistles · Early Church",
      title: isMl ? "റോമർ 8" : "Romans 8",
      desc: isMl
        ? "അപ്പൊസ്തല ലേഖനങ്ങളും വെളിപ്പാടും"
        : "Apostolic teaching, grace, and hope",
      bookSlug: "romans",
      chapter: 8,
    },
  ];

  const bibleReaderCapabilities = [
    {
      title: isMl ? "സമാന്തര വായന" : "Side-by-Side Parallel Reader",
      desc: isMl
        ? "മലയാളവും (IRVMAL) ഇംഗ്ലീഷും (WEB, KJV) ഒരേ സ്ക്രീനിൽ വായിക്കുക."
        : "Read English and Malayalam verses aligned side by side across 13 versions.",
      Icon: Languages,
      action: handleOpenReader,
    },
    {
      title: isMl ? "തുടർച്ചയായ അദ്ധ്യായ ഓഡിയോ" : "Lock-Screen Chapter Audio",
      desc: isMl
        ? "ഫോൺ ലോക്ക് ചെയ്താലും തുടർച്ചയായി ബൈബിൾ ഓഡിയോ കേൾക്കാം."
        : "Continuous hands-free audio narration with media controls while locked.",
      Icon: Headphones,
      action: handleOpenReader,
    },
    {
      title: isMl ? "വേഗത്തിലുള്ള അദ്ധ്യായ തിരച്ചിൽ" : "Instant Book & Verse Jump",
      desc: isMl
        ? "66 പുസ്തകങ്ങളിലെയും ഏത് അദ്ധ്യായത്തിലേക്കും വേഗത്തിൽ കടക്കാം."
        : "Jump cleanly to any chapter across all 1,189 chapters, even offline.",
      Icon: ScrollText,
      action: () => onOpenBible(lastBook?.slug || "john", lastReading?.chapter || 1),
    },
  ];

  const liveDestinations = [
    {
      title: isMl ? "സഭാ പ്രൊജക്ഷൻ സ്ക്രീൻ" : "Audience 16:9 Display",
      desc: isMl
        ? "ഹാളിലെ വലിയ സ്ക്രീനിലേക്ക് വ്യക്തമായ മലയാളം-ഇംഗ്ലീഷ് സ്ലൈഡുകൾ."
        : "Launch a synced external window with Black, Clear, and Logo safety controls.",
      Icon: Monitor,
      tab: "cues" as const,
    },
    {
      title: isMl ? "തൽക്ഷണ ബൈബിൾ പ്രൊജക്ഷൻ" : "Instant Scripture Feed",
      desc: isMl
        ? "പ്രസംഗത്തിനിടയിൽ ഏതു വാക്യവും നിമിഷനേരംകൊണ്ട് സ്ക്രീനിൽ കാണിക്കാം."
        : "Jump straight to any Bible passage and project single or dual translations live.",
      Icon: BookOpenText,
      tab: "bible" as const,
    },
    {
      title: isMl ? "ഗാന സെറ്റ്‌ലിസ്റ്റും OBS ഫീഡും" : "Worship Setlist & OBS Overlay",
      desc: isMl
        ? "ആരാധന ഗാനങ്ങളും ലൈവ് സ്ട്രീം ലോവർ-തേർഡും ഒരുമിച്ച് നിയന്ത്രിക്കാം."
        : "Cue service song order with dedicated Lower-Third and Chroma Key broadcast views.",
      Icon: Cast,
      tab: "songs" as const,
    },
  ];

  return (
    <div className="relative isolate overflow-x-clip">
      {arkMode === "ark" && (
        <SbnArkHomepage
          key="ark-mode-ark"
          locale={locale}
          songsCounts={songsCounts}
          onSelectArkMode={onSelectArkMode}
          onResumeBible={onResumeBible}
          onOpenSbnLive={onOpenSbnLive}
        />
      )}

      {arkMode === "bible" && (
        <div
          key="ark-mode-bible"
          data-testid="ark-mode-bible-panel"
        >
            {/* 1. CENTRAL CENTERPIECE: Iconic Curved 66-Book Shelf */}
            <CurvedBibleArchiveHero
              locale={locale}
              initialBookSlug={lastReading?.bookSlug}
              onOpenBible={onOpenBible}
            />

            {/* 2. SBN BIBLE MODE — Focused Scripture Overview & Quick Reader Access */}
            <section
              aria-label={isMl ? "SBN ബൈബിൾ വായന" : "SBN Bible Reader"}
              className="mx-auto max-w-[1380px] px-4 sm:px-6 pt-8 pb-6 sm:pt-12 sm:pb-10"
            >
              <div className="max-w-3xl space-y-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1D4ED8] dark:text-[#60A5FA]">
                  {copy.eyebrow}
                </p>

                <h1
                  className={`font-display font-bold tracking-[-0.03em] text-[#0A1224] dark:text-[#F1F5FB] leading-[1.06] text-balance ${
                    isMl
                      ? "scripture-serif-ml text-3xl sm:text-4xl lg:text-5xl"
                      : "text-3xl sm:text-5xl lg:text-[3.3rem]"
                  }`}
                >
                  {copy.heroTitle}
                </h1>

                <p className="max-w-2xl text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {copy.heroSubtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    data-testid="sbn-bible-resume-btn"
                    onClick={handleOpenReader}
                    className="sbn-btn-sheen inline-flex h-11 max-w-full items-center gap-2.5 rounded-xl bg-[#0A1224] dark:bg-white px-5 text-sm font-bold text-white dark:text-[#0A1224] shadow-[0_14px_30px_-10px_rgba(10,18,36,0.45)] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer transition-all"
                  >
                    <BookOpenText
                      className="h-4 w-4 text-[#60A5FA] dark:text-[#1D4ED8] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{resumeButtonLabel}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    data-testid="sbn-bible-home-live-btn"
                    onClick={() => onOpenSbnLive("bible")}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#1D4ED8]/25 dark:border-[#60A5FA]/30 bg-white/90 dark:bg-[#0F172A]/90 px-4 text-sm font-semibold text-[#0A1224] dark:text-[#F1F5FB] shadow-xs hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] hover:bg-blue-50/70 dark:hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer transition-all"
                  >
                    <Radio
                      className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{isMl ? "SBN ലൈവ്" : "SBN Live"}</span>
                  </button>
                </div>
              </div>

              {/* Clean Unboxed Scripture Metrics */}
              <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 border-y border-slate-900/[0.08] dark:border-white/[0.09] py-4">
                <div>
                  <p className="font-display tabular-nums tracking-tight text-2xl sm:text-3xl font-bold text-[#0A1224] dark:text-white">
                    66
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {isMl ? "കാനോനിക പുസ്തകങ്ങൾ" : "Canonical Bible Books"}
                  </p>
                </div>
                <div>
                  <p className="font-display tabular-nums tracking-tight text-2xl sm:text-3xl font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                    13
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {isMl ? "ഇംഗ്ലീഷ് & മലയാളം വിവർത്തനങ്ങൾ" : "English & Malayalam Versions"}
                  </p>
                </div>
                <div>
                  <p className="font-display tabular-nums tracking-tight text-2xl sm:text-3xl font-bold text-[#0A1224] dark:text-white">
                    1,189
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {isMl ? "മുഴുവൻ അദ്ധ്യായങ്ങൾ" : "Chapters Available"}
                  </p>
                </div>
                <div>
                  <p className="font-display tabular-nums tracking-tight text-2xl sm:text-3xl font-bold text-[#0A1224] dark:text-white">
                    OT + NT
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {isMl ? "ഓഫ്‌ലൈൻ & ഓഡിയോ വായന" : "Parallel Reader & Audio"}
                  </p>
                </div>
              </div>

              {/* Direct Testament & Chapter Quick Jumps */}
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {scriptureQuickJumps.map((item) => (
                  <button
                    key={item.bookSlug}
                    type="button"
                    onClick={() => onOpenBible(item.bookSlug, item.chapter)}
                    className="glass-card group flex flex-col justify-between gap-3 rounded-2xl p-4 sm:p-5 text-left hover:border-[#1D4ED8]/50 dark:hover:border-[#60A5FA]/50 cursor-pointer transition-all"
                  >
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.kicker}
                      </p>
                      <h2 className="font-display text-lg font-bold text-[#0A1224] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
                        {item.title}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                      <span>{isMl ? "വായിക്കുക" : "Open Chapter"}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* 3. FEATURED DAILY VERSE CINEMA CARD (Exclusively Bible) */}
            <section className="mx-auto max-w-[1380px] px-4 sm:px-6 pb-8">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.44, ease: EASE_OUT }}
              >
                <DailyVerseCard
                  locale={locale}
                  entry={activeDailyVerse}
                  offset={dailyVerseOffset}
                  onNextVerse={() => setDailyVerseOffset((o) => o + 1)}
                  onResetToday={() => setDailyVerseOffset(0)}
                  onReadInFullContext={onOpenBible}
                />
              </motion.div>
            </section>

            {/* 4. BIBLE READER CAPABILITIES STRIP */}
            <section
              aria-label={isMl ? "ബൈബിൾ വായനാ സൗകര്യങ്ങൾ" : "Reader Capabilities"}
              className="mx-auto max-w-[1380px] px-4 sm:px-6 pb-12 sm:pb-16"
            >
              <div className="grid gap-4 md:grid-cols-3">
                {bibleReaderCapabilities.map(({ title, desc, Icon, action }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={action}
                    className="glass-card group flex items-start gap-4 rounded-2xl p-5 text-left hover:border-[#1D4ED8]/45 dark:hover:border-[#60A5FA]/45 cursor-pointer transition-all"
                  >
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1D4ED8]/10 dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-display text-base font-bold text-[#0A1224] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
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
      )}

      {arkMode === "songs" && (
        <div
          key="ark-mode-songs"
          data-testid="ark-mode-songs-panel"
        >
          <SbnSongsSection
            locale={locale}
            songsCounts={songsCounts}
            onOpenSongbook={onOpenSongbook}
            onOpenSongSearch={onOpenSongSearch}
            onOpenSbnLive={onOpenSbnLive}
          />
        </div>
      )}

      {arkMode === "live" && (
        <div
          key="ark-mode-live"
          data-testid="ark-mode-live-panel"
          className="pt-3 sm:pt-5 pb-12 sm:pb-16 space-y-6"
        >
            <SbnLiveShowcaseSection locale={locale} appTheme={appTheme} onOpenSbnLive={onOpenSbnLive} />

            {/* Dedicated SBN Live Output Launch Cards (Exclusively Live Features) */}
            <section
              aria-label={isMl ? "ലൈവ് പ്രൊജക്ഷൻ വിഭാഗങ്ങൾ" : "SBN Live Workflows"}
              className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6"
            >
              <div className="grid gap-4 md:grid-cols-3">
                {liveDestinations.map(({ title, desc, Icon, tab }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => onOpenSbnLive(tab)}
                    className="glass-card group flex items-start gap-4 rounded-2xl p-5 text-left hover:border-[#1D4ED8]/50 dark:hover:border-[#60A5FA]/50 cursor-pointer transition-all"
                  >
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0A1224] dark:bg-[#E4B65E] text-[#E4B65E] dark:text-[#0A1224]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-display text-base font-bold text-[#0A1224] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors">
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
      )}
    </div>
  );
}
