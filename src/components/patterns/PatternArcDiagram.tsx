import { useMemo, useState } from "react";
import { motion } from "motion/react";
import type { Locale } from "../../types/bible";
import type { PatternBibleRef, PatternStudy } from "../../types/patterns";
import { CANON_66, findBookBySlugOrQuery } from "../../data/canon";
import { BookOpen, Sparkles } from "lucide-react";

interface PatternArcDiagramProps {
  study: PatternStudy;
  locale: Locale;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
}

const CANON_MILESTONES = [
  { idx: 0, labelEn: "Gen", labelMl: "ഉല്പ." },
  { idx: 9, labelEn: "Sam", labelMl: "ശമൂ." },
  { idx: 18, labelEn: "Psa", labelMl: "സങ്കീ." },
  { idx: 22, labelEn: "Isa", labelMl: "യെശ." },
  { idx: 39, labelEn: "Mat", labelMl: "മത്താ." },
  { idx: 43, labelEn: "Act", labelMl: "പ്രവൃ." },
  { idx: 65, labelEn: "Rev", labelMl: "വെളി." },
];

export function PatternArcDiagram({
  study,
  locale,
  onOpenBibleRef,
}: PatternArcDiagramProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const nodes = useMemo(() => {
    const refs = study.bibleReferences;
    return refs.map((ref, idx) => {
      const bookIdx = Math.max(
        0,
        CANON_66.findIndex(
          (b) =>
            b.slug === ref.bookSlug ||
            findBookBySlugOrQuery(ref.bookSlug)?.id === b.id
        )
      );
      const book = CANON_66[bookIdx] || CANON_66[0];
      // Slight sub-book chapter jitter so multiple references within the same book never collide
      const chFraction =
        Math.min(0.9, Math.max(0.05, ref.chapter / Math.max(1, book.chapterCount))) *
        (1 / CANON_66.length);
      const norm = (bookIdx / (CANON_66.length - 1)) * 0.94 + chFraction + 0.03;
      const x = 36 + norm * 788; // maps cleanly inside SVG 860px width
      return {
        idx,
        ref,
        book,
        bookIdx,
        x,
      };
    });
  }, [study.bibleReferences]);

  if (nodes.length < 2) return null;

  const activeRef: PatternBibleRef | undefined =
    hoveredIdx !== null ? nodes[hoveredIdx]?.ref : undefined;

  // Center OT/NT divider at book 39 boundary
  const otEndX = 36 + (38.5 / 65) * 0.94 * 788 + 0.03 * 788;

  return (
    <section
      aria-label={
        locale === "ml" ? "66-പുസ്തക ക്രോസ്-റഫറൻസ് ആർക്ക്" : "66-Book Canon Arc Diagram"
      }
      className="surface-panel rounded-2xl p-4 sm:p-7 space-y-4 overflow-hidden shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5948ca] dark:text-[#b7b0ff]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {locale === "ml"
                ? "കാനോൻ ക്രോസ്-റഫറൻസ് ആർക്ക് ഡയഗ്രം"
                : "Canon Cross-Reference Arc Diagram"}
            </span>
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#19223c] dark:text-[#eef2ff] text-balance">
            {locale === "ml"
              ? "ഉല്പത്തി മുതൽ വെളിപ്പാട് വരെയുള്ള ബന്ധരേഖ"
              : "Scripture Thread Across the 66 Books (Genesis → Revelation)"}
          </h2>
        </div>

        <div className="flex items-center gap-3.5 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#5948ca] dark:text-[#b7b0ff]">
            <span className="h-2 w-2 rounded-full bg-[#5948ca] dark:bg-[#b7b0ff]" aria-hidden="true" />
            <span>{locale === "ml" ? "പഴയനിയമം (39)" : "Old Testament (39)"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#2e6b58] dark:text-[#73c2a6]">
            <span className="h-2 w-2 rounded-full bg-[#2e6b58] dark:bg-[#73c2a6]" aria-hidden="true" />
            <span>{locale === "ml" ? "പുതിയനിയമം (27)" : "New Testament (27)"}</span>
          </span>
        </div>
      </div>

      {/* Interactive SVG Arc Map */}
      <div className="relative rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#101931] p-2 sm:p-4">
        <svg
          viewBox="0 0 860 215"
          className="w-full h-auto overflow-visible select-none"
          role="img"
          aria-label="Bezier arcs linking pattern references across the 66 books of the Bible"
        >
          <defs>
            <linearGradient id={`arc-grad-${study.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#5948ca" stopOpacity="0.9" />
              <stop offset="56%" stopColor="#7b6df0" stopOpacity="0.88" />
              <stop offset="64%" stopColor="#2e6b58" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#4f9b84" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* OT / NT Partition Divider */}
          <line
            x1={otEndX}
            y1={24}
            x2={otEndX}
            y2={178}
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeDasharray="3 4"
            strokeWidth="1.2"
          />

          {/* Baseline 66-book bar */}
          <line
            x1={32}
            y1={174}
            x2={828}
            y2={174}
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Subtle book ticks across 66 canon positions */}
          {CANON_66.map((b, i) => {
            const x = 36 + ((i / 65) * 0.94 + 0.03) * 788;
            return (
              <line
                key={b.id}
                x1={x}
                y1={170}
                x2={x}
                y2={178}
                stroke={b.testament === "OT" ? "#5948ca" : "#2e6b58"}
                strokeOpacity="0.42"
                strokeWidth="1"
              />
            );
          })}

          {/* Consecutive Progression Arcs */}
          {nodes.slice(0, -1).map((fromNode, i) => {
            const toNode = nodes[i + 1];
            const midX = (fromNode.x + toNode.x) / 2;
            const span = Math.abs(toNode.x - fromNode.x);
            const apexY = Math.max(18, 166 - Math.max(26, span * 0.34));
            const isHighlighted =
              hoveredIdx === i || hoveredIdx === i + 1;

            return (
              <motion.path
                key={`${fromNode.ref.referenceLabel}-${toNode.ref.referenceLabel}-${i}`}
                d={`M ${fromNode.x.toFixed(1)} 172 Q ${midX.toFixed(1)} ${apexY.toFixed(1)} ${toNode.x.toFixed(1)} 172`}
                fill="none"
                stroke={`url(#arc-grad-${study.id})`}
                strokeWidth={isHighlighted ? 3 : 1.75}
                strokeOpacity={hoveredIdx === null ? 0.65 : isHighlighted ? 0.98 : 0.18}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  duration: 0.65,
                  delay: Math.min(0.45, i * 0.06),
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            );
          })}

          {/* Long Bridge Arc connecting first and final canon fulfillment anchor */}
          {nodes.length >= 3 && (
            <path
              d={`M ${nodes[0].x.toFixed(1)} 172 Q ${((nodes[0].x + nodes[nodes.length - 1].x) / 2).toFixed(1)} 10 ${nodes[nodes.length - 1].x.toFixed(1)} 172`}
              fill="none"
              stroke={`url(#arc-grad-${study.id})`}
              strokeDasharray="4 4"
              strokeWidth="1.25"
              strokeOpacity={hoveredIdx === null ? 0.42 : 0.22}
            />
          )}

          {/* Clickable Passage Nodes */}
          {nodes.map((node) => {
            const isHovered = hoveredIdx === node.idx;
            const isOT = node.ref.testament === "OT";
            const fill = isOT ? "#5948ca" : "#2e6b58";

            return (
              <g
                key={`${node.ref.referenceLabel}-${node.idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(node.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() =>
                  onOpenBibleRef(
                    node.ref.bookSlug,
                    node.ref.chapter,
                    node.ref.verseStart
                  )
                }
              >
                {isHovered && (
                  <circle
                    cx={node.x}
                    cy={172}
                    r={11}
                    fill={fill}
                    fillOpacity={0.22}
                  />
                )}
                <circle
                  cx={node.x}
                  cy={172}
                  r={isHovered ? 6 : 4.2}
                  fill={fill}
                  stroke="#eef2ff"
                  strokeWidth="1.5"
                />
                <title>
                  {node.ref.referenceLabel} ({node.ref.chronologicalStage}) —{" "}
                  {locale === "ml" ? "അധ്യായം വായിക്കാൻ ക്ലിക്ക് ചെയ്യുക" : "Click to read chapter"}
                </title>
              </g>
            );
          })}

          {/* Canon Milestone Labels */}
          {CANON_MILESTONES.map((m) => {
            const x = 36 + ((m.idx / 65) * 0.94 + 0.03) * 788;
            return (
              <text
                key={m.labelEn}
                x={x}
                y={199}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill="currentColor"
                opacity="0.65"
              >
                {locale === "ml" ? m.labelMl : m.labelEn}
              </text>
            );
          })}
        </svg>

        {/* Interactive Passage Readout Bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#19223c]/10 dark:border-white/10 pt-2.5 text-xs">
          {activeRef ? (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[#19223c] dark:text-[#eef2ff]">
              <span className="font-mono-tabular font-bold text-[#5948ca] dark:text-[#b7b0ff]">
                {activeRef.referenceLabel}
              </span>
              <span className="text-[#596680] dark:text-[#b0bed8]">·</span>
              <span className="font-medium text-[#2e6b58] dark:text-[#73c2a6]">
                {activeRef.chronologicalStage}
              </span>
              <span className="text-[#56647e] dark:text-[#ccd4ec] line-clamp-2 sm:line-clamp-1 max-w-full sm:max-w-md">
                — {locale === "ml" ? activeRef.explanationMl : activeRef.explanationEn}
              </span>
            </div>
          ) : (
            <span className="text-[#596680] dark:text-[#b0bed8]">
              {locale === "ml"
                ? `ഈ പഠനത്തിൽ ${nodes.length} വേദപുസ്തക ഭാഗങ്ങൾ ബന്ധിപ്പിച്ചിരിക്കുന്നു. ഏതെങ്കിലും പോയിന്റിൽ ക്ലിക്ക് ചെയ്ത് വായിക്കുക.`
                : `Connecting ${nodes.length} canon nodes across OT & NT. Hover any node to inspect or click to read the chapter.`}
            </span>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            {nodes.slice(0, 5).map((node) => (
              <button
                key={`jump-${node.idx}`}
                type="button"
                onMouseEnter={() => setHoveredIdx(node.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() =>
                  onOpenBibleRef(
                    node.ref.bookSlug,
                    node.ref.chapter,
                    node.ref.verseStart
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#19223c]/14 dark:border-white/14 bg-white dark:bg-[#141c31] px-2.5 py-0.5 text-[11px] font-mono-tabular font-semibold text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca] hover:text-[#5948ca] dark:hover:border-[#b7b0ff] dark:hover:text-[#b7b0ff] cursor-pointer transition-colors"
              >
                <BookOpen className="h-2.5 w-2.5 opacity-70" aria-hidden="true" />
                <span>{node.ref.referenceLabel}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
