import { useState } from "react";
import { motion } from "motion/react";
import type { Locale } from "../types/bible";
import type { Measure3DDomain } from "../lib/measures-ai";
import { Measure3DStage } from "./Measure3DStage";
import {
  ArrowRight,
  Building2,
  Droplets,
  MapPin,
  Ruler,
  Scale,
} from "lucide-react";

interface Props {
  locale: Locale;
  onSelectUnitId: (unitId: string) => void;
}

type ComparisonDomain = "length" | "weight" | "volume" | "architecture" | "distance";
type CubitStandardKey = "common_445" | "common_457" | "royal_518";

const CUBIT_STANDARDS: Record<
  CubitStandardKey,
  { cm: number; labelEn: string; labelMl: string; eraEn: string; eraMl: string }
> = {
  common_445: {
    cm: 44.5,
    labelEn: "Common Judean Cubit (44.5 cm)",
    labelMl: "സാധാരണ യെഹൂദ മുഴം (44.5 സെ.മീ)",
    eraEn: "Siloam Tunnel & Iron Age Israel",
    eraMl: "ശീലോഹാം തുരങ്കവും ഇസ്രായേൽ കാലഘട്ടവും",
  },
  common_457: {
    cm: 45.72,
    labelEn: "Traditional 18-in Cubit (45.7 cm)",
    labelMl: "പരമ്പരാഗത 18-ഇഞ്ച് മുഴം (45.7 സെ.മീ)",
    eraEn: "Standard Modern Study Reference",
    eraMl: "പൊതുവായ പഠന മാനദണ്ഡം",
  },
  royal_518: {
    cm: 51.8,
    labelEn: "Royal / Ezekiel Long Cubit (51.8 cm)",
    labelMl: "രാജകീയ / യെഹെസ്കേൽ മുഴം (51.8 സെ.മീ)",
    eraEn: "Cubit + 1 Handbreadth (Ezek 40:5)",
    eraMl: "ഒരു മുഴവും ഒരു കൈപ്പടവും",
  },
};

const LENGTH_BENCHMARKS = [
  {
    id: "ark-covenant",
    unitId: "ark-of-covenant",
    cubits: 2.5,
    labelEn: "Ark of the Covenant (2.5 cubits)",
    labelMl: "നിയമപെട്ടകം (2.5 മുഴം)",
    ref: "Exod 25:10",
  },
  {
    id: "goliath-height",
    unitId: "span",
    cubits: 6.5,
    labelEn: "Goliath (6 cubits + 1 span)",
    labelMl: "ഗോല്യാത്ത് (6 മുഴവും 1 ചാണും)",
    ref: "1 Sam 17:4",
  },
  {
    id: "measuring-reed",
    unitId: "measuring-reed",
    cubits: 6.0,
    labelEn: "Ezekiel’s Measuring Reed (6 long cubits)",
    labelMl: "യെഹെസ്കേലിന്റെ അളവുകോൽ (6 മുഴം)",
    ref: "Ezek 40:5",
  },
  {
    id: "king-og-bed",
    unitId: "common-cubit",
    cubits: 9.0,
    labelEn: "Og’s Iron Bedstead (9 cubits)",
    labelMl: "ഓഗിന്റെ ഇരുമ്പുകട്ടിൽ (9 മുഴം)",
    ref: "Deut 3:11",
  },
  {
    id: "tabernacle-height",
    unitId: "tabernacle-dimensions",
    cubits: 10.0,
    labelEn: "Tabernacle Wall Height (10 cubits)",
    labelMl: "കൂടാര മതിൽ ഉയരം (10 മുഴം)",
    ref: "Exod 26:16",
  },
];

export function VisualComparisonPanel({ locale, onSelectUnitId }: Props) {
  const [domain, setDomain] = useState<ComparisonDomain>("length");
  const [cubitKey, setCubitKey] = useState<CubitStandardKey>("common_445");
  const [cubitQty, setCubitQty] = useState<number>(2.5);
  const [selectedVolumeId, setSelectedVolumeId] = useState<string>("ephah");
  const [selectedWeightId, setSelectedWeightId] = useState<string>("talent-weight");
  const [imperialTicks, setImperialTicks] = useState<boolean>(false);

  const cubitStd = CUBIT_STANDARDS[cubitKey];
  const spanCm = cubitStd.cm / 2;
  const handbreadthCm = cubitKey === "royal_518" ? cubitStd.cm / 7 : cubitStd.cm / 6;
  const fingerCm = handbreadthCm / 4;

  const totalSelectedCm = cubitQty * cubitStd.cm;
  const totalSelectedM = totalSelectedCm / 100;
  const totalSelectedIn = totalSelectedCm / 2.54;
  const totalSelectedFt = totalSelectedIn / 12;

  return (
    <section
      aria-label={
        locale === "ml"
          ? "ദൃശ്യ സ്കെയിൽ താരതമ്യ മോഡ്"
          : "Visual Scale Comparison Mode"
      }
      className="space-y-6"
    >
      {/* Domain Selector Toolbar */}
      <div className="surface-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1b1815]/10 dark:border-white/10 pb-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
              {locale === "ml"
                ? "ദൃശ്യ താരതമ്യ സഹായി"
                : "Visual Size Guide"}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1b1815] dark:text-[#f4efe6] mt-0.5">
              {locale === "ml"
                ? "ബൈബിൾ അളവുകളും ആധുനിക വസ്തുക്കളും നേർക്കുനേർ"
                : "See How Bible Measures Compare to Modern Things"}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setImperialTicks((prev) => !prev)}
            className="rounded-xl border border-[#1b1815]/15 dark:border-white/15 bg-white dark:bg-[#1c1916] px-3 py-1.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {imperialTicks
              ? locale === "ml"
                ? "ഇംപീരിയൽ അളവുകൾ (in / ft)"
                : "Show: Inches / Feet"
              : locale === "ml"
                ? "മെട്രിക് അളവുകൾ (cm / m)"
                : "Show: Centimetres / Metres"}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(
            [
              {
                id: "length",
                labelEn: "Cubits vs. Metre",
                labelMl: "മുഴം vs മീറ്റർ",
                Icon: Ruler,
              },
              {
                id: "weight",
                labelEn: "Weights vs. 1 kg",
                labelMl: "ഭാരം vs 1 കി.ഗ്രാം",
                Icon: Scale,
              },
              {
                id: "volume",
                labelEn: "Jars vs. 1 Litre",
                labelMl: "പാത്രങ്ങൾ vs 1 ലിറ്റർ",
                Icon: Droplets,
              },
              {
                id: "architecture",
                labelEn: "Ark & Temple Size",
                labelMl: "പെട്ടകവും ആലയവും",
                Icon: Building2,
              },
              {
                id: "distance",
                labelEn: "Land & Walks",
                labelMl: "ഭൂമിയും യാത്രാദൂരവും",
                Icon: MapPin,
              },
            ] as const
          ).map(({ id, labelEn, labelMl, Icon }) => {
            const active = domain === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setDomain(id)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? "border-[#9a743b] bg-[#9a743b] dark:border-[#d4b47b] dark:bg-[#d4b47b] text-white dark:text-[#1b1815] shadow-sm"
                    : "border-[#1b1815]/12 dark:border-white/12 bg-white/75 dark:bg-white/[0.03] text-[#3a332b] dark:text-[#d6cec2] hover:border-[#9a743b]/60"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{locale === "ml" ? labelMl : labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Synced Interactive 3D Object Comparison Studio */}
      {(() => {
        const mapped3DDomain: Measure3DDomain =
          domain === "weight"
            ? "weight"
            : domain === "volume"
              ? "volume"
              : "length";
        const metricVal =
          domain === "length"
            ? totalSelectedM
            : domain === "weight"
              ? selectedWeightId === "talent-weight"
                ? 34200
                : selectedWeightId === "mina-weight"
                  ? 570
                  : selectedWeightId === "bekah"
                    ? 5.7
                    : selectedWeightId === "gerah"
                      ? 0.57
                      : 11.33
              : domain === "volume"
                ? selectedVolumeId === "log"
                  ? 0.306
                  : selectedVolumeId === "cab"
                    ? 1.22
                    : selectedVolumeId === "omer"
                      ? 2.2
                      : selectedVolumeId === "hin"
                        ? 3.67
                        : selectedVolumeId === "seah"
                          ? 7.33
                          : selectedVolumeId === "metretes"
                            ? 39.4
                            : 22
                : 1.5;

        return (
          <Measure3DStage
            locale={locale}
            domain={mapped3DDomain}
            onSelectDomain={(d) => {
              if (d === "weight") setDomain("weight");
              else if (d === "volume") setDomain("volume");
              else if (d === "length") setDomain("length");
            }}
            unitId={
              domain === "weight"
                ? selectedWeightId
                : domain === "volume"
                  ? selectedVolumeId
                  : cubitKey === "royal_518"
                    ? "royal-cubit"
                    : "common-cubit"
            }
            metricValue={metricVal}
            labelEn="Interactive 3D Measure Model"
            labelMl="സംവേദനാത്മക 3D മാതൃക"
            subtitleEn="Drag to rotate · Changes automatically when you adjust sliders or weights below"
            subtitleMl="തിരിക്കാൻ ഡ്രാഗ് ചെയ്യുക · താഴെയുള്ള സ്ലൈഡറുകൾ മാറ്റുമ്പോൾ 3D മാതൃകയും മാറും"
            heightClass="h-[300px] sm:h-[340px]"
          />
        );
      })()}

      {/* LAB 1: LENGTH & ANATOMICAL SCALE VS 1-METRE STICK */}
      {domain === "length" && (
        <div className="space-y-6">
          {/* Top Controls Strip */}
          <div className="surface-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {locale === "ml" ? "ചരിത്ര മാനദണ്ഡം:" : "Cubit Standard:"}
                </span>
                {(Object.keys(CUBIT_STANDARDS) as CubitStandardKey[]).map((key) => {
                  const active = cubitKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCubitKey(key)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        active
                          ? "border-[#9a743b] bg-[#9a743b] dark:border-[#d4b47b] dark:bg-[#d4b47b] text-white dark:text-[#1b1815]"
                          : "border-slate-200 dark:border-white/12 bg-white/70 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 hover:border-[#9a743b]"
                      }`}
                    >
                      {locale === "ml" ? CUBIT_STANDARDS[key].labelMl : CUBIT_STANDARDS[key].labelEn}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 min-w-[230px]">
                <label
                  htmlFor="visual-cubit-slider"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap font-mono-tabular"
                >
                  {cubitQty.toFixed(1)} {locale === "ml" ? "മുഴം" : "cubits"}
                </label>
                <input
                  id="visual-cubit-slider"
                  type="range"
                  min={0.5}
                  max={10}
                  step={0.5}
                  value={cubitQty}
                  onChange={(e) => setCubitQty(parseFloat(e.target.value))}
                  className="flex-1 accent-[#9a743b] cursor-pointer"
                />
              </div>
            </div>

            {/* Scripture Benchmark Quick Snaps */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                {locale === "ml" ? "വേദപുസ്തക അളവുകൾ:" : "Snap to Biblical Object:"}
              </span>
              {LENGTH_BENCHMARKS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    if (b.id === "measuring-reed") setCubitKey("royal_518");
                    setCubitQty(b.cubits);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    Math.abs(cubitQty - b.cubits) < 0.01
                      ? "border-[#9a743b] bg-[#9a743b]/14 text-[#7c5d2f] dark:border-[#d4b47b] dark:text-[#f4efe6]"
                      : "border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#9a743b]"
                  }`}
                >
                  {locale === "ml" ? b.labelMl : b.labelEn} ({b.ref})
                </button>
              ))}
            </div>
          </div>

          {/* 1:1 Side-by-Side Comparison Grid: Ancient Cubit vs Modern 1-Metre Stick */}
          <div className="grid gap-6 lg:grid-cols-2 items-stretch">
            {/* LEFT: Ancient Anatomical Cubit Stick & Subdivisions */}
            <div className="surface-panel rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-[0.14em] text-[#9a7623] dark:text-[#d4af63]">
                    {locale === "ml" ? "പൗരാണിക ശരീര-അളവുകോൽ" : "Ancient Biblical Standard"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectUnitId(cubitKey === "royal_518" ? "royal-cubit" : "common-cubit")
                    }
                    className="inline-flex items-center gap-1 font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
                  >
                    <span>{locale === "ml" ? "വിശദാംശം" : "Open Guide"}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  1 {locale === "ml" ? "മുഴം (Ammah)" : "Cubit (אַמָּה / Ammah)"} ={" "}
                  <span className="font-mono-tabular tabular-nums text-[#9a7623] dark:text-[#d4af63]">
                    {cubitStd.cm.toFixed(1)} cm
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {locale === "ml" ? cubitStd.eraMl : cubitStd.eraEn} ·{" "}
                  {cubitKey === "royal_518"
                    ? "7 handbreadths / 28 fingers"
                    : "6 handbreadths / 24 fingers"}
                </p>
              </div>

              {/* Exact Scaled SVG Ruler (100 cm coordinate width so 44.5 cm vs 100 cm are true 1:1!) */}
              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#faf7f2] dark:bg-[#161310] p-4 space-y-3">
                <svg
                  viewBox="0 0 560 190"
                  role="img"
                  aria-label="Anatomical cubit ruler showing fingerbreadth, handbreadth, span, and cubit scaled against 100 cm"
                  className="w-full h-auto"
                >
                  {/* Reference 100 cm frame line (scale: 1 cm = 5 px, start x = 30, end x = 530) */}
                  <line x1="30" y1="26" x2="530" y2="26" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="3 3" />
                  <text x="30" y="16" fontSize="10" fill="currentColor" opacity="0.65">
                    0 {imperialTicks ? "in" : "cm"}
                  </text>
                  <text x="488" y="16" fontSize="10" fill="currentColor" opacity="0.65" textAnchor="end">
                    {imperialTicks ? "39.4 in (1 yd = 36 in)" : "100 cm (1 Metre Frame)"}
                  </text>

                  {/* Cubit Wooden / Bronze Rule */}
                  <rect
                    x="30"
                    y="38"
                    width={cubitStd.cm * 5}
                    height="36"
                    rx="4"
                    fill="#d4af63"
                    fillOpacity="0.24"
                    stroke="#b8933c"
                    strokeWidth="1.8"
                  />
                  {/* Palm / Handbreadth dividers */}
                  {Array.from({ length: cubitKey === "royal_518" ? 7 : 6 }).map((_, i) => {
                    const xPos = 30 + (i + 1) * handbreadthCm * 5;
                    return (
                      <g key={i}>
                        <line
                          x1={xPos}
                          y1="38"
                          x2={xPos}
                          y2="74"
                          stroke="#9a7623"
                          strokeWidth="1"
                          strokeOpacity="0.55"
                        />
                        <text
                          x={30 + (i + 0.5) * handbreadthCm * 5}
                          y="60"
                          fontSize="9.5"
                          fontWeight="600"
                          textAnchor="middle"
                          fill="currentColor"
                        >
                          P{i + 1}
                        </text>
                      </g>
                    );
                  })}
                  <text
                    x={30 + cubitStd.cm * 5 + 8}
                    y="60"
                    fontSize="11"
                    fontWeight="700"
                    fill="#b8933c"
                  >
                    {imperialTicks
                      ? `${(cubitStd.cm / 2.54).toFixed(1)} in`
                      : `${cubitStd.cm.toFixed(1)} cm`}
                  </text>

                  {/* Sub-Unit 2: Span (1/2 Cubit) */}
                  <rect
                    x="30"
                    y="88"
                    width={spanCm * 5}
                    height="24"
                    rx="3"
                    fill="#9a743b"
                    fillOpacity="0.2"
                    stroke="#9a743b"
                    strokeWidth="1.4"
                  />
                  <text x="36" y="104" fontSize="10" fontWeight="600" fill="currentColor">
                    {locale === "ml" ? "ചാൺ" : "Span"} (½ cubit = {imperialTicks ? `${(spanCm / 2.54).toFixed(1)} in` : `${spanCm.toFixed(1)} cm`})
                  </text>

                  {/* Sub-Unit 3: Handbreadth */}
                  <rect
                    x="30"
                    y="122"
                    width={handbreadthCm * 5}
                    height="22"
                    rx="3"
                    fill="#2f6f5e"
                    fillOpacity="0.24"
                    stroke="#2f6f5e"
                    strokeWidth="1.4"
                  />
                  <text x={36 + handbreadthCm * 5} y="137" fontSize="10" fontWeight="600" fill="currentColor">
                    {locale === "ml" ? "കൈപ്പടം" : "Handbreadth"} (4 fingers = {imperialTicks ? `${(handbreadthCm / 2.54).toFixed(2)} in` : `${handbreadthCm.toFixed(1)} cm`})
                  </text>

                  {/* Sub-Unit 4: Fingerbreadth */}
                  <rect
                    x="30"
                    y="154"
                    width={fingerCm * 5}
                    height="20"
                    rx="2"
                    fill="#e11d48"
                    fillOpacity="0.32"
                    stroke="#e11d48"
                    strokeWidth="1.4"
                  />
                  <text x={38 + fingerCm * 5} y="168" fontSize="10" fontWeight="600" fill="currentColor">
                    {locale === "ml" ? "വിരൽവീതി" : "Fingerbreadth"} ({(fingerCm * 10).toFixed(1)} mm)
                  </text>
                </svg>

                {/* Anatomical click grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200/70 dark:border-white/8 text-xs">
                  {[
                    { id: "fingerbreadth", nameEn: "Finger", nameMl: "വിരൽ", val: `${(fingerCm * 10).toFixed(1)} mm` },
                    { id: "handbreadth", nameEn: "Handbreadth", nameMl: "കൈപ്പടം", val: `${handbreadthCm.toFixed(1)} cm` },
                    { id: "span", nameEn: "Span", nameMl: "ചാൺ", val: `${spanCm.toFixed(1)} cm` },
                    { id: cubitKey === "royal_518" ? "royal-cubit" : "common-cubit", nameEn: "1 Cubit", nameMl: "1 മുഴം", val: `${cubitStd.cm.toFixed(1)} cm` },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onSelectUnitId(sub.id)}
                      className="text-left rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#1c1916] px-2.5 py-1.5 hover:border-[#9a743b] cursor-pointer transition-colors"
                    >
                      <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {locale === "ml" ? sub.nameMl : sub.nameEn}
                      </p>
                      <p className="font-mono-tabular tabular-nums text-[11px] text-[#9a743b] dark:text-[#d4b47b]">
                        {sub.val}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT: Modern 1-Metre Stick & Yardstick Side-by-Side Comparison */}
            <div className="surface-panel rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
                  {locale === "ml" ? "ആധുനിക 1-മീറ്റർ സ്കെയിൽ താരതമ്യം" : "Modern 1-Metre Stick & Stacked Scale"}
                </p>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {cubitQty.toFixed(1)} {locale === "ml" ? "മുഴം" : "Cubits"} ={" "}
                  <span className="font-mono-tabular tabular-nums text-[#9a743b] dark:text-[#d4b47b]">
                    {imperialTicks
                      ? `${totalSelectedFt.toFixed(2)} ft (${totalSelectedIn.toFixed(1)} in)`
                      : `${totalSelectedM.toFixed(2)} m (${totalSelectedCm.toFixed(0)} cm)`}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {locale === "ml"
                    ? `1 മീറ്റർ = ${(100 / cubitStd.cm).toFixed(2)} മുഴം · ഒരു മീറ്റർ കോലിന്റെ ${Math.round((cubitStd.cm / 100) * 100)}% ആണ് ഒരു മുഴം`
                    : `1 Modern Metre (100 cm) = ${(100 / cubitStd.cm).toFixed(2)} biblical cubits (1 cubit is ~${Math.round(cubitStd.cm)}% of a metre stick)`}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#faf7f2] dark:bg-[#161310] p-4 space-y-3">
                {/* 1-Metre Stick SVG (exact 100 cm width = 500 px at 1 cm = 5 px) */}
                <svg
                  viewBox="0 0 560 190"
                  role="img"
                  aria-label="Standard 1 metre stick compared with selected number of biblical cubits and 1.75 m human stature"
                  className="w-full h-auto"
                >
                  {/* Standard 1 Metre Stick */}
                  <text x="30" y="18" fontSize="10.5" fontWeight="600" fill="currentColor">
                    {imperialTicks
                      ? "1 Standard Yardstick (36 in = 91.4 cm) & 1 Metre (39.37 in)"
                      : "Standard 1-Metre Stick (100 cm)"}
                  </text>
                  <rect
                    x="30"
                    y="26"
                    width="500"
                    height="32"
                    rx="3"
                    fill="#64748b"
                    fillOpacity="0.16"
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.4"
                  />
                  {/* Ticks every 10 cm or every 6 in */}
                  {imperialTicks
                    ? [0, 6, 12, 18, 24, 30, 36].map((inch) => {
                        const x = 30 + inch * 2.54 * 5;
                        return (
                          <g key={inch}>
                            <line x1={x} y1="26" x2={x} y2={inch % 12 === 0 ? 44 : 36} stroke="currentColor" strokeOpacity="0.65" strokeWidth="1" />
                            <text x={x} y="54" fontSize="8.5" textAnchor="middle" fill="currentColor" opacity="0.75">
                              {inch}&quot;
                            </text>
                          </g>
                        );
                      })
                    : [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((cm) => {
                        const x = 30 + cm * 5;
                        return (
                          <g key={cm}>
                            <line x1={x} y1="26" x2={x} y2={cm % 50 === 0 ? 44 : 36} stroke="currentColor" strokeOpacity="0.65" strokeWidth="1" />
                            <text x={x} y="54" fontSize="8.5" textAnchor="middle" fill="currentColor" opacity="0.75">
                              {cm}
                            </text>
                          </g>
                        );
                      })}

                  {/* Overlay Comparison: How Many Cubits Fit Inside 1 Metre vs Selected Quantity */}
                  <text x="30" y="80" fontSize="10.5" fontWeight="600" fill="currentColor">
                    {locale === "ml"
                      ? `1 മീറ്ററിനുള്ളിൽ എത്ര മുഴം? (${(100 / cubitStd.cm).toFixed(2)} മുഴം)`
                      : `How Many Cubits Fit in 1 Metre? (${(100 / cubitStd.cm).toFixed(2)} cubits)`}
                  </text>
                  {[0, 1, 2].map((idx) => {
                    const startCm = idx * cubitStd.cm;
                    if (startCm >= 100) return null;
                    const clampedCm = Math.min(cubitStd.cm, 100 - startCm);
                    const isPartial = startCm + cubitStd.cm > 100;
                    return (
                      <g key={idx}>
                        <rect
                          x={30 + startCm * 5}
                          y="88"
                          width={clampedCm * 5 - 1}
                          height="24"
                          rx="3"
                          fill={isPartial ? "#2f6f5e" : "#9a743b"}
                          fillOpacity={isPartial ? 0.35 : 0.72}
                        />
                        <text
                          x={30 + (startCm + clampedCm / 2) * 5}
                          y="104"
                          fontSize="9.5"
                          fontWeight="600"
                          textAnchor="middle"
                          fill="#ffffff"
                        >
                          {isPartial
                            ? `${((100 - startCm) / cubitStd.cm).toFixed(2)} cu`
                            : `Cubit #${idx + 1}`}
                        </text>
                      </g>
                    );
                  })}

                  {/* Selected Multi-Cubit Bar scaled up to 5.5 metres max (500px = 550 cm) */}
                  <text x="30" y="136" fontSize="10.5" fontWeight="600" fill="currentColor">
                    {locale === "ml"
                      ? `നിങ്ങളുടെ തിരഞ്ഞെടുപ്പ്: ${cubitQty} മുഴം (${totalSelectedM.toFixed(2)} മീ) vs ശരാശരി മനുഷ്യൻ (1.75 മീ)`
                      : `Selected ${cubitQty} Cubits (${totalSelectedM.toFixed(2)} m) vs. 1.75 m Human Stature`}
                  </text>
                  {/* 1.75 m reference */}
                  <rect x="30" y="144" width={(175 / 550) * 500} height="13" rx="2" fill="#64748b" fillOpacity="0.4" />
                  <text x={35 + (175 / 550) * 500} y="154" fontSize="9" fill="currentColor" opacity="0.75">
                    Human (~1.75 m / 5 ft 9 in)
                  </text>
                  {/* Dynamic selected cubits bar */}
                  <rect
                    x="30"
                    y="163"
                    width={Math.min(500, (totalSelectedCm / 550) * 500)}
                    height="18"
                    rx="3"
                    fill="#2f6f5e"
                  />
                  <text
                    x={Math.min(480, 36 + (totalSelectedCm / 550) * 500)}
                    y="176"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="currentColor"
                  >
                    {totalSelectedM.toFixed(2)} m ({totalSelectedFt.toFixed(1)} ft)
                  </text>
                </svg>

                {/* Exact ratio readout */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 dark:border-white/8 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Metric</p>
                    <p className="font-mono-tabular tabular-nums font-semibold text-slate-900 dark:text-white">
                      {totalSelectedM.toFixed(2)} m ({Math.round(totalSelectedCm)} cm)
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Imperial</p>
                    <p className="font-mono-tabular tabular-nums font-semibold text-slate-900 dark:text-white">
                      {totalSelectedFt.toFixed(2)} ft ({totalSelectedIn.toFixed(1)} in)
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">1-Metre Ratio</p>
                    <p className="font-mono-tabular tabular-nums font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                      {totalSelectedM.toFixed(2)}× metre sticks
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LAB 2: WEIGHTS VS 1 KG STANDARD */}
      {domain === "weight" && (
        <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9a7623] dark:text-[#d4af63]">
                {locale === "ml" ? "ഭാരം & തൂക്കക്കട്ടികൾ" : "Mass Scale vs. 1 Kilogram (1,000 g)"}
              </p>
              <h3 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                {locale === "ml"
                  ? "ശേക്കെൽ മുതൽ താലന്ത് വരെ vs ആധുനിക കിലോഗ്രാം"
                  : "Ancient Stone Weights & Heavy Talents Compared Side-by-Side"}
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { id: "gerah", label: "Gerah (0.57 g)" },
                { id: "bekah", label: "Bekah (5.7 g)" },
                { id: "shekel-weight", label: "Shekel (11.33 g)" },
                { id: "mina-weight", label: "Mina (570 g)" },
                { id: "talent-weight", label: "Talent (34.2 kg)" },
              ].map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWeightId(w.id)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer transition-colors ${
                    selectedWeightId === w.id
                      ? "border-[#9a7623] bg-[#9a7623] dark:bg-[#d4af63] text-white dark:text-[#090b10]"
                      : "border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 items-stretch">
            {/* Sub-Kilogram Domed Stone Weights vs 1 kg */}
            <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#faf7f2] dark:bg-[#161310] p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {locale === "ml"
                  ? "1 കിലോഗ്രാം (1,000 ഗ്രാം) ഉള്ളിലെ ചെറു തൂക്കങ്ങൾ"
                  : "Small Sanctuary & Market Weights Inside 1 Kilogram (1,000 g)"}
              </p>
              <svg viewBox="0 0 420 185" role="img" aria-label="Comparison of Mina, 30 Shekels, 1 Shekel vs 1 kg weight" className="w-full h-auto">
                {/* 1 kg bar = 360 px */}
                <rect x="20" y="20" width="360" height="24" rx="4" fill="#64748b" fillOpacity="0.22" stroke="currentColor" strokeOpacity="0.4" />
                <text x="28" y="36" fontSize="10.5" fontWeight="600" fill="currentColor">1 Kilogram Reference = 1,000 g (2.20 lb)</text>

                {/* Israelite 50-shekel Mina = 570 g => 205 px */}
                <rect x="20" y="60" width="205" height="24" rx="4" fill="#9a743b" fillOpacity="0.78" />
                <text x="28" y="76" fontSize="10" fontWeight="600" fill="#ffffff">OT 50-Shekel Mina = 570 g (1.26 lb)</text>

                {/* 30 Shekels (Judas / Exodus) = 340 g => 122 px */}
                <rect x="20" y="100" width="122" height="24" rx="4" fill="#2f6f5e" fillOpacity="0.82" />
                <text x="148" y="116" fontSize="10" fontWeight="600" fill="currentColor">30 Shekels Silver = 340 g (12 oz)</text>

                {/* 1 Shekel = 11.33 g => 4.1 px visible marker + domed stone icon */}
                <rect x="20" y="140" width="8" height="24" rx="2" fill="#d4af63" />
                <text x="34" y="156" fontSize="10" fontWeight="600" fill="currentColor">1 Judean Shekel = 11.33 g (~88 per 1 kg)</text>
              </svg>
              <button
                type="button"
                onClick={() => onSelectUnitId(selectedWeightId)}
                className="text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
              >
                {locale === "ml" ? "തിരഞ്ഞെടുത്ത ഭാരം തുറക്കുക" : "Open Weight Guide"} →
              </button>
            </div>

            {/* Heavy Scale: 1 Talent (34.2 kg) & Goliath's Armor (57 kg) vs 1 kg & 70 kg Person */}
            <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#faf7f2] dark:bg-[#161310] p-4 space-y-3">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {locale === "ml"
                  ? "വൻ ഭാരങ്ങൾ: താലന്ത് (34.2 കി.ഗ്രാം) & ഗോല്യാത്തിന്റെ കവചം (57 കി.ഗ്രാം)"
                  : "Heavy Load Scale: 1 Talent (34.2 kg) vs. Goliath’s Armor & Human"}
              </p>
              <div className="grid grid-cols-12 gap-1.5 items-end pt-2">
                <div className="col-span-2 flex flex-col items-center gap-1">
                  <div className="w-full h-3 rounded bg-slate-400/50" />
                  <span className="font-mono-tabular text-[10px] text-slate-500">1 kg</span>
                </div>
                <div className="col-span-3 flex flex-col items-center gap-1">
                  <div className="w-full h-16 rounded-md bg-gradient-to-t from-[#9a7623] to-[#d4af63] flex items-center justify-center text-[10px] font-bold text-[#090b10]">
                    34.2 kg
                  </div>
                  <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 text-center">
                    1 Talent (75 lb)
                  </span>
                </div>
                <div className="col-span-3 flex flex-col items-center gap-1">
                  <div className="w-full h-28 rounded-md bg-gradient-to-t from-[#2f6f5e] to-[#5aa38e] flex items-center justify-center text-[10px] font-bold text-white">
                    56.7 kg
                  </div>
                  <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 text-center">
                    5,000 Shekels
                  </span>
                </div>
                <div className="col-span-4 flex flex-col items-center gap-1">
                  <div className="w-full h-32 rounded-md border border-slate-300 dark:border-white/20 bg-slate-500/20 flex items-center justify-center text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                    ~70 kg Adult
                  </div>
                  <span className="text-[10px] text-slate-500 text-center">
                    2 Talents ≈ 1 Adult
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {locale === "ml"
                  ? "ഒരു താലന്ത് (~34.2 കി.ഗ്രാം) എന്നത് ഒരു പുരുഷന് തോളിൽ എടുക്കാവുന്ന പരമാവധി ഭാരമായിരുന്നു (3,000 ശേക്കെൽ)."
                  : "1 OT Talent (3,000 shekels ≈ 34.2 kg / 75.4 lb) equaled the maximum standard burden one soldier or pack-porter carried."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* LAB 3: LIQUID & DRY VESSELS VS 1-LITRE BOTTLE */}
      {domain === "volume" && (() => {
        const vesselDefs = [
          { id: "log", nameEn: "Log (306 mL)", nameMl: "ലോദ് (306 mL)", liters: 0.306, pctH: 14, ratioEn: "1/3 Litre (≈ 1 soda can)" },
          { id: "cab", nameEn: "Cab (1.22 L)", nameMl: "കാബ് (1.22 L)", liters: 1.22, pctH: 22, ratioEn: "≈ 1.2× 1-Litre bottles" },
          { id: "omer", nameEn: "Omer (2.2 L)", nameMl: "ഓമെർ (2.2 L)", liters: 2.2, pctH: 30, ratioEn: "≈ 1 large 2-Litre bottle (daily manna)" },
          { id: "hin", nameEn: "Hin (3.67 L)", nameMl: "ഹീൻ (3.67 L)", liters: 3.67, pctH: 40, ratioEn: "≈ 1 US Gallon (3.79 L) milk jug" },
          { id: "seah", nameEn: "Seah (7.33 L)", nameMl: "സേയ (7.33 L)", liters: 7.33, pctH: 54, ratioEn: "≈ 7.3× 1-Litre bottles" },
          { id: "ephah", nameEn: "Ephah / Bath (22 L)", nameMl: "ഏഫാ / ബാത്ത് (22 L)", liters: 22.0, pctH: 76, ratioEn: "22× 1-Litre bottles (1 water cooler jug)" },
          { id: "metretes", nameEn: "Cana Jar / Metretes (39.4 L)", nameMl: "മെത്രേതസ് (39.4 L)", liters: 39.4, pctH: 94, ratioEn: "≈ 39.4× 1-Litre bottles each (John 2:6)" },
        ];
        const activeVessel = vesselDefs.find((v) => v.id === selectedVolumeId) || vesselDefs[5];
        const bottleCount = Math.max(1, Math.round(activeVessel.liters));

        return (
          <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9a743b] dark:text-[#d4b47b]">
                  {locale === "ml" ? "ധാന്യ-ദ്രാവക പാത്രങ്ങളുടെ ദൃശ്യ സ്കെയിൽ" : "Proportional Vessel Profiles vs. 1-Litre Units"}
                </p>
                <h3 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                  {locale === "ml"
                    ? "ഒരു പാത്രം തിരഞ്ഞെടുത്ത് 1-ലിറ്റർ കുപ്പികളുമായി താരതമ്യം ചെയ്യുക"
                    : "Click Any Biblical Vessel to See How Many 1-Litre Bottles Fill It"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectUnitId(activeVessel.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
              >
                <span>{locale === "ml" ? "പൂർണ്ണ വിവരങ്ങൾ" : "Open Vessel Guide"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12 items-stretch">
              {/* Left CSS Grid of Proportional SVG Amphorae / Vessels */}
              <div className="lg:col-span-7 grid grid-cols-7 gap-2 items-end rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#faf7f2] dark:bg-[#161310] p-4 min-h-[210px]">
                {vesselDefs.map((v) => {
                  const selected = v.id === activeVessel.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVolumeId(v.id)}
                      className={`flex flex-col items-center justify-end gap-1.5 h-full rounded-lg p-1.5 cursor-pointer transition-colors ${
                        selected ? "bg-[#9a743b]/14 ring-1 ring-[#9a743b]" : "hover:bg-[#1b1815]/5 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <svg
                        viewBox="0 0 40 60"
                        style={{ height: `${Math.max(24, v.pctH * 1.25)}px` }}
                        className="w-auto"
                        aria-hidden="true"
                      >
                        <path
                          d="M14 6 L26 6 L24 14 C32 20, 34 38, 27 54 L13 54 C6 38, 8 20, 16 14 Z"
                          fill={selected ? "#9a743b" : "#c7a46b"}
                          fillOpacity={selected ? 0.78 : 0.35}
                          stroke={selected ? "#7c5d2f" : "#9a743b"}
                          strokeWidth="1.5"
                        />
                      </svg>
                      <span className="text-[10px] font-semibold text-slate-800 dark:text-slate-200 text-center leading-tight">
                        {v.id === "ephah" ? "Ephah" : v.id === "metretes" ? "Cana" : v.nameEn.split(" ")[0]}
                      </span>
                      <span className="font-mono-tabular text-[9.5px] text-slate-500 dark:text-slate-400">
                        {v.liters < 1 ? `${Math.round(v.liters * 1000)}mL` : `${v.liters}L`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right CSS Grid of 1-Litre Reference Bottles */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-[#161310] p-4 flex flex-col justify-between space-y-3">
                <div>
                  <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {locale === "ml" ? activeVessel.nameMl : activeVessel.nameEn}
                  </p>
                  <p className="font-mono-tabular text-xs text-[#9a743b] dark:text-[#d4b47b] mt-0.5">
                    {activeVessel.ratioEn}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 py-2">
                  {activeVessel.liters < 1 ? (
                    <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                      <div className="h-12 w-7 rounded border border-slate-300 dark:border-white/20 overflow-hidden flex flex-col justify-end bg-slate-100 dark:bg-white/[0.04]">
                        <div className="h-[31%] bg-[#9a743b]" />
                      </div>
                      <span>30.6% of one 1-Litre bottle (≈ 306 mL)</span>
                    </div>
                  ) : (
                    Array.from({ length: Math.min(40, bottleCount) }).map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ scaleY: 0, opacity: 0 }}
                        animate={{ scaleY: 1, opacity: 0.9 }}
                        transition={{ duration: 0.22, delay: Math.min(0.4, i * 0.012) }}
                        title="1 Litre"
                        className="h-7 w-4 origin-bottom rounded-sm bg-gradient-to-t from-[#9a743b] to-[#c7a46b] flex items-center justify-center text-[8px] font-bold text-white"
                      >
                        1L
                      </motion.div>
                    ))
                  )}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {locale === "ml"
                    ? "ഒരു കാനാ കൽഭരണി (~39.4 L × 2–3 മെത്രേതസ് ≈ 80–120 ലിറ്റർ) എന്നാൽ ~80–120 സാധാരണ 1-ലിറ്റർ കുപ്പികൾക്കു തുല്യമാണ്!"
                    : "Note: Six Cana stone jars of 2–3 metretai held ~80–120 L each — up to 720 modern 1-Litre bottles total!"}
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* LAB 4: MONUMENTAL ARCHITECTURE FOOTPRINTS & HEIGHTS */}
      {domain === "architecture" && (
        <div className="surface-panel rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9a7623] dark:text-[#d4af63]">
                {locale === "ml" ? "ഒരേ സ്കെയിലിലുള്ള വാസ്തുവിദ്യാ താരതമ്യം" : "True-to-Scale Footprint & Elevation Comparison"}
              </p>
              <h3 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                {locale === "ml"
                  ? "പെട്ടകം, കൂടാരം, ശലോമോൻ ആലയം vs ഒളിമ്പിക് പൂൾ & സോക്കർ മൈതാനം"
                  : "Noah’s Ark, Tabernacle & Solomon’s Temple vs. Modern Landmarks"}
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(["common_445", "royal_518"] as CubitStandardKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCubitKey(key)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold cursor-pointer ${
                    cubitKey === key
                      ? "border-[#9a743b] bg-[#9a743b] dark:border-[#d4b47b] dark:bg-[#d4b47b] text-white dark:text-[#1b1815]"
                      : "border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {CUBIT_STANDARDS[key].cm} cm Cubit
                </button>
              ))}
            </div>
          </div>

          <svg
            viewBox="0 0 720 265"
            role="img"
            aria-label="Scale side-by-side comparison of Noah's Ark, FIFA football pitch, Tabernacle courtyard, Solomon's Temple, and Olympic pool"
            className="w-full h-auto rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#faf7f2] dark:bg-[#161310]"
          >
            {/* Scale: 1 metre = 4 px, start x = 35 */}
            {/* 1. Noah's Ark: 300 x 50 cubits */}
            <rect
              x="35"
              y="22"
              width={300 * (cubitStd.cm / 100) * 4}
              height={50 * (cubitStd.cm / 100) * 1.4}
              rx="5"
              fill="#d4af63"
              fillOpacity="0.22"
              stroke="#b8933c"
              strokeWidth="1.8"
            />
            <text x="45" y="42" fontSize="11.5" fontWeight="700" fill="currentColor">
              Noah&apos;s Ark — {(300 * cubitStd.cm / 100).toFixed(1)} × {(50 * cubitStd.cm / 100).toFixed(1)} m (H: {(30 * cubitStd.cm / 100).toFixed(1)} m / 3 decks)
            </text>

            {/* 2. Modern Soccer Field (105 m) for direct width alignment */}
            <rect x="35" y="102" width={105 * 4} height="34" rx="3" fill="#2f6f5e" fillOpacity="0.16" stroke="#2f6f5e" strokeWidth="1.4" strokeDasharray="4 2" />
            <text x="45" y="123" fontSize="11" fontWeight="600" fill="currentColor">
              Standard Soccer Pitch (105 m long — shorter than Noah&apos;s Ark!)
            </text>

            {/* 3. Tabernacle Courtyard (100 x 50 cubits) */}
            <rect
              x="35"
              y="152"
              width={100 * (cubitStd.cm / 100) * 4}
              height="48"
              rx="3"
              fill="#9a743b"
              fillOpacity="0.14"
              stroke="#9a743b"
              strokeWidth="1.5"
              strokeDasharray="4 2"
            />
            <rect
              x="70"
              y="168"
              width={30 * (cubitStd.cm / 100) * 4}
              height="16"
              rx="2"
              fill="#9a743b"
              fillOpacity="0.55"
            />
            <text x="35" y="216" fontSize="10.5" fill="currentColor">
              Tabernacle Court {(100 * cubitStd.cm / 100).toFixed(1)} m · Tent {(30 * cubitStd.cm / 100).toFixed(1)} m
            </text>

            {/* 4. Solomon's Temple (60 x 20 cubits) */}
            <rect
              x="255"
              y="158"
              width={60 * (cubitStd.cm / 100) * 4}
              height="36"
              rx="2"
              fill="#2f6f5e"
              fillOpacity="0.25"
              stroke="#2f6f5e"
              strokeWidth="1.5"
            />
            <text x="255" y="216" fontSize="10.5" fill="currentColor">
              Solomon&apos;s Temple {(60 * cubitStd.cm / 100).toFixed(1)} × {(20 * cubitStd.cm / 100).toFixed(1)} m
            </text>

            {/* 5. 50m Olympic Pool */}
            <rect x="440" y="158" width={50 * 4} height="36" rx="2" fill="#64748b" fillOpacity="0.2" stroke="currentColor" strokeOpacity="0.5" />
            <text x="440" y="216" fontSize="10.5" fill="currentColor">
              50 m Olympic Swimming Pool
            </text>

            {/* Scale bar */}
            <line x1="35" y1="244" x2="235" y2="244" stroke="currentColor" strokeWidth="2" />
            <text x="242" y="248" fontSize="10" fontWeight="600" fill="currentColor">
              Scale Reference: 50 Metres (164 ft)
            </text>
          </svg>

          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            {[
              { id: "noahs-ark", titleEn: "Noah’s Ark Engineering", titleMl: "നോഹയുടെ പെട്ടകം" },
              { id: "tabernacle-dimensions", titleEn: "Tabernacle & Courtyard", titleMl: "സമാഗമന കൂടാരം" },
              { id: "solomons-temple", titleEn: "Solomon’s Temple", titleMl: "ശലോമോൻ ആലയം" },
            ].map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onSelectUnitId(link.id)}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-white/10 px-3.5 py-2.5 font-semibold text-slate-800 dark:text-slate-200 hover:border-[#9a743b] cursor-pointer transition-colors"
              >
                <span>{locale === "ml" ? link.titleMl : link.titleEn}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* LAB 5: LAND AREA & LONG DISTANCES */}
      {domain === "distance" && (
        <div className="grid gap-6 md:grid-cols-2 items-stretch">
          <div className="surface-panel rounded-2xl p-5 space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9a743b] dark:text-[#d4b47b]">
                {locale === "ml" ? "യാത്രാദൂര താരതമ്യം" : "Travel Distances vs. 1 km / 10 km"}
              </p>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {locale === "ml"
                  ? "ശബ്ബത്ത് യാത്ര മുതൽ എമ്മാവൂസ് വഴിദൂരം വരെ"
                  : "Sabbath Journey, Roman Mile & Emmaus Road"}
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              {[
                { id: "stadion", labelEn: "1 Stadion / Furlong (Acts/Luke)", labelMl: "1 സ്റ്റേഡിയൻ", km: 0.185, pct: 3, walk: "~2 min" },
                { id: "sabbath-journey", labelEn: "Sabbath Day’s Journey (Acts 1:12)", labelMl: "ശബ്ബത്ത് വഴിദൂരം", km: 1.0, pct: 10, walk: "~15 min" },
                { id: "roman-mile", labelEn: "1 Roman Mile (Matt 5:41)", labelMl: "1 റോമൻ മൈൽ", km: 1.48, pct: 15, walk: "~20 min" },
                { id: "stadion", labelEn: "25–30 Stadia (Rowing Galilee, John 6:19)", labelMl: "ഗലീല കടൽ തുഴച്ചിൽ", km: 5.5, pct: 50, walk: "~1.5 hr row" },
                { id: "stadion", labelEn: "60 Stadia (Emmaus Road, Luke 24:13)", labelMl: "എമ്മാവൂസ് (60 സ്റ്റേഡിയൻ)", km: 11.1, pct: 100, walk: "~2.5 hrs walk" },
              ].map((d, idx) => (
                <button
                  key={d.labelEn + idx}
                  type="button"
                  onClick={() => onSelectUnitId(d.id)}
                  className="w-full text-left space-y-1 group cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-[#9a743b] dark:group-hover:text-[#d4b47b]">
                      {locale === "ml" ? d.labelMl : d.labelEn}
                    </span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {d.km} km ({d.walk})
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-md bg-slate-200/75 dark:bg-white/8 overflow-hidden">
                    <div
                      style={{ width: `${d.pct}%` }}
                      className="h-full rounded-md bg-gradient-to-r from-[#9a743b] to-[#c7a46b]"
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="surface-panel rounded-2xl p-5 space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9a743b] dark:text-[#d4b47b]">
                {locale === "ml" ? "കാർഷിക ഭൂമി വിസ്തീർണ്ണം" : "Biblical Land Area vs. 1 Hectare (10,000 m²)"}
              </p>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {locale === "ml"
                  ? "ഒരു ഏർ ഉഴുതുമറിക്കുന്ന നിലവും 1 ഹെക്ടറും"
                  : "10×10 Hectare Grid: Yoke-Acre (Tsemed) vs. Modern Hectare"}
              </h3>
            </div>

            <div className="grid grid-cols-10 gap-1 p-3 rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#faf7f2] dark:bg-[#161310]">
              {Array.from({ length: 100 }).map((_, idx) => {
                // 1 yoke/acre ≈ 2,500 m2 (25% of 10,000 m2 hectare = 25 cells of 100 m2 each)
                const inYoke = idx < 25;
                return (
                  <div
                    key={idx}
                    title={inYoke ? "Within 1 Biblical Yoke / Tsemed (~2,500 m²)" : "Remaining 1 Hectare"}
                    className={`h-3.5 rounded-[2px] ${
                      inYoke
                        ? "bg-[#9a743b]"
                        : "bg-slate-200/80 dark:bg-white/10"
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>
                1 Biblical Yoke / <em>Tsemed</em> ≈ <strong className="font-mono-tabular">2,500 m² (0.62 acres)</strong> = 25% of 1 Hectare
              </span>
              <button
                type="button"
                onClick={() => onSelectUnitId("yoke-acre")}
                className="font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer whitespace-nowrap"
              >
                {locale === "ml" ? "തുറക്കുക" : "Open Guide"} →
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
