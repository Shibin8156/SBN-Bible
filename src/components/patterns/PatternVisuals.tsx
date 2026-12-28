import { useState } from "react";
import type { Locale } from "../../types/bible";
import type { DotGridMotif, EvidenceClass, PatternVisualData } from "../../types/patterns";
import { EVIDENCE_CLASS_META } from "../../data/patterns-categories";
import { translateDotGridMotif, translateTestamentScope } from "../../lib/explore-i18n";
import { BookOpen, Compass, GitBranch, Layers, MapPin } from "lucide-react";

interface PatternVisualsProps {
  visualData: PatternVisualData;
  locale: Locale;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
}

// 15 cols x 11 rows minimalist dot-matrix / pixel-art motifs (0 = muted grid dot, 1 = slate structural dot, 2 = gold accent dot, 3 = sapphire accent dot)
const MOTIF_MATRICES: Record<DotGridMotif, string[]> = {
  number_forty: [
    "000000000000000",
    "002002000222000",
    "002002002000200",
    "002002002000200",
    "002222002000200",
    "000002002000200",
    "000002002000200",
    "000002000222000",
    "000000000000000",
    "033303330333030",
    "000000000000000",
  ],
  number_seven: [
    "000000000000000",
    "000222222220000",
    "000000000200000",
    "000000002000000",
    "000000020000000",
    "000000200000000",
    "000002000000000",
    "000020000000000",
    "000000000000000",
    "033033033033020",
    "000000000000000",
  ],
  number_twelve: [
    "000000000000000",
    "000200022220000",
    "002200000020000",
    "000200022220000",
    "000200020000000",
    "000200022220000",
    "000000000000000",
    "022022022022000",
    "033033033033000",
    "022022022022000",
    "000000000000000",
  ],
  wilderness: [
    "000000020000000",
    "000000222000000",
    "000002222200000",
    "000000000000000",
    "000100000001000",
    "001110000011100",
    "011111000111110",
    "111111101111111",
    "002002002002000",
    "033333333333330",
    "000000000000000",
  ],
  creation: [
    "000000020000000",
    "000020222020000",
    "000002222200000",
    "002222232222200",
    "000002333200000",
    "000020333020000",
    "000000333000000",
    "033303333303330",
    "000333333333000",
    "022222222222220",
    "000000000000000",
  ],
  water: [
    "000000030000000",
    "000000333000000",
    "000003333300000",
    "000033323330000",
    "000003333300000",
    "000000000000000",
    "033003300330033",
    "300330033003300",
    "033003300330033",
    "300330033003300",
    "000000000000000",
  ],
  lamb: [
    "000000020000000",
    "000000222000000",
    "000000020000000",
    "000000020000000",
    "000111111000000",
    "001111111110000",
    "011111111111000",
    "000111111100000",
    "000100000100000",
    "000100000100000",
    "000000000000000",
  ],
  crossing: [
    "000000000000000",
    "033330000033330",
    "033330020033330",
    "033330222033330",
    "033330020033330",
    "033330020033330",
    "033330222033330",
    "033330020033330",
    "033330000033330",
    "000002222200000",
    "000000000000000",
  ],
  servant: [
    "000000020000000",
    "000000020000000",
    "000022222220000",
    "000000020000000",
    "000000020000000",
    "000000020000000",
    "000100020001000",
    "001110000011100",
    "000003333300000",
    "000000000000000",
    "000000000000000",
  ],
  covenant_bridge: [
    "000000000000000",
    "022000000000330",
    "022000020000330",
    "022002232200330",
    "022020000020330",
    "022200000002330",
    "022000000000330",
    "022000000000330",
    "111100000001111",
    "000000000000000",
    "000000000000000",
  ],
  sanctuary: [
    "000000020000000",
    "000002222200000",
    "000022030220000",
    "000111111111000",
    "000102030201000",
    "000102030201000",
    "000100030001000",
    "001111111111100",
    "011111111111110",
    "000000000000000",
    "000000000000000",
  ],
  three_days: [
    "000000000000000",
    "000000000002220",
    "000000000022222",
    "000000000002220",
    "001110011100000",
    "001010010100300",
    "001010010103330",
    "001110011100300",
    "000000000000300",
    "000000000000000",
    "000000000000000",
  ],
  contrast_scales: [
    "000000020000000",
    "000000020000000",
    "002222222222200",
    "001000020000300",
    "010100020003030",
    "100010020030003",
    "111110020033333",
    "000000020000000",
    "000002222200000",
    "000000000000000",
    "000000000000000",
  ],
  eden_city: [
    "000020020020000",
    "000222222222000",
    "000200232002000",
    "000222232222000",
    "000000030000000",
    "001100030001100",
    "011110030011110",
    "002200030002200",
    "000003333300000",
    "000333030333000",
    "000000000000000",
  ],
  scroll_pattern: [
    "000000000000000",
    "002200000002200",
    "022222222222220",
    "020021111120020",
    "020023333320020",
    "020021111120020",
    "020023333320020",
    "022222222222220",
    "002200000002200",
    "000000000000000",
    "000000000000000",
  ],
};

function DotGridIllustration({
  motif,
  caption,
  locale,
}: {
  motif: DotGridMotif;
  caption: string;
  locale: Locale;
}) {
  const rows = MOTIF_MATRICES[motif] || MOTIF_MATRICES.scroll_pattern;

  return (
    <div className="rounded-[24px] border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/70 dark:bg-[#26221d]/75 p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9a743b] dark:text-[#d4b47b]">
          {locale === "ml" ? "പ്രതീകാത്മക ഡോട്ട്-മാട്രിക്സ് പഠനം" : "Symbolic Dot-Matrix Study"}
        </span>
        <span className="font-mono-tabular text-[10px] text-[#6b6257] dark:text-[#a99f92] uppercase">
          {translateDotGridMotif(motif, locale)}
        </span>
      </div>

      <div className="flex items-center justify-center py-2">
        <svg
          viewBox="0 0 300 220"
          className="w-full max-w-[280px] h-auto"
          role="img"
          aria-label={caption}
        >
          {rows.map((row, rIdx) =>
            row.split("").map((cell, cIdx) => {
              const cx = 15 + cIdx * 19.2;
              const cy = 15 + rIdx * 19;
              if (cell === "0") {
                return (
                  <circle
                    key={`${rIdx}-${cIdx}`}
                    cx={cx}
                    cy={cy}
                    r={2.2}
                    className="fill-[#1b1815]/14 dark:fill-[#f4efe6]/14"
                  />
                );
              }
              if (cell === "1") {
                return (
                  <circle
                    key={`${rIdx}-${cIdx}`}
                    cx={cx}
                    cy={cy}
                    r={4.2}
                    className="fill-[#574f46] dark:fill-[#c7bfb4]"
                  />
                );
              }
              if (cell === "2") {
                return (
                  <circle
                    key={`${rIdx}-${cIdx}`}
                    cx={cx}
                    cy={cy}
                    r={5}
                    className="fill-[#9a743b] dark:fill-[#d4b47b]"
                  />
                );
              }
              return (
                <circle
                  key={`${rIdx}-${cIdx}`}
                  cx={cx}
                  cy={cy}
                  r={5}
                  className="fill-[#3a5a40] dark:fill-[#a3c9a8]"
                />
              );
            })
          )}
        </svg>
      </div>

      <p className="text-xs text-[#574f46] dark:text-[#c7bfb4] leading-relaxed border-t border-[#1b1815]/10 dark:border-white/10 pt-3">
        {caption}
      </p>
    </div>
  );
}

export function PatternVisuals({ visualData, locale, onOpenBibleRef }: PatternVisualsProps) {
  const [selectedTimelineIdx, setSelectedTimelineIdx] = useState(0);
  const [selectedPinIdx, setSelectedPinIdx] = useState(0);

  const totalRefs = Math.max(1, visualData.otCount + visualData.ntCount);
  const otPercent = Math.round((visualData.otCount / totalRefs) * 100);
  const ntPercent = 100 - otPercent;

  const activeTimelineNode =
    visualData.timelineNodes[selectedTimelineIdx] || visualData.timelineNodes[0];
  const mapPins = visualData.mapPins || [];
  const activePin = mapPins[selectedPinIdx] || mapPins[0];

  // Project lat [25..40], lon [24..46] into SVG box [40..360, 20..190]
  const projectPoint = (lat: number, lon: number) => {
    const clampedLon = Math.max(24, Math.min(46, lon));
    const clampedLat = Math.max(25, Math.min(40, lat));
    const x = 40 + ((clampedLon - 24) / (46 - 24)) * 320;
    const y = 185 - ((clampedLat - 25) / (40 - 25)) * 160;
    return { x, y };
  };

  return (
    <section className="space-y-6">
      {/* Row 1: Dot-Grid Motif + OT vs NT Distribution Comparison */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DotGridIllustration
            motif={visualData.dotGridMotif}
            caption={visualData.visualCaption}
            locale={locale}
          />
        </div>

        <div className="lg:col-span-7 rounded-[24px] border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/70 dark:bg-[#26221d]/75 p-4 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6b6257] dark:text-[#a99f92]">
              <Layers className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" />
              <span>
                {locale === "ml"
                  ? "പഴയനിയമവും പുതിയനിയമവും — താരതമ്യ വിതരണം"
                  : "Old Testament vs. New Testament Distribution"}
              </span>
            </div>
            <p className="text-xs text-[#574f46] dark:text-[#c7bfb4]">
              {locale === "ml"
                ? "ഈ പഠനത്തിൽ പരിശോധിക്കുന്ന പ്രധാന സംഭവങ്ങളുടെയും വേദഭാഗങ്ങളുടെയും അനുപാതം."
                : "Proportion of primary biblical occurrences, citations, and narrative anchors examined in this study."}
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                  {locale === "ml" ? "പഴയനിയമം (OT)" : "Old Testament (OT)"}
                </span>
                <span className="font-mono-tabular tabular-nums font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                  {visualData.otCount} ({otPercent}%)
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#1b1815]/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#c7a46b] dark:bg-[#d4b47b] transition-all duration-500"
                  style={{ width: `${Math.max(4, otPercent)}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-semibold text-[#3a5a40] dark:text-[#a3c9a8]">
                  {locale === "ml" ? "പുതിയനിയമം (NT)" : "New Testament (NT)"}
                </span>
                <span className="font-mono-tabular tabular-nums font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                  {visualData.ntCount} ({ntPercent}%)
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#1b1815]/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#4f6f52] dark:bg-[#a3c9a8] transition-all duration-500"
                  style={{ width: `${Math.max(4, ntPercent)}%` }}
                />
              </div>
            </div>
          </div>

          {/* OT -> NT Bridge Diagram Steps */}
          <div className="space-y-2.5 border-t border-[#1b1815]/10 dark:border-white/10 pt-4">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#6b6257] dark:text-[#a99f92]">
              <GitBranch className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" />
              <span>
                {locale === "ml"
                  ? "പഴയനിയമം ↔ പുതിയനിയമം ബന്ധം"
                  : "Cross-Testament Connection Diagram"}
              </span>
            </div>

            <div className="space-y-2">
              {visualData.diagramSteps.map((step, i) => {
                const evMeta =
                  EVIDENCE_CLASS_META[step.evidenceClass as EvidenceClass] ||
                  EVIDENCE_CLASS_META["Recurring Biblical Pattern"];
                return (
                  <div
                    key={i}
                    className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/90 dark:bg-[#1c1916] px-4 py-2.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                        {step.stage}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${evMeta.textColorClass}`}>
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: evMeta.dotColor }}
                          aria-hidden="true"
                        />
                        <span>{locale === "ml" ? evMeta.shortMl : evMeta.shortEn}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                        {step.otAnchor}
                      </span>
                      <span className="text-[#6b6257]">→ {step.bridgeLabel} →</span>
                      <span className="font-semibold text-[#3a5a40] dark:text-[#a3c9a8]">
                        {step.ntAnchor}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Interactive Biblical Pattern Timeline */}
      {visualData.timelineNodes.length > 0 && (
        <div className="rounded-[24px] border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/70 dark:bg-[#26221d]/75 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#574f46] dark:text-[#c7bfb4]">
              {locale === "ml"
                ? "കാലഗണനാ ബന്ധരേഖ (ക്ലിക്ക് ചെയ്ത് പരിശോധിക്കുക)"
                : "Interactive Chronological Connection Timeline"}
            </h3>
            <span className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
              {locale === "ml"
                ? "ഓരോ ഘട്ടവും തിരഞ്ഞെടുത്ത് വേദഭാഗം തുറക്കാം"
                : "Select any node to inspect historical stage & open passage"}
            </span>
          </div>

          <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1.5">
            {visualData.timelineNodes.map((node, idx) => {
              const isSelected = idx === selectedTimelineIdx;
              const isOT = node.testament === "OT";
              return (
                <button
                  key={`${node.reference}-${idx}`}
                  type="button"
                  onClick={() => setSelectedTimelineIdx(idx)}
                  className={`min-w-[150px] sm:min-w-[165px] max-w-[205px] shrink-0 rounded-2xl border p-3.5 text-left transition-all cursor-pointer space-y-1 ${
                    isSelected
                      ? "border-[#9a743b] dark:border-[#d4b47b] bg-[#faf7f2] dark:bg-[#1c1916] shadow-sm"
                      : "border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/65 dark:bg-[#1c1916]/60 hover:border-[#9a743b]/55"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`font-mono-tabular text-[10px] font-bold ${
                        isOT
                          ? "text-[#9a743b] dark:text-[#d4b47b]"
                          : "text-[#3a5a40] dark:text-[#a3c9a8]"
                      }`}
                    >
                      {translateTestamentScope(node.testament, locale)} · {node.era}
                    </span>
                    <span className="font-mono-tabular text-[10px] text-[#6b6257]">
                      #{idx + 1}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] line-clamp-1">
                    {node.label}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                    {node.reference}
                  </p>
                </button>
              );
            })}
          </div>

          {activeTimelineNode && (
            <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2] dark:bg-[#1c1916] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-mono-tabular text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                  {activeTimelineNode.reference} · {activeTimelineNode.era}
                </p>
                <p className="text-sm font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                  {activeTimelineNode.label}
                </p>
                <p className="text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
                  {activeTimelineNode.note}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenBibleRef(
                    activeTimelineNode.bookSlug,
                    activeTimelineNode.chapter,
                    activeTimelineNode.verse
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1b1815] dark:bg-[#f3efe8] px-4 py-2 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity self-start sm:self-center"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{locale === "ml" ? "ബൈബിളിൽ തുറക്കുക" : "Open in Reader"}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Row 3: Optional Geographical Reference Mini-Map */}
      {mapPins.length > 0 && activePin && (
        <div className="rounded-[24px] border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/70 dark:bg-[#26221d]/75 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#574f46] dark:text-[#c7bfb4]">
              <Compass className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" />
              <span>
                {locale === "ml"
                  ? "വേദപുസ്തക ഭൂമിശാസ്ത്ര സ്ഥാനങ്ങൾ"
                  : "Biblical Geography Reference Map"}
              </span>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#6b6257] dark:text-[#a99f92]">
              {locale === "ml"
                ? "പ്രാചീന കിഴക്കൻ & മെഡിറ്ററേനിയൻ ഭൂമിശാസ്ത്ര സ്ഥാനങ്ങൾ"
                : "Ancient Near East & Mediterranean Coordinates"}
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#f3efe8] dark:bg-[#161310] p-2 overflow-hidden">
              <svg viewBox="0 0 400 210" className="w-full h-auto">
                {/* Coordinate Grid */}
                {[50, 95, 140, 185].map((y) => (
                  <line
                    key={`h-${y}`}
                    x1="20"
                    y1={y}
                    x2="380"
                    y2={y}
                    stroke="currentColor"
                    className="text-[#1b1815]/10 dark:text-[#f4efe6]/10"
                    strokeDasharray="3 4"
                  />
                ))}
                {[80, 160, 240, 320].map((x) => (
                  <line
                    key={`v-${x}`}
                    x1={x}
                    y1="15"
                    x2={x}
                    y2="195"
                    stroke="currentColor"
                    className="text-[#1b1815]/10 dark:text-[#f4efe6]/10"
                    strokeDasharray="3 4"
                  />
                ))}

                {/* Stylized Mediterranean & Red Sea / Euphrates Coastlines */}
                <path
                  d="M 20 95 L 115 95 L 145 120 L 175 110 L 195 75 L 180 35 L 20 35 Z"
                  className="fill-[#4f6f52]/14 dark:fill-[#a3c9a8]/10 stroke-[#4f6f52]/38"
                  strokeWidth="1"
                />
                <path
                  d="M 162 128 L 195 190"
                  fill="none"
                  className="stroke-[#4f6f52]/40"
                  strokeWidth="2.5"
                />
                <path
                  d="M 215 68 L 210 142"
                  fill="none"
                  className="stroke-[#4f6f52]/45"
                  strokeWidth="1.8"
                />
                <path
                  d="M 265 40 Q 315 80 355 135"
                  fill="none"
                  className="stroke-[#4f6f52]/35"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                />

                {/* Map Pins */}
                {mapPins.map((pin, idx) => {
                  const pt = projectPoint(pin.lat, pin.lon);
                  const active = idx === selectedPinIdx;
                  return (
                    <g
                      key={pin.name}
                      onClick={() => setSelectedPinIdx(idx)}
                      className="cursor-pointer"
                    >
                      {active && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={12}
                          className="fill-[#9a743b]/22 dark:fill-[#d4b47b]/25"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={active ? 6 : 4.5}
                        className={
                          active
                            ? "fill-[#1b1815] dark:fill-[#f3efe8]"
                            : "fill-[#9a743b] dark:fill-[#d4b47b]"
                        }
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={active ? "700" : "500"}
                        className="fill-[#1b1815] dark:fill-[#f4efe6]"
                      >
                        {pin.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="lg:col-span-5 space-y-2.5">
              {mapPins.map((pin, idx) => {
                const active = idx === selectedPinIdx;
                return (
                  <button
                    key={pin.name}
                    type="button"
                    onClick={() => setSelectedPinIdx(idx)}
                    className={`w-full rounded-2xl border p-3.5 text-left cursor-pointer transition-colors space-y-1 ${
                      active
                        ? "border-[#9a743b] dark:border-[#d4b47b] bg-[#faf7f2] dark:bg-[#1c1916]"
                        : "border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/75 dark:bg-[#1c1916]/60 hover:border-[#9a743b]/45"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                        <MapPin className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" />
                        <span>{pin.name}</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#9a743b] dark:text-[#d4b47b]">
                        {pin.reference}
                      </span>
                    </div>
                    <p className="text-xs text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
                      {pin.significance}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
