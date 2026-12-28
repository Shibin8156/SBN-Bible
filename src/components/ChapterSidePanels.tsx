import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { CanonBook, Locale } from "../types/bible";
import type { BookCategoryTheme } from "../lib/bible-themes";
import { getSubtleEntrancePreset } from "../lib/entrance-motion";
import type {
  ChapterCompanionData,
  ChapterMapPin,
  ChapterPlaceMention,
} from "../lib/chapter-companion";
import {
  ArrowUpRight,
  BookMarked,
  Compass,
  GitBranch,
  Languages,
  ListChecks,
  MapPin,
  Navigation,
  Scale,
  Sparkles,
  User,
} from "lucide-react";

interface LeftMarginProps {
  locale: Locale;
  book: CanonBook;
  chapter: number;
  bookTheme: BookCategoryTheme;
  companion: ChapterCompanionData;
  onJumpToVerse: (verse: number) => void;
  onOpenOriginalLang: (verseKey: string) => void;
  onOpenMeasurementProfile?: (unitId: string) => void;
  onOpenPatterns?: () => void;
}

interface RightMarginProps {
  locale: Locale;
  book: CanonBook;
  chapter: number;
  bookTheme: BookCategoryTheme;
  companion: ChapterCompanionData;
  onJumpToVerse: (verse: number) => void;
  onJumpToPassage: (bookSlug: string, chapter: number, verse?: number) => void;
  onOpenCharacterProfile: (charId: string) => void;
  onOpenPlaceProfile: (placeId: string) => void;
  onOpenAtlasPlace?: (placeId: string) => void;
  onOpenCrossRefs: (verseKey: string) => void;
}

const RELATION_LABEL_MAP: Record<string, { en: string; ml: string; badgeClass: string }> = {
  quotation: {
    en: "OT Quotation",
    ml: "പഴയനിയമ ഉദ്ധരണി",
    badgeClass: "text-[#94422a] dark:text-[#e79d84]",
  },
  parallel: {
    en: "Parallel Passage",
    ml: "സമാന്തര ഭാഗം",
    badgeClass: "text-[#224869] dark:text-[#8ebae0]",
  },
  thematic: {
    en: "Thematic Link",
    ml: "ആശയ ബന്ധം",
    badgeClass: "text-[#26513c] dark:text-[#88cca8]",
  },
  word_link: {
    en: "Shared Word",
    ml: "പദ ബന്ധം",
    badgeClass: "text-[#7d5721] dark:text-[#e2c287]",
  },
};

function SectionHeading({
  icon: Icon,
  eyebrow,
  title,
  accentClass,
}: {
  icon: typeof ListChecks;
  eyebrow: string;
  title: string;
  accentClass: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span
        className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-current/15 bg-current/[0.06] ${accentClass}`}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${accentClass}`}>
          {eyebrow}
        </p>
        <h3 className="font-display text-sm font-bold text-[#1b1815] dark:text-[#f4efe6] leading-snug">
          {title}
        </h3>
      </div>
    </div>
  );
}

export function ChapterLeftMarginPanel({
  locale,
  book,
  chapter,
  bookTheme,
  companion,
  onJumpToVerse,
  onOpenOriginalLang,
  onOpenMeasurementProfile,
  onOpenPatterns,
}: LeftMarginProps) {
  const [showFullSynopsis, setShowFullSynopsis] = useState(false);
  const reducedMotion = useReducedMotion();

  const synopsis =
    locale === "ml"
      ? companion.bookOverview.synopsisMl || companion.bookOverview.synopsisEn
      : companion.bookOverview.synopsisEn;
  const themes =
    locale === "ml" && companion.bookOverview.themesMl.length > 0
      ? companion.bookOverview.themesMl
      : companion.bookOverview.themesEn;

  return (
    <aside
      aria-label={locale === "ml" ? "അധ്യായത്തിന്റെ പ്രധാന ആശയങ്ങളും പശ്ചാത്തലവും" : "Chapter Outline & Context"}
      className="space-y-3"
    >
      {/* 1. Main Points & Chapter Structure */}
      <section className="rounded-[18px] border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/92 dark:bg-[#191613]/92 p-3 shadow-[0_12px_28px_-22px_rgba(27,24,21,0.2)] space-y-2.5">
        <SectionHeading
          icon={ListChecks}
          eyebrow={locale === "ml" ? "പ്രധാന ആശയങ്ങൾ" : "Main Points"}
          title={
            locale === "ml"
              ? `${book.nameMl} ${chapter} — ഘടന`
              : `${book.nameEn} ${chapter} — Key Flow`
          }
          accentClass={bookTheme.eyebrowTextClass}
        />

        {companion.mainPoints.length > 0 ? (
          <ol className="space-y-1.5">
            {companion.mainPoints.map((pt, idx) => {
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
                <motion.li
                  key={`${book.id}-${chapter}-${pt.id}`}
                  initial={cardMotion.initial}
                  animate={cardMotion.animate}
                  transition={cardMotion.transition}
                >
                  <button
                    type="button"
                    onClick={() => onJumpToVerse(pt.verse)}
                    className="group w-full text-left rounded-xl border border-[#1b1815]/8 dark:border-white/8 bg-[#f3efe8]/70 dark:bg-white/[0.03] hover:border-[#9a743b]/45 dark:hover:border-[#d4b47b]/45 hover:bg-[#f7f1e5] dark:hover:bg-white/[0.06] px-2.5 py-2 cursor-pointer transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <motion.span
                        initial={badgeMotion.initial}
                        animate={badgeMotion.animate}
                        transition={badgeMotion.transition}
                        className={`inline-block origin-left font-mono-tabular text-[11px] font-bold ${bookTheme.verseNumClass}`}
                      >
                        {String(idx + 1).padStart(2, "0")} · {locale === "ml" ? `വാ. ${pt.verse}` : `v.${pt.verse}`}
                      </motion.span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#8e8477] group-hover:text-[#9a743b] dark:group-hover:text-[#d4b47b] transition-colors shrink-0" />
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] leading-snug">
                      {pt.heading}
                    </p>
                    <p className="mt-1 text-[11px] text-[#574f46] dark:text-[#b5aba0] leading-relaxed line-clamp-2">
                      {pt.excerpt}
                    </p>
                  </button>
                </motion.li>
              );
            })}
          </ol>
        ) : (
          <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
            {locale === "ml"
              ? "അധ്യായത്തിന്റെ പ്രധാന വാക്യങ്ങൾ വായനയിൽ തെരഞ്ഞെടുക്കാം."
              : "Tap any verse to highlight and inspect its context."}
          </p>
        )}
      </section>

      {/* 2. Book Historical Context & Themes */}
      <section className="rounded-[18px] border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/92 dark:bg-[#191613]/92 p-3 shadow-[0_12px_28px_-22px_rgba(27,24,21,0.2)] space-y-2">
        <SectionHeading
          icon={BookMarked}
          eyebrow={locale === "ml" ? "പുസ്തക പശ്ചാത്തലം" : "Book Context"}
          title={companion.bookOverview.originalTitle}
          accentClass="text-[#7d5721] dark:text-[#e2c287]"
        />

        <div className="text-xs text-[#574f46] dark:text-[#c7bfb4] space-y-1.5">
          <p className="leading-relaxed">
            <span className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml" ? "എഴുത്തുകാരൻ: " : "Author: "}
            </span>
            {locale === "ml" ? companion.bookOverview.authorMl : companion.bookOverview.authorEn}
          </p>
          <p className="font-mono-tabular text-[11px] text-[#6b6257] dark:text-[#a99f92]">
            {companion.bookOverview.eraLabel}
          </p>
          {synopsis && (
            <div>
              <p className={`leading-relaxed ${showFullSynopsis ? "" : "line-clamp-3"}`}>
                {synopsis}
              </p>
              {synopsis.length > 110 && (
                <button
                  type="button"
                  onClick={() => setShowFullSynopsis((s) => !s)}
                  className="mt-1 text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
                >
                  {showFullSynopsis
                    ? locale === "ml"
                      ? "ചുരുക്കുക"
                      : "Show less"
                    : locale === "ml"
                      ? "കൂടുതൽ വായിക്കുക"
                      : "Read full background"}
                </button>
              )}
            </div>
          )}
          {themes.length > 0 && (
            <p className="pt-1 text-[11px] font-medium text-[#7d5721] dark:text-[#e2c287]">
              {themes.join(" · ")}
            </p>
          )}
        </div>
      </section>

      {/* 3. Original Hebrew / Greek Words */}
      {companion.originalWords.length > 0 && (
        <section className="rounded-[18px] border border-[#9a4a31]/16 dark:border-[#e08d72]/18 bg-[#fbf6f3]/92 dark:bg-[#1e1715]/92 p-3 shadow-[0_12px_28px_-22px_rgba(27,24,21,0.2)] space-y-2">
          <SectionHeading
            icon={Languages}
            eyebrow={locale === "ml" ? "മൂലപദ പഠനം" : "Root Words"}
            title={locale === "ml" ? "വാക്കുകളുടെ ആഴമായ അർത്ഥം" : "Everyday Word Roots"}
            accentClass="text-[#94422a] dark:text-[#e79d84]"
          />

          <div className="space-y-2">
            {companion.originalWords.map((word) => {
              const parts = word.verseKey.split(".");
              const isSameChapter =
                parts[0] === book.id && parseInt(parts[1] || "0", 10) === chapter;
              const vNum = parseInt(parts[2] || "1", 10);
              const commonTitle =
                locale === "ml"
                  ? word.commonWordMl || word.commonWordEn || word.transliteration
                  : word.commonWordEn || word.commonWordMl || word.transliteration;
              const shortDesc =
                locale === "ml"
                  ? word.shortMeaningMl || word.simpleMeaningMl || word.contextualMeaningMl
                  : word.shortMeaningEn || word.simpleMeaningEn || word.contextualMeaningEn;

              return (
                <div
                  key={`${word.verseKey}-${word.strongsId}-${word.wordPosition}`}
                  className="rounded-xl border border-[#9a4a31]/12 dark:border-[#e08d72]/14 bg-[#f7efe9]/70 dark:bg-white/[0.03] p-2.5 space-y-1"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#1b1815] dark:text-[#f4efe6]">
                      {commonTitle}
                    </span>
                    <span className="text-[11px] font-medium text-[#94422a] dark:text-[#e79d84] shrink-0">
                      {word.transliteration.split(" ")[0]}
                    </span>
                  </div>
                  <p className="text-xs text-[#3b342d] dark:text-[#dfd8ce] leading-relaxed">
                    {shortDesc}
                  </p>
                  <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                    <span dir={word.language === "greek" ? "ltr" : "rtl"} className="font-semibold">
                      {word.lemma}
                    </span>{" "}
                    · {word.pronunciation}
                  </p>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    {isSameChapter ? (
                      <button
                        type="button"
                        onClick={() => onJumpToVerse(vNum)}
                        className="text-[11px] font-mono-tabular font-semibold text-[#94422a] dark:text-[#e79d84] hover:underline cursor-pointer"
                      >
                        {locale === "ml" ? `വാക്യം ${vNum}` : `Jump to v.${vNum}`}
                      </button>
                    ) : (
                      <span className="text-[11px] font-mono-tabular text-[#6b6257] dark:text-[#a99f92]">
                        {word.verseKey}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenOriginalLang(word.verseKey)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{locale === "ml" ? "വിശദമായി" : "See Meaning"}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Measurements & Related Pattern Studies */}
      {(companion.measurements.length > 0 || companion.relatedPatterns.length > 0) && (
        <section className="rounded-[18px] border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/92 dark:bg-[#191613]/92 p-3 space-y-2.5">
          {companion.measurements.length > 0 && (
            <div className="space-y-2">
              <SectionHeading
                icon={Scale}
                eyebrow={locale === "ml" ? "ബൈബിൾ അളവുകൾ" : "Measures"}
                title={locale === "ml" ? "അധ്യായത്തിലെ അളവുകൾ" : "Weights & Measures"}
                accentClass="text-[#0f766e] dark:text-[#2dd4bf]"
              />
              <div className="space-y-1.5">
                {companion.measurements.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onOpenMeasurementProfile?.(m.id)}
                    className="w-full text-left rounded-xl border border-[#0d9488]/18 bg-[#eef7f6]/75 dark:bg-[#142322]/70 px-3 py-2 hover:border-[#0d9488]/50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                        {locale === "ml" ? m.nameMl : m.nameEn}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#0f766e] dark:text-[#2dd4bf]">
                        {m.originalScript}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#574f46] dark:text-[#b5aba0]">
                      {locale === "ml" ? m.shortEquivalentMl : m.shortEquivalentEn}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {companion.relatedPatterns.length > 0 && (
            <div className="space-y-2">
              <SectionHeading
                icon={Sparkles}
                eyebrow={locale === "ml" ? "ബന്ധപ്പെട്ട പഠനങ്ങൾ" : "Biblical Patterns"}
                title={locale === "ml" ? "ആഴത്തിലുള്ള ക്രമങ്ങൾ" : "Recurring Themes"}
                accentClass="text-[#5c488a] dark:text-[#baa9ea]"
              />
              <div className="space-y-1.5">
                {companion.relatedPatterns.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => onOpenPatterns?.()}
                    className="w-full text-left rounded-xl border border-[#5c488a]/15 dark:border-[#baa9ea]/18 bg-[#f5f3fa]/75 dark:bg-[#1e1b27]/70 px-3 py-2 hover:border-[#5c488a]/45 cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] leading-snug">
                      {locale === "ml" ? pat.titleMl : pat.titleEn}
                    </p>
                    <p className="mt-0.5 font-mono-tabular text-[11px] text-[#5c488a] dark:text-[#baa9ea]">
                      {pat.mainPassageRef}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </aside>
  );
}

function ChapterMiniMap({
  locale,
  scope,
  pins,
  selectedPlaceId,
  onSelectPin,
}: {
  locale: Locale;
  scope: "levant" | "mediterranean";
  pins: ChapterMapPin[];
  selectedPlaceId: string;
  onSelectPin: (placeId: string) => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#2e5a44]/20 dark:border-[#7ec49f]/20 bg-[#e7eff2] dark:bg-[#131d22]">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-label={
          scope === "levant"
            ? locale === "ml"
              ? "ബൈബിൾ ഭൂപ്രദേശ മിനി മാപ്പ് (കനാൻ)"
              : "Biblical Geography Mini Map — Levant"
            : locale === "ml"
              ? "ബൈബിൾ ഭൂപ്രദേശ മിനി മാപ്പ് (മെഡിറ്ററേനിയൻ)"
              : "Biblical Geography Mini Map — Mediterranean World"
        }
        className="w-full h-36 block"
      >
        {/* Subtle parchment/cartographic grid */}
        <defs>
          <pattern id="mapGridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.25"
              className="text-[#224869]/15 dark:text-[#8ebae0]/15"
            />
          </pattern>
        </defs>

        {/* Sea backdrop */}
        <rect
          x="0"
          y="0"
          width="100"
          height="100"
          className="fill-[#d7e6ec] dark:fill-[#13222b]"
        />
        <rect x="0" y="0" width="100" height="100" fill="url(#mapGridPattern)" />

        {scope === "levant" ? (
          <g>
            {/* Levant Landmass east of Mediterranean coast */}
            <path
              d="M 38 0 C 37 16, 33 28, 28 45 C 21 63, 14 78, 8 100 L 100 100 L 100 0 Z"
              className="fill-[#efe6d4] dark:fill-[#26231d] stroke-[#8f7958]/40 dark:stroke-[#c7a46b]/35"
              strokeWidth="0.6"
            />
            {/* Judean & Samaritan Central Ridge contour */}
            <path
              d="M 48 16 C 46 34, 44 50, 41 66 C 39 78, 37 88, 35 98"
              fill="none"
              className="stroke-[#c8b89a]/50 dark:stroke-[#8c7a5b]/30"
              strokeWidth="2.5"
              strokeDasharray="1.5 2"
            />
            {/* Sea of Galilee */}
            <ellipse
              cx="55"
              cy="28"
              rx="3.4"
              ry="4.8"
              className="fill-[#9bc3d4] dark:fill-[#275166] stroke-[#5b8fa6]/60"
              strokeWidth="0.5"
            />
            {/* Jordan River connecting Galilee to Dead Sea */}
            <path
              d="M 54.5 32.8 C 53.5 43, 55.2 53, 54.0 64"
              fill="none"
              className="stroke-[#7aaec4] dark:stroke-[#3b728c]"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Dead Sea */}
            <path
              d="M 52 64 C 55.5 64, 57 70, 56 79 C 55.2 84, 52.2 85, 51 80 C 50 74, 50.5 66, 52 64 Z"
              className="fill-[#92bccf] dark:fill-[#254b5e] stroke-[#5b8fa6]/60"
              strokeWidth="0.5"
            />
            {/* Subtle labels */}
            <text
              x="12"
              y="28"
              fontSize="3.4"
              className="fill-[#365f73]/70 dark:fill-[#88b4c7]/70 font-semibold tracking-widest"
            >
              GREAT SEA
            </text>
            <text
              x="60"
              y="29"
              fontSize="2.9"
              className="fill-[#4d6e5d]/80 dark:fill-[#9cc4ae]/80 font-medium"
            >
              Galilee
            </text>
            <text
              x="60"
              y="74"
              fontSize="2.9"
              className="fill-[#4d6e5d]/80 dark:fill-[#9cc4ae]/80 font-medium"
            >
              Dead Sea
            </text>
          </g>
        ) : (
          <g>
            {/* Mediterranean & Near East stylized coastlines */}
            {/* Italy peninsula */}
            <path
              d="M 5 4 L 18 4 L 22 14 L 16 24 L 11 19 Z"
              className="fill-[#efe6d4] dark:fill-[#26231d] stroke-[#8f7958]/40"
              strokeWidth="0.5"
            />
            {/* Greece & Balkans */}
            <path
              d="M 24 4 L 38 4 L 37 25 L 30 33 L 26 23 Z"
              className="fill-[#efe6d4] dark:fill-[#26231d] stroke-[#8f7958]/40"
              strokeWidth="0.5"
            />
            {/* Anatolia + Levant + Mesopotamia East */}
            <path
              d="M 38 14 L 100 10 L 100 100 L 58 100 L 59 64 C 63 52, 62 40, 56 36 C 46 35, 39 29, 38 14 Z"
              className="fill-[#efe6d4] dark:fill-[#26231d] stroke-[#8f7958]/40"
              strokeWidth="0.5"
            />
            {/* Egypt / Nile Delta */}
            <path
              d="M 32 72 L 58 68 L 58 100 L 22 100 L 22 78 Z"
              className="fill-[#eae0cc] dark:fill-[#221f1a] stroke-[#8f7958]/40"
              strokeWidth="0.5"
            />
            {/* Cyprus */}
            <ellipse
              cx="56"
              cy="46"
              rx="2.6"
              ry="1.2"
              className="fill-[#efe6d4] dark:fill-[#26231d] stroke-[#8f7958]/45"
              strokeWidth="0.4"
            />
            <text
              x="25"
              y="54"
              fontSize="3.4"
              className="fill-[#365f73]/70 dark:fill-[#88b4c7]/70 font-semibold tracking-widest"
            >
              MEDITERRANEAN
            </text>
          </g>
        )}

        {/* Map Pins (sorted so selected pin always renders on top) */}
        {(() => {
          const ordered = [...pins].sort((a, b) =>
            a.place.id === selectedPlaceId ? 1 : b.place.id === selectedPlaceId ? -1 : 0
          );
          const placedLabels: Array<{ x: number; y: number; side: "left" | "right" }> = [];
          const sideForPin = new Map<string, "left" | "right" | "hidden">();

          // Reserve label slots starting from selected pin first
          const priorityList = [...pins].sort((a, b) =>
            a.place.id === selectedPlaceId ? -1 : b.place.id === selectedPlaceId ? 1 : 0
          );

          for (const p of priorityList) {
            const preferred: "left" | "right" = p.x > 64 ? "left" : "right";
            const alt: "left" | "right" = preferred === "right" ? "left" : "right";
            const collides = (side: "left" | "right") =>
              placedLabels.some(
                (l) => l.side === side && Math.abs(l.y - p.y) < 9.5 && Math.abs(l.x - p.x) < 35
              );

            if (!collides(preferred)) {
              sideForPin.set(p.place.id, preferred);
              placedLabels.push({ x: p.x, y: p.y, side: preferred });
            } else if (!collides(alt) && p.x > 26 && p.x < 76) {
              sideForPin.set(p.place.id, alt);
              placedLabels.push({ x: p.x, y: p.y, side: alt });
            } else if (p.place.id === selectedPlaceId) {
              sideForPin.set(p.place.id, preferred);
              placedLabels.push({ x: p.x, y: p.y, side: preferred });
            } else {
              sideForPin.set(p.place.id, "hidden");
            }
          }

          return ordered.map((pin) => {
            const isSelected = pin.place.id === selectedPlaceId;
            const rawName =
              locale === "ml" ? pin.place.ancientNameMl : pin.place.ancientNameEn;
            const shortLabel = rawName.split(" / ")[0].replace(/\s*\(.*\)/, "");
            const labelSide = sideForPin.get(pin.place.id) ?? "right";

            return (
              <g
                key={pin.place.id}
                onClick={() => onSelectPin(pin.place.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={rawName}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectPin(pin.place.id);
                  }
                }}
              >
                {isSelected && (
                  <circle
                    cx={pin.x}
                    cy={pin.y}
                    r="5.2"
                    className="fill-[#9a4a31]/25 dark:fill-[#e2c287]/25"
                  />
                )}
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={isSelected ? "2.8" : "2.1"}
                  className={
                    isSelected
                      ? "fill-[#9a4a31] dark:fill-[#e2c287] stroke-[#faf7f2] dark:stroke-[#191613]"
                      : "fill-[#2e5a44] dark:fill-[#7ec49f] stroke-[#faf7f2] dark:stroke-[#191613]"
                  }
                  strokeWidth="0.8"
                />
                {labelSide !== "hidden" && (
                  <text
                    x={labelSide === "left" ? pin.x - 3.8 : pin.x + 3.8}
                    y={pin.y + 1.2}
                    textAnchor={labelSide === "left" ? "end" : "start"}
                    fontSize={isSelected ? "3.7" : "3.2"}
                    fontWeight={isSelected ? "700" : "600"}
                    style={{ paintOrder: "stroke" }}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                    className={
                      isSelected
                        ? "fill-[#1b1815] stroke-[#faf7f2] dark:fill-[#f4efe6] dark:stroke-[#191613]"
                        : "fill-[#362f28] stroke-[#efe6d4]/90 dark:fill-[#d6cec2] dark:stroke-[#1f1c17]/90"
                    }
                  >
                    {shortLabel}
                  </text>
                )}
              </g>
            );
          });
        })()}
      </svg>

      <div className="flex items-center justify-between px-3 py-1.5 bg-[#faf7f2]/85 dark:bg-[#191613]/85 border-t border-[#1b1815]/8 dark:border-white/8 text-[10px] font-medium text-[#574f46] dark:text-[#a99f92]">
        <span className="inline-flex items-center gap-1">
          <Compass className="h-3 w-3 text-[#2e5a44] dark:text-[#7ec49f]" aria-hidden="true" />
          <span>
            {scope === "levant"
              ? locale === "ml"
                ? "കനാൻ / ഗലീല പ്രദേശം"
                : "Holy Land · Levant View"
              : locale === "ml"
                ? "മെഡിറ്ററേനിയൻ / പ്രാചീന പൗരസ്ത്യദേശം"
                : "Mediterranean & Near East"}
          </span>
        </span>
        <span className="font-mono-tabular">N ↑</span>
      </div>
    </div>
  );
}

export function ChapterRightMarginPanel({
  locale,
  book,
  chapter,
  bookTheme,
  companion,
  onJumpToVerse,
  onJumpToPassage,
  onOpenCharacterProfile,
  onOpenPlaceProfile,
  onOpenAtlasPlace,
  onOpenCrossRefs,
}: RightMarginProps) {
  const reducedMotion = useReducedMotion();
  const [selectedCharId, setSelectedCharId] = useState<string>(
    companion.characters[0]?.profile.id || ""
  );
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(
    companion.places[0]?.place.id || ""
  );

  useEffect(() => {
    setSelectedCharId(companion.characters[0]?.profile.id || "");
  }, [book.id, chapter, companion.characters]);

  useEffect(() => {
    setSelectedPlaceId(companion.places[0]?.place.id || "");
  }, [book.id, chapter, companion.places]);

  const activeCharMention =
    companion.characters.find((c) => c.profile.id === selectedCharId) ||
    companion.characters[0];

  const activePlaceMention: ChapterPlaceMention | undefined =
    companion.places.find((p) => p.place.id === selectedPlaceId) || companion.places[0];

  const firstVerseKey = `${book.id}.${chapter}.1`;

  return (
    <aside
      aria-label={
        locale === "ml"
          ? "പേരുകളുടെ അർത്ഥം, സ്ഥലങ്ങൾ, ഭൂപടം, ബന്ധപ്പെട്ട വാക്യങ്ങൾ"
          : "People, Name Meanings, Maps & Linking Verses"
      }
      className="space-y-3"
    >
      {/* 1. Name Details & People in This Chapter */}
      {companion.characters.length > 0 && activeCharMention && (
        <section className="rounded-[18px] border border-[#9a743b]/18 dark:border-[#d4b47b]/18 bg-[#faf7f2]/92 dark:bg-[#191613]/92 p-3 shadow-[0_12px_28px_-22px_rgba(27,24,21,0.2)] space-y-2">
          <SectionHeading
            icon={User}
            eyebrow={
              locale === "ml"
                ? `പേരുകളുടെ വിവരം (${companion.characters.length})`
                : `Name Details (${companion.characters.length})`
            }
            title={locale === "ml" ? "വ്യക്തികളും പേരിന്റെ അർത്ഥവും" : "People & Name Meanings"}
            accentClass="text-[#7d5721] dark:text-[#e2c287]"
          />

          {/* Compact Person Selector Tabs */}
          {companion.characters.length > 1 && (
            <div className="flex flex-wrap gap-1">
              {companion.characters.map(({ profile }) => {
                const isSelected = profile.id === activeCharMention.profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => setSelectedCharId(profile.id)}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#161310]"
                        : "border border-[#9a743b]/18 dark:border-white/12 bg-[#f3ede2] dark:bg-white/[0.04] text-[#574f46] dark:text-[#d6cec2] hover:border-[#9a743b]/45"
                    }`}
                  >
                    {locale === "ml" ? profile.nameMl : profile.nameEn}
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Character Spotlight */}
          <div className="rounded-xl border border-[#1b1815]/8 dark:border-white/8 bg-[#f4efe7]/80 dark:bg-white/[0.03] p-2.5 space-y-1.5">
            <div className="flex items-start gap-2.5">
              <img
                src={activeCharMention.profile.imageUrl}
                alt={activeCharMention.profile.imageAltEn}
                referrerPolicy="no-referrer"
                className="h-12 w-12 shrink-0 rounded-xl object-cover border border-[#1b1815]/10 dark:border-white/12 bg-[#eae3d7] dark:bg-[#26221d]"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <h4 className="font-display text-sm font-bold text-[#1b1815] dark:text-[#f4efe6] leading-snug">
                  {locale === "ml"
                    ? activeCharMention.profile.nameMl
                    : activeCharMention.profile.nameEn}
                </h4>
                <p className="text-[11px] font-medium text-[#7d5721] dark:text-[#e2c287] break-words leading-snug">
                  {activeCharMention.profile.originalName}
                </p>
                <p className="text-[11px] text-[#574f46] dark:text-[#b5aba0] leading-snug">
                  {locale === "ml"
                    ? activeCharMention.profile.titleRoleMl
                    : activeCharMention.profile.titleRoleEn}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#2d2721] dark:text-[#e6dfd4] leading-relaxed">
              <span className="font-semibold text-[#7d5721] dark:text-[#e2c287]">
                {locale === "ml" ? "പേരിന്റെ അർത്ഥം: " : "Name Meaning: "}
              </span>
              {locale === "ml"
                ? activeCharMention.profile.nameMeaningMl
                : activeCharMention.profile.nameMeaningEn}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1">
                {activeCharMention.verseNumbers.length > 0 ? (
                  activeCharMention.verseNumbers.slice(0, 4).map((vNum, vIdx) => {
                    const chipMotion = getSubtleEntrancePreset(reducedMotion, {
                      kind: "badge",
                      index: vIdx,
                    });
                    return (
                      <motion.button
                        key={`${book.id}-${chapter}-${activeCharMention.profile.id}-v-${vNum}`}
                        type="button"
                        initial={chipMotion.initial}
                        animate={chipMotion.animate}
                        transition={chipMotion.transition}
                        onClick={() => onJumpToVerse(vNum)}
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono-tabular font-semibold border border-[#9a743b]/22 bg-[#faf4e8] dark:bg-[#262018] hover:border-[#9a743b] cursor-pointer ${bookTheme.verseNumClass}`}
                      >
                        v.{vNum}
                      </motion.button>
                    );
                  })
                ) : activeCharMention.isBookContext ? (
                  <span className="text-[10px] text-[#6b6257] dark:text-[#a99f92]">
                    {locale === "ml" ? "പുസ്തകത്തിലെ പ്രധാന വ്യക്തി" : "Key Book Figure"}
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onOpenCharacterProfile(activeCharMention.profile.id)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{locale === "ml" ? "പ്രൊഫൈൽ" : "Open Profile"}</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 2. Place Details & Chapter Geography Mini-Map */}
      {companion.places.length > 0 && activePlaceMention && (
        <section className="rounded-[18px] border border-[#2e5a44]/18 dark:border-[#7ec49f]/18 bg-[#f4f8f5]/92 dark:bg-[#141c18]/92 p-3 shadow-[0_12px_28px_-22px_rgba(27,24,21,0.2)] space-y-2">
          <SectionHeading
            icon={MapPin}
            eyebrow={locale === "ml" ? "സ്ഥലങ്ങളും ഭൂപടവും" : "Places & Map"}
            title={locale === "ml" ? "ഭൂമിശാസ്ത്ര പശ്ചാത്തലം" : "Biblical Geography"}
            accentClass="text-[#26513c] dark:text-[#88cca8]"
          />

          <ChapterMiniMap
            locale={locale}
            scope={companion.mapProjection.scope}
            pins={companion.mapProjection.pins}
            selectedPlaceId={activePlaceMention.place.id}
            onSelectPin={setSelectedPlaceId}
          />

          {/* Place Selector Tabs (when multiple places appear) */}
          {companion.places.length > 1 && (
            <div className="flex flex-wrap gap-1">
              {companion.places.map(({ place }) => {
                const active = place.id === activePlaceMention.place.id;
                return (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => setSelectedPlaceId(place.id)}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-[#26513c] text-[#faf7f2] dark:bg-[#7ec49f] dark:text-[#111915]"
                        : "border border-[#2e5a44]/18 dark:border-white/12 bg-white/60 dark:bg-white/[0.04] text-[#26513c] dark:text-[#a3c9a8] hover:border-[#2e5a44]/45"
                    }`}
                  >
                    {locale === "ml" ? place.ancientNameMl : place.ancientNameEn}
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Place Detailed Card */}
          <div className="rounded-xl border border-[#2e5a44]/14 dark:border-[#7ec49f]/14 bg-white/75 dark:bg-white/[0.03] p-2.5 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h4 className="font-display text-sm font-bold text-[#1b1815] dark:text-[#f4efe6]">
                  {locale === "ml"
                    ? activePlaceMention.place.ancientNameMl
                    : activePlaceMention.place.ancientNameEn}
                </h4>
                <p className="text-[11px] font-medium text-[#26513c] dark:text-[#88cca8]">
                  {activePlaceMention.place.modernName} · {activePlaceMention.place.elevation}
                </p>
              </div>
              {activePlaceMention.verseNumbers.length > 0 && (() => {
                const placeBadgeMotion = getSubtleEntrancePreset(reducedMotion, {
                  kind: "badge",
                  index: 0,
                });
                return (
                  <motion.button
                    key={`${book.id}-${chapter}-${activePlaceMention.place.id}-v-${activePlaceMention.verseNumbers[0]}`}
                    type="button"
                    initial={placeBadgeMotion.initial}
                    animate={placeBadgeMotion.animate}
                    transition={placeBadgeMotion.transition}
                    onClick={() => onJumpToVerse(activePlaceMention.verseNumbers[0])}
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-mono-tabular font-semibold border border-[#2e5a44]/25 text-[#26513c] dark:text-[#88cca8] cursor-pointer shrink-0"
                  >
                    v.{activePlaceMention.verseNumbers[0]}
                  </motion.button>
                );
              })()}
            </div>

            <p className="text-xs text-[#3b342d] dark:text-[#d6cec2] leading-relaxed">
              {locale === "ml"
                ? activePlaceMention.place.contextMl
                : activePlaceMention.place.contextEn}
            </p>
            <p className="text-[11px] text-[#574f46] dark:text-[#a99f92] leading-relaxed line-clamp-2">
              <span className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                {locale === "ml" ? "പുരാവസ്തു: " : "Archaeology: "}
              </span>
              {locale === "ml"
                ? activePlaceMention.place.archaeologyMl
                : activePlaceMention.place.archaeologyEn}
            </p>

            <div className="pt-1 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onOpenPlaceProfile(activePlaceMention.place.id)}
                className="text-[11px] font-semibold text-[#26513c] dark:text-[#88cca8] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                {locale === "ml" ? "വിശദ ചരിത്രം" : "Place Study"}
              </button>
              {onOpenAtlasPlace && (
                <button
                  type="button"
                  onClick={() => onOpenAtlasPlace(activePlaceMention.place.id)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#26513c] dark:bg-[#7ec49f] px-3 py-1 text-[11px] font-semibold text-[#faf7f2] dark:text-[#111915] hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Navigation className="h-3 w-3" aria-hidden="true" />
                  <span>{locale === "ml" ? "അറ്റ്ലസിൽ തുറക്കുക" : "Open Atlas"}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 3. Linking Verses (Cross-References) */}
      <section className="rounded-[18px] border border-[#295173]/18 dark:border-[#85b2d9]/18 bg-[#f3f6fa]/92 dark:bg-[#141a21]/92 p-3 shadow-[0_12px_28px_-22px_rgba(27,24,21,0.2)] space-y-2">
        <div className="flex items-start justify-between gap-2">
          <SectionHeading
            icon={GitBranch}
            eyebrow={locale === "ml" ? "ബന്ധപ്പെട്ട വാക്യങ്ങൾ" : "Linking Verses"}
            title={locale === "ml" ? "തിരുവെഴുത്ത് ബന്ധങ്ങൾ" : "Cross-References"}
            accentClass="text-[#224869] dark:text-[#8ebae0]"
          />
          <button
            type="button"
            onClick={() => onOpenCrossRefs(firstVerseKey)}
            className="text-[11px] font-semibold text-[#224869] dark:text-[#8ebae0] hover:underline cursor-pointer whitespace-nowrap shrink-0 pt-1"
          >
            {locale === "ml" ? "എല്ലാം" : "Explore All"}
          </button>
        </div>

        {companion.linkingVerses.length > 0 ? (
          <div className="space-y-1.5">
            {companion.linkingVerses.map((link, idx) => {
              const relMeta = RELATION_LABEL_MAP[link.relationType] || RELATION_LABEL_MAP.thematic;
              const linkMotion = getSubtleEntrancePreset(reducedMotion, {
                kind: "card",
                index: idx,
                baseDelay: 0.03,
              });
              const badgeMotion = getSubtleEntrancePreset(reducedMotion, {
                kind: "badge",
                index: idx,
                baseDelay: 0.05,
              });
              return (
                <motion.div
                  key={`${book.id}-${chapter}-${link.id}`}
                  initial={linkMotion.initial}
                  animate={linkMotion.animate}
                  transition={linkMotion.transition}
                  className="rounded-xl border border-[#295173]/12 dark:border-[#85b2d9]/14 bg-white/75 dark:bg-white/[0.03] p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <motion.span
                      initial={badgeMotion.initial}
                      animate={badgeMotion.animate}
                      transition={badgeMotion.transition}
                      className={`inline-block origin-left text-[10px] font-semibold uppercase tracking-[0.12em] ${relMeta.badgeClass}`}
                    >
                      {locale === "ml" ? relMeta.ml : relMeta.en}
                    </motion.span>
                    {link.sourceVerse && !link.isBookLevel && (
                      <motion.button
                        type="button"
                        initial={badgeMotion.initial}
                        animate={badgeMotion.animate}
                        transition={badgeMotion.transition}
                        onClick={() => onJumpToVerse(link.sourceVerse!)}
                        className="font-mono-tabular text-[10px] font-semibold text-[#574f46] dark:text-[#b5aba0] hover:text-[#224869] dark:hover:text-[#8ebae0] cursor-pointer"
                      >
                        {locale === "ml" ? `വാ. ${link.sourceVerse}` : `v.${link.sourceVerse}`}
                      </motion.button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onJumpToPassage(
                        link.targetBookSlug,
                        link.targetChapter,
                        link.targetVerse
                      )
                    }
                    className="group flex items-center justify-between gap-2 w-full text-left cursor-pointer"
                  >
                    <span className="text-xs font-bold text-[#224869] dark:text-[#8ebae0] group-hover:underline">
                      {locale === "ml" ? link.refLabelMl : link.refLabelEn}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#224869] dark:text-[#8ebae0] shrink-0" />
                  </button>

                  <p className="text-[11px] text-[#4d453d] dark:text-[#c7bfb4] leading-relaxed">
                    {locale === "ml" ? link.explanationMl : link.explanationEn}
                  </p>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[#574f46] dark:text-[#a99f92] leading-relaxed">
            {locale === "ml"
              ? "മറ്റ് പുസ്തകങ്ങളുമായുള്ള വാക്യബന്ധങ്ങൾ കാണാൻ ‘എല്ലാം’ ക്ലിക്ക് ചെയ്യുക."
              : "Open Explore All to trace thematic and Old/New Testament links across Scripture."}
          </p>
        )}
      </section>
    </aside>
  );
}
