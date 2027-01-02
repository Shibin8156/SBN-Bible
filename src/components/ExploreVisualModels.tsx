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
        className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#e9eff8] via-[#dce5f5] to-[#cbd7ed] dark:from-[#161f38] dark:via-[#10172b] dark:to-[#090e1d] p-4 text-center"
      >
        <Layers className="h-6 w-6 text-[#5948ca] dark:text-[#b7b0ff]" aria-hidden="true" />
        {fallbackTitle && (
          <p className="text-xs font-medium text-[#52607a] dark:text-[#b9c4dc] max-w-xs">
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
  "bg-[#5948ca] text-[#f6f7fc] dark:bg-[#9b91ff] dark:text-[#090e1d]",
  "bg-[#2e6b58] text-[#f6f7fc] dark:bg-[#73c2a6] dark:text-[#090e1d]",
  "bg-[#1e3a8a] text-[#f6f7fc] dark:bg-[#7ea6ff] dark:text-[#090e1d]",
  "bg-[#52607a] text-[#f6f7fc] dark:bg-[#b0bed8] dark:text-[#090e1d]",
  "bg-[#19223c] text-[#eef2ff] dark:bg-[#eef2ff] dark:text-[#141c31]",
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
    <section className="border-t border-[#19223c]/10 dark:border-white/10 pt-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5948ca] dark:text-[#b7b0ff]">
            {locale === "ml" ? "പുസ്തക ഘടനാ മാതൃക" : "Architectural Structure Model"}
          </p>
          <p className="text-xs text-[#596680] dark:text-[#b0bed8] mt-0.5">
            {locale === "ml"
              ? `${bookName} — ഓരോ ഭാഗവും തുറക്കാൻ ക്ലിക്ക് ചെയ്യുക`
              : `${bookName} · Select a structural division to open that chapter`}
          </p>
        </div>
        <span className="font-mono-tabular tabular-nums text-xs font-semibold text-[#52607a] dark:text-[#b9c4dc]">
          {outline.length} {locale === "ml" ? "ഭാഗങ്ങൾ" : "Divisions"}
        </span>
      </div>

      {/* Segmented Visual Proportion Bar */}
      <div className="flex h-2.5 w-full overflow-hidden rounded-md bg-[#19223c]/8 dark:bg-white/8 gap-0.5 p-0.5">
        {outline.map((line, i) => {
          const startCh = parseOutlineStartChapter(line);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onOpenChapter(bookSlug, startCh)}
              title={`${line} (Open Ch. ${startCh})`}
              aria-label={`${line} — Open chapter ${startCh}`}
              className={`h-full flex-1 rounded-sm transition-opacity hover:opacity-85 cursor-pointer ${
                SEGMENT_TONES[i % SEGMENT_TONES.length]
              }`}
            />
          );
        })}
      </div>

      {/* Interactive Division Ledger Grid */}
      <div className="grid gap-2.5 sm:grid-cols-2">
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
              className="group rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc]/75 dark:bg-[#101931]/65 px-3.5 py-2.5 text-left hover:border-[#5948ca]/50 dark:hover:border-[#b7b0ff]/50 cursor-pointer transition-colors flex items-start gap-3"
            >
              <span
                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono-tabular tabular-nums text-[11px] font-bold ${
                  SEGMENT_TONES[i % SEGMENT_TONES.length]
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-mono-tabular tabular-nums text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                  {rangePart}
                </p>
                <p className="text-xs font-medium text-[#19223c] dark:text-[#eef2ff] leading-snug group-hover:text-[#5948ca] dark:group-hover:text-[#b7b0ff] transition-colors">
                  {titlePart}
                </p>
              </div>
              <BookOpen
                className="h-3.5 w-3.5 text-[#596680] dark:text-[#b0bed8] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {themes.length > 0 && (
        <div className="pt-2 text-xs text-[#56647e] dark:text-[#ccd4ec]">
          <span className="font-semibold text-[#19223c] dark:text-[#eef2ff]">
            {locale === "ml" ? "പ്രധാന ആശയങ്ങൾ: " : "Core Themes: "}
          </span>
          <span>{themes.join(" · ")}</span>
        </div>
      )}
    </section>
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
      <div className="rounded-xl bg-[#f6f7fc] dark:bg-[#0d1428] border border-[#19223c]/10 dark:border-white/10 p-3 overflow-x-auto">
        <svg
          viewBox="0 0 520 256"
          className="w-full min-w-[420px] h-52 select-none"
          role="img"
          aria-label={`Relationship network diagram for ${activeChar.nameEn}`}
        >
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeDasharray="4 4"
            className="text-[#5948ca] dark:text-[#b7b0ff]"
          />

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
                  stroke="currentColor"
                  strokeOpacity="0.45"
                  strokeWidth="1.6"
                  className="text-[#5948ca] dark:text-[#b7b0ff]"
                />
                <circle
                  cx={nx}
                  cy={ny}
                  r="18"
                  className="fill-[#eeecff] dark:fill-[#242c4a] stroke-[#5948ca] dark:stroke-[#b7b0ff] transition-all"
                  strokeWidth="1.5"
                />
                <text
                  x={nx}
                  y={ny + 4}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  className="fill-[#5948ca] dark:fill-[#b7b0ff]"
                >
                  {shortLabel.slice(0, 2).toUpperCase()}
                </text>
                <text
                  x={nx}
                  y={ny + (ny > cy ? 32 : -24)}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  className="fill-[#19223c] dark:fill-[#eef2ff]"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}

          <circle
            cx={cx}
            cy={cy}
            r="34"
            className="fill-[#19223c] dark:fill-[#eef2ff] stroke-[#5948ca] dark:stroke-[#b7b0ff]"
            strokeWidth="2.5"
          />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            className="fill-[#eef2ff] dark:fill-[#141c31]"
          >
            {(locale === "ml" ? activeChar.nameMl : activeChar.nameEn).slice(0, 14)}
          </text>
        </svg>
      </div>

      {/* Clickable Portrait Relation Ledger */}
      <div className="grid w-full gap-2.5 sm:grid-cols-2">
        {activeChar.relations.map((rel, i) => {
          const targetChar = allCharacters.find((c) => c.id === rel.targetId);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSelectChar(rel.targetId)}
              className="rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc]/75 dark:bg-[#101931]/65 p-3 text-left hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors flex items-center gap-3"
            >
              {targetChar ? (
                <img
                  src={targetChar.imageUrl}
                  alt={targetChar.imageAltEn}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-lg object-cover shrink-0 border border-[#19223c]/10 dark:border-white/12"
                />
              ) : (
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eeecff] dark:bg-[#242c4a] text-xs font-bold text-[#5948ca] dark:text-[#b7b0ff]">
                  {(locale === "ml" ? rel.targetNameMl : rel.targetNameEn).slice(0, 2)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#5948ca] dark:text-[#b7b0ff] font-semibold truncate">
                  {translateRelationType(rel.relationType, locale)}
                </p>
                <p className="font-semibold text-sm text-[#19223c] dark:text-[#eef2ff] truncate">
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

  const minM = -450;
  const maxM = 2400;
  const clamped = Math.max(minM, Math.min(maxM, meters));
  const pct = ((clamped - minM) / (maxM - minM)) * 100;
  const seaLevelPct = ((0 - minM) / (maxM - minM)) * 100;

  return (
    <div className="border-y border-[#19223c]/10 dark:border-white/10 py-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#596680] dark:text-[#b0bed8] uppercase tracking-[0.14em] text-[11px]">
          <Compass className="h-3.5 w-3.5 text-[#5948ca] dark:text-[#b7b0ff]" aria-hidden="true" />
          {locale === "ml" ? "ഭൂപ്രകൃതി ഉയര മാതൃക" : "Topographic Elevation Profile"}
        </span>
        <span className="font-mono-tabular tabular-nums font-semibold text-[#19223c] dark:text-[#eef2ff]">
          {placeName}: {meters >= 0 ? `+${meters}` : `${meters}`} {locale === "ml" ? "മീ." : "m"}
        </span>
      </div>

      <div className="relative h-6 flex items-center">
        <div className="relative h-2 w-full rounded-md bg-gradient-to-r from-[#2e6b58]/35 via-[#5948ca]/30 to-[#5948ca]/60">
          <div
            style={{ left: `${seaLevelPct}%` }}
            title={locale === "ml" ? "സമുദ്രനിരപ്പ് (0 മീ.)" : "Sea Level (0 m)"}
            className="absolute -top-1.5 h-5 w-px bg-[#19223c]/40 dark:bg-white/40"
          />
          <div
            style={{ left: `${pct}%` }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-md border-2 border-[#f6f7fc] dark:border-[#141c31] bg-[#5948ca] dark:bg-[#b7b0ff] shadow-sm"
          />
        </div>
      </div>

      <div className="flex items-center justify-between font-mono-tabular tabular-nums text-[11px] text-[#596680] dark:text-[#b0bed8]">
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
  const pct = Math.min(
    100,
    Math.max(8, Math.round((Math.log10(word.occurrenceCount + 1) / Math.log10(maxOccurrences + 1)) * 100))
  );

  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-3 divide-x divide-[#19223c]/10 dark:divide-white/10 border-y border-[#19223c]/10 dark:border-white/10 py-3 text-center">
        <div className="space-y-0.5 px-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#596680] dark:text-[#b0bed8]">
            {locale === "ml" ? "മൂലപദം" : "Root Idea"}
          </dt>
          <dd dir={isRtl ? "rtl" : "ltr"} className="text-sm font-bold text-[#5948ca] dark:text-[#b7b0ff]">
            {word.root || word.lemma}
          </dd>
        </div>
        <div className="space-y-0.5 px-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#596680] dark:text-[#b0bed8]">
            {locale === "ml" ? "അടിസ്ഥാന രൂപം" : "Dictionary Form"}
          </dt>
          <dd dir={isRtl ? "rtl" : "ltr"} className="text-sm font-bold text-[#19223c] dark:text-[#eef2ff]">
            {word.lemma}
          </dd>
        </div>
        <div className="space-y-0.5 px-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#596680] dark:text-[#b0bed8]">
            {locale === "ml" ? "വാക്യരൂപം" : "In This Verse"}
          </dt>
          <dd dir={isRtl ? "rtl" : "ltr"} className="text-sm font-bold text-[#2e6b58] dark:text-[#73c2a6]">
            {word.surfaceForm}
          </dd>
        </div>
      </dl>

      <div className="flex items-center gap-2.5 text-[11px] text-[#596680] dark:text-[#b0bed8]">
        <span className="shrink-0">{locale === "ml" ? "ബൈബിൾ ആവർത്തനം" : "Scripture Frequency"}</span>
        <div className="h-1.5 flex-1 rounded-sm bg-[#19223c]/10 dark:bg-white/10 overflow-hidden">
          <div
            style={{ width: `${pct}%` }}
            className="h-full rounded-sm bg-[#5948ca] dark:bg-[#b7b0ff]"
          />
        </div>
        <span className="font-mono-tabular tabular-nums font-semibold text-[#19223c] dark:text-[#eef2ff] shrink-0">
          {word.occurrenceCount.toLocaleString()}×
        </span>
      </div>
    </div>
  );
}
