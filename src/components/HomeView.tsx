import "./ark-home.css";
import { Suspense, useEffect, useState, useRef } from "react";
import { PWAInstallButton } from "./PWAInstallButton";
import type { ExploreSection, Locale, NavTab } from "../types/bible";
import { UI_COPY } from "../data/i18n";
import { offlineDb } from "../lib/offline-db";
import { CANON_66, TRANSLATIONS } from "../data/canon";
import {
  LAST_READING_STATE_STORAGE_KEY,
  loadLastReadingState,
  normalizeLastReadingState,
  type LastReadingState,
} from "../lib/reader-helpers";
import {
  HOME_FEATURED_CHARACTERS,
  HOME_FEATURED_GALLERY,
  HOME_FEATURED_PATTERNS,
  HOME_FEATURED_PLACES,
} from "../data/home-highlights";
import { DailyVerseCard, getDailyVerseEntry } from "./DailyVerseCard";
import { CurvedBibleArchiveHero } from "./CurvedBibleArchiveHero";
import { lazyWithRetry } from "../lib/lazy-import";
import { getDateSeedKey } from "../data/daily-verses";
import {
  BookOpenText, Box, ChevronDown, ChevronRight, ChevronUp, Compass, History, House,
  Languages, LayoutGrid, LibraryBig, List, MapPinned, MonitorPlay, Moon, MoreVertical, Music2,
  NotebookPen, Radio, Ruler, ScrollText, Search, Sun, Waypoints, X,
} from "lucide-react";
import atlasImage from "../assets/images/explore_geography_compass_1798279227633.jpg";
import languagesImage from "../assets/images/explore_languages_lexicon_1795367767810.jpg";
import timelineImage from "../assets/images/explore_timeline_astrolabe_1798279225736.jpg";
import templeReconImg from "../assets/images/reconstruction_second_temple_1794744526292.jpg";
import sbnBibleMarkUrl from "../assets/sbn-bible-mark.webp";

const SbnLiveShowcaseSection = lazyWithRetry(
  () => import("./SbnLiveShowcaseSection"),
  (m) => m.SbnLiveShowcaseSection
);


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

type NavigationProps = Pick<Props,"locale" | "onOpenBible"> & {
  active: "home" | "bible" | "study" | "explore";
  hidden: boolean;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onLanguage: () => void;
  onNavigate: (tab: NavTab) => void;
  onLive: () => void;
  onSearch: (query: string) => void;
};

export function HomeNavigation({
  locale, theme, onToggleTheme, onLanguage, onNavigate, onLive, onSearch, onOpenBible, active, hidden,
}: NavigationProps) {
  const ml = locale === "ml";
  const [panel, setPanel] = useState<"search" | "menu">("search");
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const nav = UI_COPY[locale].nav;

  useEffect(() => {
    setMoreOpen(false);
  }, [active]);

  useEffect(() => {
    if (active !== "home") {
      setScrolled(false);
      return;
    }
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [active]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen]);
  const items = [
    { id: "home", label: nav.home, Icon: House },
    { id: "bible", label: nav.bible, Icon: BookOpenText },
    { id: "study", label: nav.study, Icon: NotebookPen },
    { id: "explore", label: nav.explore, Icon: Compass },
    { id: "library", label: nav.library, Icon: LibraryBig },
  ] as const;
  const tools = [
    ...(active === "bible" ? items.filter(i => i.id === "study" || i.id === "explore")
      .map(i => ({label:i.label, Icon:i.Icon, action:() => onNavigate(i.id)})) : []),
    { label: nav.songs, Icon: Music2, action: () => onNavigate("songs") },
    { label: "SBN Live", Icon: Radio, action: onLive },
    { label: nav.atlas, Icon: MapPinned, action: () => onNavigate("atlas") },
    { label: ml ? "അളവുകൾ" : "Measurements", Icon: Ruler, action: () => onNavigate("measurements") },
    { label: ml ? "3D മന്ദിരം" : "3D Sanctuary", Icon: Box, action: () => onNavigate("sanctuary3d") },
    { label: nav.library, Icon: LibraryBig, action: () => onNavigate("library") },
  ];
  function openPanel(next: typeof panel) {
    setPanel(next);
    dialog.current?.showModal();
    if (next === "search") requestAnimationFrame(() => input.current?.focus());
  }
  const searchTitle = ml ? "തിരയുക" : "Search";
  const menuTitle = ml ? "ഉപകരണങ്ങൾ" : "Tools";
  const moreTitle = ml ? "കൂടുതൽ" : "More options";
  return (
    <header className="ark-top" data-active={active} data-hidden={hidden} data-scrolled={scrolled}>
      <div className="ark-wrap ark-bar">
        <button className="ark-wordmark" onClick={() => onNavigate("home")}>
          <span><img src={sbnBibleMarkUrl} alt="" width={40} height={40} decoding="async" fetchPriority="high"/></span>SBN Bible
        </button>
        <div className="ark-controls" ref={controlsRef}>
          <button
            type="button"
            className="ark-more-trigger"
            aria-label={moreTitle}
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((prev) => !prev)}
          >
            <MoreVertical/>
          </button>
          {moreOpen && (
            <div className="ark-more-menu" role="menu" aria-label={moreTitle}>
              {active === "home" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMoreOpen(false);
                    openPanel("search");
                  }}
                >
                  <Search/>
                  <span>{searchTitle}</span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                data-testid="locale-toggle-btn"
                onClick={() => {
                  setMoreOpen(false);
                  onLanguage();
                }}
              >
                <Languages/>
                <span>{ml ? "English" : "മലയാളം"}</span>
                <small>{ml ? "EN" : "മല"}</small>
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="theme-toggle-btn"
                onClick={() => {
                  setMoreOpen(false);
                  onToggleTheme();
                }}
              >
                {theme === "dark" ? <Sun/> : <Moon/>}
                <span>{theme === "dark" ? (ml ? "ലൈറ്റ് മോഡ്" : "Light mode") : (ml ? "ഡാർക്ക് മോഡ്" : "Dark mode")}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  openPanel("menu");
                }}
              >
                <LayoutGrid/>
                <span>{menuTitle}</span>
              </button>
            </div>
          )}
        </div>
      </div>
      <dialog className="ark-panel" ref={dialog} aria-labelledby="ark-panel-title"
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div>
          <div className="ark-heading">
            <h2 id="ark-panel-title">{panel === "search" ? searchTitle : menuTitle}</h2>
            <button aria-label={ml ? "അടയ്ക്കുക" : "Close"} onClick={() => dialog.current?.close()}><X/></button>
          </div>
          {panel === "search" ? <>
            <form onSubmit={event => {
              event.preventDefault();
              const query = input.current?.value.trim();
              if (!query) return;
              dialog.current?.close();
              onSearch(query);
            }}>
              <input ref={input} aria-label={searchTitle} type="search" required
                placeholder={ml ? "വാക്യം, വ്യക്തി, സ്ഥലം" : "Passage, person or place"}/>
              <button aria-label={searchTitle}><Search/></button>
            </form>
            <div className="ark-jumps">
              {QUICK_BOOK_JUMPS.map(jump =>
                <button key={jump.slug} onClick={() => {
                  dialog.current?.close();
                  onOpenBible(jump.slug, jump.chapter);
                }}>{ml ? jump.labelMl : jump.labelEn}</button>
              )}
            </div>
          </> : <div className="ark-tools">
            {tools.map(({ label, Icon, action }) =>
              <button key={label} onClick={() => { dialog.current?.close(); action(); }}>
                <Icon/>{label}
              </button>
            )}
          </div>}
        </div>
      </dialog>
    </header>
  );
}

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
}: Props) {
  const copy = UI_COPY[locale].home;

  const [lastReading, setLastReading] = useState<LastReadingState | null>(() =>
    loadLastReadingState(CANON_66, VALID_TRANSLATION_IDS)
  );
  const [dailyVerseOffset, setDailyVerseOffset] = useState(0);
  const [dateSeed, setDateSeed] = useState(() => getDateSeedKey());
  const [showcaseTab, setShowcaseTab] = useState<DarkShowcaseTab>("characters");
  const [projectorDemoOpened, setProjectorDemoOpened] = useState(false);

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
  const activeDailyVerse = getDailyVerseEntry(new Date(`${dateSeed}T12:00:00`), dailyVerseOffset);

  const ml = locale === "ml";
  const chapter = lastBook && lastReading
    ? (ml ? lastBook.nameMl : lastBook.nameEn) + " " + lastReading.chapter
    : null;
  const launchers = [
    {
      label: chapter ? (ml ? "വായന തുടരുക" : "Continue reading") : copy.primaryCta,
      detail: chapter || (ml ? "66 പുസ്തകങ്ങൾ" : "66 books"),
      action: () => onResumeBible ? onResumeBible() : onOpenBible(lastReading?.bookSlug || "john", lastReading?.chapter || 4),
    },
    {
      label: ml ? "പഠന സഹായി" : "Study Mentor",
      detail: ml ? "വാക്യങ്ങളും വിഷയങ്ങളും" : "Verses & topics",
      action: () => onOpenStudy(activeDailyVerse.verseKey),
    },
    {
      label: ml ? "ആരാധനാഗാനങ്ങൾ" : "SBN Songs",
      detail: ml ? "ഗാനശേഖരം" : "Worship songs",
      action: () => onNavigateTab("songs"),
    },
    {
      label: "SBN Live",
      detail: ml ? "പ്രൊജക്ടർ" : "Projector studio",
      action: () => onOpenSbnLive?.("cues"),
    },
  ];
  const tools = [
    { label: ml ? "ബൈബിൾ ഭൂപടം" : "Bible Atlas", Icon: MapPinned, action: () => onNavigateTab("atlas"), image: atlasImage },
    { label: ml ? "3D മന്ദിരം" : "3D Sanctuary", Icon: Box, action: () => onNavigateTab("sanctuary3d"), image: templeReconImg },
    { label: ml ? "മൂലഭാഷകൾ" : "Original words", Icon: Languages, action: () => onOpenExplore("languages"), image: languagesImage },
    { label: ml ? "കാലരേഖ" : "Timeline", Icon: History, action: () => onOpenExplore("timeline"), image: timelineImage },
    { label: ml ? "ബന്ധപ്പെട്ട വാക്യങ്ങൾ" : "Cross-references", Icon: Waypoints, action: () => onOpenExplore("crossrefs") },
    { label: ml ? "വിഷയങ്ങളും ആചാരങ്ങളും" : "Topics & customs", Icon: ScrollText, action: () => onOpenExplore("topics") },
    { label: ml ? "അളവുകൾ" : "Measurements", Icon: Ruler, action: () => onNavigateTab("measurements") },
    { label: ml ? "എന്റെ ശേഖരം" : "My library", Icon: LibraryBig, action: () => onNavigateTab("library") },
  ];
  const collections = {
    characters: { label: ml ? "വ്യക്തികൾ" : "People", cards: HOME_FEATURED_CHARACTERS.map(person => ({
      title: ml ? person.nameMl : person.nameEn, image: person.imageUrl,
      action: () => onOpenCharacter ? onOpenCharacter(person.id) : onOpenExplore("characters"),
    })) },
    places: { label: ml ? "സ്ഥലങ്ങൾ" : "Places", cards: HOME_FEATURED_PLACES.map(place => ({
      title: ml ? place.ancientNameMl : place.ancientNameEn, image: place.imageUrl,
      action: () => onOpenPlace ? onOpenPlace(place.id) : onNavigateTab("atlas"),
    })) },
    patterns: { label: ml ? "മാതൃകകൾ" : "Patterns", cards: HOME_FEATURED_PATTERNS.map(pattern => ({
      title: ml ? pattern.titleMl : pattern.titleEn, image: pattern.imageUrl,
      action: () => onOpenExplore("patterns"),
    })) },
    gallery: { label: ml ? "ചിത്രങ്ങൾ" : "Gallery", cards: HOME_FEATURED_GALLERY.map(plate => ({
      title: ml ? plate.titleMl : plate.titleEn, image: plate.imageUrl,
      action: () => onOpenExplore("visuals"),
    })) },
  };
  return (
    <div className="ark-home" lang={ml ? "ml" : "en"}>
      <h1 className="sr-only">SBN Bible</h1>
      <section className="ark-landing-shell" aria-label={ml ? "66 ബൈബിൾ പുസ്തകങ്ങൾ" : "66 books landing page"}>
        <div className="ark-landing-archive">
          <CurvedBibleArchiveHero
            locale={locale}
            initialBookSlug={lastReading?.bookSlug}
            onOpenBible={onOpenBible}
            onOpenStudy={onOpenStudy}
            onNavigateTab={tab => onNavigateTab(tab)}
            onOpenSbnLive={() => onOpenSbnLive?.("cues")}
          />
        </div>
      </section>
      <DailyVerseCard
        locale={locale}
        entry={activeDailyVerse}
        offset={dailyVerseOffset}
        onNextVerse={() => setDailyVerseOffset(value => value + 1)}
        onResetToday={() => setDailyVerseOffset(0)}
        onReadInFullContext={onOpenBible}
        onStudyPassage={onOpenStudy}
      />
      <div className="ark-wrap">
        <section className="ark-band">
          <div className="ark-heading">
            <h2>{ml ? "പഠന ഉപകരണങ്ങൾ" : "Study tools"}</h2>
          </div>
          <div className="ark-grid">
            {tools.map(({label, action, image, Icon}) =>
              <button key={label} className={image ? "ark-tile" : "ark-link"} onClick={action}>
                {image && <img alt="" src={image} loading="lazy" decoding="async"/>}
                <Icon size={21}/><strong>{label}</strong>
              </button>
            )}
          </div>
        </section>
        <section className="ark-band">
          <div className="ark-heading">
            <h2>{ml ? "പര്യവേക്ഷണം" : "Explore Scripture"}</h2>
            <button onClick={() => onOpenExplore(showcaseTab === "gallery" ? "visuals" : showcaseTab)}>
              {ml ? "എല്ലാം കാണുക" : "View all"}<ChevronRight size={16}/>
            </button>
          </div>
          <div className="ark-filters">
            {(Object.keys(collections) as DarkShowcaseTab[]).map(id =>
              <button key={id} aria-pressed={id === showcaseTab} onClick={() => setShowcaseTab(id)}>
                {collections[id].label}
              </button>
            )}
          </div>
          <div className="ark-grid ark-exhibits" key={showcaseTab}>
            {collections[showcaseTab].cards.map(({title, action, image}) =>
              <button key={title} onClick={action}>
                <div><img src={image} alt="" loading="lazy" decoding="async"/></div>
                <strong>{title}</strong>
              </button>
            )}
          </div>
        </section>
        {onOpenSbnLive &&
          <section className="ark-band ark-worship">
            <div className="ark-heading">
              <h2>{ml ? "ആരാധന" : "Worship"}</h2>
            </div>
            <div className="ark-pair">
              <button onClick={() => onNavigateTab("songs")}>
                <Music2/><strong>{ml ? "ആരാധനാഗാനങ്ങൾ" : "Worship songbook"}</strong>
                <span>{ml ? "മലയാളം · സൺഡേ സ്കൂൾ · ഇംഗ്ലീഷ്" : "Malayalam · Sunday School · English"}</span>
              </button>
              <button onClick={() => onOpenSbnLive("cues")}>
                <Radio/><strong>SBN Live</strong>
                <span>{ml ? "പ്രൊജക്ഷൻ സ്റ്റുഡിയോ" : "Open projection studio"}</span>
              </button>
            </div>
            <details onToggle={(e) => {
              if ((e.currentTarget as HTMLDetailsElement).open) setProjectorDemoOpened(true);
            }}>
              <summary><MonitorPlay/>{ml ? "പ്രൊജക്ഷൻ പരീക്ഷിക്കുക" : "Try the projector controls"}<ChevronDown/></summary>
              {projectorDemoOpened && (
                <Suspense fallback={<div className="py-10 text-center text-sm opacity-70">{ml ? "ലോഡ് ചെയ്യുന്നു..." : "Loading preview..."}</div>}>
                  <SbnLiveShowcaseSection locale={locale} onOpenSbnLive={onOpenSbnLive}/>
                </Suspense>
              )}
            </details>
          </section>
        }
        <footer className="ark-end">
          <button onClick={() => window.scrollTo(0,0)}><ChevronUp/> {ml ? "മുകളിലേക്ക്" : "Back to top"}</button>
          <PWAInstallButton locale={locale} variant="footer"/>
        </footer>
      </div>
    </div>
  );
}
