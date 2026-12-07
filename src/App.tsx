/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ExploreSection, Locale, NavTab, ThemeMode } from "./types/bible";
import type { ReturnPassageContext } from "./types/measurements";
import { UI_COPY } from "./data/i18n";
import { AppHeader } from "./components/AppHeader";
import { HomeView } from "./components/HomeView";
import { BibleReaderView } from "./components/BibleReaderView";
import { StudyMentorView } from "./components/StudyMentorView";
import { ExploreView } from "./components/ExploreView";
import { BibleAtlasView } from "./components/BibleAtlasView";
import { BiblicalMeasurementsView } from "./components/BiblicalMeasurementsView";
import { SacredSanctuary3DView } from "./components/SacredSanctuary3DView";
import { SongsView } from "./components/SongsView";
import { ProjectorScreen } from "./components/ProjectorScreen";
import { LibraryView } from "./components/LibraryView";
import { OfflineIndicator } from "./components/OfflineIndicator";
import type { SongsNavCounts, SongsNavSection } from "./lib/songs-nav";
import { loadWorshipSetlist } from "./lib/projector-sync";
import { useMalayalamFont } from "./hooks/useMalayalamFont";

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
  const isProjectorWindow =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("projector") === "1";

  const [locale, setLocale] = useState<Locale>("en");
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Reader location
  const [readerBookSlug, setReaderBookSlug] = useState("john");
  const [readerChapter, setReaderChapter] = useState(4);
  const [highlightVerse, setHighlightVerse] = useState<number | undefined>(undefined);

  // Study Mentor prefill
  const [studyRef, setStudyRef] = useState("JHN.4.14");
  const [studyTranslation, setStudyTranslation] = useState("en-web");

  // Explore & Atlas cross-linked profile state
  const [exploreSection, setExploreSection] = useState<ExploreSection>("books");
  const [exploreVerseKey, setExploreVerseKey] = useState<string | undefined>(undefined);
  const [exploreCharId, setExploreCharId] = useState<string>("samaritan-woman");
  const [explorePlaceId, setExplorePlaceId] = useState<string>("sychar");
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [selectedMeasurementId, setSelectedMeasurementId] = useState<string>("common-cubit");
  const [measurementReturnPassage, setMeasurementReturnPassage] =
    useState<ReturnPassageContext | null>(null);

  // Songs pillar navigation & projector trigger
  const [songsNavSection, setSongsNavSection] = useState<SongsNavSection>("all");
  const [songsProjectorNonce, setSongsProjectorNonce] = useState(0);
  const [songsCounts, setSongsCounts] = useState<SongsNavCounts>(() => getInitialSongsCounts());

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", onQuotaExceeded);
  }, []);

  function handleOpenBible(bookSlug: string, chapter: number, verse?: number) {
    setReaderBookSlug(bookSlug);
    setReaderChapter(chapter);
    setHighlightVerse(verse);
    setActiveTab("bible");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenStudy(refOrTopic: string, translation = "en-web") {
    setStudyRef(refOrTopic);
    setStudyTranslation(translation);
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
    return <ProjectorScreen standalone />;
  }

  return (
    <div
      className={`min-h-screen flex flex-col selection:bg-[#1D4ED8]/20 transition-colors duration-300 ${
        activeTab === "songs"
          ? "bg-[#F2F6FC] dark:bg-[#09111E] text-[#0F213A] dark:text-[#F0F6FF]"
          : "bg-[#f3efe8] dark:bg-[#12100e] text-[#1b1815] dark:text-[#f4efe6] selection:bg-[#9a743b]/25"
      }`}
    >
      {/* Ambient Architectural Washes — Cool Blue Mist for Songs, Warm Travertine for Bible */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        {activeTab === "songs" ? (
          <>
            <div className="absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full bg-[#D8E7F8]/55 dark:bg-[#14294A]/35 blur-[110px]" />
            <div className="absolute top-[28%] -right-24 h-[500px] w-[500px] rounded-full bg-[#BFDBFE]/35 dark:bg-[#1D4ED8]/14 blur-[120px]" />
            <div className="absolute top-[58%] left-[12%] h-[420px] w-[420px] rounded-full bg-[#DCE9F9]/50 dark:bg-[#0F2342]/35 blur-[115px]" />
            <div className="absolute -bottom-24 right-[15%] h-[460px] w-[460px] rounded-full bg-[#93C5FD]/25 dark:bg-[#2563EB]/12 blur-[120px]" />
          </>
        ) : (
          <>
            <div className="absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full bg-[#dfd5c5]/45 dark:bg-[#2e261d]/30 blur-[110px]" />
            <div className="absolute top-[28%] -right-24 h-[500px] w-[500px] rounded-full bg-[#c7a46b]/18 dark:bg-[#9a743b]/12 blur-[120px]" />
            <div className="absolute top-[58%] left-[12%] h-[420px] w-[420px] rounded-full bg-[#e6dccb]/45 dark:bg-[#28221b]/25 blur-[115px]" />
            <div className="absolute -bottom-24 right-[15%] h-[460px] w-[460px] rounded-full bg-[#c7a46b]/16 dark:bg-[#9a743b]/10 blur-[120px]" />
          </>
        )}
      </div>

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
        theme={theme}
        activeTab={activeTab}
        songsSection={songsNavSection}
        songsCounts={songsCounts}
        onNavigate={(tab) => setActiveTab(tab)}
        onSelectSongsSection={(section) => {
          setSongsNavSection(section);
          setActiveTab("songs");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenSongsProjector={() => {
          setActiveTab("songs");
          setSongsProjectorNonce((n) => n + 1);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onToggleLocale={() => setLocale((l) => (l === "en" ? "ml" : "en"))}
        onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
      />

      <main className="flex-1 pb-4 md:pb-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === "home" && (
              <HomeView
                locale={locale}
                onOpenBible={handleOpenBible}
                onOpenStudy={(ref) => handleOpenStudy(ref)}
                onNavigateTab={setActiveTab}
                onOpenExplore={(section) => {
                  setExploreSection(section);
                  setActiveTab("explore");
                }}
                onOpenCharacter={handleOpenCharacterProfile}
                onOpenPlace={handleOpenPlaceOnAtlas}
                onSearchGlobal={handleSearchGlobal}
              />
            )}

            {activeTab === "bible" && (
              <BibleReaderView
                locale={locale}
                theme={theme}
                onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
                bookSlug={readerBookSlug}
                chapter={readerChapter}
                highlightVerse={highlightVerse}
                onChangeLocation={(b, c, v) => handleOpenBible(b, c, v)}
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
                activeSection={songsNavSection}
                onChangeSection={setSongsNavSection}
                projectorLaunchNonce={songsProjectorNonce}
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
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="no-print border-t border-[#1b1815]/10 dark:border-white/10 bg-[#1c1916] text-[#d6cec2] pt-4 pb-20 md:py-4 text-xs">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4 px-3 sm:px-5 lg:px-6">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-display font-semibold tracking-wider text-[#f4efe6]">
              {UI_COPY[locale].brand}
            </span>
            <span aria-hidden="true" className="text-[#8e8477]">·</span>
            <span className="text-[#b5aba0]">{UI_COPY[locale].tagline}</span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              className="hover:text-white cursor-pointer transition-colors font-medium"
            >
              {theme === "light" ? "Obsidian Espresso" : "Travertine Light"}
            </button>
            <button
              type="button"
              onClick={() => setLocale((l) => (l === "en" ? "ml" : "en"))}
              className="px-3 py-1 text-[11px] font-medium rounded-full border border-white/15 bg-white/6 text-[#f4efe6] hover:border-[#c7a46b] cursor-pointer transition-colors"
            >
              {locale === "en" ? "മലയാളം" : "English"}
            </button>
          </div>
        </div>
      </footer>
      <OfflineIndicator locale={locale} />
    </div>
  );
}
