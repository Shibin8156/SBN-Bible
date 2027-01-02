/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Languages, Moon, Sun, X } from "lucide-react";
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
import { HomeView, HomeNavigation } from "./components/HomeView";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { lazyWithRetry, retryDynamicImport } from "./lib/lazy-import";
import {
  APP_BOOT_ID,
  areAppRoutesEqual,
  createSbnHistoryEntry,
  detectInwardEdgeBackSwipe,
  getHomeFallbackRoute,
  isEdgeSwipeTouch,
  isSbnHistoryEntry,
  resolvePopStateTransition,
  shouldPushOverlayOverPrevious,
  type AppRouteState,
} from "./lib/app-history";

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
  resolveSongsHeaderActiveTab,
  type SongsHeaderActiveTab,
  type SongsNavCounts,
  type SongsNavSection,
} from "./lib/songs-nav";
import type { SongSummary } from "./types/songs";
import { resolveActiveArkMode, type ArkMode } from "./lib/ark-nav";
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
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g") {
      return;
    }
    let cancelled = false;
    let timerId: number | undefined;
    let idleId: number | undefined;

    const prefetch = () => {
      if (cancelled) return;
      void retryDynamicImport(loadBibleReaderModule, {
        retryDelaysMs: [400],
        onPermanentDynamicError: () => false,
      }).catch(() => {});
    };

    const schedulePrefetch = () => {
      timerId = window.setTimeout(() => {
        if ("requestIdleCallback" in window && typeof window.requestIdleCallback === "function") {
          idleId = window.requestIdleCallback(prefetch, { timeout: 4000 });
        } else {
          prefetch();
        }
      }, 3000);
    };

    if (document.readyState === "complete") {
      schedulePrefetch();
    } else {
      window.addEventListener("load", schedulePrefetch, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedulePrefetch);
      if (timerId !== undefined) window.clearTimeout(timerId);
      if (idleId !== undefined && "cancelIdleCallback" in window && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
    };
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
  const [activeTab, setActiveTab] = useState<NavTab>(() => window.location.hash === "#songs" ? "songs" : window.location.hash === "#explore" ? "explore" : window.location.hash === "#study" ? "study" : window.location.hash === "#reader" ? "bible" : "home");
  const [homeArkMode, setHomeArkMode] = useState<ArkMode>("ark");
  const activeArkMode = resolveActiveArkMode(activeTab, homeArkMode);
  const handlingPopStateRef = useRef(false);
  useEffect(() => {
    const followReaderLink = () => {
      if (handlingPopStateRef.current) return;
      if (window.location.hash === "#reader") setActiveTab("bible");
      else if (window.location.hash === "#songs") setActiveTab("songs");
      else if (window.location.hash === "#explore") setActiveTab("explore");
      else if (window.location.hash === "#study") setActiveTab("study");
      else if (!window.location.hash) setActiveTab(tab => tab === "bible" || tab === "study" || tab === "explore" ? "home" : tab);
    };
    window.addEventListener("hashchange", followReaderLink);
    return () => window.removeEventListener("hashchange", followReaderLink);
  }, []);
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
  const [exploreSection, setExploreSection] = useState<ExploreSection>("search");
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
  const [songsSearchModalOpen, setSongsSearchModalOpen] = useState(false);
  const [songsOpenedBySearch, setSongsOpenedBySearch] = useState(false);
  const [songsSearchNonce, setSongsSearchNonce] = useState(0);
  const [songsBrowseNonce, setSongsBrowseNonce] = useState(0);
  const [songsHomeNonce, setSongsHomeNonce] = useState(0);
  const [songsCounts, setSongsCounts] = useState<SongsNavCounts>(() => getInitialSongsCounts());
  const songsHeaderActiveTab: SongsHeaderActiveTab = resolveSongsHeaderActiveTab({
    searchModalOpen: songsSearchModalOpen,
    openedBySearch: songsOpenedBySearch,
    savedOnly: songsNavSection === "saved",
    activeCategory:
      songsNavSection === "all" ||
      songsNavSection === "malayalam" ||
      songsNavSection === "sunday-school" ||
      songsNavSection === "english"
        ? songsNavSection
        : "all",
    showSetlistPanel: false,
  });
  const handleSongsSearchModalOpenChange = useCallback((open: boolean) => {
    setSongsSearchModalOpen(open);
    if (!open) setSongsOpenedBySearch(false);
  }, []);
  const [readerChromeHidden, setReaderChromeHidden] = useState(false);

  // Global SBN Live Studio Launcher (Bible & Song Projection)
  const [sbnLiveOpen, setSbnLiveOpen] = useState(() => window.location.hash === "#live");
  useEffect(() => {
    const openLive = () => {
      if (window.location.hash === "#live") setSbnLiveOpen(true);
    };
    window.addEventListener("hashchange", openLive);
    return () => window.removeEventListener("hashchange", openLive);
  }, []);
  const [sbnLiveInitialTab, setSbnLiveInitialTab] = useState<"cues" | "songs" | "bible">("cues");
  const [sbnLiveSetlist, setSbnLiveSetlist] = useState<SongSummary[]>(() => loadWorshipSetlist());

  // Unified browser history back-navigation & root-exit guard (keeps mobile left/right back swipes inside the app)
  const [readerOverlayKey, setReaderOverlayKey] = useState<string | null>(null);
  const readerOverlayDismissRef = useRef<((targetOverlayKey?: string | null) => void) | null>(null);
  const handleReaderOverlayChange = useCallback(
    (overlayKey: string | null, dismiss: (targetOverlayKey?: string | null) => void) => {
      readerOverlayDismissRef.current = dismiss;
      setReaderOverlayKey(overlayKey);
    },
    []
  );

  useEffect(() => {
    if (activeTab !== "bible") {
      setReaderOverlayKey(null);
      readerOverlayDismissRef.current = null;
    }
  }, [activeTab]);

  const activeOverlayKey =
    activeTab === "bible"
      ? readerOverlayKey
      : activeTab === "songs" && songsSearchModalOpen
        ? "songs:search"
        : null;

  const currentRoute: AppRouteState = useMemo(
    () => ({
      tab: activeTab,
      exploreSection,
      homeArkMode,
      sbnLiveOpen,
      overlayKey: activeOverlayKey,
    }),
    [activeTab, exploreSection, homeArkMode, sbnLiveOpen, activeOverlayKey]
  );

  const historySeqRef = useRef(0);
  const historyInitializedRef = useRef(false);
  const pendingProgrammaticBackRef = useRef(0);
  const lastCommittedRouteRef = useRef<AppRouteState>(currentRoute);

  useEffect(() => {
    if (isProjectorWindow || isRemoteWindow) return;

    const cleanUrl = window.location.pathname + window.location.search;
    if (!historyInitializedRef.current) {
      historyInitializedRef.current = true;
      const initialRoute = lastCommittedRouteRef.current;
      const homeRoute = getHomeFallbackRoute(initialRoute);
      if (
        !isSbnHistoryEntry(window.history.state) ||
        window.history.state.bootId !== APP_BOOT_ID
      ) {
        window.history.replaceState(
          createSbnHistoryEntry(homeRoute, ++historySeqRef.current, { rootGuard: true }),
          "",
          cleanUrl
        );
        if (!areAppRoutesEqual(initialRoute, homeRoute)) {
          window.history.pushState(
            createSbnHistoryEntry(initialRoute, ++historySeqRef.current),
            "",
            cleanUrl
          );
        }
      }
    }

    const armRootGuardOnInteraction = () => {
      if (handlingPopStateRef.current) return;
      if (isSbnHistoryEntry(window.history.state) && window.history.state.rootGuard) {
        window.history.pushState(
          createSbnHistoryEntry(lastCommittedRouteRef.current, ++historySeqRef.current),
          "",
          window.location.pathname + window.location.search
        );
      }
    };

    const onPopState = (event: PopStateEvent) => {
      if (pendingProgrammaticBackRef.current > 0) {
        pendingProgrammaticBackRef.current -= 1;
        if (isSbnHistoryEntry(event.state) && event.state.rootGuard) {
          const url = window.location.pathname + window.location.search;
          window.history.pushState(
            createSbnHistoryEntry(lastCommittedRouteRef.current, ++historySeqRef.current),
            "",
            url
          );
        }
        return;
      }

      const res = resolvePopStateTransition(
        lastCommittedRouteRef.current,
        event.state,
        window.location.hash
      );
      handlingPopStateRef.current = true;

      if (res.dismissedOverlayKey) {
        if (res.dismissedOverlayKey === "songs:search") {
          setSongsSearchModalOpen(false);
          setSongsOpenedBySearch(false);
        } else if (res.dismissedOverlayKey.startsWith("bible:")) {
          readerOverlayDismissRef.current?.(res.nextRoute.overlayKey ?? null);
        }
      }

      const prevTab = lastCommittedRouteRef.current.tab;
      lastCommittedRouteRef.current = res.nextRoute;

      setActiveTab(res.nextRoute.tab);
      setExploreSection(res.nextRoute.exploreSection);
      setHomeArkMode(res.nextRoute.homeArkMode);
      setSbnLiveOpen(res.nextRoute.sbnLiveOpen);
      setReaderOverlayKey(res.nextRoute.overlayKey ?? null);

      if (res.shouldRePushGuard) {
        const url = window.location.pathname + window.location.search;
        const guardHome = getHomeFallbackRoute(res.nextRoute);
        if (!isSbnHistoryEntry(event.state) || !event.state.rootGuard) {
          window.history.replaceState(
            createSbnHistoryEntry(guardHome, ++historySeqRef.current, { rootGuard: true }),
            "",
            url
          );
        }
        window.history.pushState(
          createSbnHistoryEntry(res.nextRoute, ++historySeqRef.current),
          "",
          url
        );
      }

      if (prevTab !== res.nextRoute.tab) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      window.setTimeout(() => {
        handlingPopStateRef.current = false;
      }, 0);
    };

    let edgeTouchStart: {
      x: number;
      y: number;
      time: number;
    } | null = null;

    const hasHorizontalScrollableParent = (node: EventTarget | null) => {
      let cur = node instanceof HTMLElement ? node : null;
      while (cur && cur !== document.body) {
        const style = window.getComputedStyle(cur);
        if (
          (style.overflowX === "auto" || style.overflowX === "scroll") &&
          cur.scrollWidth > cur.clientWidth + 8
        ) {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    };

    const onEdgeTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        edgeTouchStart = null;
        return;
      }
      const touch = event.touches[0];
      if (!isEdgeSwipeTouch(touch.clientX, window.innerWidth, 24)) {
        edgeTouchStart = null;
        return;
      }
      const target =
        event.target instanceof Element
          ? event.target
          : event.target instanceof Node
            ? event.target.parentElement
            : null;
      if (
        target?.closest("input, textarea, select, [role='slider'], [data-no-back-swipe='true']") ||
        hasHorizontalScrollableParent(target)
      ) {
        edgeTouchStart = null;
        return;
      }
      edgeTouchStart = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    };

    const onEdgeTouchCancel = () => {
      edgeTouchStart = null;
    };

    const onEdgeTouchEnd = (event: TouchEvent) => {
      const start = edgeTouchStart;
      edgeTouchStart = null;
      if (!start || event.defaultPrevented || event.changedTouches.length !== 1) return;
      const touch = event.changedTouches[0];
      if (
        !detectInwardEdgeBackSwipe({
          startX: start.x,
          startY: start.y,
          endX: touch.clientX,
          endY: touch.clientY,
          viewportWidth: window.innerWidth,
          durationMs: Date.now() - start.time,
        })
      ) {
        return;
      }
      const route = lastCommittedRouteRef.current;
      const atRootHome =
        route.tab === "home" &&
        route.homeArkMode === "ark" &&
        !route.sbnLiveOpen &&
        !route.overlayKey;
      if (!atRootHome) {
        window.history.back();
      }
    };

    window.addEventListener("pointerdown", armRootGuardOnInteraction, {
      capture: true,
      passive: true,
    });
    window.addEventListener("touchstart", armRootGuardOnInteraction, {
      capture: true,
      passive: true,
    });
    window.addEventListener("touchstart", onEdgeTouchStart, { passive: true });
    window.addEventListener("touchcancel", onEdgeTouchCancel, { passive: true });
    window.addEventListener("touchend", onEdgeTouchEnd, { passive: true });
    window.addEventListener("keydown", armRootGuardOnInteraction, { capture: true });
    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("pointerdown", armRootGuardOnInteraction, { capture: true });
      window.removeEventListener("touchstart", armRootGuardOnInteraction, { capture: true });
      window.removeEventListener("touchstart", onEdgeTouchStart);
      window.removeEventListener("touchcancel", onEdgeTouchCancel);
      window.removeEventListener("touchend", onEdgeTouchEnd);
      window.removeEventListener("keydown", armRootGuardOnInteraction, { capture: true });
      window.removeEventListener("popstate", onPopState);
    };
  }, [isProjectorWindow, isRemoteWindow]);

  useEffect(() => {
    if (isProjectorWindow || isRemoteWindow || !historyInitializedRef.current) return;
    if (handlingPopStateRef.current) {
      lastCommittedRouteRef.current = currentRoute;
      return;
    }

    const prev = lastCommittedRouteRef.current;
    if (areAppRoutesEqual(prev, currentRoute)) return;

    const cleanUrl = window.location.pathname + window.location.search;
    const homeRoute = getHomeFallbackRoute(currentRoute);

    if (
      isSbnHistoryEntry(window.history.state) &&
      window.history.state.rootGuard &&
      !areAppRoutesEqual(currentRoute, homeRoute)
    ) {
      window.history.pushState(
        createSbnHistoryEntry(homeRoute, ++historySeqRef.current),
        "",
        cleanUrl
      );
    }

    const onlyOverlayChanged =
      prev.tab === currentRoute.tab &&
      Boolean(prev.sbnLiveOpen) === Boolean(currentRoute.sbnLiveOpen) &&
      (prev.tab !== "explore" || prev.exploreSection === currentRoute.exploreSection) &&
      (prev.tab !== "home" || prev.homeArkMode === currentRoute.homeArkMode);

    const onlySbnLiveClosed =
      prev.sbnLiveOpen &&
      !currentRoute.sbnLiveOpen &&
      prev.tab === currentRoute.tab &&
      (prev.overlayKey ?? null) === (currentRoute.overlayKey ?? null) &&
      (prev.tab !== "explore" || prev.exploreSection === currentRoute.exploreSection) &&
      (prev.tab !== "home" || prev.homeArkMode === currentRoute.homeArkMode);

    lastCommittedRouteRef.current = currentRoute;

    if (onlyOverlayChanged) {
      if (!prev.overlayKey && currentRoute.overlayKey) {
        window.history.pushState(
          createSbnHistoryEntry(currentRoute, ++historySeqRef.current),
          "",
          cleanUrl
        );
      } else if (prev.overlayKey && currentRoute.overlayKey) {
        if (shouldPushOverlayOverPrevious(prev.overlayKey, currentRoute.overlayKey)) {
          window.history.pushState(
            createSbnHistoryEntry(currentRoute, ++historySeqRef.current),
            "",
            cleanUrl
          );
        } else {
          window.history.replaceState(
            createSbnHistoryEntry(currentRoute, ++historySeqRef.current),
            "",
            cleanUrl
          );
        }
      } else if (prev.overlayKey && !currentRoute.overlayKey) {
        if (
          isSbnHistoryEntry(window.history.state) &&
          window.history.state.overlayKey === prev.overlayKey
        ) {
          pendingProgrammaticBackRef.current += 1;
          window.history.back();
        }
      }
    } else if (
      onlySbnLiveClosed &&
      isSbnHistoryEntry(window.history.state) &&
      window.history.state.sbnLiveOpen
    ) {
      pendingProgrammaticBackRef.current += 1;
      window.history.back();
    } else if (isSbnHistoryEntry(window.history.state) && window.history.state.overlayKey) {
      window.history.replaceState(
        createSbnHistoryEntry(currentRoute, ++historySeqRef.current),
        "",
        cleanUrl
      );
    } else {
      window.history.pushState(
        createSbnHistoryEntry(currentRoute, ++historySeqRef.current),
        "",
        cleanUrl
      );
    }
  }, [currentRoute, isProjectorWindow, isRemoteWindow]);

  function handleOpenSbnLive(tab: "cues" | "songs" | "bible" = "cues") {
    setSbnLiveSetlist(loadWorshipSetlist());
    setSbnLiveInitialTab(tab);
    setSbnLiveOpen(true);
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

  function handleSelectArkMode(mode: ArkMode) {
    setHomeArkMode(mode);
    if (mode === "songs") setActiveTab("songs");
    else if (mode === "live") handleOpenSbnLive("cues");
    else setActiveTab("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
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
        activeTab === "songs"
          ? "bg-[#F2F6FC] dark:bg-[#09111E] text-[#0F213A] dark:text-[#F0F6FF]"
          : activeTab === "bible" || activeTab === "study" || activeTab === "explore"
            ? "bg-[#f6f7fc] dark:bg-[#090e1d] text-[#141c38] dark:text-[#f2f4ff] selection:bg-[#887afa]/25"
            : "bg-[#f3efe8] dark:bg-[#12100e] text-[#1b1815] dark:text-[#f4efe6] selection:bg-[#9a743b]/25"
      }`}
    >
      {/* Ambient Architectural Washes — Cool Blue Mist for Songs, Clean True White/Black for Bible, Warm Travertine elsewhere */}
      {activeTab !== "bible" && (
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
      )}

      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm sticky top-0 z-50 shadow-sm flex items-center justify-center gap-3">
          <span className="text-center">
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
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            aria-label="Dismiss notice"
            className="shrink-0 rounded-full p-1 text-amber-800 hover:bg-amber-200/70 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeTab === "home" || activeTab === "study" || activeTab === "explore" || activeTab === "bible" ? (
        <HomeNavigation
          active={activeTab}
          hidden={activeTab === "bible" && readerChromeHidden}
          locale={locale}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onLanguage={() => setLocale(locale === "en" ? "ml" : "en")}
          onNavigate={(tab) => {
            if (tab === "bible") handleOpenBibleTab();
            else setActiveTab(tab);
            window.scrollTo(0, 0);
          }}
          onLive={() => handleOpenSbnLive("cues")}
          onSearch={handleSearchGlobal}
          onOpenBible={handleOpenBible}
        />
      ) : <AppHeader
        locale={locale}
        activeTab={activeTab}
        activeArkMode={activeArkMode}
        onBrandClick={() => handleSelectArkMode("ark")}
        onSelectArkMode={handleSelectArkMode}
        chromeHidden={false}
      />}

      <main className="flex-1 min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-6">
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
                  onOpenBible={handleOpenBible}
                  onResumeBible={() => {
                    handleOpenBibleTab();
                    window.scrollTo(0, 0);
                  }}
                  onOpenStudy={(ref) => handleOpenStudy(ref)}
                  onNavigateTab={(tab) => {
                    if (tab === "explore") setExploreSection("search");
                    if (tab === "songs") {
                      setSongsHomeNonce((n) => n + 1);
                    }
                    setActiveTab(tab);
                    window.scrollTo(0, 0);
                  }}
                  onOpenExplore={(section) => {
                    setExploreSection(section);
                    setActiveTab("explore");
                  }}
                  onOpenCharacter={handleOpenCharacterProfile}
                  onOpenPlace={handleOpenPlaceOnAtlas}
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
                  onGoHome={() => {
                    setActiveTab("home");
                    window.scrollTo(0, 0);
                  }}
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
                  onActiveOverlayChange={handleReaderOverlayChange}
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
                  onChangeSection={(section) => {
                    setSongsOpenedBySearch(false);
                    setSongsNavSection(section);
                  }}
                  homeOpenNonce={songsHomeNonce}
                  searchOpenNonce={songsSearchNonce}
                  browseOpenNonce={songsBrowseNonce}
                  onSearchModalOpenChange={handleSongsSearchModalOpenChange}
                  onCountsChange={setSongsCounts}
                />
              )}

              {activeTab === "explore" && (
                <ExploreView onTool={setActiveTab}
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

      {activeTab !== "home" && activeTab !== "bible" && activeTab !== "study" && activeTab !== "explore" && <footer className="no-print border-t border-[#1b1815]/10 dark:border-white/10 bg-[#1c1916] text-[#d6cec2] pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))] md:py-4 text-xs">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4 px-3 sm:px-5 lg:px-6">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-display font-semibold tracking-wider text-[#f4efe6]">
              {UI_COPY[locale].brand}
            </span>
            <span aria-hidden="true" className="text-[#8e8477]">·</span>
            <span className="text-[#b5aba0]">{UI_COPY[locale].tagline}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton locale={locale} variant="footer" />
            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={handleToggleTheme}
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}
              aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/6 text-[#f4efe6] hover:border-[#c7a46b] shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7a46b]"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              data-testid="locale-toggle-btn"
              onClick={() => setLocale((l) => (l === "en" ? "ml" : "en"))}
              title={locale === "en" ? "മലയാളം (Malayalam)" : "English"}
              aria-label={locale === "en" ? "Switch to Malayalam" : "Switch to English"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/6 text-[#f4efe6] hover:border-[#c7a46b] shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7a46b]"
            >
              <Languages className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>}
      {sbnLiveOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-50 bg-[#0a0f17]" />}>
          <WorshipProjectorStudio
            locale={locale}
            initialTab={sbnLiveInitialTab}
            setlist={sbnLiveSetlist}
            onAddSongToSetlist={handleAddSbnLiveSong}
            onRemoveFromSetlist={handleRemoveSbnLiveSong}
            onMoveSetlistSong={handleMoveSbnLiveSong}
            onClose={() => {
              setSbnLiveOpen(false);
            }}
          />
        </Suspense>
      )}
      <OfflineIndicator locale={locale} />
    </div>
  );
}
