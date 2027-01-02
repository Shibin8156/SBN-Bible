import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ExploreSection, Locale } from "../types/bible";
import { UI_COPY } from "../data/i18n";
import { getSubtleEntrancePreset } from "../lib/entrance-motion";
import { CANON_66 } from "../data/canon";
import { ORIGINAL_WORDS_DATA } from "../data/original-words";
import { CROSS_REFERENCES_DATA } from "../data/cross-references";
import {
  BOOK_ENCYCLOPEDIA,
  CHARACTERS_DATA,
  PLACES_DATA,
  QUIZZES_DATA,
  TIMELINE_EVENTS,
  TOPICS_CUSTOMS_DATA,
  VISUAL_GALLERY,
  type VisualGalleryPlate,
} from "../data/encyclopedia";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Film,
  Landmark,
  Layers,
  MapPin,
  Quote,
  ScrollText,
  Search,
  Shuffle,
  Sparkles,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { PatternsConnectionsView } from "./patterns/PatternsConnectionsView";
import { DirectoryTools, ExploreHeroShowcase } from "./explore/ExploreHeroShowcase";
import { RootWordsSection } from "./explore/RootWordsSection";
import { PhotoAnimateStudio } from "./PhotoAnimateStudio";
import { BibleVerseSearchPanel } from "./BibleVerseSearchPanel";
import { ALL_PATTERN_STUDIES } from "../data/patterns-data";
import {
  pickRandomExploreBookId,
  stepExploreBookId,
  type ExploreArchiveCounts,
} from "../lib/explore-hub";
import {
  EXPLORE_FEATURE_PLATES,
  getBookVisualPlate,
  QUIZ_PLATE_MAP,
  TIMELINE_PLATE_MAP,
  TOPIC_PLATE_MAP,
} from "../lib/explore-visuals";
import {
  BOOK_CATEGORY_LABELS,
  estimateBookReadingMinutes,
  filterBookEncyclopedia,
  getBookCategoryLabel,
  getBookTestamentCounts,
  type BookCategoryFilter,
  type BookEvidenceTab,
  type BookTestamentFilter,
} from "../data/books-encyclopedia-66";
import {
  BookStructureModel,
  CharacterConstellationSvg,
  ElevationProfileModel,
  ResilientPlateImage,
} from "./ExploreVisualModels";
import {
  filterTopicsAndCustoms,
  getTopicKindCounts,
  type TopicKindFilter,
} from "../lib/topics-filter";
import {
  formatLocalizedVerseKey,
  localizeBibleReference,
  localizeBookNameList,
  localizeProperTerms,
  translateClassification,
  translateConfidence,
  translateCountry,
  translateDateDisplay,
  translateEventType,
  translatePeriodLabel,
  translatePlaceRegion,
  translateQuizCategory,
  translateQuizDifficulty,
  translateTestamentScope,
  translateTimelinePeriod,
  translateXrefRelation,
  translateXrefSource,
  translateXrefStatus,
  translateBookOutlineLine,
  translateElevationDisplay,
  translateGalleryProvenance,
  translateOriginalNameDisplay,
} from "../lib/explore-i18n";

interface Props {
  locale: Locale;
  activeSection: ExploreSection;
  onChangeSection: (s: ExploreSection) => void;
  initialVerseKey?: string;
  selectedCharId?: string;
  onSelectCharId?: (id: string) => void;
  selectedPlaceId?: string;
  onSelectPlaceId?: (id: string) => void;
  initialSearchQuery?: string;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
  onOpenStudyMentor: (refOrTopic: string) => void;
  onOpenAtlasPlace?: (placeId: string) => void;
}

export function ExploreView({
  locale,
  activeSection,
  onChangeSection,
  initialVerseKey,
  selectedCharId: controlledCharId,
  onSelectCharId,
  selectedPlaceId: controlledPlaceId,
  onSelectPlaceId,
  initialSearchQuery = "",
  onOpenBibleRef,
  onOpenStudyMentor,
  onOpenAtlasPlace,
}: Props) {
  const copy = UI_COPY[locale].explore;

  const [selectedBookId, setSelectedBookId] = useState(
    BOOK_ENCYCLOPEDIA.find((b) => b.bookId === "JHN")?.bookId || BOOK_ENCYCLOPEDIA[0].bookId
  );
  const [bookSearch, setBookSearch] = useState("");
  const [bookTestamentFilter, setBookTestamentFilter] = useState<BookTestamentFilter>("ALL");
  const [bookCategoryFilter, setBookCategoryFilter] = useState<BookCategoryFilter>("ALL");
  const [bookEvidenceTab, setBookEvidenceTab] = useState<BookEvidenceTab>("all");
  const [localCharId, setLocalCharId] = useState(CHARACTERS_DATA[3].id);
  const [localPlaceId, setLocalPlaceId] = useState(PLACES_DATA[1].id);
  const [charSearch, setCharSearch] = useState("");
  const [charTestamentFilter, setCharTestamentFilter] = useState<"ALL" | "OT" | "NT">("ALL");
  const [placeSearch, setPlaceSearch] = useState("");
  const [placeRegionFilter, setPlaceRegionFilter] = useState<string>("all");
  const [xrefFilterKey, setXrefFilterKey] = useState(
    initialVerseKey && CROSS_REFERENCES_DATA.some((x) => x.fromVerseKey === initialVerseKey)
      ? initialVerseKey
      : "ALL"
  );
  const [timelinePeriod, setTimelinePeriod] = useState("all");
  const [topicKindFilter, setTopicKindFilter] = useState<TopicKindFilter>("ALL");
  const [topicSearch, setTopicSearch] = useState("");
  const reducedMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  // Quiz & Visual Lightbox State
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [lightboxPlateId, setLightboxPlateId] = useState<string | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState<1 | 1.6 | 2.2>(1);
  const [animatePlate, setAnimatePlate] = useState<VisualGalleryPlate | null>(null);

  useEffect(() => {
    if (!lightboxPlateId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxPlateId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxPlateId]);

  const selectedCharId = controlledCharId || localCharId;
  const setSelectedCharId = (id: string) => {
    setLocalCharId(id);
    onSelectCharId?.(id);
  };

  const selectedPlaceId = controlledPlaceId || localPlaceId;
  const setSelectedPlaceId = (id: string) => {
    setLocalPlaceId(id);
    onSelectPlaceId?.(id);
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeSection]);

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const bookProfileRef = useRef<HTMLElement | null>(null);
  const charProfileRef = useRef<HTMLElement | null>(null);
  const placeProfileRef = useRef<HTMLElement | null>(null);

  const jumpToWorkspace = () => {
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSurpriseBook = () => {
    const nextId = pickRandomExploreBookId(BOOK_ENCYCLOPEDIA, selectedBookId);
    setSelectedBookId(nextId);
    onChangeSection("books");
    window.setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 90);
  };

  const archiveCounts: ExploreArchiveCounts = useMemo(
    () => ({
      books: BOOK_ENCYCLOPEDIA.length,
      patterns: ALL_PATTERN_STUDIES.length,
      characters: CHARACTERS_DATA.length,
      places: PLACES_DATA.length,
      languages: ORIGINAL_WORDS_DATA.length,
      crossrefs: CROSS_REFERENCES_DATA.length,
      timeline: TIMELINE_EVENTS.length,
      topics: TOPICS_CUSTOMS_DATA.length,
      visuals: VISUAL_GALLERY.length,
      quizzes: QUIZZES_DATA.length,
    }),
    []
  );

  const scrollToMobileProfile = (ref: { current: HTMLElement | null }) => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.setTimeout(() => {
        ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  function openVerseKeyRef(verseKey: string) {
    const [bId, chStr, vStr] = verseKey.split(".");
    const book = CANON_66.find((b) => b.id === bId);
    if (!book) return;
    onOpenBibleRef(book.slug, parseInt(chStr, 10) || 1, vStr ? parseInt(vStr, 10) : undefined);
  }

  const sectionTabs: Array<{ id: ExploreSection; label: string }> = [
    { id: "books", label: copy.tabs.books },
    { id: "patterns", label: copy.tabs.patterns },
    { id: "characters", label: copy.tabs.characters },
    { id: "places", label: copy.tabs.places },
    { id: "languages", label: copy.tabs.languages },
    { id: "crossrefs", label: copy.tabs.crossrefs },
    { id: "timeline", label: copy.tabs.timeline },
    { id: "topics", label: copy.tabs.topics },
    { id: "visuals", label: copy.tabs.visuals },
    { id: "quizzes", label: copy.tabs.quizzes },
    { id: "search", label: copy.tabs.search },
  ];

  const bookTestamentCounts = useMemo(
    () => getBookTestamentCounts(BOOK_ENCYCLOPEDIA),
    []
  );

  const filteredBooks = useMemo(
    () =>
      filterBookEncyclopedia(BOOK_ENCYCLOPEDIA, {
        testament: bookTestamentFilter,
        category: bookCategoryFilter,
        query: bookSearch,
      }),
    [bookTestamentFilter, bookCategoryFilter, bookSearch]
  );

  const activeBookEnc =
    BOOK_ENCYCLOPEDIA.find((b) => b.bookId === selectedBookId) || BOOK_ENCYCLOPEDIA[0];
  const activeChar =
    CHARACTERS_DATA.find((c) => c.id === selectedCharId) || CHARACTERS_DATA[0];
  const activePlace =
    PLACES_DATA.find((p) => p.id === selectedPlaceId) || PLACES_DATA[0];

  const filteredChars = useMemo(() => {
    const q = charSearch.trim().toLowerCase();
    return CHARACTERS_DATA.filter((c) => {
      const matchesTestament =
        charTestamentFilter === "ALL" ||
        c.testament === charTestamentFilter ||
        c.testament === "OT & NT";
      const matchesQ =
        !q ||
        c.nameEn.toLowerCase().includes(q) ||
        c.nameMl.includes(charSearch.trim()) ||
        c.titleRoleEn.toLowerCase().includes(q) ||
        c.period.toLowerCase().includes(q);
      return matchesTestament && matchesQ;
    });
  }, [charSearch, charTestamentFilter]);

  const filteredPlaces = useMemo(() => {
    const q = placeSearch.trim().toLowerCase();
    return PLACES_DATA.filter((p) => {
      const matchesRegion = placeRegionFilter === "all" || p.region === placeRegionFilter;
      const matchesQ =
        !q ||
        p.ancientNameEn.toLowerCase().includes(q) ||
        p.ancientNameMl.includes(placeSearch.trim()) ||
        p.modernName.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q);
      return matchesRegion && matchesQ;
    });
  }, [placeSearch, placeRegionFilter]);

  // Encyclopedia & Archive Search (Full 66-book Bible verses are searched live in BibleVerseSearchPanel)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return null;

    const bookMatches = CANON_66.filter(
      (b) => b.nameEn.toLowerCase().includes(q) || b.nameMl.includes(searchQuery.trim())
    );
    const charMatches = CHARACTERS_DATA.filter(
      (c) => c.nameEn.toLowerCase().includes(q) || c.nameMl.includes(searchQuery.trim())
    );
    const placeMatches = PLACES_DATA.filter(
      (p) =>
        p.ancientNameEn.toLowerCase().includes(q) ||
        p.ancientNameMl.includes(searchQuery.trim()) ||
        p.modernName.toLowerCase().includes(q)
    );

    return {
      books: bookMatches,
      characters: charMatches,
      places: placeMatches,
    };
  }, [searchQuery]);

  const filteredXrefs = useMemo(() => {
    if (xrefFilterKey === "ALL") return CROSS_REFERENCES_DATA;
    const matches = CROSS_REFERENCES_DATA.filter((x) => x.fromVerseKey === xrefFilterKey);
    return matches.length > 0 ? matches : CROSS_REFERENCES_DATA;
  }, [xrefFilterKey]);

  return (
    <div className="ark-home atlas mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 pt-4 pb-28 space-y-5 sm:space-y-6">
      <ExploreHeroShowcase
        locale={locale}
        title={copy.title}
        sectionTabs={sectionTabs}
        activeSection={activeSection}
        onChangeSection={onChangeSection}
        onJumpToWorkspace={jumpToWorkspace}
        onSurpriseBook={handleSurpriseBook}
        counts={archiveCounts}
      />

      <div id="explore-workspace-panel" ref={workspaceRef} className="scroll-mt-20">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* 0. BIBLICAL PATTERNS & CONNECTIONS RESEARCH CENTER */}
          {activeSection === "patterns" && (
            <PatternsConnectionsView locale={locale} onOpenBibleRef={onOpenBibleRef} />
          )}

          {/* 1. 66 BOOKS ENCYCLOPEDIA */}
          {activeSection === "books" && (
            <div className="grid gap-5 lg:gap-6 lg:grid-cols-12 items-start">
              {/* Unified 66-Book Archive Sidebar */}
              <aside className="lg:col-span-4 surface-panel rounded-2xl p-3.5 sm:p-4 space-y-3 lg:sticky lg:top-24 shadow-sm">
                <DirectoryTools ml={locale==="ml"} label={locale === "ml" ? "പുസ്തകങ്ങൾ" : "Canon"} ids={filteredBooks.map(b=>b.bookId)} current={selectedBookId} reset={()=>{setBookSearch("");setBookTestamentFilter("ALL");setBookCategoryFilter("ALL")}} select={id=>{setSelectedBookId(id);scrollToMobileProfile(bookProfileRef)}} />
                <div className="flex items-baseline justify-between gap-2 px-0.5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#596680] dark:text-[#b0bed8]">
                    {locale === "ml" ? "66 പുസ്തകങ്ങളുടെ വിജ്ഞാനകോശം" : "Featured Book Introductions"}
                  </h2>
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                    {filteredBooks.length}/{BOOK_ENCYCLOPEDIA.length}
                  </span>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#596680] dark:text-[#b0bed8]" />
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    aria-label={locale === "ml" ? "66 പുസ്തകങ്ങളിൽ തിരയുക" : "Search all 66 books"}
                    placeholder={
                      locale === "ml"
                        ? "പുസ്തകം, കർത്താവ്, സ്ഥലം, ചുരുൾ..."
                        : "Search 66 books, authors, scrolls..."
                    }
                    className="w-full rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] pl-10 pr-8 py-2 text-sm text-[#19223c] dark:text-[#eef2ff] placeholder:text-[#596680] dark:placeholder:text-[#b0bed8] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none"
                  />
                  {bookSearch && (
                    <button
                      type="button"
                      onClick={() => setBookSearch("")}
                      aria-label={locale === "ml" ? "തിരച്ചിൽ മായ്ക്കുക" : "Clear book search"}
                      className="absolute right-2.5 top-2 rounded-lg p-1 text-[#596680] hover:text-[#19223c] dark:text-[#b0bed8] dark:hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#19223c]/10 dark:border-white/12 bg-[#eef1fa] dark:bg-[#101931] p-1 text-xs font-semibold">
                  {(["ALL", "OT", "NT"] as const).map((t) => {
                    const count = bookTestamentCounts[t];
                    const label =
                      t === "ALL"
                        ? locale === "ml"
                          ? `എല്ലാം (${count})`
                          : `All (${count})`
                        : locale === "ml"
                        ? `${t === "OT" ? "പ.നിയമം" : "പു.നിയമം"} (${count})`
                        : `${t} (${count})`;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setBookTestamentFilter(t);
                          setBookCategoryFilter("ALL");
                        }}
                        className={`rounded-lg py-1.5 cursor-pointer transition-colors ${
                          bookTestamentFilter === t
                            ? "bg-[#19223c] dark:bg-[#eef2ff] text-[#eef2ff] dark:text-[#19223c] shadow-xs"
                            : "text-[#596680] dark:text-[#b0bed8] hover:text-[#19223c] dark:hover:text-[#eef2ff]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <select
                    value={bookCategoryFilter}
                    onChange={(e) => setBookCategoryFilter(e.target.value as BookCategoryFilter)}
                    aria-label={locale === "ml" ? "വിഭാഗം തിരഞ്ഞെടുക്കുക" : "Filter by canonical division"}
                    className="w-full appearance-none rounded-xl border border-[#19223c]/12 dark:border-white/12 bg-[#f6f7fc] dark:bg-[#101931] pl-3.5 pr-9 py-2 text-xs font-medium text-[#19223c] dark:text-[#eef2ff] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">
                      {locale === "ml" ? "എല്ലാ വിഭാഗങ്ങളും (66 പുസ്തകങ്ങൾ)" : "All Canonical Divisions"}
                    </option>
                    {(Object.keys(BOOK_CATEGORY_LABELS) as Array<keyof typeof BOOK_CATEGORY_LABELS>).map(
                      (cat) => (
                        <option key={cat} value={cat}>
                          {BOOK_CATEGORY_LABELS[cat][locale]}
                        </option>
                      )
                    )}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-2.5 h-3.5 w-3.5 text-[#596680] dark:text-[#b0bed8]"
                  />
                </div>

                <div
                  data-testid="books-catalog-list"
                  className="divide-y divide-[#19223c]/6 dark:divide-white/6 max-h-[260px] lg:max-h-[540px] overflow-y-auto pr-1"
                >
                  {filteredBooks.length === 0 ? (
                    <div className="rounded-xl border border-[#19223c]/10 dark:border-white/10 p-4 text-center space-y-2">
                      <p className="text-xs text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml"
                          ? "ഈ തിരച്ചിലിൽ പുസ്തകങ്ങളൊന്നും കണ്ടെത്തിയില്ല."
                          : "No books match that filter."}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setBookSearch("");
                          setBookTestamentFilter("ALL");
                          setBookCategoryFilter("ALL");
                        }}
                        className="text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                      >
                        {locale === "ml" ? "ഫിൽട്ടറുകൾ മാറ്റുക" : "Reset filters"}
                      </button>
                    </div>
                  ) : (
                    filteredBooks.map((b) => {
                      const isActive = selectedBookId === b.bookId;
                      return (
                        <button
                          key={b.bookId}
                          aria-pressed={isActive}
                          type="button"
                          onClick={() => {
                            setSelectedBookId(b.bookId);
                            scrollToMobileProfile(bookProfileRef);
                          }}
                          className={`w-full rounded-xl px-3 py-2 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 my-0.5 ${
                            isActive
                              ? "bg-[#eeecff] dark:bg-[#242c4a] text-[#19223c] dark:text-[#eef2ff] border border-[#5948ca]/35 dark:border-[#b7b0ff]/35"
                              : "border border-transparent hover:bg-[#eef1fa] dark:hover:bg-white/[0.06] text-[#19223c] dark:text-[#eef2ff]"
                          }`}
                        >
                          <div className="min-w-0 flex items-baseline gap-2">
                            <span
                              className={`font-mono-tabular text-[11px] font-semibold shrink-0 ${
                                isActive
                                  ? "text-[#5948ca] dark:text-[#b7b0ff]"
                                  : "text-[#596680] dark:text-[#b0bed8]"
                              }`}
                            >
                              {String(b.bookNumber).padStart(2, "0")}
                            </span>
                            <span className="text-sm font-semibold truncate">
                              {locale === "ml" ? b.nameMl : b.nameEn}
                            </span>
                          </div>
                          <span
                            className={`font-mono-tabular text-[11px] shrink-0 ${
                              isActive
                                ? "text-[#5948ca] dark:text-[#b7b0ff]"
                                : "text-[#596680] dark:text-[#b0bed8]"
                            }`}
                          >
                            {translateTestamentScope(b.testament, locale)} · {b.chapterCount}
                            {locale === "ml" ? " അ." : "c"}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </aside>

              {(() => {
                const bookPlate = getBookVisualPlate(
                  activeBookEnc.bookId,
                  activeBookEnc.category
                );
                const bookDisplay = locale === "ml" ? activeBookEnc.nameMl : activeBookEnc.nameEn;
                const readMinutes = estimateBookReadingMinutes(activeBookEnc.verseCount);
                const divisionLabel = getBookCategoryLabel(activeBookEnc.category, locale);

                return (
                  <article
                    ref={bookProfileRef}
                    data-testid="book-dossier"
                    className="lg:col-span-8 surface-panel rounded-2xl overflow-hidden shadow-sm scroll-mt-24"
                  >
                    {/* Book Editorial Museum Plate */}
                    <div className="relative h-52 sm:h-64 overflow-hidden border-b border-[#19223c]/10 dark:border-white/10 bg-[#0d1428]">
                      <motion.div
                        key={activeBookEnc.bookId}
                        initial={reducedMotion ? { opacity: 1 } : { opacity: 0.45, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: reducedMotion ? 0 : 0.4, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0"
                      >
                        <ResilientPlateImage
                          src={bookPlate.imageUrl}
                          alt={bookPlate.altEn}
                          fallbackTitle={bookDisplay}
                        />
                      </motion.div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#090e1d]/96 via-[#090e1d]/62 to-[#090e1d]/24"
                      />

                      {/* Quick Plate Navigation Controls */}
                      <div className="absolute right-3 top-3 sm:right-5 sm:top-4 z-10 flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid="book-prev-btn"
                          aria-label={locale === "ml" ? "മുമ്പത്തെ പുസ്തകം" : "Previous book"}
                          onClick={() =>
                            setSelectedBookId(stepExploreBookId(BOOK_ENCYCLOPEDIA, activeBookEnc.bookId, -1))
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-[#090e1d]/65 backdrop-blur-md text-[#f6f7fc] hover:border-[#b7b0ff] hover:text-[#b7b0ff] cursor-pointer transition-colors"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-testid="book-random-btn"
                          aria-label={locale === "ml" ? "മറ്റൊരു പുസ്തകം" : "Random book"}
                          onClick={() =>
                            setSelectedBookId(pickRandomExploreBookId(BOOK_ENCYCLOPEDIA, activeBookEnc.bookId))
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-[#090e1d]/65 backdrop-blur-md text-[#b7b0ff] hover:border-[#b7b0ff] hover:bg-[#090e1d]/85 cursor-pointer transition-colors"
                        >
                          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-testid="book-next-btn"
                          aria-label={locale === "ml" ? "അടുത്ത പുസ്തകം" : "Next book"}
                          onClick={() =>
                            setSelectedBookId(stepExploreBookId(BOOK_ENCYCLOPEDIA, activeBookEnc.bookId, 1))
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/25 bg-[#090e1d]/65 backdrop-blur-md text-[#f6f7fc] hover:border-[#b7b0ff] hover:text-[#b7b0ff] cursor-pointer transition-colors"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 space-y-1 text-[#eef2ff]">
                        <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b7b0ff] drop-shadow-xs">
                          {locale === "ml"
                            ? `പുസ്തകം ${String(activeBookEnc.bookNumber).padStart(2, "0")}/66`
                            : `Book ${String(activeBookEnc.bookNumber).padStart(2, "0")} of 66`}
                          {" · "}
                          {translateTestamentScope(activeBookEnc.testament, locale)}
                          {" · "}
                          {divisionLabel}
                          {" · "}
                          {activeBookEnc.chapterCount} {locale === "ml" ? "അദ്ധ്യായങ്ങൾ" : "ch"}
                          {" · "}
                          {activeBookEnc.verseCount.toLocaleString()} {locale === "ml" ? "വാക്യങ്ങൾ" : "v"}
                          {" · "}
                          ~{readMinutes} {locale === "ml" ? "മിനിറ്റ്" : "min read"}
                        </p>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance drop-shadow-xs">
                            {bookDisplay}
                          </h2>
                          <span className="text-xs sm:text-sm font-medium text-[#ccd4ec]">
                            {activeBookEnc.originalTitle}
                          </span>
                        </div>
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#b7b0ff]/75 to-transparent"
                      />
                    </div>

                    <div className="p-4 sm:p-6 space-y-5">
                      {/* Compact Plate Subtitle & Date Provenance */}
                      <p className="text-xs text-[#596680] dark:text-[#b0bed8] leading-relaxed">
                        {locale === "ml" ? bookPlate.captionMl : bookPlate.captionEn}
                        <span aria-hidden="true"> · </span>
                        <span className="font-medium text-[#19223c] dark:text-[#eef2ff]">
                          {translateDateDisplay(activeBookEnc.dateRange, locale)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{translateConfidence(activeBookEnc.dateConfidence, locale)}</span>
                      </p>

                      {/* Focused Evidence Tabs + Reader / Mentor CTAs on One Balanced Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div
                          role="tablist"
                          aria-label={locale === "ml" ? "വിവര വിഭാഗങ്ങൾ" : "Book evidence sections"}
                          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#19223c]/10 dark:border-white/12 bg-[#eef1fa] dark:bg-[#101931] p-1 text-xs font-semibold"
                        >
                          {(
                            [
                              {
                                id: "all" as const,
                                icon: Layers,
                                label: locale === "ml" ? "സമ്പൂർണ്ണ വിവരങ്ങൾ" : "All Details",
                              },
                              {
                                id: "inside" as const,
                                icon: BookOpen,
                                label: locale === "ml" ? "വേദപുസ്തകത്തിൽ നിന്ന്" : "Inside the Bible",
                              },
                              {
                                id: "outside" as const,
                                icon: Landmark,
                                label: locale === "ml" ? "പുരാവസ്തു & ചരിത്ര തെളിവുകൾ" : "Outside the Bible",
                              },
                            ]
                          ).map((tab) => {
                            const TabIcon = tab.icon;
                            return (
                              <button
                                key={tab.id}
                                role="tab"
                                aria-selected={bookEvidenceTab === tab.id}
                                type="button"
                                onClick={() => setBookEvidenceTab(tab.id)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 cursor-pointer transition-colors ${
                                  bookEvidenceTab === tab.id
                                    ? "bg-[#19223c] dark:bg-[#eef2ff] text-[#eef2ff] dark:text-[#19223c] shadow-xs"
                                    : "text-[#596680] dark:text-[#b0bed8] hover:text-[#19223c] dark:hover:text-[#eef2ff]"
                                }`}
                              >
                                <TabIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{tab.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenStudyMentor(
                                `${activeBookEnc.nameEn} historical background, internal message, and archaeological evidence`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#19223c]/15 dark:border-white/15 px-3.5 py-1.5 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-[#5948ca] dark:text-[#b7b0ff]" aria-hidden="true" />
                            <span>{locale === "ml" ? "സ്റ്റഡി മെന്ററിൽ പഠിക്കുക" : "Study in Mentor"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenBibleRef(activeBookEnc.slug, 1)}
                            className="group inline-flex items-center gap-1.5 rounded-xl bg-[#19223c] dark:bg-[#eef2ff] px-4 py-1.5 text-xs font-semibold text-[#eef2ff] dark:text-[#19223c] shadow-sm hover:opacity-90 cursor-pointer transition-opacity"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {locale === "ml"
                                ? `${activeBookEnc.nameMl} വായിക്കുക`
                                : `Open ${activeBookEnc.nameEn} in Reader`}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Museum Accession Ledger (<dl> grid with clean hairlines) */}
                      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 border-y border-[#19223c]/10 dark:border-white/10 py-4 text-sm">
                        <div className="space-y-0.5">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                            {locale === "ml" ? "മൂലഭാഷയും സാഹിത്യശൈലിയും" : "Original Language & Genre"}
                          </dt>
                          <dd className="text-[#19223c] dark:text-[#eef2ff] leading-snug">
                            {locale === "ml"
                              ? `${activeBookEnc.originalLanguageMl} · ${activeBookEnc.genreMl}`
                              : `${activeBookEnc.originalLanguageEn} · ${activeBookEnc.genreEn}`}
                          </dd>
                        </div>

                        <div className="space-y-0.5">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                            {locale === "ml" ? "കർത്താവ്" : "Author & Tradition"}
                          </dt>
                          <dd className="text-[#19223c] dark:text-[#eef2ff] leading-snug">
                            {locale === "ml" ? activeBookEnc.authorMl : activeBookEnc.authorEn}
                          </dd>
                        </div>

                        <div className="space-y-0.5">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                            {locale === "ml" ? "ചരിത്ര-ഭൂമിശാസ്ത്ര പശ്ചാത്തലം" : "Historical & Geographical Setting"}
                          </dt>
                          <dd className="text-[#56647e] dark:text-[#ccd4ec] leading-snug">
                            {locale === "ml"
                              ? activeBookEnc.historicalSettingMl
                              : activeBookEnc.historicalSettingEn}
                          </dd>
                        </div>

                        <div className="space-y-0.5">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                            {locale === "ml" ? "പ്രഥമ വായനക്കാർ" : "Original Audience"}
                          </dt>
                          <dd className="text-[#56647e] dark:text-[#ccd4ec] leading-snug">
                            {locale === "ml" ? activeBookEnc.audienceMl : activeBookEnc.audienceEn}
                          </dd>
                        </div>

                        <div className="sm:col-span-2 space-y-0.5 pt-2 border-t border-[#19223c]/8 dark:border-white/8">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                            {locale === "ml" ? "പുസ്തകത്തിന്റെ പ്രധാന ലക്ഷ്യം" : "Core Purpose & Message"}
                          </dt>
                          <dd className="text-[#19223c] dark:text-[#eef2ff] leading-relaxed max-w-prose">
                            {locale === "ml" ? activeBookEnc.purposeMl : activeBookEnc.purposeEn}
                          </dd>
                        </div>

                        <div className="space-y-0.5 pt-2 border-t border-[#19223c]/8 dark:border-white/8">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                            {locale === "ml" ? "പ്രധാന വ്യക്തികൾ" : "Key Biblical Figures"}
                          </dt>
                          <dd className="text-[#56647e] dark:text-[#ccd4ec] text-xs leading-relaxed">
                            {activeBookEnc.keyFiguresEn
                              .map((f) => localizeProperTerms(f, locale))
                              .join(" · ")}
                          </dd>
                        </div>

                        <div className="space-y-0.5 pt-2 border-t border-[#19223c]/8 dark:border-white/8">
                          <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                            {locale === "ml" ? "പ്രധാന സ്ഥലങ്ങൾ" : "Key Locations"}
                          </dt>
                          <dd className="text-[#56647e] dark:text-[#ccd4ec] text-xs leading-relaxed">
                            {activeBookEnc.keyPlacesEn
                              .map((p) => localizeProperTerms(p, locale))
                              .join(" · ")}
                          </dd>
                        </div>
                      </dl>

                      {/* INSIDE THE BIBLE SECTION */}
                      {(bookEvidenceTab === "all" || bookEvidenceTab === "inside") && (
                        <section
                          aria-label={locale === "ml" ? "വേദപുസ്തകത്തിനുള്ളിലെ വിവരങ്ങൾ" : "Inside the Bible"}
                          className="rounded-xl bg-[#f6f7fc] dark:bg-[#101931] p-4 sm:p-5 space-y-3.5"
                        >
                          <div className="flex items-center gap-2 border-b border-[#19223c]/10 dark:border-white/10 pb-2.5">
                            <BookOpen className="h-4 w-4 text-[#5948ca] dark:text-[#b7b0ff]" />
                            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5948ca] dark:text-[#b7b0ff]">
                              {locale === "ml"
                                ? "വേദപുസ്തകത്തിനുള്ളിൽ നിന്ന് (ആന്തരിക തെളിവുകളും ബന്ധങ്ങളും)"
                                : "Inside the Bible · Internal Evidence & Cross-Testament Links"}
                            </h3>
                          </div>

                          <div className="space-y-2.5 text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed max-w-prose">
                            <p>
                              <strong className="text-[#19223c] dark:text-[#eef2ff]">
                                {locale === "ml" ? "ആന്തരിക സാക്ഷ്യം: " : "Biblical Witness: "}
                              </strong>
                              {locale === "ml"
                                ? activeBookEnc.internalEvidenceMl
                                : activeBookEnc.internalEvidenceEn}
                            </p>
                            <p>
                              <strong className="text-[#19223c] dark:text-[#eef2ff]">
                                {locale === "ml" ? "കർത്തൃത്വ പാരമ്പര്യം: " : "Authorship & Literary Context: "}
                              </strong>
                              {locale === "ml"
                                ? activeBookEnc.authorshipNoteMl
                                : activeBookEnc.authorshipNoteEn}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-[#19223c]/8 dark:border-white/8">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8] mb-2">
                              {locale === "ml" ? "സവിശേഷതകൾ" : "Distinctive Biblical Features"}
                            </p>
                            <ul className="space-y-1.5 text-xs sm:text-sm text-[#19223c] dark:text-[#eef2ff]">
                              {(locale === "ml"
                                ? activeBookEnc.distinctiveFeaturesMl
                                : activeBookEnc.distinctiveFeaturesEn
                              ).map((feat, idx) => (
                                <li key={idx} className="flex items-baseline gap-2.5">
                                  <span className="font-mono-tabular text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff] shrink-0">
                                    0{idx + 1}
                                  </span>
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </section>
                      )}

                      {/* OUTSIDE THE BIBLE SECTION */}
                      {(bookEvidenceTab === "all" || bookEvidenceTab === "outside") && (
                        <section
                          aria-label={
                            locale === "ml"
                              ? "വേദപുസ്തകത്തിന് പുറത്തുനിന്നുള്ള തെളിവുകൾ"
                              : "Outside the Bible"
                          }
                          className="rounded-xl bg-[#eef3f1]/80 dark:bg-[#101c26] p-4 sm:p-5 space-y-3.5"
                        >
                          <div className="flex items-center gap-2 border-b border-[#19223c]/10 dark:border-white/10 pb-2.5">
                            <Landmark className="h-4 w-4 text-[#2e6b58] dark:text-[#73c2a6]" />
                            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#2e6b58] dark:text-[#73c2a6]">
                              {locale === "ml"
                                ? "വേദപുസ്തകത്തിന് പുറത്തുനിന്ന് (പുരാവസ്തു, കൈയെഴുത്തുപ്രതികൾ & ചരിത്രം)"
                                : "Outside the Bible · Archaeology, Manuscripts & Extra-Biblical History"}
                            </h3>
                          </div>

                          <div className="space-y-3 text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed max-w-prose">
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#19223c] dark:text-[#eef2ff] mb-0.5">
                                {locale === "ml"
                                  ? "പുരാവസ്തു & സമകാലിക ചരിത്ര രേഖകൾ"
                                  : "Archaeology, Inscriptions & Ancient Records"}
                              </p>
                              <p>
                                {locale === "ml"
                                  ? activeBookEnc.archaeologyAndExternalMl
                                  : activeBookEnc.archaeologyAndExternalEn}
                              </p>
                            </div>

                            <div className="pt-2.5 border-t border-[#19223c]/8 dark:border-white/8">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#19223c] dark:text-[#eef2ff] mb-0.5 flex items-center gap-1.5">
                                <ScrollText className="h-3.5 w-3.5 text-[#5948ca] dark:text-[#b7b0ff]" />
                                <span>
                                  {locale === "ml"
                                    ? "പുരാതന കൈയെഴുത്തുപ്രതികളും പാപ്പിറസ് ശേഖരങ്ങളും"
                                    : "Dead Sea Scrolls, Papyri & Manuscript Witnesses"}
                                </span>
                              </p>
                              <p>
                                {locale === "ml"
                                  ? activeBookEnc.manuscriptEvidenceMl
                                  : activeBookEnc.manuscriptEvidenceEn}
                              </p>
                            </div>

                            <div className="pt-2.5 border-t border-[#19223c]/8 dark:border-white/8">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#19223c] dark:text-[#eef2ff] mb-0.5">
                                {locale === "ml"
                                  ? "കാനോൻ രൂപീകരണവും ചരിത്രപരമായ സ്വീകാര്യതയും"
                                  : "Canon Formation & Historical Reception"}
                              </p>
                              <p>
                                {locale === "ml"
                                  ? activeBookEnc.canonAndReceptionMl
                                  : activeBookEnc.canonAndReceptionEn}
                              </p>
                            </div>
                          </div>
                        </section>
                      )}

                      {/* Interactive Architectural Structure Visual Model */}
                      {(bookEvidenceTab === "all" || bookEvidenceTab === "inside") && (
                        <BookStructureModel
                          locale={locale}
                          bookSlug={activeBookEnc.slug}
                          bookName={bookDisplay}
                          outline={
                            locale === "ml"
                              ? activeBookEnc.outlineEn.map((line) =>
                                  translateBookOutlineLine(line, locale)
                                )
                              : activeBookEnc.outlineEn
                          }
                          themes={locale === "ml" ? activeBookEnc.themesMl : activeBookEnc.themesEn}
                          onOpenChapter={(slug, ch) => onOpenBibleRef(slug, ch)}
                        />
                      )}

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#19223c]/10 dark:border-white/10">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs pt-1">
                          <span className="text-[#596680] dark:text-[#b0bed8] font-medium">
                            {locale === "ml" ? "പ്രധാന വാക്യങ്ങൾ:" : "Key Passages:"}
                          </span>
                          {activeBookEnc.keyVerses.map((vk) => (
                            <button
                              key={vk}
                              type="button"
                              onClick={() => openVerseKeyRef(vk)}
                              className="font-mono-tabular font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                            >
                              {formatLocalizedVerseKey(vk, locale)}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenBibleRef(activeBookEnc.slug, 1)}
                          className="mt-1 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] hover:text-[#5948ca] dark:hover:text-[#b7b0ff] cursor-pointer transition-colors"
                        >
                          {locale === "ml"
                            ? `${activeBookEnc.nameMl} അദ്ധ്യായം 1 തുറക്കുക →`
                            : `Read ${activeBookEnc.nameEn} Chapter 1 →`}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })()}
            </div>
          )}

          {/* 2. CHARACTER PROFILES & RELATIONSHIP EXPLORER */}
          {activeSection === "characters" && (
            <div className="grid gap-6 lg:gap-8 lg:grid-cols-12 items-start">
              {/* Character Directory Sidebar */}
              <aside className="lg:col-span-4 surface-panel rounded-2xl p-3.5 sm:p-4 space-y-3 lg:sticky lg:top-24 shadow-sm">
                <DirectoryTools ml={locale==="ml"} label={copy.tabs.characters} ids={filteredChars.map(c=>c.id)} current={selectedCharId} reset={()=>{setCharSearch("");setCharTestamentFilter("ALL")}} select={id=>{setSelectedCharId(id);scrollToMobileProfile(charProfileRef)}} />
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#596680] dark:text-[#b0bed8]" />
                  <input
                    type="text"
                    aria-label={copy.tabs.characters}
                    value={charSearch}
                    onChange={(e) => setCharSearch(e.target.value)}
                    placeholder={locale === "ml" ? "വ്യക്തിയെ തിരയുക..." : `Search ${CHARACTERS_DATA.length} biblical figures...`}
                    className="w-full rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] pl-10 pr-4 py-2 text-sm text-[#19223c] dark:text-[#eef2ff] placeholder:text-[#596680] dark:placeholder:text-[#b0bed8] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#19223c]/10 dark:border-white/12 bg-[#eef1fa] dark:bg-[#101931] p-1 text-xs font-semibold">
                  {(["ALL", "OT", "NT"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCharTestamentFilter(t)}
                      className={`rounded-lg py-1.5 cursor-pointer transition-colors ${
                        charTestamentFilter === t
                          ? "bg-[#19223c] dark:bg-[#eef2ff] text-[#eef2ff] dark:text-[#19223c] shadow-xs"
                          : "text-[#596680] dark:text-[#b0bed8] hover:text-[#19223c] dark:hover:text-[#eef2ff]"
                      }`}
                    >
                      {t === "ALL"
                        ? locale === "ml"
                          ? "എല്ലാം"
                          : "All"
                        : locale === "ml"
                        ? t === "OT"
                          ? "പ.നിയമം"
                          : "പു.നിയമം"
                        : t}
                    </button>
                  ))}
                </div>

                <div className="space-y-1 max-h-[250px] lg:max-h-[560px] overflow-y-auto pr-1">
                  {filteredChars.map((c) => {
                    const isActive = selectedCharId === c.id;
                    return (
                      <button
                        key={c.id}
                        aria-pressed={isActive}
                        type="button"
                        onClick={() => {
                          setSelectedCharId(c.id);
                          scrollToMobileProfile(charProfileRef);
                        }}
                        className={`w-full rounded-xl border p-2.5 text-left cursor-pointer transition-colors flex items-center gap-3 ${
                          isActive
                            ? "border-[#5948ca]/35 dark:border-[#b7b0ff]/35 bg-[#eeecff] dark:bg-[#242c4a]"
                            : "border-transparent hover:bg-[#eef1fa] dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        <img
                          src={c.imageUrl}
                          alt={c.imageAltEn}
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-cover shrink-0 border border-[#19223c]/10 dark:border-white/12"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium text-[#5948ca] dark:text-[#b7b0ff] truncate">
                            {translateTestamentScope(c.testament, locale)} ·{" "}
                            {translatePeriodLabel(c.period, locale)}
                          </p>
                          <h3 className="font-display text-sm font-semibold text-[#19223c] dark:text-[#eef2ff] truncate">
                            {locale === "ml" ? c.nameMl : c.nameEn}
                          </h3>
                          <p className="text-xs text-[#596680] dark:text-[#b0bed8] truncate">
                            {locale === "ml" ? c.titleRoleMl : c.titleRoleEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Character Profile Dossier */}
              <article
                ref={charProfileRef}
                className="lg:col-span-8 surface-panel rounded-2xl overflow-hidden shadow-sm scroll-mt-20"
              >
                {/* Profile Hero Plate */}
                <div className="relative h-52 sm:h-72 overflow-hidden border-b border-[#19223c]/10 dark:border-white/10">
                  <img
                    key={activeChar.id}
                    src={activeChar.imageUrl}
                    alt={activeChar.imageAltEn}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#090e1d]/95 via-[#090e1d]/45 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-7 space-y-1 text-[#eef2ff]">
                    <p className="text-xs font-semibold tracking-wide text-[#b7b0ff]">
                      {translateTestamentScope(activeChar.testament, locale)} ·{" "}
                      {translatePeriodLabel(activeChar.period, locale)} ·{" "}
                      {translateClassification(activeChar.imageClassification, locale)}
                    </p>
                    <h2 className="font-display text-2xl sm:text-4xl font-bold text-balance">
                      {locale === "ml" ? activeChar.nameMl : activeChar.nameEn}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#ccd4ec]">
                      {locale === "ml" ? activeChar.titleRoleMl : activeChar.titleRoleEn}
                    </p>
                  </div>
                </div>

                <div className="p-4 sm:p-7 space-y-6">
                  <p className="text-xs text-[#596680] dark:text-[#b0bed8]">
                    {locale === "ml" ? activeChar.imageCaptionMl : activeChar.imageCaptionEn}
                  </p>

                  {/* Linguistic & Identity Accession Ledger */}
                  <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 border-y border-[#19223c]/10 dark:border-white/10 py-4">
                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "മൂലനാമവും അർത്ഥവും" : "Original Name & Meaning"}
                      </dt>
                      <dd className="text-sm font-semibold text-[#19223c] dark:text-[#eef2ff]">
                        {translateOriginalNameDisplay(activeChar.originalName, locale)}
                      </dd>
                      <dd className="text-xs text-[#56647e] dark:text-[#ccd4ec]">
                        {locale === "ml" ? activeChar.nameMeaningMl : activeChar.nameMeaningEn}
                      </dd>
                    </div>

                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "കാലഘട്ടവും ഗോത്രവും" : "Timeline & Lineage"}
                      </dt>
                      <dd className="font-mono-tabular tabular-nums text-sm font-semibold text-[#19223c] dark:text-[#eef2ff]">
                        {translateDateDisplay(activeChar.lifespanOrDate, locale)}
                      </dd>
                      <dd className="text-xs text-[#56647e] dark:text-[#ccd4ec]">
                        {locale === "ml" ? activeChar.tribeOrOriginMl : activeChar.tribeOrOriginEn}
                      </dd>
                    </div>

                    <div className="space-y-0.5 pt-2 border-t border-[#19223c]/8 dark:border-white/8">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "തൊഴിലും ശുശ്രൂഷയും" : "Occupation & Calling"}
                      </dt>
                      <dd className="text-sm text-[#19223c] dark:text-[#eef2ff]">
                        {locale === "ml" ? activeChar.occupationMl : activeChar.occupationEn}
                      </dd>
                    </div>

                    <div className="space-y-0.5 pt-2 border-t border-[#19223c]/8 dark:border-white/8">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "ജന്മദേശവും പ്രധാന സ്ഥലങ്ങളും" : "Birthplace & Key Regions"}
                      </dt>
                      <dd className="space-y-1">
                        {activeChar.birthplace.placeId ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPlaceId(activeChar.birthplace.placeId!);
                              onChangeSection("places");
                            }}
                            className="inline-flex items-center gap-1 text-sm font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            <span>{locale === "ml" ? activeChar.birthplace.labelMl : activeChar.birthplace.labelEn}</span>
                          </button>
                        ) : (
                          <p className="text-sm font-semibold text-[#19223c] dark:text-[#eef2ff]">
                            {locale === "ml" ? activeChar.birthplace.labelMl : activeChar.birthplace.labelEn}
                          </p>
                        )}
                        {activeChar.keyLocations.length > 0 && (
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                            {activeChar.keyLocations.map((loc, idx) =>
                              loc.placeId ? (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setSelectedPlaceId(loc.placeId!);
                                    onChangeSection("places");
                                  }}
                                  className="text-[#56647e] dark:text-[#ccd4ec] hover:text-[#5948ca] dark:hover:text-[#b7b0ff] hover:underline cursor-pointer"
                                >
                                  {locale === "ml" ? loc.labelMl : loc.labelEn}
                                </button>
                              ) : (
                                <span key={idx} className="text-[#596680] dark:text-[#b0bed8]">
                                  {locale === "ml" ? loc.labelMl : loc.labelEn}
                                </span>
                              )
                            )}
                          </div>
                        )}
                      </dd>
                    </div>
                  </dl>

                  {/* Biography & Architectural Pull-Quote */}
                  <div className="space-y-4">
                    <p className="text-sm sm:text-base leading-relaxed text-[#56647e] dark:text-[#ccd4ec] max-w-prose">
                      {locale === "ml" ? activeChar.bioMl : activeChar.bioEn}
                    </p>

                    <blockquote className="rounded-xl bg-[#eeecff]/55 dark:bg-[#1c2444]/65 border border-[#5948ca]/15 dark:border-[#b7b0ff]/20 p-4 sm:p-5 space-y-1.5">
                      <div className="flex items-start gap-2.5">
                        <Quote className="h-4 w-4 text-[#5948ca] dark:text-[#b7b0ff] shrink-0 mt-1" />
                        <p className={`text-sm sm:text-base text-[#19223c] dark:text-[#eef2ff] max-w-prose ${locale === "ml" ? "scripture-serif-ml" : "font-serif-en italic"}`}>
                          {locale === "ml" ? activeChar.memorableQuoteMl : activeChar.memorableQuoteEn}
                        </p>
                      </div>
                      <p className="pl-6.5 text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                        — {localizeBibleReference(activeChar.memorableQuoteRef, locale)}
                      </p>
                    </blockquote>
                  </div>

                  {/* Family Tree & Books Appearing In */}
                  <div className="grid gap-6 sm:grid-cols-2 border-t border-[#19223c]/10 dark:border-white/10 pt-5">
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "കുടുംബ പശ്ചാത്തലം" : "Family & Household"}
                      </h3>
                      <dl className="space-y-1.5 text-xs text-[#56647e] dark:text-[#ccd4ec]">
                        {activeChar.family.parentsEn && (
                          <div>
                            <dt className="inline font-semibold text-[#19223c] dark:text-[#eef2ff]">
                              {locale === "ml" ? "മാതാപിതാക്കൾ: " : "Parents: "}
                            </dt>
                            <dd className="inline">{locale === "ml" ? activeChar.family.parentsMl : activeChar.family.parentsEn}</dd>
                          </div>
                        )}
                        {activeChar.family.spouseEn && (
                          <div>
                            <dt className="inline font-semibold text-[#19223c] dark:text-[#eef2ff]">
                              {locale === "ml" ? "പങ്കാളി: " : "Spouse: "}
                            </dt>
                            <dd className="inline">{locale === "ml" ? activeChar.family.spouseMl : activeChar.family.spouseEn}</dd>
                          </div>
                        )}
                        {activeChar.family.childrenEn && (
                          <div>
                            <dt className="inline font-semibold text-[#19223c] dark:text-[#eef2ff]">
                              {locale === "ml" ? "മക്കൾ: " : "Children: "}
                            </dt>
                            <dd className="inline">{locale === "ml" ? activeChar.family.childrenMl : activeChar.family.childrenEn}</dd>
                          </div>
                        )}
                        {activeChar.family.siblingsEn && (
                          <div>
                            <dt className="inline font-semibold text-[#19223c] dark:text-[#eef2ff]">
                              {locale === "ml" ? "സഹോദരങ്ങൾ: " : "Siblings: "}
                            </dt>
                            <dd className="inline">{locale === "ml" ? activeChar.family.siblingsMl : activeChar.family.siblingsEn}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "തിരുവെഴുത്തു പുസ്തകങ്ങളും വാക്യങ്ങളും" : "Biblical Appearances & Key Verses"}
                      </h3>
                      <p className="text-xs text-[#56647e] dark:text-[#ccd4ec] leading-relaxed">
                        {localizeBookNameList(activeChar.booksAppearingIn, locale).join(" · ")}
                      </p>
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        {activeChar.keyRefs.map((vk) => (
                          <button
                            key={vk}
                            type="button"
                            onClick={() => openVerseKeyRef(vk)}
                            className="font-mono-tabular text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                          >
                            {formatLocalizedVerseKey(vk, locale)} →
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Defining Life Moments */}
                  <div className="space-y-3 border-t border-[#19223c]/10 dark:border-white/10 pt-5">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
                      {locale === "ml" ? "ജീവിതത്തിലെ നിർണ്ണായക ഘട്ടങ്ങൾ" : "Defining Moments in Scripture"}
                    </h3>
                    <div className="divide-y divide-[#19223c]/8 dark:divide-white/8">
                      {activeChar.definingMoments.map((m, idx) => (
                        <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="font-display text-base font-semibold text-[#19223c] dark:text-[#eef2ff]">
                              {locale === "ml" ? m.titleMl : m.titleEn}
                            </h4>
                            <button
                              type="button"
                              onClick={() => onOpenBibleRef(m.bookSlug, m.chapter, m.verse)}
                              className="inline-flex items-center gap-1 font-mono-tabular text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>{localizeBibleReference(m.ref, locale)}</span>
                            </button>
                          </div>
                          <p className="text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed max-w-prose">
                            {locale === "ml" ? m.detailMl : m.detailEn}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Strengths, Challenges & Theological Significance */}
                  <div className="grid gap-6 sm:grid-cols-2 border-t border-[#19223c]/10 dark:border-white/10 pt-5">
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2e6b58] dark:text-[#73c2a6]">
                        {locale === "ml" ? "ആത്മീയ ശക്തികൾ" : "Character Strengths"}
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-[#56647e] dark:text-[#ccd4ec]">
                        {(locale === "ml" ? activeChar.strengthsMl : activeChar.strengthsEn).map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5948ca] dark:text-[#b7b0ff]">
                        {locale === "ml" ? "ബലഹീനതകളും പാഠങ്ങളും" : "Struggles & Lessons"}
                      </h3>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-[#56647e] dark:text-[#ccd4ec]">
                        {(locale === "ml" ? activeChar.weaknessesMl : activeChar.weaknessesEn).map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#f6f7fc] dark:bg-[#101931] p-4 sm:p-5 space-y-1.5">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5948ca] dark:text-[#b7b0ff]">
                      {locale === "ml" ? "ദൈവശാസ്ത്രപരമായ പ്രാധാന്യം" : "Theological & Historical Significance"}
                    </h3>
                    <p className="text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed max-w-prose">
                      {locale === "ml" ? activeChar.theologicalSignificanceMl : activeChar.theologicalSignificanceEn}
                    </p>
                  </div>

                  {/* Interactive Relationship Network Constellation */}
                  <div className="rounded-xl bg-[#f6f7fc] dark:bg-[#101931] p-4 sm:p-5 space-y-4">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
                      {locale === "ml" ? "ബന്ധങ്ങളുടെ ശൃംഖലയും ഭൂപടവും" : "Interactive Relationship Constellation"}
                    </h3>
                    <CharacterConstellationSvg
                      locale={locale}
                      activeChar={activeChar}
                      allCharacters={CHARACTERS_DATA}
                      onSelectChar={(id) => setSelectedCharId(id)}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenStudyMentor(activeChar.nameEn)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#5948ca] dark:bg-[#b7b0ff] px-5 py-2.5 text-xs font-semibold text-[#f6f7fc] dark:text-[#090e1d] hover:opacity-90 cursor-pointer transition-opacity"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {locale === "ml" ? "ആഴത്തിലുള്ള വ്യക്തിത്വ പഠനം" : "Generate Deep Character Study"} →
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            </div>
          )}

          {/* 2B. BIBLICAL PLACES PROFILE ENCYCLOPEDIA */}
          {activeSection === "places" && (
            <div className="grid gap-6 lg:gap-8 lg:grid-cols-12 items-start">
              {/* Place Directory Sidebar */}
              <aside className="lg:col-span-4 surface-panel rounded-2xl p-3.5 sm:p-4 space-y-3 lg:sticky lg:top-24 shadow-sm">
                <DirectoryTools ml={locale==="ml"} label={copy.tabs.places} ids={filteredPlaces.map(p=>p.id)} current={selectedPlaceId} reset={()=>{setPlaceSearch("");setPlaceRegionFilter("all")}} select={id=>{setSelectedPlaceId(id);scrollToMobileProfile(placeProfileRef)}} />
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#596680] dark:text-[#b0bed8]" />
                  <input
                    type="text"
                    aria-label={copy.tabs.places}
                    value={placeSearch}
                    onChange={(e) => setPlaceSearch(e.target.value)}
                    placeholder={locale === "ml" ? "സ്ഥലം തിരയുക..." : `Search ${PLACES_DATA.length} biblical sites...`}
                    className="w-full rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] pl-10 pr-4 py-2 text-sm text-[#19223c] dark:text-[#eef2ff] placeholder:text-[#596680] dark:placeholder:text-[#b0bed8] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <select
                    aria-label={locale === "ml" ? "പ്രദേശം തിരഞ്ഞെടുക്കുക" : "Filter place region"}
                    value={placeRegionFilter}
                    onChange={(e) => setPlaceRegionFilter(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] pl-3.5 pr-9 py-2 text-xs font-medium text-[#19223c] dark:text-[#eef2ff] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none cursor-pointer"
                  >
                    <option value="all">
                      {locale === "ml"
                        ? `എല്ലാ പ്രദേശങ്ങളും (${PLACES_DATA.length})`
                        : `All Regions (${PLACES_DATA.length})`}
                    </option>
                    {(["judea", "samaria", "galilee", "mediterranean", "sinai", "mesopotamia"] as const).map(
                      (reg) => (
                        <option key={reg} value={reg}>
                          {translatePlaceRegion(reg, locale)}
                        </option>
                      )
                    )}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-2.5 h-3.5 w-3.5 text-[#596680] dark:text-[#b0bed8]"
                  />
                </div>

                <div className="space-y-1 max-h-[250px] lg:max-h-[560px] overflow-y-auto pr-1">
                  {filteredPlaces.map((p) => {
                    const isActive = selectedPlaceId === p.id;
                    return (
                      <button
                        key={p.id}
                        aria-pressed={isActive}
                        type="button"
                        onClick={() => {
                          setSelectedPlaceId(p.id);
                          scrollToMobileProfile(placeProfileRef);
                        }}
                        className={`w-full rounded-xl border p-2.5 text-left cursor-pointer transition-colors flex items-center gap-3 ${
                          isActive
                            ? "border-[#5948ca]/35 dark:border-[#b7b0ff]/35 bg-[#eeecff] dark:bg-[#242c4a]"
                            : "border-transparent hover:bg-[#eef1fa] dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        <img
                          src={p.imageUrl}
                          alt={p.imageAltEn}
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-cover shrink-0 border border-[#19223c]/10 dark:border-white/12"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium text-[#5948ca] dark:text-[#b7b0ff] truncate">
                            {translateTestamentScope(p.testament, locale)} ·{" "}
                            {translateCountry(p.country, locale)}
                          </p>
                          <h3 className="font-display text-sm font-semibold text-[#19223c] dark:text-[#eef2ff] truncate">
                            {locale === "ml" ? p.ancientNameMl : p.ancientNameEn}
                          </h3>
                          <p className="text-xs text-[#596680] dark:text-[#b0bed8] truncate">
                            {p.modernName}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Place Profile Dossier */}
              <article
                ref={placeProfileRef}
                className="lg:col-span-8 surface-panel rounded-2xl overflow-hidden shadow-sm scroll-mt-20"
              >
                <div className="relative h-52 sm:h-72 overflow-hidden border-b border-[#19223c]/10 dark:border-white/10">
                  <img
                    key={activePlace.id}
                    src={activePlace.imageUrl}
                    alt={activePlace.imageAltEn}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#090e1d]/95 via-[#090e1d]/45 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-7 space-y-1 text-[#eef2ff]">
                    <p className="text-xs font-semibold tracking-wide text-[#b7b0ff]">
                      {translateTestamentScope(activePlace.testament, locale)} ·{" "}
                      {translateConfidence(activePlace.confidence, locale)} ·{" "}
                      {translateClassification(activePlace.imageClassification, locale)}
                    </p>
                    <h2 className="font-display text-2xl sm:text-4xl font-bold text-balance">
                      {locale === "ml" ? activePlace.ancientNameMl : activePlace.ancientNameEn}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#ccd4ec]">
                      {activePlace.modernName} · {translateCountry(activePlace.country, locale)}
                    </p>
                  </div>
                </div>

                <div className="p-4 sm:p-7 space-y-6">
                  <p className="text-xs text-[#596680] dark:text-[#b0bed8]">
                    {locale === "ml" ? activePlace.imageCaptionMl : activePlace.imageCaptionEn}
                  </p>

                  {/* Geographic Accession Ledger */}
                  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3 border-y border-[#19223c]/10 dark:border-white/10 py-4">
                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "മറ്റു പേരുകൾ" : "Alternate Names"}
                      </dt>
                      <dd className="text-xs text-[#19223c] dark:text-[#eef2ff] font-medium">
                        {activePlace.alternateNames.join(" · ")}
                      </dd>
                    </div>

                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "ഭൂമിശാസ്ത്ര സ്ഥാനം" : "Coordinates"}
                      </dt>
                      <dd className="font-mono-tabular tabular-nums text-xs font-semibold text-[#19223c] dark:text-[#eef2ff]">
                        {activePlace.lat.toFixed(4)}° N, {activePlace.lon.toFixed(4)}° E
                      </dd>
                    </div>

                    <div className="space-y-0.5">
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "ഉയരം" : "Elevation"}
                      </dt>
                      <dd className="font-mono-tabular tabular-nums text-xs text-[#19223c] dark:text-[#eef2ff]">
                        {translateElevationDisplay(activePlace.elevation, locale)}
                      </dd>
                    </div>
                  </dl>

                  {/* Topographic Elevation Scale Model */}
                  <ElevationProfileModel
                    locale={locale}
                    placeName={locale === "ml" ? activePlace.ancientNameMl : activePlace.ancientNameEn}
                    elevationText={activePlace.elevation}
                  />

                  {/* Historical Context & Theological Significance */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "ബൈബിൾ ചരിത്ര പശ്ചാത്തലം" : "Biblical & Historical Context"}
                      </h3>
                      <p className="text-sm sm:text-base leading-relaxed text-[#56647e] dark:text-[#ccd4ec] max-w-prose">
                        {locale === "ml" ? activePlace.contextMl : activePlace.contextEn}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#f6f7fc] dark:bg-[#101931] p-4 sm:p-5 space-y-1.5">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5948ca] dark:text-[#b7b0ff]">
                        {locale === "ml" ? "ദൈവശാസ്ത്ര പ്രാധാന്യം" : "Redemptive & Theological Significance"}
                      </h3>
                      <p className="text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed max-w-prose">
                        {locale === "ml" ? activePlace.significanceMl : activePlace.significanceEn}
                      </p>
                    </div>
                  </div>

                  {/* Archaeology & Modern Site */}
                  <div className="grid gap-6 sm:grid-cols-2 border-t border-[#19223c]/10 dark:border-white/10 pt-5">
                    <div className="space-y-1.5">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2e6b58] dark:text-[#73c2a6]">
                        {locale === "ml" ? "പുരാവസ്തുശാസ്ത്ര തെളിവുകൾ" : "Archaeological Findings"}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed">
                        {locale === "ml" ? activePlace.archaeologyMl : activePlace.archaeologyEn}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "ഇന്നത്തെ അവസ്ഥ" : "Present-Day Site"}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed">
                        {locale === "ml" ? activePlace.modernStatusMl : activePlace.modernStatusEn}
                      </p>
                    </div>
                  </div>

                  {/* Key Events & Associated Biblical Figures */}
                  <div className="grid gap-6 sm:grid-cols-2 border-t border-[#19223c]/10 dark:border-white/10 pt-5">
                    <div className="space-y-2.5">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "പ്രധാന സംഭവങ്ങൾ" : "Key Biblical Events"}
                      </h3>
                      <div className="divide-y divide-[#19223c]/8 dark:divide-white/8">
                        {activePlace.keyEvents.map((ev, i) => (
                          <div
                            key={i}
                            className="py-2.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-2"
                          >
                            <div className="space-y-0.5">
                              <p className="text-xs font-semibold text-[#19223c] dark:text-[#eef2ff]">
                                {locale === "ml" ? ev.titleMl : ev.titleEn}
                              </p>
                              <p className="font-mono-tabular text-[11px] text-[#596680] dark:text-[#b0bed8]">
                                {translateDateDisplay(ev.era, locale)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenBibleRef(ev.bookSlug, ev.chapter, ev.verse)}
                              className="font-mono-tabular text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline shrink-0 cursor-pointer"
                            >
                              {localizeBibleReference(ev.ref, locale)}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "ബന്ധപ്പെട്ട വ്യക്തികൾ" : "Associated Biblical Figures"}
                      </h3>
                      <div className="space-y-2">
                        {activePlace.associatedPeople.map((person, i) => {
                          const linkedChar = person.characterId
                            ? CHARACTERS_DATA.find((c) => c.id === person.characterId)
                            : undefined;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                if (person.characterId) {
                                  setSelectedCharId(person.characterId);
                                  onChangeSection("characters");
                                }
                              }}
                              disabled={!person.characterId}
                              className="w-full rounded-xl border border-[#19223c]/10 dark:border-white/12 bg-[#f6f7fc] dark:bg-[#101931] p-2.5 text-left flex items-center justify-between gap-2 hover:border-[#5948ca] dark:hover:border-[#b7b0ff] disabled:hover:border-[#19223c]/10 cursor-pointer disabled:cursor-default transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {linkedChar ? (
                                  <img
                                    src={linkedChar.imageUrl}
                                    alt={linkedChar.imageAltEn}
                                    referrerPolicy="no-referrer"
                                    className="h-9 w-9 rounded-lg object-cover shrink-0 border border-[#19223c]/10 dark:border-white/15"
                                  />
                                ) : (
                                  <Users className="h-4 w-4 text-[#5948ca] dark:text-[#b7b0ff] shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] truncate">
                                    {locale === "ml" ? person.nameMl : person.nameEn}
                                  </p>
                                  <p className="text-[11px] text-[#596680] dark:text-[#b0bed8] truncate">
                                    {locale === "ml" ? person.roleMl : person.roleEn}
                                  </p>
                                </div>
                              </div>
                              {person.characterId && (
                                <span className="text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] shrink-0">→</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Key Verses & Action Bar */}
                  <div className="border-t border-[#19223c]/10 dark:border-white/10 pt-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-semibold text-[#596680] dark:text-[#b0bed8]">
                        {locale === "ml" ? "പ്രധാന വാക്യങ്ങൾ:" : "Key Verses:"}
                      </span>
                      {activePlace.keyVerses.map((vk) => (
                        <button
                          key={vk}
                          type="button"
                          onClick={() => openVerseKeyRef(vk)}
                          className="font-mono-tabular text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                        >
                          {formatLocalizedVerseKey(vk, locale)}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      {onOpenAtlasPlace && (
                        <button
                          type="button"
                          onClick={() => onOpenAtlasPlace(activePlace.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#19223c] dark:bg-[#eef2ff] px-4 py-2 text-xs font-semibold text-[#eef2ff] dark:text-[#19223c] shadow-sm hover:opacity-90 cursor-pointer transition-opacity"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          <span>{locale === "ml" ? "ഭൂപടത്തിൽ കാണുക" : "Locate on Atlas Map"} →</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenStudyMentor(activePlace.ancientNameEn)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#5948ca] dark:bg-[#b7b0ff] px-4 py-2 text-xs font-semibold text-[#f6f7fc] dark:text-[#090e1d] hover:opacity-90 cursor-pointer transition-opacity"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{locale === "ml" ? "ആഴത്തിലുള്ള സ്ഥലപഠനം" : "Deep Place Study"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          )}

          {/* 3. ROOT WORDS EXPLORER (COMMON-READER-FIRST) */}
          {activeSection === "languages" && (
            <RootWordsSection
              locale={locale}
              initialVerseKey={initialVerseKey}
              onOpenVerseKey={openVerseKeyRef}
            />
          )}

          {/* 4. CROSS-REFERENCE EXPLORER WITH VISUAL ARCS */}
          {activeSection === "crossrefs" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#56647e] dark:text-[#ccd4ec]">
                  {locale === "ml" ? (
                    <>
                      <strong className="text-[#19223c] dark:text-[#eef2ff]">സ്ഥിരീകരിച്ച വാക്യബന്ധങ്ങളെ</strong>{" "}
                      <strong className="text-[#19223c] dark:text-[#eef2ff]">നിർദ്ദേശിത പ്രമേയ ബന്ധങ്ങളിൽ</strong> നിന്ന് വേർതിരിച്ച് കാണിക്കുന്നു.
                    </>
                  ) : (
                    <>
                      Separating <strong className="text-[#19223c] dark:text-[#eef2ff]">Established Textual Connections</strong> from{" "}
                      <strong className="text-[#19223c] dark:text-[#eef2ff]">Suggested Thematic Links</strong>.
                    </>
                  )}
                </p>
                <div className="relative">
                  <select
                    aria-label={locale === "ml" ? "ആധാര വാക്യം" : "Anchor passage"}
                    value={xrefFilterKey}
                    onChange={(e) => setXrefFilterKey(e.target.value)}
                    className="appearance-none rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#141c31] pl-3.5 pr-9 py-2 text-xs font-medium text-[#19223c] dark:text-[#eef2ff] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">
                      {locale === "ml"
                        ? `എല്ലാ ആധാരവാക്യങ്ങളും (${CROSS_REFERENCES_DATA.length})`
                        : `All Anchors (${CROSS_REFERENCES_DATA.length})`}
                    </option>
                    {Array.from(new Set(CROSS_REFERENCES_DATA.map((x) => x.fromVerseKey))).map((vk) => (
                      <option key={vk} value={vk}>
                        {locale === "ml"
                          ? `ആധാരം: ${formatLocalizedVerseKey(vk, locale)}`
                          : `Anchor: ${vk}`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-2.5 h-3.5 w-3.5 text-[#596680] dark:text-[#b0bed8]"
                  />
                </div>
              </div>

              {/* Visual Arc Diagram */}
              {(() => {
                const arcAnchorKey =
                  xrefFilterKey === "ALL"
                    ? filteredXrefs[0]?.fromVerseKey || "JHN.4.14"
                    : xrefFilterKey;
                const arcItems = filteredXrefs
                  .filter((x) => x.fromVerseKey === arcAnchorKey)
                  .slice(0, 6);
                return (
                  <div className="surface-panel rounded-2xl p-5 overflow-x-auto shadow-sm">
                    <svg viewBox="0 0 760 170" className="w-full min-w-[520px] h-40">
                      <circle cx="80" cy="135" r="7" className="fill-[#19223c] dark:fill-[#eef2ff]" />
                      <text x="80" y="156" textAnchor="middle" fontSize={locale === "ml" ? "9.5" : "11"} fontWeight="700" className="fill-[#19223c] dark:fill-[#eef2ff]">
                        {formatLocalizedVerseKey(arcAnchorKey, locale)}
                      </text>
                      {arcItems.map((xr, idx) => {
                        const targetX = 190 + idx * 100;
                        const midX = (80 + targetX) / 2;
                        const curveY = 115 - idx * 18;
                        const est = xr.connectionStatus === "established";
                        return (
                          <g key={xr.id}>
                            <path
                              d={`M 80 135 Q ${midX} ${curveY} ${targetX} 135`}
                              fill="none"
                              stroke={est ? "#5948ca" : "#2e6b58"}
                              strokeWidth={est ? "2.2" : "1.6"}
                              strokeDasharray={est ? undefined : "4 3"}
                            />
                            <circle cx={targetX} cy="135" r="5" fill={est ? "#5948ca" : "#2e6b58"} />
                            <text x={targetX} y="156" textAnchor="middle" fontSize={locale === "ml" ? "8.5" : "10"} className="fill-[#56647e] dark:fill-[#ccd4ec]">
                              {formatLocalizedVerseKey(xr.toVerseKey, locale)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                );
              })()}

              <div className="grid gap-4 md:grid-cols-2">
                {filteredXrefs.map((xr, idx) => {
                  const cardMotion = getSubtleEntrancePreset(reducedMotion, {
                    kind: "card",
                    index: idx,
                  });
                  const badgeMotion = getSubtleEntrancePreset(reducedMotion, {
                    kind: "badge",
                    index: idx,
                    baseDelay: 0.03,
                  });
                  return (
                    <motion.article
                      key={`${xrefFilterKey}-${xr.id}`}
                      initial={cardMotion.initial}
                      animate={cardMotion.animate}
                      transition={cardMotion.transition}
                      className="surface-panel rounded-2xl p-5 space-y-2 shadow-sm"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <motion.button
                          type="button"
                          initial={badgeMotion.initial}
                          animate={badgeMotion.animate}
                          transition={badgeMotion.transition}
                          onClick={() => onOpenBibleRef(xr.toBookSlug, xr.toChapter, xr.toVerse)}
                          className="inline-block origin-left font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer text-left"
                        >
                          {xrefFilterKey === "ALL" && (
                            <span className="text-[#56647e] dark:text-[#ccd4ec] font-normal mr-1.5">
                              {formatLocalizedVerseKey(xr.fromVerseKey, locale)} →
                            </span>
                          )}
                          {locale === "ml" ? xr.toRefLabelMl : xr.toRefLabelEn}
                          {xrefFilterKey !== "ALL" && " →"}
                        </motion.button>
                        <span className="text-xs text-[#596680] dark:text-[#b0bed8] shrink-0">
                          {translateXrefRelation(xr.relationType, locale)} ·{" "}
                          {translateXrefStatus(xr.connectionStatus, locale)}
                        </span>
                      </div>
                      <p className="text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed">
                        {locale === "ml" ? xr.explanationMl : xr.explanationEn}
                      </p>
                      <p className="text-[11px] text-[#596680] dark:text-[#b0bed8]">
                        {translateXrefSource(xr.sourceName, locale)}
                      </p>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. CHRONOLOGICAL TIMELINE */}
          {activeSection === "timeline" && (
            <div className="space-y-6">
              {/* Chronological Sundial Banner + Filter Ribbon */}
              <div className="surface-panel rounded-2xl overflow-hidden shadow-sm grid lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-4 relative min-h-[160px] overflow-hidden border-b lg:border-b-0 lg:border-r border-[#19223c]/10 dark:border-white/10">
                  <ResilientPlateImage
                    src={EXPLORE_FEATURE_PLATES.timelineHeader.imageUrl}
                    alt={EXPLORE_FEATURE_PLATES.timelineHeader.altEn}
                    className="h-full w-full lg:h-full object-cover"
                    fallbackTitle={locale === "ml" ? "ബൈബിൾ കാലഗണന" : "Biblical Chronology"}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#090e1d]/85 via-transparent to-transparent"
                  />
                  <p className="absolute bottom-3 left-4 right-4 text-[11px] font-semibold text-[#eef2ff] tracking-wide">
                    {translateClassification(EXPLORE_FEATURE_PLATES.timelineHeader.classification, locale)}
                  </p>
                </div>

                <div className="lg:col-span-8 p-4 sm:p-6 flex flex-col justify-center gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5948ca] dark:text-[#b7b0ff]">
                      {locale === "ml" ? "കാലഗണനാ രേഖ · 100 പ്രധാന സംഭവങ്ങൾ" : "Chronological Arc · 100 Key Events"}
                    </p>
                    <p className="text-xs sm:text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed max-w-prose">
                      {locale === "ml"
                        ? EXPLORE_FEATURE_PLATES.timelineHeader.captionMl
                        : EXPLORE_FEATURE_PLATES.timelineHeader.captionEn}
                    </p>
                  </div>
                  <div className="flex flex-nowrap sm:flex-wrap max-w-full overflow-x-auto no-scrollbar gap-1 rounded-xl border border-[#19223c]/10 dark:border-white/12 bg-[#0d1428] dark:bg-[#101931] p-1">
                    {[
                      { id: "all", label: locale === "ml" ? translateTimelinePeriod("all", locale) : "All Eras" },
                      { id: "patriarchs", label: locale === "ml" ? translateTimelinePeriod("patriarchs", locale) : "Patriarchs" },
                      { id: "exodus", label: locale === "ml" ? translateTimelinePeriod("exodus", locale) : "Exodus" },
                      { id: "monarchy", label: locale === "ml" ? translateTimelinePeriod("monarchy", locale) : "Monarchy" },
                      { id: "exile", label: locale === "ml" ? translateTimelinePeriod("exile", locale) : "Exile & Return" },
                      { id: "life_of_jesus", label: locale === "ml" ? translateTimelinePeriod("life_of_jesus", locale) : "Life of Jesus" },
                      { id: "early_church", label: locale === "ml" ? translateTimelinePeriod("early_church", locale) : "Early Church" },
                    ].map((p) => {
                      const isActive = timelinePeriod === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setTimelinePeriod(p.id)}
                          className={`relative rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            isActive
                              ? "text-[#19223c]"
                              : "text-[#b0bed8] hover:text-white"
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="timelinePeriodIndicator"
                              transition={{ type: "spring", stiffness: 460, damping: 36 }}
                              className="absolute inset-0 rounded-lg bg-[#eef2ff] shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Interactive Horizontal Chronological Milestone Ribbon */}
              <div className="surface-panel rounded-2xl p-5 overflow-x-auto shadow-sm">
                <div className="relative min-w-max flex items-start justify-between gap-4 pt-3 pb-1 px-2">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[21px] left-6 right-6 h-0.5 bg-gradient-to-r from-[#b7b0ff]/70 via-[#5948ca]/60 to-[#2e6b58]/75"
                  />
                  {(timelinePeriod === "all"
                    ? TIMELINE_EVENTS.filter((ev) =>
                        [
                          "tl-pat-creation",
                          "tl-1",
                          "tl-pat-joseph-egypt",
                          "tl-2",
                          "tl-exo-jordan-jericho",
                          "tl-3",
                          "tl-mon-solomon-temple",
                          "tl-mon-fall-samaria",
                          "tl-4",
                          "tl-exi-second-temple",
                          "tl-exi-herod-temple",
                          "tl-jes-birth",
                          "tl-6",
                          "tl-ch-pentecost",
                          "tl-7",
                          "tl-ch-fall-jerusalem",
                          "tl-ch-revelation-patmos",
                        ].includes(ev.id)
                      )
                    : TIMELINE_EVENTS.filter((ev) => ev.period === timelinePeriod)
                  ).map((ev) => {
                    const isActive = timelinePeriod === ev.period || timelinePeriod === "all";
                    return (
                      <button
                        key={`ribbon-${ev.id}`}
                        type="button"
                        onClick={() =>
                          setTimelinePeriod((prev) =>
                            prev === ev.period ? "all" : ev.period
                          )
                        }
                        className={`relative shrink-0 min-w-[144px] max-w-[160px] px-1.5 flex flex-col items-center text-center group cursor-pointer transition-opacity ${
                          isActive ? "opacity-100" : "opacity-45 hover:opacity-80"
                        }`}
                      >
                        <span
                          className={`relative z-10 h-4 w-4 rounded-full border-2 border-[#f6f7fc] dark:border-[#141c31] transition-transform group-hover:scale-125 ${
                            timelinePeriod === ev.period
                              ? "bg-[#5948ca] dark:bg-[#b7b0ff] scale-125 ring-4 ring-[#5948ca]/25 dark:ring-[#b7b0ff]/25"
                              : "bg-[#b7b0ff]"
                          }`}
                        />
                        <span className="mt-2 font-mono-tabular text-[11px] font-bold text-[#5948ca] dark:text-[#b7b0ff] leading-tight">
                          {translateDateDisplay(ev.dateDisplay, locale)}
                        </span>
                        <span className="mt-0.5 text-[11px] font-semibold text-[#19223c] dark:text-[#eef2ff] line-clamp-2 leading-tight">
                          {locale === "ml" ? ev.titleMl : ev.titleEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                {TIMELINE_EVENTS.filter((e) => timelinePeriod === "all" || e.period === timelinePeriod).map(
                  (ev) => {
                    const evPlate = TIMELINE_PLATE_MAP[ev.id];
                    return (
                      <article
                        key={ev.id}
                        className="surface-panel rounded-2xl overflow-hidden shadow-sm grid sm:grid-cols-12 items-stretch"
                      >
                        {evPlate && (
                          <div className="sm:col-span-4 relative min-h-[168px] overflow-hidden border-b sm:border-b-0 sm:border-r border-[#19223c]/10 dark:border-white/10">
                            <ResilientPlateImage
                              src={evPlate.imageUrl}
                              alt={evPlate.altEn}
                              className="h-full w-full sm:h-full object-cover"
                              fallbackTitle={locale === "ml" ? ev.titleMl : ev.titleEn}
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#090e1d]/75 via-transparent to-transparent"
                            />
                            <span className="absolute bottom-2.5 left-3 right-3 text-[10px] font-semibold uppercase tracking-wider text-[#ccd4ec]">
                              {translateClassification(evPlate.classification, locale)}
                            </span>
                          </div>
                        )}
                        <div className={`${evPlate ? "sm:col-span-8" : "sm:col-span-12"} p-5 sm:p-6 space-y-2.5 flex flex-col justify-between`}>
                          <div className="space-y-2">
                            <p className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {translateDateDisplay(ev.dateDisplay, locale)} ·{" "}
                                {translateConfidence(ev.confidence, locale)} ·{" "}
                                {translateEventType(ev.eventType, locale)}
                              </span>
                            </p>
                            <h2 className="font-display text-2xl font-bold text-[#19223c] dark:text-[#eef2ff] text-balance">
                              {locale === "ml" ? ev.titleMl : ev.titleEn}
                            </h2>
                            <p className="text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed max-w-prose">
                              {locale === "ml" ? ev.descriptionMl : ev.descriptionEn}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                            <span className="text-[#596680] dark:text-[#b0bed8] font-medium">
                              {locale === "ml" ? "വാക്യങ്ങൾ:" : "Refs:"}
                            </span>
                            {ev.verseRefs.map((vk) => (
                              <button
                                key={vk}
                                type="button"
                                onClick={() => openVerseKeyRef(vk)}
                                className="font-mono-tabular font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                              >
                                {formatLocalizedVerseKey(vk, locale)} →
                              </button>
                            ))}
                          </div>
                        </div>
                      </article>
                    );
                  }
                )}
              </div>
            </div>
          )}

          {/* 6. THEOLOGICAL TOPICS & BIBLICAL CUSTOMS */}
          {activeSection === "topics" && (() => {
            const topicCounts = getTopicKindCounts(TOPICS_CUSTOMS_DATA);
            const filteredTopics = filterTopicsAndCustoms(
              TOPICS_CUSTOMS_DATA,
              topicKindFilter,
              topicSearch
            );

            return (
              <div className="space-y-4">
                {/* Filter & Search Bar */}
                <div className="surface-panel rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-sm">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5948ca] dark:text-[#b7b0ff]">
                      {locale === "ml"
                        ? "ദൈവശാസ്ത്ര വിഷയങ്ങളും ബൈബിൾ ആചാരങ്ങളും"
                        : "Theological Themes, Festivals & Cultural Studies"}
                    </p>
                    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#19223c]/10 dark:border-white/12 bg-[#eef1fa] dark:bg-[#101931] p-1 text-xs font-semibold">
                      {(
                        [
                          {
                            id: "ALL" as const,
                            labelEn: `All (${topicCounts.all})`,
                            labelMl: `എല്ലാം (${topicCounts.all})`,
                          },
                          {
                            id: "topic" as const,
                            labelEn: `Theological Topics (${topicCounts.topic})`,
                            labelMl: `വിഷയങ്ങൾ (${topicCounts.topic})`,
                          },
                          {
                            id: "custom" as const,
                            labelEn: `Customs & Feasts (${topicCounts.custom})`,
                            labelMl: `ആചാരങ്ങളും പെരുന്നാളുകളും (${topicCounts.custom})`,
                          },
                        ]
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setTopicKindFilter(tab.id)}
                          className={`rounded-lg px-3 py-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                            topicKindFilter === tab.id
                              ? "bg-[#19223c] dark:bg-[#eef2ff] text-[#eef2ff] dark:text-[#19223c] shadow-xs"
                              : "text-[#596680] dark:text-[#b0bed8] hover:text-[#19223c] dark:hover:text-[#eef2ff]"
                          }`}
                        >
                          {locale === "ml" ? tab.labelMl : tab.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative w-full lg:w-72 shrink-0">
                    <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#596680] dark:text-[#b0bed8]" />
                    <input
                      type="text"
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder={
                        locale === "ml"
                          ? "വിഷയം, ആചാരം, വാക്യം തിരയുക..."
                          : "Filter topics, feasts, or verses..."
                      }
                      aria-label={
                        locale === "ml"
                          ? "വിഷയങ്ങളും ആചാരങ്ങളും തിരയുക"
                          : "Filter topics and biblical customs"
                      }
                      className="w-full rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] pl-9 pr-8 py-2 text-sm text-[#19223c] dark:text-[#eef2ff] placeholder:text-[#596680] dark:placeholder:text-[#b0bed8] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none"
                    />
                    {topicSearch && (
                      <button
                        type="button"
                        onClick={() => setTopicSearch("")}
                        aria-label={locale === "ml" ? "തിരയൽ മായ്ക്കുക" : "Clear topics search"}
                        className="absolute right-2 top-2 rounded-lg p-1 text-[#596680] hover:text-[#19223c] dark:text-[#b0bed8] dark:hover:text-[#eef2ff] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {filteredTopics.length === 0 ? (
                  <div className="surface-panel rounded-2xl p-6 text-center space-y-2.5">
                    <p className="font-display text-lg font-semibold text-[#19223c] dark:text-[#eef2ff]">
                      {locale === "ml"
                        ? "തിരഞ്ഞെടുത്ത തിരയലിൽ വിഷയങ്ങളൊന്നും കണ്ടെത്തിയില്ല."
                        : "No matching topics or biblical customs found."}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setTopicKindFilter("ALL");
                        setTopicSearch("");
                      }}
                      className="inline-flex items-center rounded-xl bg-[#19223c] dark:bg-[#eef2ff] px-4 py-2 text-xs font-semibold text-[#eef2ff] dark:text-[#19223c] cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      {locale === "ml" ? "എല്ലാം കാണിക്കുക" : "Show All Topics & Customs"}
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredTopics.map((item) => {
                      const topicPlate = TOPIC_PLATE_MAP[item.id] ?? EXPLORE_FEATURE_PLATES.archiveHero;
                      return (
                        <article
                          key={item.id}
                          className="surface-panel rounded-2xl overflow-hidden shadow-sm flex flex-col"
                        >
                          <div className="relative h-40 sm:h-44 overflow-hidden border-b border-[#19223c]/10 dark:border-white/10">
                            <ResilientPlateImage
                              src={topicPlate.imageUrl}
                              alt={topicPlate.altEn}
                              fallbackTitle={locale === "ml" ? item.titleMl : item.titleEn}
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#090e1d]/90 via-[#090e1d]/30 to-transparent"
                            />
                            <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 space-y-0.5 text-[#eef2ff]">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b7b0ff]">
                                {translateClassification(topicPlate.classification, locale)}
                              </p>
                              <h2 className="font-display text-lg sm:text-xl font-bold text-balance">
                                {locale === "ml" ? item.titleMl : item.titleEn}
                              </h2>
                            </div>
                          </div>

                          <div className="p-4 sm:p-5 space-y-2.5 flex-1 flex flex-col justify-between">
                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                                {item.kind === "topic"
                                  ? locale === "ml"
                                    ? "ദൈവശാസ്ത്ര വിഷയം"
                                    : "Theological Topic"
                                  : locale === "ml"
                                    ? "ബൈബിൾ ആചാരവും പെരുന്നാളും"
                                    : "Biblical Custom & Festival"}{" "}
                                ·{" "}
                                {item.keyVerses
                                  .map((vk) => formatLocalizedVerseKey(vk, locale))
                                  .join(", ")}
                              </p>
                              <p className="text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed">
                                {locale === "ml" ? item.summaryMl : item.summaryEn}
                              </p>
                              <p className="text-xs text-[#596680] dark:text-[#b0bed8] border-t border-[#19223c]/10 dark:border-white/10 pt-2.5">
                                <strong className="text-[#19223c] dark:text-[#eef2ff]">
                                  {locale === "ml"
                                    ? "പാരമ്പര്യ-ചരിത്ര വീക്ഷണം:"
                                    : "Cross-Tradition & Historical Note:"}
                                </strong>{" "}
                                {locale === "ml" ? item.traditionsNoteMl : item.traditionsNoteEn}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                              <div className="flex flex-wrap gap-2">
                                {item.keyVerses.map((vk) => (
                                  <button
                                    key={vk}
                                    type="button"
                                    onClick={() => openVerseKeyRef(vk)}
                                    className="font-mono-tabular text-xs font-semibold text-[#56647e] dark:text-[#ccd4ec] hover:text-[#5948ca] dark:hover:text-[#b7b0ff] hover:underline cursor-pointer"
                                  >
                                    {formatLocalizedVerseKey(vk, locale)}
                                  </button>
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() => onOpenStudyMentor(item.titleEn)}
                                className="text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
                              >
                                {locale === "ml"
                                  ? "സ്റ്റഡി മെന്ററിൽ പഠിക്കുക →"
                                  : "Explore in Study Mentor →"}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 7. VISUAL BIBLE GALLERY + IMAGE-TO-VIDEO STUDIO + FULLSCREEN ZOOM LIGHTBOX */}
          {activeSection === "visuals" && (
            <div className="space-y-8">
              <PhotoAnimateStudio
                locale={locale}
                externalPlate={animatePlate}
                onClearExternalPlate={() => setAnimatePlate(null)}
              />

              <div className="grid gap-6 md:grid-cols-2">
                {VISUAL_GALLERY.map((plate, plateIdx) => (
                  <figure
                    key={plate.id}
                    className="surface-panel overflow-hidden rounded-2xl shadow-sm flex flex-col group"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setLightboxPlateId(plate.id);
                        setLightboxZoom(1);
                      }}
                      className="relative h-52 sm:h-64 w-full overflow-hidden cursor-zoom-in text-left border-b border-[#19223c]/10 dark:border-white/10"
                    >
                      <img
                        src={plate.imageUrl}
                        alt={plate.titleEn}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-[#090e1d]/80 backdrop-blur-md border border-white/18 px-3 py-1 text-[11px] font-semibold text-[#eef2ff] opacity-90 group-hover:opacity-100">
                        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{locale === "ml" ? "സൂം ചെയ്യുക" : "Inspect Plate"}</span>
                      </span>
                    </button>
                    <figcaption className="p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <p className="font-mono-tabular text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                          {locale === "ml"
                            ? `ചിത്രം ${String(plateIdx + 1).padStart(2, "0")}`
                            : `Plate ${String(plateIdx + 1).padStart(2, "0")}`}{" "}
                          · {translateClassification(plate.classification, locale)} ·{" "}
                          {locale === "ml" ? "വാക്യം:" : "Ref:"}{" "}
                          {localizeBibleReference(plate.relatedPlaceOrRef, locale)}
                        </p>
                        <h2 className="font-display text-xl font-bold text-[#19223c] dark:text-[#eef2ff] text-balance">
                          {locale === "ml" ? plate.titleMl : plate.titleEn}
                        </h2>
                        <p className="text-sm text-[#56647e] dark:text-[#ccd4ec] leading-relaxed">
                          {locale === "ml" ? plate.captionMl : plate.captionEn}
                        </p>
                      </div>
                      <div className="border-t border-[#19223c]/10 dark:border-white/10 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#596680] dark:text-[#b0bed8]">
                        <span className="flex-1 min-w-[180px]">
                          {locale === "ml" ? "ഉറവിടം:" : "Provenance:"}{" "}
                          {translateGalleryProvenance(plate.provenanceNoteEn, locale)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAnimatePlate(plate)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#5948ca]/35 dark:border-[#b7b0ff]/35 bg-[#5948ca]/10 dark:bg-[#b7b0ff]/12 px-3 py-1.5 text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:bg-[#5948ca] hover:text-white dark:hover:bg-[#b7b0ff] dark:hover:text-[#090e1d] cursor-pointer transition-colors shrink-0"
                        >
                          <Film className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{locale === "ml" ? "വീഡിയോയാക്കുക" : "Animate"}</span>
                        </button>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>

              {/* Frosted Fullscreen Lightbox Modal — Deep Cosmic Sapphire */}
              <AnimatePresence>
                {lightboxPlateId && (() => {
                  const plate = VISUAL_GALLERY.find((p) => p.id === lightboxPlateId);
                  if (!plate) return null;
                  return (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setLightboxPlateId(null)}
                      role="dialog"
                      aria-modal="true"
                      aria-label={plate.titleEn}
                      className="fixed inset-0 z-50 bg-[#090e1d]/85 backdrop-blur-2xl p-3 sm:p-8 flex items-center justify-center"
                    >
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-w-5xl w-full max-h-[92vh] rounded-2xl border border-white/16 bg-[#141c31]/96 text-[#eef2ff] shadow-2xl overflow-hidden flex flex-col"
                      >
                        <div className="flex items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-5 py-3 sm:py-3.5 border-b border-white/12">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#b7b0ff] truncate">
                              {translateClassification(plate.classification, locale)} ·{" "}
                              {localizeBibleReference(plate.relatedPlaceOrRef, locale)}
                            </p>
                            <h3 className="font-display text-base sm:text-lg font-bold truncate">
                              {locale === "ml" ? plate.titleMl : plate.titleEn}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxZoom((z) =>
                                  z === 1 ? 1.6 : z === 1.6 ? 2.2 : 1
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/18 bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20 cursor-pointer transition-colors"
                            >
                              {lightboxZoom > 1 ? (
                                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span className="font-mono-tabular">{Math.round(lightboxZoom * 100)}%</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setLightboxPlateId(null)}
                              aria-label={locale === "ml" ? "ചിത്ര പ്രദർശനം അടയ്ക്കുക" : "Close plate preview"}
                              className="rounded-lg border border-white/18 bg-white/10 p-1.5 hover:bg-white/20 cursor-pointer transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 overflow-auto bg-[#090e1d]/80 flex items-center justify-center p-4 min-h-[260px]">
                          <img
                            src={plate.imageUrl}
                            alt={plate.titleEn}
                            referrerPolicy="no-referrer"
                            onClick={() =>
                              setLightboxZoom((z) =>
                                z === 1 ? 1.6 : z === 1.6 ? 2.2 : 1
                              )
                            }
                            style={{ transform: `scale(${lightboxZoom})` }}
                            className="max-h-[58vh] w-auto rounded-xl object-contain transition-transform duration-300 ease-out cursor-zoom-in origin-center"
                          />
                        </div>

                        <div className="px-5 py-4 border-t border-white/12 bg-[#101931]/90 space-y-2 text-xs sm:text-sm">
                          <p className="text-[#ccd4ec] leading-relaxed">
                            {locale === "ml" ? plate.captionMl : plate.captionEn}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#b0bed8]">
                            <span>
                              {locale === "ml" ? "ഉറവിടം:" : "Provenance:"}{" "}
                              {translateGalleryProvenance(plate.provenanceNoteEn, locale)}
                            </span>
                            <div className="flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setLightboxPlateId(null);
                                  setAnimatePlate(plate);
                                }}
                                className="inline-flex items-center gap-1 font-semibold text-[#b7b0ff] hover:underline cursor-pointer"
                              >
                                <Film className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{locale === "ml" ? "വീഡിയോയാക്കുക" : "Animate Plate"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setLightboxPlateId(null);
                                  onOpenStudyMentor(plate.titleEn);
                                }}
                                className="font-semibold text-[#b7b0ff] hover:underline cursor-pointer"
                              >
                                {locale === "ml" ? "പഠന സഹായിയിൽ തുറക്കുക →" : "Study in Mentor →"}
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  );
                })()}
              </AnimatePresence>
            </div>
          )}

          {/* 8. SCRIPTURE QUIZZES */}
          {activeSection === "quizzes" && (
            <div className="space-y-5 max-w-4xl">
              {QUIZZES_DATA.map((q, idx) => {
                const chosen = quizAnswers[q.id];
                const isCorrect = chosen === q.correctIndex;
                const opts = locale === "ml" ? q.optionsMl : q.optionsEn;
                const qPlate = QUIZ_PLATE_MAP[q.id];
                return (
                  <article
                    key={q.id}
                    className="surface-panel rounded-2xl overflow-hidden shadow-sm grid sm:grid-cols-12 items-stretch"
                  >
                    {qPlate && (
                      <div className="sm:col-span-4 relative min-h-[160px] overflow-hidden border-b sm:border-b-0 sm:border-r border-[#19223c]/10 dark:border-white/10">
                        <ResilientPlateImage
                          src={qPlate.imageUrl}
                          alt={qPlate.altEn}
                          className="h-full w-full sm:h-full object-cover"
                          fallbackTitle={translateQuizCategory(q.category, locale)}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#090e1d]/82 via-transparent to-transparent"
                        />
                        <p className="absolute bottom-2.5 left-3 right-3 text-[10px] font-semibold uppercase tracking-wider text-[#ccd4ec]">
                          {locale === "ml" ? qPlate.captionMl : qPlate.captionEn}
                        </p>
                      </div>
                    )}

                    <div className={`${qPlate ? "sm:col-span-8" : "sm:col-span-12"} p-5 sm:p-6 space-y-4`}>
                      <p className="font-mono-tabular text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                        {locale === "ml" ? `ചോദ്യം ${idx + 1}` : `Question ${idx + 1}`} ·{" "}
                        {translateQuizCategory(q.category, locale)} ·{" "}
                        {translateQuizDifficulty(q.difficulty, locale)}
                      </p>
                      <h2 className="font-display text-xl font-bold text-[#19223c] dark:text-[#eef2ff] text-balance">
                        {locale === "ml" ? q.questionMl : q.questionEn}
                      </h2>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {opts.map((opt, optIdx) => {
                          const selected = chosen === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                              className={`min-h-[44px] rounded-xl border px-4 py-2.5 text-left text-sm cursor-pointer transition-all ${
                                selected
                                  ? optIdx === q.correctIndex
                                    ? "border-emerald-600 bg-emerald-600/12 font-semibold text-emerald-900 dark:text-emerald-200"
                                    : "border-rose-600 bg-rose-600/12 text-rose-900 dark:text-rose-200"
                                  : "border-[#19223c]/12 dark:border-white/12 bg-[#f6f7fc] dark:bg-[#101931] text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca] dark:hover:border-[#b7b0ff]"
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      {chosen !== undefined && (
                        <div className="border-t border-[#19223c]/10 dark:border-white/10 pt-3 text-sm text-[#56647e] dark:text-[#ccd4ec]">
                          <p className="font-semibold text-[#19223c] dark:text-[#eef2ff]">
                            {isCorrect
                              ? locale === "ml"
                                ? "ശരിയാണ്"
                                : "Correct"
                              : locale === "ml"
                              ? "വീണ്ടും പരിശോധിക്കുക"
                              : "Review"}{" "}
                            · {localizeBibleReference(q.reference, locale)}
                          </p>
                          <p className="mt-0.5 leading-relaxed">{locale === "ml" ? q.explanationMl : q.explanationEn}</p>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* 9. BILINGUAL + MANGLISH GLOBAL SEARCH */}
          {activeSection === "search" && (
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              <section className="lg:col-span-7 space-y-3">
                <BibleVerseSearchPanel
                  locale={locale}
                  query={searchQuery}
                  onQueryChange={setSearchQuery}
                  onOpenBibleRef={onOpenBibleRef}
                  onOpenStudyMentor={onOpenStudyMentor}
                />
              </section>

              <section className="lg:col-span-5 surface-panel rounded-2xl p-5 space-y-3.5 shadow-sm">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#596680] dark:text-[#b0bed8]">
                  {locale === "ml" ? "പുസ്തകങ്ങളും പ്രൊഫൈലുകളും" : "Encyclopedia & Archive Matches"}
                </h2>
                {!searchResults ||
                (searchResults.books.length === 0 &&
                  searchResults.characters.length === 0 &&
                  searchResults.places.length === 0) ? (
                  <p className="text-xs text-[#596680] dark:text-[#b0bed8] leading-relaxed">
                    {searchQuery.trim().length < 2
                      ? locale === "ml"
                        ? "പുസ്തകങ്ങൾ, വ്യക്തികൾ, സ്ഥലങ്ങൾ എന്നിവയും ഇവിടെ കാണാം."
                        : "Books, biblical figures, and historic places matching your query will appear here."
                      : locale === "ml"
                        ? "സമാനമായ പുസ്തകങ്ങളോ വ്യക്തികളോ കണ്ടെത്തിയില്ല."
                        : "No matching book, character, or place profiles."}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {searchResults.books.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onOpenBibleRef(b.slug, 1)}
                        className="block w-full rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#101931] p-3.5 text-left text-sm hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors"
                      >
                        <span className="text-xs font-medium text-[#5948ca] dark:text-[#b7b0ff]">
                          {locale === "ml" ? "പുസ്തകം · " : "Book · "}
                        </span>
                        <strong className="text-[#19223c] dark:text-[#eef2ff]">
                          {locale === "ml" ? b.nameMl : b.nameEn}
                        </strong>
                      </button>
                    ))}
                    {searchResults.characters.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedCharId(c.id);
                          onChangeSection("characters");
                        }}
                        className="block w-full rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#101931] p-3.5 text-left text-sm hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors"
                      >
                        <span className="text-xs font-medium text-[#5948ca] dark:text-[#b7b0ff]">
                          {locale === "ml" ? "വ്യക്തി · " : "Character · "}
                        </span>
                        <strong className="text-[#19223c] dark:text-[#eef2ff]">
                          {locale === "ml" ? c.nameMl : c.nameEn}
                        </strong>
                      </button>
                    ))}
                    {searchResults.places.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPlaceId(p.id);
                          onChangeSection("places");
                        }}
                        className="block w-full rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#101931] p-3.5 text-left text-sm hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors"
                      >
                        <span className="text-xs font-medium text-[#2e6b58] dark:text-[#73c2a6]">
                          {locale === "ml" ? "സ്ഥലം · " : "Place · "}
                        </span>
                        <strong className="text-[#19223c] dark:text-[#eef2ff]">
                          {locale === "ml" ? p.ancientNameMl : p.ancientNameEn}
                        </strong>{" "}
                        <span className="text-[#596680] dark:text-[#b0bed8]">({p.modernName})</span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      </div>
    </div>
  );
}
