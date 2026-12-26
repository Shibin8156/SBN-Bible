import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { ExploreSection, Locale, NavTab } from "../types/bible";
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
import {
  CHARACTERS_DATA,
  PLACES_DATA,
  VISUAL_GALLERY,
} from "../data/encyclopedia";
import { ALL_PATTERN_STUDIES } from "../data/patterns-data";
import { DailyVerseCard, getDailyVerseEntry } from "./DailyVerseCard";
import { CurvedBibleArchiveHero } from "./CurvedBibleArchiveHero";
import { getDateSeedKey } from "../data/daily-verses";
import {
  ArrowRight,
  BookOpen,
  BookText,
  Clock,
  Compass,
  GitBranch,
  GraduationCap,
  Image as ImageIcon,
  Languages,
  Monitor,
  Music,
  Radio,
  Scale,
  Search,
} from "lucide-react";

import heroSanctuaryPavilionImg from "../assets/images/hero_sanctuary_pavilion_1795017538054.jpg";
import editorialStudyCourtyardImg from "../assets/images/editorial_study_courtyard_1795017538699.jpg";
import topicPassoverImg from "../assets/images/topic_passover_table_1794939188635.jpg";
import patternScrollImg from "../assets/images/pattern_covenant_scroll_1794939188746.jpg";
import placeSeaGalileeImg from "../assets/images/place_sea_galilee_1794761050377.jpg";
import wallpaperOliveSanctuary from "../assets/images/verse_wallpaper_olive_sanctuary_1794923876521.jpg";
import heroScrollImg from "../assets/images/hero_scroll_manuscript_1794744524575.jpg";
import placeJerusalemImg from "../assets/images/place_jerusalem_courtyard_1794744525484.jpg";
import templeReconImg from "../assets/images/reconstruction_second_temple_1794744526292.jpg";
import charKingDavidHarpImg from "../assets/images/char_king_david_harp_1794761048316.jpg";
import projectorCrossLightImg from "../assets/images/projector_cross_light_1796440009727.jpg";

interface Props {
  locale: Locale;
  onOpenBible: (bookSlug: string, chapter: number, verse?: number) => void;
  onResumeBible?: () => void;
  onOpenStudy: (refOrTopic: string) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenExplore: (section: ExploreSection) => void;
  onOpenCharacter?: (charId: string) => void;
  onOpenPlace?: (placeId: string) => void;
  onOpenSbnLive?: (tab?: "cues" | "songs" | "bible") => void;
  onSearchGlobal: (query: string) => void;
}

type DarkShowcaseTab = "characters" | "places" | "patterns" | "gallery";

const QUICK_BOOK_JUMPS = [
  { slug: "genesis", chapter: 1, labelEn: "Genesis 1", labelMl: "ഉല്പത്തി 1" },
  { slug: "psalms", chapter: 23, labelEn: "Psalm 23", labelMl: "സങ്കീ. 23" },
  { slug: "isaiah", chapter: 53, labelEn: "Isaiah 53", labelMl: "യെശ. 53" },
  { slug: "john", chapter: 4, labelEn: "John 4", labelMl: "യോഹ. 4" },
  { slug: "romans", chapter: 8, labelEn: "Romans 8", labelMl: "റോമർ 8" },
  { slug: "revelation", chapter: 21, labelEn: "Revelation 21", labelMl: "വെളി. 21" },
];

const ARCHIVE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const VIEWPORT_REVEAL = { once: true, amount: 0.08 } as const;

const VALID_TRANSLATION_IDS = new Set(TRANSLATIONS.map((t) => t.id));

export function HomeView({
  locale,
  onOpenBible,
  onResumeBible,
  onOpenStudy,
  onNavigateTab,
  onOpenExplore,
  onOpenCharacter,
  onOpenPlace,
  onOpenSbnLive,
  onSearchGlobal,
}: Props) {
  const copy = UI_COPY[locale].home;
  const [searchInput, setSearchInput] = useState("");
  const [lastReading, setLastReading] = useState<LastReadingState | null>(() =>
    loadLastReadingState(CANON_66, VALID_TRANSLATION_IDS)
  );
  const [dailyVerseOffset, setDailyVerseOffset] = useState(0);
  const [dateSeed, setDateSeed] = useState(() => getDateSeedKey());
  const [showcaseTab, setShowcaseTab] = useState<DarkShowcaseTab>("characters");

  useEffect(() => {
    let cancelled = false;
    offlineDb.readingPosition
      .get("last_position")
      .then((pos) => {
        if (cancelled || !pos) return;
        const normalized = normalizeLastReadingState(pos, CANON_66, VALID_TRANSLATION_IDS);
        if (!normalized) return;
        setLastReading((prev) =>
          !prev || normalized.updatedAt > prev.updatedAt ? normalized : prev
        );
      })
      .catch(() => {
        // Ignore IndexedDB unavailability
      });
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
          bookName: locale === "ml" ? lastBook.nameMl : lastBook.nameEn,
          chapter: lastReading.chapter,
          verse: lastReading.verse,
          primaryCode: lastPrimaryMeta?.code,
          compareCode: lastCompareMeta?.code,
          prefix: copy.continueReading,
        })
      : copy.primaryCta;
  const activeDailyVerse = getDailyVerseEntry(new Date(`${dateSeed}T12:00:00`), dailyVerseOffset);

  const featuredCharacters = ["david", "samaritan-woman", "paul", "moses"]
    .map((id) => CHARACTERS_DATA.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const featuredPlaces = ["jerusalem", "capernaum", "ephesus", "sinai"]
    .map((id) => PLACES_DATA.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const featuredPatterns = [
    {
      study: ALL_PATTERN_STUDIES.find((s) => s.id === "num-40") || ALL_PATTERN_STUDIES[0],
      imageUrl: patternScrollImg,
      imageAlt: "Brass dividers and aged Scripture scrolls illuminating recurring biblical patterns",
    },
    {
      study: ALL_PATTERN_STUDIES.find((s) => s.id === "symbol-water") || ALL_PATTERN_STUDIES[1],
      imageUrl: placeSeaGalileeImg,
      imageAlt: "Waters of the Sea of Galilee reflecting early dawn sky",
    },
    {
      study:
        ALL_PATTERN_STUDIES.find((s) => s.id === "hidden-eden-new-jerusalem") ||
        ALL_PATTERN_STUDIES[2],
      imageUrl: wallpaperOliveSanctuary,
      imageAlt: "Terraced ancient olive groves overlooking Judea hills",
    },
    {
      study:
        ALL_PATTERN_STUDIES.find((s) => s.id === "hidden-bronze-serpent") ||
        ALL_PATTERN_STUDIES[3] ||
        ALL_PATTERN_STUDIES[0],
      imageUrl: templeReconImg,
      imageAlt: "Architectural view of the Second Temple courts and colonnades",
    },
  ];

  const coreDisciplines = [
    {
      num: "01",
      titleEn: "Read Bible",
      titleMl: "ബൈബിൾ വായന",
      subtitleEn:
        lastBook && lastReading
          ? `${lastBook.nameEn} ${lastReading.chapter}${lastPrimaryMeta ? ` · ${lastPrimaryMeta.code}` : ""}`
          : "66 Books · EN & ML Side by Side",
      subtitleMl:
        lastBook && lastReading
          ? `${lastBook.nameMl} ${lastReading.chapter}${lastPrimaryMeta ? ` · ${lastPrimaryMeta.code}` : ""}`
          : "66 പുസ്തകങ്ങൾ · മലയാളവും ഇംഗ്ലീഷും",
      imageUrl: heroScrollImg,
      imageAlt: "Ancient parchment scroll and bilingual study manuscript",
      onClick: () =>
        onResumeBible
          ? onResumeBible()
          : onOpenBible(lastReading?.bookSlug || "john", lastReading?.chapter || 4),
    },
    {
      num: "02",
      titleEn: "Study Mentor",
      titleMl: "പഠന സഹായി",
      subtitleEn: "Guided Verse & Topic Study",
      subtitleMl: "ലളിതവും ആഴമുള്ളതുമായ വാക്യ പഠനം",
      imageUrl: patternScrollImg,
      imageAlt: "Brass dividers over biblical scrolls for guided study",
      onClick: () => onOpenStudy("JHN.4.14"),
    },
    {
      num: "03",
      titleEn: "Bible Atlas",
      titleMl: "ബൈബിൾ ഭൂപടം",
      subtitleEn: `${PLACES_DATA.length} Historic Locations`,
      subtitleMl: `${PLACES_DATA.length} ചരിത്ര സ്ഥലങ്ങൾ`,
      imageUrl: placeJerusalemImg,
      imageAlt: "Ancient stone steps and courtyard in Jerusalem",
      onClick: () => onNavigateTab("atlas"),
    },
    {
      num: "04",
      titleEn: "3D Sanctuary",
      titleMl: "3D സാങ്ച്വറി",
      subtitleEn: "10 Interactive Biblical Scenes",
      subtitleMl: "10 ത്രിമാന ചരിത്ര ദൃശ്യങ്ങൾ",
      imageUrl: templeReconImg,
      imageAlt: "Architectural study of the Second Temple courts",
      onClick: () => onNavigateTab("sanctuary3d"),
    },
  ];

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!searchInput.trim()) return;
    onSearchGlobal(searchInput.trim());
  }

  return (
    <div className="relative isolate overflow-x-clip">
      {/* Interactive 66-Book Curved Big Bible Archive — Positioned at Top */}
      <CurvedBibleArchiveHero
        locale={locale}
        initialBookSlug={lastReading?.bookSlug}
        onOpenBible={onOpenBible}
        onOpenStudy={onOpenStudy}
      />

      {/* BAND 1 — Architectural Split Hero Canvas ("Scripture That Feels Alive.") */}
      <section className="relative mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 pt-5 pb-5 sm:pt-7 sm:pb-7">
        <div className="grid gap-5 lg:gap-6 lg:grid-cols-12 items-stretch">
          {/* Left Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: ARCHIVE_EASE }}
            className="lg:col-span-5 flex flex-col justify-between py-1 sm:py-2 space-y-5"
          >
            <div className="space-y-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6b6257] dark:text-[#a99f92]">
                {locale === "ml"
                  ? "തിരുവെഴുത്ത് · മൂലഭാഷ · ത്രിമാന പഠനം"
                  : "SCRIPTURE · LEXICON · 3D SANCTUARY"}
              </p>

              <h1
                className={`font-display font-bold tracking-[-0.03em] text-[#1b1815] dark:text-[#f4efe6] leading-[1.04] text-balance ${
                  locale === "ml"
                    ? "scripture-serif-ml text-3xl sm:text-4xl lg:text-[2.75rem]"
                    : "text-3xl sm:text-4xl lg:text-[3rem]"
                }`}
              >
                {locale === "ml"
                  ? "ആഴത്തിൽ സംസാരിക്കുന്ന തിരുവചനം."
                  : "Scripture That Feels Alive."}
              </h1>

              <p className="max-w-md text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
                {copy.heroSubtitle}
              </p>

              <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#1b1815]/12 dark:border-white/14 bg-[#faf7f2]/80 dark:bg-white/6 p-1 max-w-full">
                <button
                  type="button"
                  onClick={() =>
                    onResumeBible
                      ? onResumeBible()
                      : onOpenBible(lastReading?.bookSlug || "john", lastReading?.chapter || 4)
                  }
                  className="inline-flex max-w-full items-center gap-2 rounded-xl bg-[#1b1815] dark:bg-[#f3efe8] pl-4 pr-1.5 py-1.5 text-xs sm:text-sm font-semibold text-[#f3efe8] dark:text-[#1b1815] shadow-sm hover:opacity-90 cursor-pointer transition-opacity"
                >
                  <span className="truncate">{resumeButtonLabel}</span>
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#f3efe8] dark:bg-[#1b1815] text-[#1b1815] dark:text-[#f3efe8]">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenStudy("JHN.4.14")}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:bg-[#eae3d7]/75 dark:hover:bg-white/10 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <GraduationCap className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                  <span>{locale === "ml" ? "പഠന സഹായി" : "Study Mentor"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateTab("songs")}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:bg-[#eae3d7]/75 dark:hover:bg-white/10 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Music className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                  <span>{locale === "ml" ? "ഗാനങ്ങൾ" : "Worship Songs"}</span>
                </button>
              </div>
            </div>

            {/* Bottom Proof Cluster */}
            <div className="flex items-center gap-4 pt-2 border-t border-[#1b1815]/10 dark:border-white/10">
              <div className="flex -space-x-2.5">
                {featuredCharacters.slice(0, 4).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      onOpenCharacter ? onOpenCharacter(c.id) : onOpenExplore("characters")
                    }
                    title={locale === "ml" ? c.nameMl : c.nameEn}
                    className="h-9 w-9 overflow-hidden rounded-full border-2 border-[#f3efe8] dark:border-[#12100e] shadow-sm hover:z-10 hover:scale-105 transition-transform cursor-pointer"
                  >
                    <img
                      src={c.imageUrl}
                      alt={c.nameEn}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
              <div className="text-xs leading-tight">
                <p className="font-semibold text-[#1b1815] dark:text-[#f4efe6] tabular-nums">
                  {locale === "ml" ? "66 പുസ്തകങ്ങൾ · 52 വ്യക്തികൾ" : "66 Books · 52 Profiles"}
                </p>
                <p className="text-[#6b6257] dark:text-[#a99f92]">
                  {locale === "ml"
                    ? "മലയാളം & ഇംഗ്ലീഷ് സമാന്തര പഠനം"
                    : "Bilingual EN & ML Study Archive"}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Sculptural Travertine Pavilion Visual + Floating Mini Preview */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: ARCHIVE_EASE }}
            className="lg:col-span-7 relative min-h-[260px] sm:min-h-[340px] lg:min-h-[380px]"
          >
            <div className="organic-arch-frame relative h-full w-full overflow-hidden border border-[#1b1815]/10 dark:border-white/12 bg-[#1c1916] shadow-[0_26px_60px_-24px_rgba(27,24,21,0.28)]">
              <img
                src={heroSanctuaryPavilionImg}
                alt="Sunlit travertine limestone and warm cedar biblical sanctuary pavilion"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#161310]/65 via-transparent to-[#161310]/15"
              />

              {/* Floating Bottom-Right Showcase Pill */}
              <button
                type="button"
                onClick={() =>
                  onOpenBible(
                    activeDailyVerse.bookSlug,
                    activeDailyVerse.chapter,
                    activeDailyVerse.verse
                  )
                }
                className="group absolute bottom-3.5 right-3.5 left-7 sm:left-auto flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-white/25 bg-[#faf7f2]/92 dark:bg-[#1c1916]/90 backdrop-blur-xl p-2 pr-2.5 shadow-xl hover:scale-[1.01] transition-transform cursor-pointer text-left"
              >
                <div className="flex items-center gap-1 shrink-0">
                  <img
                    src={topicPassoverImg}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-11 w-11 rounded-xl object-cover"
                  />
                  <img
                    src={patternScrollImg}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="hidden sm:block h-11 w-11 rounded-xl object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 pr-2">
                  <p className="text-xs font-bold text-[#1b1815] dark:text-[#f4efe6] truncate">
                    {locale === "ml" ? activeDailyVerse.refMl : activeDailyVerse.refEn}
                  </p>
                  <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92] truncate">
                    {locale === "ml" ? activeDailyVerse.themeMl : activeDailyVerse.themeEn}
                  </p>
                </div>
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815] group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Worship Songs Archive Banner (Reading & Browsing) */}
      <section className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 pt-1 pb-3 sm:pt-2 sm:pb-4">
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.42, ease: ARCHIVE_EASE }}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.995 }}
          onClick={() => onNavigateTab("songs")}
          className="group relative w-full overflow-hidden rounded-[26px] border border-[#c7a46b]/30 bg-[#1c1916] text-left text-[#f4efe6] shadow-[0_24px_54px_-22px_rgba(27,24,21,0.45)] hover:border-[#c7a46b]/65 transition-colors cursor-pointer"
        >
          {/* Transparent Background Worship Image */}
          <img
            src={charKingDavidHarpImg}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35 transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14110e]/95 via-[#181411]/82 to-[#181411]/48"
          />

          <div className="relative z-10 grid gap-4 lg:grid-cols-12 items-center px-5 py-5 sm:px-8 sm:py-6">
            <div className="lg:col-span-8 space-y-2 min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c7a46b]">
                <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {locale === "ml" ? "ആരാധനാ ഗാനശേഖരം" : "WORSHIP SONGBOOK"}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f4efe6] leading-tight text-balance">
                {locale === "ml"
                  ? "ക്രിസ്തീയ ഗാനങ്ങളും വരികളും"
                  : "Church Worship Songbook"}
              </h2>
              <p className="max-w-2xl text-xs sm:text-sm text-[#d6cec2] leading-relaxed">
                {locale === "ml"
                  ? "4,936 മലയാളം, സൺഡേ സ്കൂൾ, ഇംഗ്ലീഷ് ക്രിസ്തീയ ഗാനങ്ങളുടെ വരികൾ വായിക്കുകയും തിരയുകയും സൂക്ഷിക്കുകയും ചെയ്യുക."
                  : "Read, search, and bookmark 4,936 curated Malayalam, Sunday School, and English worship lyrics."}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 font-mono-tabular text-[11px] text-[#c7bfb4]">
                <span>{locale === "ml" ? "മലയാളം · 4,785" : "Malayalam · 4,785"}</span>
                <span aria-hidden="true" className="text-[#8e8477]">·</span>
                <span>{locale === "ml" ? "സൺഡേ സ്കൂൾ · 128" : "Sunday School · 128"}</span>
                <span aria-hidden="true" className="text-[#8e8477]">·</span>
                <span>{locale === "ml" ? "ഇംഗ്ലീഷ് · 23" : "English · 23"}</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end">
              <span className="inline-flex items-center gap-3 rounded-full bg-[#f3efe8] pl-5 pr-1.5 py-2 text-xs sm:text-sm font-semibold text-[#1b1815] shadow-md group-hover:bg-[#f2d98d] transition-colors whitespace-nowrap">
                <span>{locale === "ml" ? "ഗാനങ്ങൾ തുറക്കുക" : "Open Songs"}</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1b1815] text-[#f3efe8] group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </span>
            </div>
          </div>
        </motion.button>
      </section>

      {/* Dedicated SBN Live Banner — Unified Bible & Song Projection */}
      {onOpenSbnLive && (
        <section className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 pb-4 sm:pb-5">
          <motion.div
            data-testid="sbn-live-home-banner"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_REVEAL}
            transition={{ duration: 0.42, ease: ARCHIVE_EASE }}
            className="group relative rounded-[26px] border border-[#d4b47b]/30 bg-[#12100d] text-[#f4efe6] shadow-[0_24px_56px_-22px_rgba(18,16,13,0.58)] overflow-hidden"
          >
            {/* Atmospheric sanctuary light backdrop matching the real projector theme */}
            <img
              src={projectorCrossLightImg}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-32 transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0e0c0a]/96 via-[#120f0c]/88 to-[#120f0c]/72"
            />

            <div className="relative z-10 grid gap-6 lg:grid-cols-12 items-center px-5 py-6 sm:px-8 sm:py-7">
              {/* Left Copy & Clear Action Hierarchy */}
              <div className="lg:col-span-7 space-y-3 min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4b47b]">
                  <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{locale === "ml" ? "സഭാ പ്രൊജക്ഷൻ സ്റ്റുഡിയോ" : "SBN Live Studio"}</span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#faf6ef] leading-[1.12] text-balance">
                  {locale === "ml"
                    ? "ബൈബിളും ഗാനങ്ങളും ഒരേ സ്ക്രീനിൽ പ്രൊജക്ട് ചെയ്യുക"
                    : "Project Bible & Songs Together"}
                </h2>

                <p className="max-w-xl text-xs sm:text-sm text-[#d4cbc0] leading-relaxed">
                  {locale === "ml"
                    ? "പ്രേക്ഷകർക്കും സ്റ്റേജിനും ലൈവ് സ്ട്രീമിനും വേണ്ടിയുള്ള ശാന്തവും എളുപ്പവുമായ പ്രൊജക്ടർ കൺസോൾ — ഫോൺ റിമോട്ട് സൗകര്യത്തോടെ."
                    : "A calm, unified church projection console for Audience, Stage Monitor, and OBS livestream — controlled live from your laptop or phone."}
                </p>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tabular text-[11px] text-[#b7ada0]">
                  <span className="whitespace-nowrap">{locale === "ml" ? "66 ബൈബിൾ പുസ്തകങ്ങൾ" : "66 Bible Books"}</span>
                  <span aria-hidden="true" className="text-[#72685b]">·</span>
                  <span className="whitespace-nowrap">{locale === "ml" ? "4,936 ഗാനങ്ങൾ" : "4,936 Songs"}</span>
                  <span aria-hidden="true" className="hidden sm:inline text-[#72685b]">·</span>
                  <span className="whitespace-nowrap">{locale === "ml" ? "3 ഔട്ട്പുട്ടുകൾ + റിമോട്ട്" : "3 Outputs + Phone Remote"}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
                  <button
                    type="button"
                    data-testid="sbn-live-home-open-btn"
                    onClick={() => onOpenSbnLive("cues")}
                    className="inline-flex items-center gap-2.5 rounded-full bg-[#d4b47b] pl-5 pr-2 py-2 text-xs sm:text-sm font-bold text-[#14100b] shadow-md hover:bg-[#e5c997] whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <span>{locale === "ml" ? "SBN ലൈവ് തുറക്കുക" : "Open SBN Live"}</span>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#14100b] text-[#d4b47b]">
                      <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="sbn-live-home-bible-btn"
                      onClick={() => onOpenSbnLive("bible")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-[#f4efe6] hover:border-[#d4b47b]/75 hover:bg-[#d4b47b]/14 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                      <span>{locale === "ml" ? "ബൈബിൾ" : "Project Bible"}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="sbn-live-home-songs-btn"
                      onClick={() => onOpenSbnLive("songs")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-[#f4efe6] hover:border-[#d4b47b]/75 hover:bg-[#d4b47b]/14 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <Music className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                      <span>{locale === "ml" ? "ഗാനങ്ങൾ" : "Project Songs"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Interactive 16:9 Stage Preview Frame */}
              <div className="lg:col-span-5">
                <button
                  type="button"
                  onClick={() => onOpenSbnLive("cues")}
                  aria-label={locale === "ml" ? "SBN ലൈവ് പ്രൊജക്ടർ തുറക്കുക" : "Launch SBN Live Studio"}
                  className="group/screen relative block w-full text-left rounded-2xl border border-[#d4b47b]/35 bg-[#090807] p-1.5 shadow-[0_20px_44px_-16px_rgba(0,0,0,0.75)] hover:border-[#d4b47b]/75 transition-colors cursor-pointer"
                >
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#0e0b08]">
                    <img
                      src={projectorCrossLightImg}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover opacity-65 transition-transform duration-700 ease-out group-hover/screen:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/30"
                    />
                    <div className="absolute inset-x-4 inset-y-3 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-[10px] font-mono-tabular uppercase tracking-[0.16em]">
                        <span className="text-emerald-300 font-semibold">Live Preview</span>
                        <span className="text-[#e7dfd3]/80">16:9 Stage</span>
                      </div>
                      <div className="space-y-1 text-center px-1">
                        <p className="scripture-ml text-xs sm:text-sm font-semibold text-[#faf6ef] leading-relaxed drop-shadow-sm">
                          “യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്കു കുറവുണ്ടാകയില്ല.”
                        </p>
                        <p className="text-[11px] text-[#e7dfd3]/85 font-medium">
                          The Lord is my shepherd; I shall not want.
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#d4b47b] font-medium">
                        <span>{locale === "ml" ? "സങ്കീർത്തനങ്ങൾ 23:1" : "Psalm 23:1"}</span>
                        <span className="text-[#e7dfd3]/70">Audience · Stage · OBS</span>
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </motion.div>
        </section>
      )}

      {/* Featured Verse Wallpaper Card — Positioned Above Explore Modules */}
      <section className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 pt-1 pb-4 sm:pt-2 sm:pb-5">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.45, ease: ARCHIVE_EASE }}
        >
          <DailyVerseCard
            locale={locale}
            entry={activeDailyVerse}
            offset={dailyVerseOffset}
            onNextVerse={() => setDailyVerseOffset((o) => o + 1)}
            onResetToday={() => setDailyVerseOffset(0)}
            onReadInFullContext={onOpenBible}
            onStudyPassage={onOpenStudy}
          />
        </motion.div>
      </section>

      {/* BAND 2 — Light Travertine Band: "From Text to Understanding." (01–04 Sculptural Modules) */}
      <section className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 pt-4 pb-8 sm:pt-5 sm:pb-10 space-y-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.45, ease: ARCHIVE_EASE }}
          className="grid gap-4 lg:grid-cols-12 items-end"
        >
          <div className="lg:col-span-5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6b6257] dark:text-[#a99f92]">
              {locale === "ml" ? "പഠന വിഭാഗങ്ങൾ" : "EXPLORE MODULES"}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1b1815] dark:text-[#f4efe6] leading-tight text-balance">
              {locale === "ml"
                ? "തിരുവെഴുത്തിൽ നിന്ന് ഉൾക്കാഴ്ചയിലേക്ക്."
                : "From Text to Understanding."}
            </h2>
          </div>

          <p className="lg:col-span-4 text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
            {locale === "ml"
              ? "സമാന്തര ബൈബിൾ വായന, ത്രിമാന നിർമ്മിതികൾ, വേദപുസ്തക മാതൃകകൾ, ചരിത്ര ഭൂപടങ്ങൾ എന്നിവ ഒരൊറ്റ ശേഖരത്തിൽ."
              : "Bilingual parallel reading, interactive 3D sanctuary scenes, thematic scriptural patterns, and historical geography tailored for deep study."}
          </p>

          <div className="lg:col-span-3 flex lg:justify-end">
            <button
              type="button"
              onClick={() => onOpenExplore("books")}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#1b1815]/16 dark:border-white/16 bg-[#faf7f2] dark:bg-[#1c1916] pl-3.5 pr-1 py-1 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors whitespace-nowrap"
            >
              <span>{locale === "ml" ? "എല്ലാം തുറക്കുക" : "Open Explore"}</span>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815]">
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>
        </motion.div>

        <div className="grid gap-3.5 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {coreDisciplines.map((item, idx) => (
            <motion.button
              key={item.num}
              type="button"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_REVEAL}
              transition={{ duration: 0.4, delay: idx * 0.05, ease: ARCHIVE_EASE }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
              onClick={item.onClick}
              className="group rounded-[20px] border border-[#1b1815]/8 dark:border-white/10 bg-[#eae3d7]/75 dark:bg-[#1c1916]/80 p-2.5 text-left transition-colors hover:border-[#9a743b]/55 dark:hover:border-[#d4b47b]/55 cursor-pointer flex flex-col justify-between"
            >
              <div className="organic-wave-thumb relative h-36 w-full overflow-hidden bg-[#1c1916]">
                <img
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>

              <div className="pt-2.5 pb-0.5 px-1 flex items-end justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-mono-tabular text-[11px] font-semibold text-[#6b6257] dark:text-[#a99f92]">
                    {item.num}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#1b1815] dark:text-[#f4efe6] truncate">
                    {locale === "ml" ? item.titleMl : item.titleEn}
                  </h3>
                  <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92] truncate">
                    {locale === "ml" ? item.subtitleMl : item.subtitleEn}
                  </p>
                </div>

                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#1b1815]/12 dark:border-white/14 bg-[#faf7f2] dark:bg-[#26221d] text-[#1b1815] dark:text-[#f4efe6] group-hover:bg-[#1b1815] group-hover:text-[#f3efe8] dark:group-hover:bg-[#f3efe8] dark:group-hover:text-[#1b1815] transition-colors">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* BAND 3 — Deep Espresso-Charcoal Band: "Real Places. Real Stories." (Characters, Places, Patterns & Gallery) */}
      <section className="bg-[#1c1916] text-[#f4efe6] py-8 sm:py-10 border-y border-white/10">
        <div className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 space-y-5">
          <div className="grid gap-5 lg:gap-6 lg:grid-cols-12 items-center">
            {/* Left Intro & Filter Column */}
            <div className="lg:col-span-4 space-y-4">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c7a46b]">
                  {locale === "ml" ? "തിരഞ്ഞെടുത്ത ശേഖരം" : "CURATED ARCHIVES"}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f4efe6] leading-tight text-balance">
                  {locale === "ml"
                    ? "യഥാർത്ഥ സ്ഥലങ്ങൾ. യഥാർത്ഥ ചരിത്രം."
                    : "Real Places. Real Stories."}
                </h2>
                <p className="text-xs sm:text-sm text-[#c7bfb4] leading-relaxed">
                  {locale === "ml"
                    ? "ബൈബിൾ വ്യക്തിത്വങ്ങൾ, ചരിത്ര നഗരങ്ങൾ, വേദപുസ്തക മാതൃകകൾ, പുരാവസ്തു ചിത്രങ്ങൾ എന്നിവ പര്യവേക്ഷണം ചെയ്യുക."
                    : "Walk through verified biblical biographies, archaeological locations, cross-testament patterns, and museum-grade visual plates."}
                </p>
              </div>

              {/* Interactive Archive Switcher */}
              <div
                role="tablist"
                aria-label="Archive spotlight categories"
                className="flex flex-wrap gap-1.5"
              >
                {(
                  [
                    {
                      id: "characters" as const,
                      en: "People",
                      ml: "വ്യക്തികൾ",
                    },
                    {
                      id: "places" as const,
                      en: "Places",
                      ml: "സ്ഥലങ്ങൾ",
                    },
                    {
                      id: "patterns" as const,
                      en: "Patterns",
                      ml: "മാതൃകകൾ",
                    },
                    {
                      id: "gallery" as const,
                      en: "Gallery",
                      ml: "ഗാലറി",
                    },
                  ] as const
                ).map((tab) => {
                  const active = showcaseTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setShowcaseTab(tab.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-[#f3efe8] text-[#1b1815]"
                          : "border border-white/15 bg-white/5 text-[#d6cec2] hover:border-[#c7a46b] hover:text-white"
                      }`}
                    >
                      {locale === "ml" ? tab.ml : tab.en}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  onOpenExplore(showcaseTab === "gallery" ? "visuals" : showcaseTab)
                }
                className="inline-flex items-center gap-3 rounded-full bg-[#f3efe8] pl-5 pr-1.5 py-1.5 text-xs font-semibold text-[#1b1815] hover:opacity-90 cursor-pointer transition-opacity whitespace-nowrap"
              >
                <span>
                  {locale === "ml" ? "പൂർണ്ണ ശേഖരം കാണുക" : "View Full Archive"}
                </span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1b1815] text-[#f3efe8]">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            </div>

            {/* Right 4-Card Portrait Showcase Grid */}
            <div className="lg:col-span-8 grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              {showcaseTab === "characters" &&
                featuredCharacters.map((char) => (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() =>
                      onOpenCharacter ? onOpenCharacter(char.id) : onOpenExplore("characters")
                    }
                    className="group relative h-60 sm:h-64 overflow-hidden rounded-2xl border border-white/10 bg-[#26221d] text-left cursor-pointer"
                  >
                    <img
                      src={char.imageUrl}
                      alt={char.imageAltEn}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-white truncate">
                          {locale === "ml" ? char.nameMl : char.nameEn}
                        </h3>
                        <p className="text-[11px] text-[#d6cec2] truncate">
                          {char.testament} · {char.period}
                        </p>
                      </div>
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#1b1815] group-hover:bg-[#f2d98d] transition-colors">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}

              {showcaseTab === "places" &&
                featuredPlaces.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => (onOpenPlace ? onOpenPlace(place.id) : onNavigateTab("atlas"))}
                    className="group relative h-60 sm:h-64 overflow-hidden rounded-2xl border border-white/10 bg-[#26221d] text-left cursor-pointer"
                  >
                    <img
                      src={place.imageUrl}
                      alt={place.imageAltEn}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-white truncate">
                          {locale === "ml" ? place.ancientNameMl : place.ancientNameEn}
                        </h3>
                        <p className="font-mono-tabular text-[11px] text-[#d6cec2] truncate">
                          {place.lat.toFixed(2)}°N, {place.lon.toFixed(2)}°E
                        </p>
                      </div>
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#1b1815] group-hover:bg-[#f2d98d] transition-colors">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}

              {showcaseTab === "patterns" &&
                featuredPatterns.map(({ study, imageUrl, imageAlt }) => (
                  <button
                    key={study.id}
                    type="button"
                    onClick={() => onOpenExplore("patterns")}
                    className="group relative h-60 sm:h-64 overflow-hidden rounded-2xl border border-white/10 bg-[#26221d] text-left cursor-pointer"
                  >
                    <img
                      src={imageUrl}
                      alt={imageAlt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-white truncate">
                          {locale === "ml"
                            ? study.introduction.titleMl
                            : study.introduction.titleEn}
                        </h3>
                        <p className="text-[11px] text-[#d6cec2] truncate">
                          {study.testamentScope} · {study.introduction.mainPassageRef}
                        </p>
                      </div>
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#1b1815] group-hover:bg-[#f2d98d] transition-colors">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}

              {showcaseTab === "gallery" &&
                VISUAL_GALLERY.slice(0, 4).map((plate) => (
                  <button
                    key={plate.id}
                    type="button"
                    onClick={() => onOpenExplore("visuals")}
                    className="group relative h-60 sm:h-64 overflow-hidden rounded-2xl border border-white/10 bg-[#26221d] text-left cursor-pointer"
                  >
                    <img
                      src={plate.imageUrl}
                      alt={plate.titleEn}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-white truncate">
                          {locale === "ml" ? plate.titleMl : plate.titleEn}
                        </h3>
                        <p className="text-[11px] text-[#d6cec2] truncate">
                          {plate.classification} · {plate.relatedPlaceOrRef}
                        </p>
                      </div>
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#1b1815] group-hover:bg-[#f2d98d] transition-colors">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4 — Clean About Split + 4 Simple Reference Tools */}
      <section className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 py-7 sm:py-9 space-y-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.45, ease: ARCHIVE_EASE }}
          className="grid gap-5 lg:gap-6 lg:grid-cols-12 items-center"
        >
          <div className="lg:col-span-5">
            <div className="organic-arch-frame overflow-hidden border border-[#1b1815]/10 dark:border-white/12 shadow-lg h-48 sm:h-56">
              <img
                src={editorialStudyCourtyardImg}
                alt="Sunlit travertine study room opening onto ancient olive trees"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#6b6257] dark:text-[#a99f92]">
              {locale === "ml" ? "ദൈനംദിന പഠനശൈലി" : "DAILY STUDY & HERITAGE"}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1b1815] dark:text-[#f4efe6] leading-tight text-balance">
              {locale === "ml"
                ? "ഓരോ ദിവസവും വ്യക്തമായ വചനപഠനം."
                : "Studying With Clarity Every Day."}
            </h2>
            <p className="text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
              {locale === "ml"
                ? "മലയാളം-ഇംഗ്ലീഷ് സമാന്തര വായന, മൂലഭാഷാ പദങ്ങൾ, ചരിത്ര കാലരേഖ, ബൈബിൾ അളവുകൾ എന്നിവ ഒരൊറ്റ ശാന്തമായ വേദിയിൽ."
                : "Bilingual Bible reading, Hebrew and Greek word roots, timelines, and measurements brought together in one calm study space."}
            </p>
          </div>

          <div className="lg:col-span-3 grid grid-cols-3 lg:grid-cols-1 gap-3 lg:border-l lg:border-[#1b1815]/10 dark:lg:border-white/10 lg:pl-6">
            <div>
              <p className="font-display font-mono-tabular text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
                66
              </p>
              <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                {locale === "ml" ? "ബൈബിൾ പുസ്തകങ്ങൾ (EN & ML)" : "Bible Books (EN & ML)"}
              </p>
            </div>
            <div>
              <p className="font-display font-mono-tabular text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
                {ALL_PATTERN_STUDIES.length}+
              </p>
              <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                {locale === "ml" ? "മാതൃകാ പഠനങ്ങൾ" : "Pattern Studies"}
              </p>
            </div>
            <div>
              <p className="font-display font-mono-tabular text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
                {PLACES_DATA.length}+
              </p>
              <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                {locale === "ml" ? "ഭൂപട ചരിത്ര സ്ഥലങ്ങൾ" : "Atlas Sites"}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Clean 4-Item Reference Strip */}
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onOpenExplore("languages")}
            className="glass-card rounded-2xl p-3.5 text-left hover:border-[#9a743b]/60 transition-colors cursor-pointer space-y-1.5 group"
          >
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eae3d7] dark:bg-white/10 text-[#9a743b] dark:text-[#d4b47b]">
              <Languages className="h-4 w-4" aria-hidden="true" />
            </div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml" ? "മൂലഭാഷാ നിഘണ്ടു" : "Original Words"}
            </h3>
            <p className="text-xs text-[#574f46] dark:text-[#c7bfb4] leading-snug">
              {locale === "ml"
                ? "ഹീബ്രു, ഗ്രീക്ക് വാക്കുകളുടെ അർത്ഥം."
                : "Explore Hebrew & Greek word meanings."}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenExplore("timeline")}
            className="glass-card rounded-2xl p-3.5 text-left hover:border-[#9a743b]/60 transition-colors cursor-pointer space-y-1.5 group"
          >
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eae3d7] dark:bg-white/10 text-[#9a743b] dark:text-[#d4b47b]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml" ? "ചരിത്ര കാലരേഖ" : "Biblical Timeline"}
            </h3>
            <p className="text-xs text-[#574f46] dark:text-[#c7bfb4] leading-snug">
              {locale === "ml"
                ? "സൃഷ്ടി മുതൽ ആദിമ സഭ വരെയുള്ള കാലക്രമം."
                : "Walk through events from Creation to Acts."}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenExplore("topics")}
            className="glass-card rounded-2xl p-3.5 text-left hover:border-[#9a743b]/60 transition-colors cursor-pointer space-y-1.5 group"
          >
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eae3d7] dark:bg-white/10 text-[#9a743b] dark:text-[#d4b47b]">
              <BookText className="h-4 w-4" aria-hidden="true" />
            </div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml" ? "വിഷയങ്ങളും ആചാരങ്ങളും" : "Topics & Customs"}
            </h3>
            <p className="text-xs text-[#574f46] dark:text-[#c7bfb4] leading-snug">
              {locale === "ml"
                ? "ബൈബിൾ പാരമ്പര്യങ്ങളും ഉപദേശങ്ങളും."
                : "Understand biblical culture, feasts, and themes."}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab("measurements")}
            className="glass-card rounded-2xl p-3.5 text-left hover:border-[#9a743b]/60 transition-colors cursor-pointer space-y-1.5 group"
          >
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#eae3d7] dark:bg-white/10 text-[#9a743b] dark:text-[#d4b47b]">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml" ? "ബൈബിൾ അളവുകൾ" : "Measurements"}
            </h3>
            <p className="text-xs text-[#574f46] dark:text-[#c7bfb4] leading-snug">
              {locale === "ml"
                ? "മുഴം, ശെക്കേൽ എന്നിവയുടെ ആധുനിക തുല്യത."
                : "Convert cubits, weights, and coins instantly."}
            </p>
          </button>
        </div>
      </section>

      {/* BAND 5 — Deep Espresso-Stone Interactive Search & Quick Jump Band ("Begin Your Next Study.") */}
      <section className="relative overflow-hidden bg-[#171411] text-[#f4efe6] py-8 sm:py-10">
        <img
          src={templeReconImg}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#141210]/92 via-[#171411]/82 to-[#141210]/94"
        />

        <div className="relative z-10 mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 grid gap-5 lg:gap-6 lg:grid-cols-12 items-center">
          {/* Left Headline */}
          <div className="lg:col-span-4 space-y-2.5">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f4efe6] leading-tight text-balance">
              {locale === "ml"
                ? "അടുത്ത പഠനം ആരംഭിക്കാം."
                : "Begin Your Next Study."}
            </h2>
            <p className="text-xs sm:text-sm text-[#c7bfb4] leading-relaxed">
              {locale === "ml"
                ? "ഏതെങ്കിലും വാക്യമോ വ്യക്തിയോ സ്ഥലമോ തിരയുക, അല്ലെങ്കിൽ പ്രിയപ്പെട്ട അധ്യായങ്ങളിലേക്ക് നേരിട്ട് പോകുക."
                : "Search verses, biblical figures, places, or launch an inductive study across both Testaments."}
            </p>
          </div>

          {/* Center Frosted Smoked-Glass Search & Quick Book Jumps */}
          <div className="lg:col-span-5 space-y-3">
            <form onSubmit={handleSearchSubmit} className="space-y-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#a99f92]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full rounded-2xl border border-white/15 bg-white/10 backdrop-blur-xl pl-11 pr-4 py-3.5 text-sm text-[#f4efe6] placeholder:text-[#a99f92] focus:border-[#c7a46b] focus:outline-none transition-colors"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_BOOK_JUMPS.map((jump) => (
                    <button
                      key={jump.slug + jump.chapter}
                      type="button"
                      onClick={() => onOpenBible(jump.slug, jump.chapter)}
                      className="rounded-full border border-white/14 bg-white/8 px-3 py-1 text-[11px] font-medium text-[#e7dfd3] hover:border-[#c7a46b] hover:text-white cursor-pointer transition-colors"
                    >
                      {locale === "ml" ? jump.labelMl : jump.labelEn}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f3efe8] pl-4 pr-1.5 py-2 sm:py-1.5 text-xs font-semibold text-[#1b1815] hover:opacity-90 cursor-pointer transition-opacity whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <span>{locale === "ml" ? "തിരയുക" : "Search Archive"}</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1b1815] text-[#f3efe8]">
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Direct Links */}
          <div className="lg:col-span-3 space-y-2.5 text-xs lg:pl-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a99f92]">
              {locale === "ml" ? "നേരിട്ട് തുറക്കുക" : "OR EXPLORE DIRECTLY"}
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onNavigateTab("songs")}
                className="flex items-center gap-2.5 text-[#f4efe6] hover:text-[#d4b47b] transition-colors cursor-pointer"
              >
                <Music className="h-4 w-4 text-[#c7a46b]" aria-hidden="true" />
                <span>
                  {locale === "ml"
                    ? "ആരാധനാ ഗാനങ്ങൾ (4,936)"
                    : "Worship Songbook (4,936)"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenStudy("JHN.4.14")}
                className="flex items-center gap-2.5 text-[#f4efe6] hover:text-[#d4b47b] transition-colors cursor-pointer"
              >
                <GraduationCap className="h-4 w-4 text-[#c7a46b]" aria-hidden="true" />
                <span>{locale === "ml" ? "ബൈബിൾ പഠന സഹായി" : "Bible Study Mentor"}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenExplore("crossrefs")}
                className="flex items-center gap-2.5 text-[#f4efe6] hover:text-[#d4b47b] transition-colors cursor-pointer"
              >
                <GitBranch className="h-4 w-4 text-[#c7a46b]" aria-hidden="true" />
                <span>{locale === "ml" ? "സമാന്തര വാക്യങ്ങൾ" : "Cross-References Matrix"}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenExplore("visuals")}
                className="flex items-center gap-2.5 text-[#f4efe6] hover:text-[#d4b47b] transition-colors cursor-pointer"
              >
                <ImageIcon className="h-4 w-4 text-[#c7a46b]" aria-hidden="true" />
                <span>
                  {locale === "ml"
                    ? `ദൃശ്യ ഗാലറി (${VISUAL_GALLERY.length})`
                    : `Visual Gallery (${VISUAL_GALLERY.length} Plates)`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("library")}
                className="flex items-center gap-2.5 text-[#f4efe6] hover:text-[#d4b47b] transition-colors cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#c7a46b]" aria-hidden="true" />
                <span>{locale === "ml" ? "വ്യക്തിഗത ലൈബ്രറി" : "Personal Offline Library"}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
