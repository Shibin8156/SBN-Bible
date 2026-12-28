import { useState } from "react";
import type { Locale, OriginalWordEntry } from "../types/bible";
import type { CharacterProfile } from "../data/encyclopedia";
import { parseElevationMeters, parseOutlineStartChapter } from "../lib/explore-visuals";
import { translateRelationType } from "../lib/explore-i18n";
import { BookOpen, Compass, Layers } from "lucide-react";

interface ResilientPlateImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientPlateImage({
  src,
  alt,
  className = "h-full w-full object-cover",
  fallbackTitle,
}: ResilientPlateImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#eae3d7] via-[#dfd5c5] to-[#cbbba0] dark:from-[#26221d] dark:via-[#1c1916] dark:to-[#12100e] p-4 text-center"
      >
        <Layers className="h-6 w-6 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
        {fallbackTitle && (
          <p className="text-xs font-medium text-[#574f46] dark:text-[#c7bfb4] max-w-xs">
            {fallbackTitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface BookStructureModelProps {
  locale: Locale;
  bookSlug: string;
  bookName: string;
  outline: string[];
  themes: string[];
  onOpenChapter: (bookSlug: string, chapter: number) => void;
}

const SEGMENT_TONES = [
  "bg-[#9a743b] text-[#faf7f2] dark:bg-[#c7a46b] dark:text-[#12100e]",
  "bg-[#4f6f52] text-[#faf7f2] dark:bg-[#7fa683] dark:text-[#12100e]",
  "bg-[#7a5422] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#12100e]",
  "bg-[#574f46] text-[#faf7f2] dark:bg-[#a99f92] dark:text-[#12100e]",
  "bg-[#1b1815] text-[#f3efe8] dark:bg-[#f3efe8] dark:text-[#1b1815]",
];

export function BookStructureModel({
  locale,
  bookSlug,
  bookName,
  outline,
  themes,
  onOpenChapter,
}: BookStructureModelProps) {
  return (
    <div className="rounded-[22px] border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/55 dark:bg-[#26221d]/65 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9a743b] dark:text-[#d4b47b]">
            {locale === "ml" ? "പുസ്തക ഘടനാ മാതൃക" : "Architectural Structure Model"}
          </p>
          <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
            {locale === "ml"
              ? `${bookName} — ഓരോ ഭാഗവും തുറക്കാൻ ക്ലിക്ക് ചെയ്യുക`
              : `${bookName} · Click any structural division to jump to that chapter`}
          </p>
        </div>
        <span className="font-mono-tabular text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
          {outline.length} {locale === "ml" ? "ഭാഗങ്ങൾ" : "Divisions"}
        </span>
      </div>

      {/* Segmented Visual Proportion Ribbon */}
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#1b1815]/10 dark:bg-white/10 gap-0.5 p-0.5">
        {outline.map((line, i) => {
          const startCh = parseOutlineStartChapter(line);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onOpenChapter(bookSlug, startCh)}
              title={`${line} (Open Ch. ${startCh})`}
              className={`h-full flex-1 rounded-full transition-opacity hover:opacity-85 cursor-pointer ${
                SEGMENT_TONES[i % SEGMENT_TONES.length]
              }`}
            />
          );
        })}
      </div>

      {/* Interactive Division Cards */}
      <div className="grid gap-2 sm:grid-cols-2">
        {outline.map((line, i) => {
          const startCh = parseOutlineStartChapter(line);
          const sepIdx = line.indexOf(": ");
          const colonIdx = sepIdx > 0 ? sepIdx : line.indexOf(":");
          const rangePart = colonIdx > 0 ? line.slice(0, colonIdx).trim() : `Part ${i + 1}`;
          const titlePart = colonIdx > 0 ? line.slice(colonIdx + 1).trim() : line;

          return (
            <button
              key={i}
              type="button"
              onClick={() => onOpenChapter(bookSlug, startCh)}
              className="group rounded-[16px] border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2] dark:bg-[#1c1916] px-3.5 py-2.5 text-left hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors flex items-start gap-2.5"
            >
              <span
                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-tabular text-[11px] font-bold ${
                  SEGMENT_TONES[i % SEGMENT_TONES.length]
                }`}
              >
                0{i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-mono-tabular text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                  {rangePart}
                </p>
                <p className="text-xs font-medium text-[#1b1815] dark:text-[#f4efe6] leading-snug group-hover:text-[#9a743b] dark:group-hover:text-[#d4b47b] transition-colors">
                  {titlePart}
                </p>
              </div>
              <BookOpen
                className="h-3.5 w-3.5 text-[#6b6257] dark:text-[#a99f92] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {themes.length > 0 && (
        <div className="border-t border-[#1b1815]/10 dark:border-white/10 pt-2.5 text-xs text-[#574f46] dark:text-[#c7bfb4]">
          <span className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">
            {locale === "ml" ? "പ്രധാന ആശയങ്ങൾ: " : "Core Themes: "}
          </span>
          <span>{themes.join(" · ")}</span>
        </div>
      )}
    </div>
  );
}

interface CharacterConstellationSvgProps {
  locale: Locale;
  activeChar: CharacterProfile;
  allCharacters: CharacterProfile[];
  onSelectChar: (charId: string) => void;
}

export function CharacterConstellationSvg({
  locale,
  activeChar,
  allCharacters,
  onSelectChar,
}: CharacterConstellationSvgProps) {
  const relations = activeChar.relations.slice(0, 6);
  const count = Math.max(1, relations.length);
  const cx = 260;
  const cy = 128;
  const rx = 178;
  const ry = 82;

  return (
    <div className="space-y-4">
      {/* Radial SVG Graph Model */}
      <div className="rounded-[18px] border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/85 dark:bg-[#161310]/85 p-3 overflow-x-auto">
        <svg
          viewBox="0 0 520 256"
          className="w-full min-w-[420px] h-52 select-none"
          role="img"
          aria-label={`Relationship network diagram for ${activeChar.nameEn}`}
        >
          {/* Subtle architectural orbit ellipse */}
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeDasharray="4 4"
            className="text-[#9a743b] dark:text-[#d4b47b]"
          />

          {/* Connecting Arcs & Outer Nodes */}
          {relations.map((rel, idx) => {
            const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
            const nx = cx + Math.cos(angle) * rx;
            const ny = cy + Math.sin(angle) * ry;
            const midX = (cx + nx) / 2;
            const midY = (cy + ny) / 2 - 12;
            const label = locale === "ml" ? rel.targetNameMl : rel.targetNameEn;
            const shortLabel = label.length > 18 ? `${label.slice(0, 17)}…` : label;

            return (
              <g
                key={`${rel.targetId}-${idx}`}
                onClick={() => onSelectChar(rel.targetId)}
                className="cursor-pointer group"
              >
                <path
                  d={`M ${cx} ${cy} Q ${midX} ${midY} ${nx} ${ny}`}
                  fill="none"
                  stroke="#9a743b"
                  strokeOpacity="0.55"
                  strokeWidth="1.6"
                />
                <circle
                  cx={nx}
                  cy={ny}
                  r="18"
                  className="fill-[#eae3d7] dark:fill-[#26221d] stroke-[#9a743b] dark:stroke-[#d4b47b] transition-all"
                  strokeWidth="1.5"
                />
                <text
                  x={nx}
                  y={ny + 4}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  className="fill-[#9a743b] dark:fill-[#d4b47b]"
                >
                  {shortLabel.slice(0, 2).toUpperCase()}
                </text>
                <text
                  x={nx}
                  y={ny + (ny > cy ? 32 : -24)}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  className="fill-[#1b1815] dark:fill-[#f4efe6]"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}

          {/* Central Figure Node */}
          <circle
            cx={cx}
            cy={cy}
            r="34"
            className="fill-[#1b1815] dark:fill-[#f3efe8] stroke-[#c7a46b]"
            strokeWidth="2.5"
          />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            className="fill-[#f3efe8] dark:fill-[#1b1815]"
          >
            {(locale === "ml" ? activeChar.nameMl : activeChar.nameEn).slice(0, 14)}
          </text>
        </svg>
      </div>

      {/* Clickable Portrait Relation Cards */}
      <div className="grid w-full gap-3 sm:grid-cols-2">
        {activeChar.relations.map((rel, i) => {
          const targetChar = allCharacters.find((c) => c.id === rel.targetId);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSelectChar(rel.targetId)}
              className="rounded-[18px] border border-[#1b1815]/12 dark:border-white/12 bg-[#faf7f2] dark:bg-[#1c1916] p-3 text-left hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors flex items-center gap-3"
            >
              {targetChar ? (
                <img
                  src={targetChar.imageUrl}
                  alt={targetChar.imageAltEn}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-full object-cover shrink-0 border border-[#1b1815]/10 dark:border-white/15"
                />
              ) : (
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eae3d7] dark:bg-[#26221d] text-xs font-bold text-[#9a743b] dark:text-[#d4b47b]">
                  {(locale === "ml" ? rel.targetNameMl : rel.targetNameEn).slice(0, 2)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#9a743b] dark:text-[#d4b47b] font-semibold truncate">
                  {translateRelationType(rel.relationType, locale)}
                </p>
                <p className="font-semibold text-sm text-[#1b1815] dark:text-[#f4efe6] truncate">
                  {locale === "ml" ? rel.targetNameMl : rel.targetNameEn} →
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface ElevationProfileModelProps {
  locale: Locale;
  placeName: string;
  elevationText: string;
}

export function ElevationProfileModel({
  locale,
  placeName,
  elevationText,
}: ElevationProfileModelProps) {
  const meters = parseElevationMeters(elevationText);
  if (meters === null) return null;

  // Map elevation from -450m (Dead Sea basin) to +2400m (Sinai peaks)
  const minM = -450;
  const maxM = 2400;
  const clamped = Math.max(minM, Math.min(maxM, meters));
  const pct = ((clamped - minM) / (maxM - minM)) * 100;
  const seaLevelPct = ((0 - minM) / (maxM - minM)) * 100;

  return (
    <div className="rounded-[20px] border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/75 dark:bg-[#1c1916]/75 p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#6b6257] dark:text-[#a99f92] uppercase tracking-[0.14em] text-[11px]">
          <Compass className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
          {locale === "ml" ? "ഭൂപ്രകൃതി ഉയര മാതൃക" : "Topographic Elevation Profile"}
        </span>
        <span className="font-mono-tabular tabular-nums font-semibold text-[#1b1815] dark:text-[#f4efe6]">
          {placeName}: {meters >= 0 ? `+${meters}` : `${meters}`} {locale === "ml" ? "മീ." : "m"}
        </span>
      </div>

      <div className="relative h-6 flex items-center">
        {/* Baseline Track */}
        <div className="relative h-2 w-full rounded-full bg-gradient-to-r from-[#3a5a40]/30 via-[#c7a46b]/35 to-[#9a743b]/45">
          {/* Sea level 0m reference tick */}
          <div
            style={{ left: `${seaLevelPct}%` }}
            title={locale === "ml" ? "സമുദ്രനിരപ്പ് (0 മീ.)" : "Sea Level (0 m)"}
            className="absolute -top-1.5 h-5 w-px bg-[#1b1815]/40 dark:bg-white/40"
          />
          {/* Current site marker */}
          <div
            style={{ left: `${pct}%` }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-2 border-[#faf7f2] dark:border-[#1c1916] bg-[#9a743b] dark:bg-[#d4b47b] shadow-sm"
          />
        </div>
      </div>

      <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#6b6257] dark:text-[#a99f92]">
        <span>{locale === "ml" ? "-430 മീ. (ചാവുകടൽ)" : "-430 m (Dead Sea)"}</span>
        <span>{locale === "ml" ? "0 മീ. (സമുദ്രനിരപ്പ്)" : "0 m (Sea Level)"}</span>
        <span>{locale === "ml" ? "+2,285 മീ. (സീനായി)" : "+2,285 m (Sinai)"}</span>
      </div>
    </div>
  );
}

interface WordMorphologyDiagramProps {
  locale: Locale;
  word: OriginalWordEntry;
  maxOccurrences: number;
}

export function WordMorphologyDiagram({
  locale,
  word,
  maxOccurrences,
}: WordMorphologyDiagramProps) {
  const isRtl = word.language === "hebrew";
  const pct = Math.min(100, Math.max(8, Math.round((Math.log10(word.occurrenceCount + 1) / Math.log10(maxOccurrences + 1)) * 100)));

  return (
    <div className="space-y-2.5">
      {/* 3-Step Visual Root -> Dictionary Form -> In This Verse Flow */}
      <div className="grid grid-cols-3 gap-2 rounded-[16px] border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/85 dark:bg-[#1c1916]/85 p-2.5 text-center">
        <div className="space-y-0.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
            {locale === "ml" ? "മൂലപദം" : "Root Idea"}
          </p>
          <p dir={isRtl ? "rtl" : "ltr"} className="text-sm font-bold text-[#9a743b] dark:text-[#d4b47b]">
            {word.root || word.lemma}
          </p>
        </div>
        <div className="border-x border-[#1b1815]/10 dark:border-white/10 space-y-0.5 px-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
            {locale === "ml" ? "അടിസ്ഥാന രൂപം" : "Dictionary Form"}
          </p>
          <p dir={isRtl ? "rtl" : "ltr"} className="text-sm font-bold text-[#1b1815] dark:text-[#f4efe6]">
            {word.lemma}
          </p>
        </div>
        <div className="space-y-0.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
            {locale === "ml" ? "വാക്യരൂപം" : "In This Verse"}
          </p>
          <p dir={isRtl ? "rtl" : "ltr"} className="text-sm font-bold text-[#3a5a40] dark:text-[#a3c9a8]">
            {word.surfaceForm}
          </p>
        </div>
      </div>

      {/* Relative Frequency Scale Bar */}
      <div className="flex items-center gap-2.5 text-[11px] text-[#6b6257] dark:text-[#a99f92]">
        <span className="shrink-0">{locale === "ml" ? "ബൈബിൾ ആവർത്തനം" : "Scripture Frequency"}</span>
        <div className="h-1.5 flex-1 rounded-full bg-[#1b1815]/10 dark:bg-white/10 overflow-hidden">
          <div
            style={{ width: `${pct}%` }}
            className="h-full rounded-full bg-[#9a743b] dark:bg-[#d4b47b]"
          />
        </div>
        <span className="font-mono-tabular tabular-nums font-semibold text-[#1b1815] dark:text-[#f4efe6] shrink-0">
          {word.occurrenceCount.toLocaleString()}×
        </span>
      </div>
    </div>
  );
}
