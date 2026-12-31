/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Languages, Moon, Sun } from "lucide-react";
import type { ExploreSection, Locale, NavTab, ThemeMode } from "./types/bible";
import type { ReturnPassageContext } from "./types/measurements";
import { UI_COPY } from "./data/i18n";
import { CANON_66, TRANSLATIONS } from "./data/canon";
import { offlineDb } from "./lib/offline-db";
import {
  DEFAULT_PRIMARY_TRANSLATION_ID,
  DEFAULT_READING_BOOK_SLUG,
  DEFAULT_READING_CHAPTER,
  LAST_READING_STATE_STORAGE_KEY,
  loadLastReadingState,
  normalizeLastReadingState,
  saveLastReadingState,
} from "./lib/reader-helpers";
import { AppHeader } from "./components/AppHeader";
import { HomeView } from "./components/HomeView";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { lazyWithRetry, retryDynamicImport } from "./lib/lazy-import";

const loadBibleReaderModule = () => import("./components/BibleReaderView");

const BibleReaderView = lazyWithRetry(loadBibleReaderModule, (m) => m.BibleReaderView);
const StudyMentorView = lazyWithRetry(
  () => import("./components/StudyMentorView"),
  (m) => m.StudyMentorView
);
const ExploreView = lazyWithRetry(
  () => import("./components/ExploreView"),
  (m) => m.ExploreView
);
const BibleAtlasView = lazyWithRetry(
  () => import("./components/BibleAtlasView"),
  (m) => m.BibleAtlasView
);
const BiblicalMeasurementsView = lazyWithRetry(
  () => import("./components/BiblicalMeasurementsView"),
  (m) => m.BiblicalMeasurementsView
);
const SacredSanctuary3DView = lazyWithRetry(
  () => import("./components/SacredSanctuary3DView"),
  (m) => m.SacredSanctuary3DView
);
const SongsView = lazyWithRetry(
  () => import("./components/SongsView"),
  (m) => m.SongsView
);
const ProjectorScreen = lazyWithRetry(
  () => import("./components/ProjectorScreen"),
  (m) => m.ProjectorScreen
);
const RemoteControllerView = lazyWithRetry(
  () => import("./components/RemoteControllerView"),
  (m) => m.RemoteControllerView
);
const LibraryView = lazyWithRetry(
  () => import("./components/LibraryView"),
  (m) => m.LibraryView
);
const WorshipProjectorStudio = lazyWithRetry(
  () => import("./components/WorshipProjectorStudio"),
  (m) => m.WorshipProjectorStudio
);
import {
  resolveActiveArkMode,
  type ArkMode,
} from "./lib/ark-nav";
import type { InitialProjectorScripture } from "./components/WorshipProjectorStudio";
import {
  type SongsNavCounts,
  type SongsNavSection,
} from "./lib/songs-nav";
import type { SongSummary } from "./types/songs";
import {
  addSongToSetlist,
  loadWorshipSetlist,
  moveSetlistSong,
  removeSongFromSetlist,
  saveWorshipSetlist,
} from "./lib/projector-sync";
import { useMalayalamFont } from "./hooks/useMalayalamFont";
import { loadSongsPreferences } from "./lib/songs-settings";
import {
  getThemeColorHex,
  getToggledThemePreference,
  parseThemePreference,
  resolveEffectiveTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "./lib/theme-helpers";

const VALID_TRANSLATION_IDS = new Set(TRANSLATIONS.map((t) => t.id));

function getInitialSongsCounts(): SongsNavCounts {
  try {
    const rawSaved = localStorage.getItem("sbn_song_favorites_v1");
    const parsedSaved = rawSaved ? JSON.parse(rawSaved) : [];
    const savedCount = Array.isArray(parsedSaved)
      ? parsedSaved.filter((n) => typeof n === "number" && Number.isFinite(n)).length
      : 0;
    const allowed = new Set(["malayalam", "sunday-school", "english"]);
    const setlistCount = loadWorshipSetlist().filter((s) => allowed.has(s.category)).length;
    return { savedCount, setlistCount };
  } catch {
    return { savedCount: 0, setlistCount: 0 };
  }
}

export default function App() {
  useMalayalamFont();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void retryDynamicImport(loadBibleReaderModule, {
        retryDelaysMs: [400],
        onPermanentDynamicError: () => false,
      }).catch(() => {});
    }, 900);
    return () => window.clearTimeout(timer);
  }, []);
  const isProjectorWindow =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("projector") === "1";
  const isRemoteWindow =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("remote") === "1";

  const [locale, setLocale] = useState<Locale>("en");
  const [themePreference, setThemePreference] = useState<ThemePreference>(() => {
    try {
      return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      return "system";
    }
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false
  );
  const theme: ThemeMode = resolveEffectiveTheme(themePreference, systemPrefersDark);
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [homeArkMode, setHomeArkMode] = useState<ArkMode>("ark");
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Reader location (restored synchronously from last saved reading state — never resets to John 4)
  const [initialReading] = useState(() =>
    loadLastReadingState(CANON_66, VALID_TRANSLATION_IDS)
  );
  const [readerBookSlug, setReaderBookSlug] = useState(
    () => initialReading?.bookSlug || DEFAULT_READING_BOOK_SLUG
  );
  const [readerChapter, setReaderChapter] = useState(
    () => initialReading?.chapter || DEFAULT_READING_CHAPTER
  );
  const [highlightVerse, setHighlightVerse] = useState<number | undefined>(undefined);
  const [resumeVerse, setResumeVerse] = useState<number | undefined>(
    () => (initialReading && initialReading.verse > 1 ? initialReading.verse : undefined)
  );

  // Study Mentor prefill
  const [studyRef, setStudyRef] = useState("JHN.4.14");
  const [studyTranslation, setStudyTranslation] = useState(
    () => initialReading?.primaryId || DEFAULT_PRIMARY_TRANSLATION_ID
  );

  // Explore & Atlas cross-linked profile state
  const [exploreSection, setExploreSection] = useState<ExploreSection>("books");
  const [exploreVerseKey, setExploreVerseKey] = useState<string | undefined>(undefined);
  const [exploreCharId, setExploreCharId] = useState<string>("samaritan-woman");
  const [explorePlaceId, setExplorePlaceId] = useState<string>("sychar");
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [selectedMeasurementId, setSelectedMeasurementId] = useState<string>("common-cubit");
  const [measurementReturnPassage, setMeasurementReturnPassage] =
    useState<ReturnPassageContext | null>(null);

  // Songs pillar navigation & search overlay trigger
  const [songsNavSection, setSongsNavSection] = useState<SongsNavSection>(() =>
    loadSongsPreferences().defaultCategory
  );
  const [requestedSong, setRequestedSong] = useState<{ id: number; nonce: number } | null>(
    null
  );
  const [songsSearchNonce, setSongsSearchNonce] = useState(0);
  const [songsCounts, setSongsCounts] = useState<SongsNavCounts>(() => getInitialSongsCounts());
  const activeArkMode = resolveActiveArkMode(activeTab, homeArkMode);
  const [readerChromeHidden, setReaderChromeHidden] = useState(false);

  // Global SBN Live Studio Launcher (Bible & Song Projection)
  const [sbnLiveOpen, setSbnLiveOpen] = useState(false);
  const [sbnLiveInitialTab, setSbnLiveInitialTab] = useState<"cues" | "songs" | "bible">("cues");
  const [sbnLiveInitialScripture, setSbnLiveInitialScripture] =
    useState<InitialProjectorScripture | null>(null);
  const [sbnLiveSetlist, setSbnLiveSetlist] = useState<SongSummary[]>(() => loadWorshipSetlist());

  function handleOpenSbnLive(tab: "cues" | "songs" | "bible" = "cues") {
    setSbnLiveSetlist(loadWorshipSetlist());
    setSbnLiveInitialScripture(null);
    setSbnLiveInitialTab(tab);
    setSbnLiveOpen(true);
  }

  function handleLaunchSbnLiveFromReader(payload: Omit<InitialProjectorScripture, "nonce">) {
    setSbnLiveSetlist(loadWorshipSetlist());
    setSbnLiveInitialScripture({ ...payload, nonce: Date.now() });
    setSbnLiveInitialTab("bible");
    setSbnLiveOpen(true);
  }

  function handleSelectArkMode(mode: ArkMode) {
    setHomeArkMode(mode);
    setActiveTab("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenSongbook(section: SongsNavSection = "all", songId?: number) {
    setSongsNavSection(section);
    if (typeof songId === "number") {
      setRequestedSong({ id: songId, nonce: Date.now() });
    }
    setActiveTab("songs");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenSongsSearchOverlay() {
    setActiveTab("songs");
    setSongsSearchNonce((n) => n + 1);
  }

  function handleAddSbnLiveSong(summary: SongSummary) {
    setSbnLiveSetlist((prev) => {
      const next = addSongToSetlist(prev, summary);
      saveWorshipSetlist(next);
      return next;
    });
  }

  function handleRemoveSbnLiveSong(songId: number) {
    setSbnLiveSetlist((prev) => {
      const next = removeSongFromSetlist(prev, songId);
      saveWorshipSetlist(next);
      return next;
    });
  }

  function handleMoveSbnLiveSong(songId: number, direction: "up" | "down") {
    setSbnLiveSetlist((prev) => {
      const next = moveSetlistSong(prev, songId, direction);
      saveWorshipSetlist(next);
      return next;
    });
  }

  useEffect(() => {
    if (activeTab !== "bible") {
      setReaderChromeHidden(false);
    }
  }, [activeTab]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = (e?: MediaQueryListEvent) => {
      setSystemPrefersDark(e ? e.matches : mq.matches);
    };
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  useEffect(() => {
    try {
      if (themePreference === "system") {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, themePreference);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [themePreference]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", getThemeColorHex(theme, activeTab));
    }
  }, [theme, activeTab]);

  function handleToggleTheme() {
    setThemePreference(getToggledThemePreference(theme, systemPrefersDark));
  }

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", onQuotaExceeded);
  }, []);

  useEffect(() => {
    // Hydrate once from IndexedDB if localStorage had no saved reading position yet
    if (initialReading) return;
    let cancelled = false;
    offlineDb.readingPosition
      .get("last_position")
      .then((pos) => {
        if (cancelled || !pos) return;
        const normalized = normalizeLastReadingState(pos, CANON_66, VALID_TRANSLATION_IDS);
        if (!normalized) return;
        saveLastReadingState(normalized, CANON_66, VALID_TRANSLATION_IDS);
        setReaderBookSlug(normalized.bookSlug);
        setReaderChapter(normalized.chapter);
        setResumeVerse(normalized.verse > 1 ? normalized.verse : undefined);
        setStudyTranslation(normalized.primaryId);
      })
      .catch(() => {
        // Ignore IndexedDB unavailability
      });
    return () => {
      cancelled = true;
    };
  }, [initialReading]);

  useEffect(() => {
    // Keep reading position synchronized across multiple open tabs
    const onStorage = (e: StorageEvent) => {
      if (e.key !== LAST_READING_STATE_STORAGE_KEY || !e.newValue) return;
      const latest = loadLastReadingState(CANON_66, VALID_TRANSLATION_IDS);
      if (!latest) return;
      setStudyTranslation(latest.primaryId);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function handleOpenBible(bookSlug: string, chapter: number, verse?: number) {
    setReaderBookSlug(bookSlug);
    setReaderChapter(chapter);
    setHighlightVerse(verse);
    setResumeVerse(undefined);
    setActiveTab("bible");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenBibleTab() {
    const saved = loadLastReadingState(CANON_66, VALID_TRANSLATION_IDS);
    if (saved) {
      setReaderBookSlug(saved.bookSlug);
      setReaderChapter(saved.chapter);
      setHighlightVerse(undefined);
      setResumeVerse(saved.verse > 1 ? saved.verse : undefined);
      setStudyTranslation(saved.primaryId);
    }
    setActiveTab("bible");
  }

  useEffect(() => {
    if (isProjectorWindow || isRemoteWindow) return;
    const timer = window.setTimeout(() => {
      void import("./components/SongsView");
      void import("./lib/local-api").then(
        async ({
          fetchSongsCategoriesOfflineAware,
          searchSongsOfflineAware,
          fetchSongDetailOfflineAware,
        }) => {
          try {
            const [, list] = await Promise.all([
              fetchSongsCategoriesOfflineAware(),
              searchSongsOfflineAware({ category: "malayalam", page: 1, limit: 40 }),
            ]);
            const firstId = list.items?.[0]?.id;
            if (firstId) {
              void fetchSongDetailOfflineAware(firstId).catch(() => undefined);
            }
          } catch {
            // Silent background warm-up
          }
        }
      );
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isProjectorWindow, isRemoteWindow]);

  function handleOpenStudy(refOrTopic: string, translation?: string) {
    setStudyRef(refOrTopic);
    const saved = loadLastReadingState(CANON_66, VALID_TRANSLATION_IDS);
    setStudyTranslation(translation || saved?.primaryId || DEFAULT_PRIMARY_TRANSLATION_ID);
    setActiveTab("study");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenOriginalLang(verseKey: string) {
    setExploreVerseKey(verseKey);
    setExploreSection("languages");
    setActiveTab("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenCrossRefs(verseKey: string) {
    setExploreVerseKey(verseKey);
    setExploreSection("crossrefs");
    setActiveTab("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSearchGlobal(query: string) {
    setGlobalSearchQuery(query);
    setExploreSection("search");
    setActiveTab("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenCharacterProfile(charId: string) {
    setExploreCharId(charId);
    setExploreSection("characters");
    setActiveTab("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenPlaceProfile(placeId: string) {
    setExplorePlaceId(placeId);
    setExploreSection("places");
    setActiveTab("explore");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenPlaceOnAtlas(placeId: string) {
    setExplorePlaceId(placeId);
    setActiveTab("atlas");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenMeasurementProfile(
    unitId: string,
    returnContext?: ReturnPassageContext
  ) {
    setSelectedMeasurementId(unitId);
    if (returnContext) {
      setMeasurementReturnPassage(returnContext);
    }
    setActiveTab("measurements");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (isProjectorWindow) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-black" />}>
        <ProjectorScreen standalone />
      </Suspense>
    );
  }

  if (isRemoteWindow) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#070b11]" />}>
        <RemoteControllerView />
      </Suspense>
    );
  }

  return (
    <div
      className={`min-h-dvh w-full overflow-x-clip flex flex-col selection:bg-[#1D4ED8]/20 transition-colors duration-300 ${
        activeArkMode === "ark"
          ? "bg-[#070B14] text-[#F5F2EB] selection:bg-[#E5B567]/30"
          : activeArkMode === "songs"
            ? "bg-[#F2F6FC] dark:bg-[#09111E] text-[#0F213A] dark:text-[#F0F6FF]"
            : activeTab === "bible"
              ? "bg-white dark:bg-black text-black dark:text-white selection:bg-[#1D4ED8]/20"
              : "bg-[#F4F7FC] dark:bg-[#060A14] text-[#0A1224] dark:text-[#F1F5FB] selection:bg-[#1D4ED8]/20"
      }`}
    >
      {/* Ambient Architectural Washes — Cool Sapphire Depth Grid & Luminous Pools */}
      {activeTab !== "bible" && activeArkMode !== "ark" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          {activeArkMode === "songs" ? (
            <>
              <div className="absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full bg-[#D8E7F8]/55 dark:bg-[#14294A]/35 blur-[110px]" />
              <div className="absolute top-[28%] -right-24 h-[500px] w-[500px] rounded-full bg-[#BFDBFE]/35 dark:bg-[#1D4ED8]/14 blur-[120px]" />
              <div className="absolute top-[58%] left-[12%] h-[420px] w-[420px] rounded-full bg-[#DCE9F9]/50 dark:bg-[#0F2342]/35 blur-[115px]" />
              <div className="absolute -bottom-24 right-[15%] h-[460px] w-[460px] rounded-full bg-[#93C5FD]/25 dark:bg-[#2563EB]/12 blur-[120px]" />
            </>
          ) : (
            <>
              <div className="sbn-home-grid absolute inset-0 opacity-65 dark:opacity-50" />
              <div className="absolute -top-28 -left-24 h-[520px] w-[520px] rounded-full bg-[#BFDBFE]/42 dark:bg-[#1D4ED8]/18 blur-[120px]" />
              <div className="absolute top-[22%] -right-24 h-[540px] w-[540px] rounded-full bg-[#C7D2FE]/34 dark:bg-[#312E81]/20 blur-[130px]" />
              <div className="absolute top-[58%] left-[8%] h-[440px] w-[440px] rounded-full bg-[#DBEAFE]/38 dark:bg-[#0F2342]/30 blur-[120px]" />
              <div className="absolute -bottom-28 right-[14%] h-[480px] w-[480px] rounded-full bg-[#FDE68A]/22 dark:bg-[#92400E]/12 blur-[130px]" />
            </>
          )}
        </div>
      )}

      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{" "}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{" "}
            for instructions to update your account.
          </span>
        </div>
      )}

      <AppHeader
        locale={locale}
        activeTab={activeTab}
        activeArkMode={activeArkMode}
        onBrandClick={() => handleSelectArkMode("ark")}
        onSelectArkMode={handleSelectArkMode}
        chromeHidden={activeTab === "bible" && readerChromeHidden}
      />

      <main className={`flex-1 min-w-0 ${activeArkMode === "ark" ? "pb-0" : "pb-6 md:pb-8"}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <Suspense
              fallback={
                <div className="flex min-h-[55vh] items-center justify-center">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#c7a46b]/30 border-t-[#c7a46b]" />
                </div>
              }
            >
              {activeTab === "home" && (
                <HomeView
                  locale={locale}
                  appTheme={theme}
                  arkMode={homeArkMode}
                  songsCounts={songsCounts}
                  onSelectArkMode={handleSelectArkMode}
                  onOpenBible={handleOpenBible}
                  onResumeBible={handleOpenBibleTab}
                  onOpenSongbook={handleOpenSongbook}
                  onOpenSongSearch={handleOpenSongsSearchOverlay}
                  onOpenSbnLive={handleOpenSbnLive}
                />
              )}

              {activeTab === "bible" && (
                <BibleReaderView
                  locale={locale}
                  onToggleLocale={() => setLocale((l) => (l === "en" ? "ml" : "en"))}
                  theme={theme}
                  onToggleTheme={handleToggleTheme}
                  bookSlug={readerBookSlug}
                  chapter={readerChapter}
                  highlightVerse={highlightVerse}
                  resumeVerse={resumeVerse}
                  onChangeLocation={(b, c, v) => handleOpenBible(b, c, v)}
                  onTranslationChange={(tId) => setStudyTranslation(tId)}
                  onOpenStudyMentor={(keys, trans) => handleOpenStudy(keys.join(","), trans)}
                  onOpenOriginalLang={handleOpenOriginalLang}
                  onOpenCrossRefs={handleOpenCrossRefs}
                  onOpenCharacterProfile={handleOpenCharacterProfile}
                  onOpenPlaceProfile={handleOpenPlaceProfile}
                  onOpenAtlasPlace={handleOpenPlaceOnAtlas}
                  onOpenMeasurementProfile={handleOpenMeasurementProfile}
                  onOpenPatterns={() => {
                    setExploreSection("patterns");
                    setActiveTab("explore");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  onChromeHiddenChange={setReaderChromeHidden}
                  onLaunchSbnLive={handleLaunchSbnLiveFromReader}
                />
              )}

              {activeTab === "study" && (
                <StudyMentorView
                  locale={locale}
                  initialRef={studyRef}
                  initialTranslation={studyTranslation}
                  onOpenBibleRef={handleOpenBible}
                />
              )}

              {activeTab === "songs" && (
                <SongsView
                  locale={locale}
                  appTheme={theme}
                  activeSection={songsNavSection}
                  onChangeSection={setSongsNavSection}
                  requestedSong={requestedSong}
                  searchOpenNonce={songsSearchNonce}
                  onCountsChange={setSongsCounts}
                />
              )}

              {activeTab === "explore" && (
                <ExploreView
                  locale={locale}
                  activeSection={exploreSection}
                  onChangeSection={setExploreSection}
                  initialVerseKey={exploreVerseKey}
                  selectedCharId={exploreCharId}
                  onSelectCharId={setExploreCharId}
                  selectedPlaceId={explorePlaceId}
                  onSelectPlaceId={setExplorePlaceId}
                  initialSearchQuery={globalSearchQuery}
                  onOpenBibleRef={handleOpenBible}
                  onOpenStudyMentor={(ref) => handleOpenStudy(ref)}
                  onOpenAtlasPlace={handleOpenPlaceOnAtlas}
                />
              )}

              {activeTab === "atlas" && (
                <BibleAtlasView
                  locale={locale}
                  selectedPlaceId={explorePlaceId}
                  onSelectPlaceId={setExplorePlaceId}
                  onOpenBibleRef={handleOpenBible}
                  onOpenCharacterProfile={handleOpenCharacterProfile}
                  onOpenStudyMentor={(ref) => handleOpenStudy(ref)}
                />
              )}

              {activeTab === "measurements" && (
                <BiblicalMeasurementsView
                  locale={locale}
                  selectedUnitId={selectedMeasurementId}
                  onSelectUnitId={setSelectedMeasurementId}
                  returnPassage={measurementReturnPassage}
                  onClearReturnPassage={() => setMeasurementReturnPassage(null)}
                  onOpenBibleRef={handleOpenBible}
                />
              )}

              {activeTab === "sanctuary3d" && (
                <SacredSanctuary3DView
                  locale={locale}
                  onExit={() => setActiveTab("home")}
                  onOpenBibleRef={handleOpenBible}
                />
              )}

              {activeTab === "library" && (
                <LibraryView locale={locale} onOpenBibleRef={handleOpenBible} />
              )}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <footer
        className={`no-print relative z-20 border-t bg-[#070B14] text-[#CBD5E1] py-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-xs ${
          activeArkMode === "ark" ? "border-[#E5B567]/14" : "border-white/10"
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-display font-bold tracking-tight text-white">
              {UI_COPY[locale].brand}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400">{UI_COPY[locale].tagline}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton locale={locale} variant="footer" />
            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={handleToggleTheme}
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}
              aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/6 text-white hover:border-[#60A5FA] hover:bg-white/10 shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-[#E4B65E]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[#93C5FD]" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              data-testid="locale-toggle-btn"
              onClick={() => setLocale((l) => (l === "en" ? "ml" : "en"))}
              title={locale === "en" ? "മലയാളം (Malayalam)" : "English"}
              aria-label={locale === "en" ? "Switch to Malayalam" : "Switch to English"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/6 text-white hover:border-[#60A5FA] hover:bg-white/10 shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
            >
              <Languages className="h-4 w-4 text-[#93C5FD]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>
      {sbnLiveOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-50 bg-[#0a0f17]" />}>
          <WorshipProjectorStudio
            locale={locale}
            appTheme={theme}
            initialTab={sbnLiveInitialTab}
            initialScripture={sbnLiveInitialScripture}
            setlist={sbnLiveSetlist}
            onAddSongToSetlist={handleAddSbnLiveSong}
            onRemoveFromSetlist={handleRemoveSbnLiveSong}
            onMoveSetlistSong={handleMoveSbnLiveSong}
            onClose={() => {
              setSbnLiveOpen(false);
              setSbnLiveInitialScripture(null);
            }}
          />
        </Suspense>
      )}
      <OfflineIndicator locale={locale} />
    </div>
  );
}
