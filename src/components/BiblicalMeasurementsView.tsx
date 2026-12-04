import { useEffect, useMemo, useState } from "react";
import type { Locale } from "../types/bible";
import type { MeasurementEntry, ReturnPassageContext } from "../types/measurements";
import {
  CALCULATOR_PRESETS,
  MEASUREMENTS_DATA,
  getMeasurementById,
} from "../data/measurements";
import {
  SIMPLE_TOPIC_GROUPS,
  type SimpleTopicId,
  type UnitSystem,
  convertMeasurementValue,
  filterMeasurements,
  getSimpleTopicForCategory,
} from "../lib/measurements-helper";
import {
  getPictorialPlateForUnit,
  getPictorialTitle,
} from "../lib/measurements-pictorials";
import { getMeasure3DDomainForUnit, type Measure3DDomain } from "../lib/measures-ai";
import { MeasurementVisualizer } from "./MeasurementVisualizer";
import { VisualComparisonPanel } from "./VisualComparisonPanel";
import { Measure3DStage } from "./Measure3DStage";
import { MeasureAiAssistant } from "./MeasureAiAssistant";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  Calculator,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Info,
  List,
  Ruler,
  Search,
  SlidersHorizontal,
} from "lucide-react";

interface Props {
  locale: Locale;
  selectedUnitId?: string;
  onSelectUnitId?: (unitId: string) => void;
  returnPassage?: ReturnPassageContext | null;
  onClearReturnPassage?: () => void;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
}

type ViewTab = "guide" | "visual";

export function BiblicalMeasurementsView({
  locale,
  selectedUnitId,
  onSelectUnitId,
  returnPassage,
  onClearReturnPassage,
  onOpenBibleRef,
}: Props) {
  const [viewTab, setViewTab] = useState<ViewTab>("guide");
  const [activeTopic, setActiveTopic] = useState<SimpleTopicId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [localUnitId, setLocalUnitId] = useState<string>(
    selectedUnitId || "common-cubit"
  );

  // Quick Converter State
  const convertibleUnits = useMemo(
    () => MEASUREMENTS_DATA.filter((m) => Boolean(m.converter)),
    []
  );
  const [calcUnitId, setCalcUnitId] = useState<string>("common-cubit");
  const [calcQtyStr, setCalcQtyStr] = useState<string>("50");
  const [calcStandardId, setCalcStandardId] = useState<string>("israelite-common");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("metric");
  const [showConverterOptions, setShowConverterOptions] = useState<boolean>(false);
  const [showMoreStudyDetails, setShowMoreStudyDetails] = useState<boolean>(false);
  const [heroMediaMode, setHeroMediaMode] = useState<"3d" | "picture">("3d");
  const [stageDomainOverride, setStageDomainOverride] = useState<Measure3DDomain | null>(null);

  const effectiveUnitId = selectedUnitId || localUnitId;
  const activeUnit: MeasurementEntry =
    getMeasurementById(effectiveUnitId) || MEASUREMENTS_DATA[0];

  function selectUnit(id: string) {
    setLocalUnitId(id);
    onSelectUnitId?.(id);
    setShowMoreStudyDetails(false);
    setStageDomainOverride(null);
    const target = getMeasurementById(id);
    if (target?.converter) {
      setCalcUnitId(target.id);
      setCalcQtyStr(String(target.converter.defaultQty));
      setCalcStandardId(target.converter.standards[0]?.id || "");
    }
  }

  useEffect(() => {
    if (selectedUnitId) {
      setLocalUnitId(selectedUnitId);
      const entry = getMeasurementById(selectedUnitId);
      if (entry?.converter) {
        setCalcUnitId(entry.id);
        setCalcQtyStr(String(entry.converter.defaultQty));
        setCalcStandardId(entry.converter.standards[0]?.id || "");
      }
      setViewTab("guide");
    }
  }, [selectedUnitId]);

  const calcUnit =
    convertibleUnits.find((u) => u.id === calcUnitId) || convertibleUnits[0];
  const calcSpec = calcUnit.converter!;
  const calcStandard =
    calcSpec.standards.find((s) => s.id === calcStandardId) || calcSpec.standards[0];
  const calcQty = Math.max(0, parseFloat(calcQtyStr) || 0);

  const converted = useMemo(
    () => convertMeasurementValue(calcQty, calcUnit, calcStandard, unitSystem),
    [calcQty, calcUnit, calcStandard, unitSystem]
  );

  const filteredEntries = useMemo(
    () => filterMeasurements(MEASUREMENTS_DATA, activeTopic, searchQuery),
    [activeTopic, searchQuery]
  );

  const activeSimpleTopic = getSimpleTopicForCategory(activeUnit.category);
  const primaryEquivalent = activeUnit.modernEquivalents[0];
  const activePlate = getPictorialPlateForUnit(activeUnit.category, activeUnit.id);
  const active3DDomain =
    stageDomainOverride || getMeasure3DDomainForUnit(activeUnit.category, activeUnit.id);

  // Live numeric metric passed into the 3D WebGL scene when converter matches active unit
  const isConverterSynced = calcUnit.id === activeUnit.id;
  const activeQty = isConverterSynced ? calcQty : activeUnit.converter?.defaultQty ?? 1;
  const activeConvertedSummary = isConverterSynced
    ? converted.primary
    : primaryEquivalent?.metric || activeUnit.shortEquivalentEn;
  const active3DMetricValue = (() => {
    const stdMetric =
      (isConverterSynced
        ? calcStandard.metricValue
        : activeUnit.converter?.standards[0]?.metricValue) ?? 1;
    const kind = activeUnit.converter?.kind;
    if (kind === "length") return (activeQty * stdMetric) / 100; // meters
    if (kind === "weight") return activeQty * stdMetric; // grams
    if (kind === "volume") return activeQty * stdMetric; // liters
    if (kind === "time_hours") return Math.min(11, Math.max(1, activeQty));
    return activeQty;
  })();

  return (
    <div className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5">
      {/* Return to Bible Passage Banner (when opened from Scripture Reader) */}
      {returnPassage && (
        <div className="surface-panel rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 border-[#9a743b]/35 bg-[#9a743b]/8">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <BookOpen className="h-4 w-4 text-[#9a743b] dark:text-[#d4b47b] shrink-0" />
            <span className="text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml"
                ? `നിങ്ങൾ വായിച്ചുകൊണ്ടിരുന്ന ഭാഗം: ${returnPassage.label}`
                : `Reading Scripture passage: ${returnPassage.label}`}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                onOpenBibleRef(
                  returnPassage.bookSlug,
                  returnPassage.chapter,
                  returnPassage.verse
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#9a743b] dark:bg-[#d4b47b] px-3 py-1 text-xs font-semibold text-white dark:text-[#1b1815] hover:brightness-110 cursor-pointer transition-all"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {locale === "ml"
                  ? `${returnPassage.label}-ലേക്കു മടങ്ങുക`
                  : `Return to ${returnPassage.label}`}
              </span>
            </button>
            {onClearReturnPassage && (
              <button
                type="button"
                onClick={onClearReturnPassage}
                className="text-xs text-[#6b6257] dark:text-[#a99f92] hover:text-[#1b1815] dark:hover:text-[#f4efe6] cursor-pointer"
              >
                {locale === "ml" ? "മറയ്ക്കുക" : "Dismiss"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Simple, Approachable Header */}
      <header className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9a743b] dark:text-[#d4b47b]">
          {locale === "ml" ? "ലളിതമായ അളവ് സഹായി" : "Simple Everyday Guide"}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1b1815] dark:text-[#f4efe6] [text-wrap:balance]">
          {locale === "ml" ? "ബൈബിൾ അളവുകൾ ലളിതമായി" : "Bible Measures Made Simple"}
        </h1>
        <p className="max-w-2xl text-xs sm:text-sm text-[#6b6257] dark:text-[#b7ada0] leading-relaxed">
          {locale === "ml"
            ? "മുഴം, ശേക്കെൽ, ദീനാർ, ഏഫാ പോലുള്ള ബൈബിൾ അളവുകളെ ഇന്നത്തെ മീറ്റർ, കിലോ, ലിറ്റർ എന്നിവയിലേക്കും നിത്യജീവിത ഉദാഹരണങ്ങളിലേക്കും മാറ്റുക."
            : "Turn cubits, shekels, denarii, and ephahs into metres, kilograms, and everyday things you can easily picture."}
        </p>
      </header>

      {/* Step 1: Plain Quick Converter */}
      <section
        aria-label={locale === "ml" ? "ലളിത അളവ് കൺവെർട്ടർ" : "Quick Bible Measure Converter"}
        className="surface-panel rounded-2xl p-3.5 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1b1815]/10 dark:border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#9a743b] dark:text-[#d4b47b] shrink-0" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                {locale === "ml" ? "വേഗത്തിലുള്ള കൺവെർട്ടർ" : "Quick Converter"}
              </h2>
              <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                {locale === "ml"
                  ? "സംഖ്യയും അളവും തിരഞ്ഞെടുക്കൂ — ഇന്നത്തെ അളവ് ഉടൻ കാണാം."
                  : "Pick an amount and a Bible measure to see what it equals today."}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Measurement display system"
            className="inline-flex items-center rounded-full border border-[#1b1815]/12 dark:border-white/12 bg-[#eae3d7]/70 dark:bg-white/[0.04] p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => setUnitSystem("metric")}
              className={`rounded-full px-3 py-1 cursor-pointer transition-colors whitespace-nowrap ${
                unitSystem === "metric"
                  ? "bg-white dark:bg-[#2a2520] text-[#1b1815] dark:text-[#f4efe6] shadow-sm"
                  : "text-[#6b6257] dark:text-[#a99f92]"
              }`}
            >
              Metric (m / kg / L)
            </button>
            <button
              type="button"
              onClick={() => setUnitSystem("imperial")}
              className={`rounded-full px-3 py-1 cursor-pointer transition-colors whitespace-nowrap ${
                unitSystem === "imperial"
                  ? "bg-white dark:bg-[#2a2520] text-[#1b1815] dark:text-[#f4efe6] shadow-sm"
                  : "text-[#6b6257] dark:text-[#a99f92]"
              }`}
            >
              Imperial (ft / lb)
            </button>
          </div>
        </div>

        {/* Clean 2-Input + Big Answer Row */}
        <div className="grid gap-4 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 grid grid-cols-12 gap-3 items-end">
            <div className="col-span-4 space-y-1.5">
              <label
                htmlFor="calc-qty"
                className="block text-xs font-semibold text-[#6b6257] dark:text-[#b7ada0]"
              >
                {locale === "ml" ? "എത്ര?" : "Amount"}
              </label>
              <input
                id="calc-qty"
                type="number"
                min="0"
                step="any"
                value={calcQtyStr}
                onChange={(e) => setCalcQtyStr(e.target.value)}
                className="w-full rounded-xl border border-[#1b1815]/15 dark:border-white/15 bg-white dark:bg-[#161310] px-3 py-3 font-mono-tabular text-base font-semibold text-[#1b1815] dark:text-[#f4efe6] focus:border-[#9a743b] dark:focus:border-[#d4b47b] focus:outline-none"
              />
            </div>

            <div className="col-span-8 space-y-1.5">
              <label
                htmlFor="calc-unit"
                className="block text-xs font-semibold text-[#6b6257] dark:text-[#b7ada0]"
              >
                {locale === "ml" ? "ബൈബിൾ അളവ്" : "Bible Measure"}
              </label>
              <select
                id="calc-unit"
                value={calcUnit.id}
                onChange={(e) => {
                  const next = getMeasurementById(e.target.value);
                  setCalcUnitId(e.target.value);
                  if (next?.converter) {
                    setCalcStandardId(next.converter.standards[0]?.id || "");
                    setCalcQtyStr(String(next.converter.defaultQty));
                  }
                }}
                className="w-full rounded-xl border border-[#1b1815]/15 dark:border-white/15 bg-white dark:bg-[#161310] px-3 py-3 text-sm font-medium text-[#1b1815] dark:text-[#f4efe6] focus:border-[#9a743b] dark:focus:border-[#d4b47b] focus:outline-none"
              >
                {convertibleUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {locale === "ml" ? u.nameMl : u.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Clear Everyday Answer Card */}
          <div className="lg:col-span-7 rounded-2xl border border-[#9a743b]/25 dark:border-[#d4b47b]/25 bg-[#f3efe8]/80 dark:bg-[#161310]/85 px-5 py-4 flex flex-col justify-center gap-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span
                data-testid="converter-primary-result"
                className="font-mono-tabular tabular-nums text-2xl sm:text-3xl font-bold text-[#1b1815] dark:text-[#f4efe6]"
              >
                {converted.primary}
              </span>
              <span className="font-mono-tabular tabular-nums text-sm font-medium text-[#6b6257] dark:text-[#b7ada0]">
                ({converted.secondary})
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-[#7c5d2f] dark:text-[#e1c695]">
                {locale === "ml" ? "നിത്യജീവിതത്തിൽ: " : "In everyday life: "}
                {locale === "ml" ? converted.everydayMl : converted.everydayEn}
              </p>

              <button
                type="button"
                onClick={() => selectUnit(calcUnit.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{locale === "ml" ? "കൂടുതൽ വായിക്കുക" : "Explain this unit"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* One-Click Everyday Examples */}
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar pb-0.5 sm:pb-0 text-xs">
          <span className="font-semibold text-[#6b6257] dark:text-[#a99f92] mr-0.5 whitespace-nowrap shrink-0">
            {locale === "ml" ? "ഉദാഹരണങ്ങൾ:" : "Famous examples:"}
          </span>
          {CALCULATOR_PRESETS.map((preset) => {
            const isCurrent =
              calcUnitId === preset.unitId && Number(calcQtyStr) === preset.qty;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setCalcUnitId(preset.unitId);
                  setCalcQtyStr(String(preset.qty));
                  const u = getMeasurementById(preset.unitId);
                  setCalcStandardId(u?.converter?.standards[0]?.id || "");
                  selectUnit(preset.unitId);
                }}
                title={locale === "ml" ? preset.scriptureHintMl : preset.scriptureHintEn}
                className={`rounded-full border px-2.5 py-1 font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  isCurrent
                    ? "border-[#9a743b] bg-[#9a743b]/14 text-[#7c5d2f] dark:border-[#d4b47b] dark:bg-[#d4b47b]/15 dark:text-[#f4efe6]"
                    : "border-[#1b1815]/12 dark:border-white/12 text-[#1b1815] dark:text-[#d6cec2] hover:border-[#9a743b]/60"
                }`}
              >
                {locale === "ml" ? preset.labelMl : preset.labelEn}
              </button>
            );
          })}
        </div>

        {/* Optional Standard & Breakdown Toggle */}
        <div className="pt-1 border-t border-[#1b1815]/8 dark:border-white/8">
          <button
            type="button"
            aria-expanded={showConverterOptions}
            onClick={() => setShowConverterOptions((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6b6257] dark:text-[#a99f92] hover:text-[#1b1815] dark:hover:text-[#f4efe6] cursor-pointer transition-colors"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              {locale === "ml"
                ? showConverterOptions
                  ? "കണക്കു വിവരങ്ങൾ മറയ്ക്കുക"
                  : "മാനദണ്ഡവും കൂടുതൽ കണക്കുകളും"
                : showConverterOptions
                  ? "Hide standard & breakdown"
                  : "Adjust historical standard & see breakdown"}
            </span>
            {showConverterOptions ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {showConverterOptions && (
            <div className="mt-4 space-y-4 rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] p-4 text-xs">
              {calcSpec.standards.length > 1 && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="calc-standard"
                    className="block font-semibold text-[#6b6257] dark:text-[#b7ada0]"
                  >
                    {locale === "ml" ? "ചരിത്ര മാനദണ്ഡം" : "Historical / Regional Standard"}
                  </label>
                  <select
                    id="calc-standard"
                    value={calcStandard.id}
                    onChange={(e) => setCalcStandardId(e.target.value)}
                    className="w-full max-w-md rounded-lg border border-[#1b1815]/15 dark:border-white/15 bg-white dark:bg-[#161310] px-3 py-2 text-xs font-medium text-[#1b1815] dark:text-[#f4efe6]"
                  >
                    {calcSpec.standards.map((s) => (
                      <option key={s.id} value={s.id}>
                        {locale === "ml" ? s.labelMl : s.labelEn} — {s.eraOrRegion}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                {converted.breakdown.map((row) => (
                  <div key={row.labelEn}>
                    <p className="text-[11px] font-semibold text-[#6b6257] dark:text-[#a99f92]">
                      {locale === "ml" ? row.labelMl : row.labelEn}
                    </p>
                    <p className="font-mono-tabular tabular-nums text-[#1b1815] dark:text-[#f4efe6] mt-0.5">
                      {row.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1b1815]/8 dark:border-white/8 pt-2.5 text-[#6b6257] dark:text-[#a99f92]">
                <p className="font-mono-tabular">{converted.formula}</p>
                <p className="italic">
                  {locale === "ml" ? calcStandard.noteMl : calcStandard.noteEn}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Step 2: Simple Search, 2-Tab View Switch & 6 Everyday Topics */}
      <section className="space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8e8477]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (viewTab !== "guide") setViewTab("guide");
              }}
              placeholder={
                locale === "ml"
                  ? "തിരയുക: മുഴം, ശേക്കെൽ, ദീനാർ, മത്തായി 17..."
                  : "Search by name or verse (e.g. cubit, shekel, coin, Gen 6)..."
              }
              className="w-full rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-white/85 dark:bg-[#1c1916] pl-9 pr-4 py-2 text-sm text-[#1b1815] dark:text-[#f4efe6] placeholder:text-[#8e8477] focus:border-[#9a743b] dark:focus:border-[#d4b47b] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Measures view mode"
            className="inline-flex items-center gap-0.5 rounded-full border border-[#1b1815]/12 dark:border-white/12 bg-[#eae3d7]/75 dark:bg-[#1c1916] p-0.5 text-xs font-semibold shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === "guide"}
              onClick={() => setViewTab("guide")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 whitespace-nowrap cursor-pointer transition-colors ${
                viewTab === "guide"
                  ? "bg-white dark:bg-[#2a2520] text-[#1b1815] dark:text-[#f4efe6] shadow-sm"
                  : "text-[#6b6257] dark:text-[#a99f92] hover:text-[#1b1815] dark:hover:text-[#f4efe6]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>{locale === "ml" ? "ലളിത പട്ടിക" : "Simple Guide"}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === "visual"}
              onClick={() => setViewTab("visual")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 whitespace-nowrap cursor-pointer transition-colors ${
                viewTab === "visual"
                  ? "bg-white dark:bg-[#2a2520] text-[#1b1815] dark:text-[#f4efe6] shadow-sm"
                  : "text-[#6b6257] dark:text-[#a99f92] hover:text-[#1b1815] dark:hover:text-[#f4efe6]"
              }`}
            >
              <Ruler className="h-3.5 w-3.5" />
              <span>{locale === "ml" ? "ചിത്ര താരതമ്യം" : "Visual Size Guide"}</span>
            </button>
          </div>
        </div>

        {/* 6 Plain-Language Topic Chips */}
        {viewTab === "guide" && (
          <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar pb-0.5 sm:pb-0">
            {SIMPLE_TOPIC_GROUPS.map((group) => {
              const count =
                group.id === "all"
                  ? MEASUREMENTS_DATA.length
                  : MEASUREMENTS_DATA.filter((m) =>
                      group.categories.includes(m.category)
                    ).length;
              const isSelected = activeTopic === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    setActiveTopic(group.id);
                    if (group.id !== "all") {
                      const firstMatch = MEASUREMENTS_DATA.find((m) =>
                        group.categories.includes(m.category)
                      );
                      if (
                        firstMatch &&
                        !group.categories.includes(activeUnit.category)
                      ) {
                        selectUnit(firstMatch.id);
                      }
                    }
                  }}
                  title={locale === "ml" ? group.shortHintMl : group.shortHintEn}
                  className={`rounded-full border px-3 py-1 text-xs cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? "border-[#9a743b] bg-[#9a743b] text-white font-semibold dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#1b1815]"
                      : "border-[#1b1815]/12 dark:border-white/12 bg-white/75 dark:bg-[#1c1916] text-[#1b1815] dark:text-[#d6cec2] hover:border-[#9a743b]/60 font-medium"
                  }`}
                >
                  {locale === "ml" ? group.labelMl : group.labelEn} ({count})
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Content Area */}
      {viewTab === "visual" ? (
        <VisualComparisonPanel
          locale={locale}
          onSelectUnitId={(id) => {
            selectUnit(id);
            setViewTab("guide");
          }}
        />
      ) : (
        <section className="grid gap-4 lg:grid-cols-12 items-start">
          {/* Left Column: Simple Scannable Unit List */}
          <aside className="lg:col-span-4 min-w-0">
            <div
              role="list"
              aria-label="Bible measures list"
              className="space-y-1.5 max-h-[250px] lg:max-h-[75vh] overflow-y-auto pr-1"
            >
              {filteredEntries.length === 0 ? (
                <div className="surface-panel rounded-2xl p-5 text-center text-xs text-[#6b6257] dark:text-[#a99f92] space-y-2">
                  <p>
                    {locale === "ml"
                      ? "അനുയോജ്യമായ അളവുകളൊന്നും കണ്ടെത്തിയില്ല."
                      : "No measures matched your search."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveTopic("all");
                    }}
                    className="font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
                  >
                    {locale === "ml" ? "എല്ലാം കാണിക്കുക" : "Show all measures"}
                  </button>
                </div>
              ) : (
                filteredEntries.map((item) => {
                  const isActive = item.id === activeUnit.id;
                  const topic = getSimpleTopicForCategory(item.category);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectUnit(item.id)}
                      className={`w-full text-left rounded-2xl border p-3 transition-all cursor-pointer ${
                        isActive
                          ? "border-[#9a743b] dark:border-[#d4b47b] bg-[#9a743b]/12 dark:bg-[#d4b47b]/14 shadow-sm"
                          : "border-[#1b1815]/10 dark:border-white/10 bg-white/75 dark:bg-[#1c1916]/80 hover:border-[#9a743b]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                        <span>{locale === "ml" ? topic.labelMl : topic.labelEn}</span>
                        <span className="font-mono-tabular">
                          {item.originalScript.split("/")[0].trim()}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#1b1815] dark:text-[#f4efe6] mt-0.5">
                        {locale === "ml" ? item.nameMl : item.nameEn}
                      </h3>
                      <p className="font-mono-tabular text-xs font-medium text-[#7c5d2f] dark:text-[#d4b47b] mt-0.5">
                        {locale === "ml" ? item.shortEquivalentMl : item.shortEquivalentEn}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Column: Clear Plain-Language Unit Guide */}
          <article className="lg:col-span-8 min-w-0 space-y-4">
            <div className="surface-panel rounded-2xl p-4 sm:p-5 space-y-4 min-w-0">
              {/* Calm Unit Title & Plain Description */}
              <div className="space-y-2 border-b border-[#1b1815]/10 dark:border-white/10 pb-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6b6257] dark:text-[#a99f92]">
                  <span>
                    {locale === "ml"
                      ? activeSimpleTopic.labelMl
                      : activeSimpleTopic.labelEn}
                    {" · "}
                    {activeUnit.originalLanguage} ({activeUnit.originalScript})
                  </span>
                  {activeUnit.converter && (
                    <button
                      type="button"
                      onClick={() => {
                        setCalcUnitId(activeUnit.id);
                        setCalcQtyStr(String(activeUnit.converter!.defaultQty));
                        setCalcStandardId(
                          activeUnit.converter!.standards[0]?.id || ""
                        );
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      <span>
                        {locale === "ml" ? "കൺവെർട്ടറിൽ കാണുക" : "Open in Converter"}
                      </span>
                    </button>
                  )}
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                  {locale === "ml" ? activeUnit.nameMl : activeUnit.nameEn}
                </h2>

                <p className="text-sm sm:text-base text-[#3a332b] dark:text-[#d6cec2] leading-relaxed">
                  {locale === "ml"
                    ? activeUnit.meaningOriginMl
                    : activeUnit.meaningOriginEn}
                </p>
              </div>

              {/* Interactive 3D Object & Museum Pictorial Showcase */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
                    {locale === "ml"
                      ? "3D & ചിത്ര വിവരണം — കണ്ട് മനസ്സിലാക്കൂ"
                      : "See & Orbit It — 3D & Pictorial Model"}
                  </p>
                  <div
                    role="group"
                    aria-label="Visual mode toggle"
                    className="inline-flex items-center rounded-lg border border-[#1b1815]/12 dark:border-white/12 bg-[#eae3d7]/75 dark:bg-white/[0.04] p-0.5 text-[11px] font-semibold"
                  >
                    <button
                      type="button"
                      onClick={() => setHeroMediaMode("3d")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer transition-colors ${
                        heroMediaMode === "3d"
                          ? "bg-white dark:bg-[#2a2520] text-[#1b1815] dark:text-[#f4efe6] shadow-sm"
                          : "text-[#6b6257] dark:text-[#a99f92]"
                      }`}
                    >
                      <Box className="h-3.5 w-3.5" />
                      <span>{locale === "ml" ? "3D മാതൃക" : "Interactive 3D"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroMediaMode("picture")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer transition-colors ${
                        heroMediaMode === "picture"
                          ? "bg-white dark:bg-[#2a2520] text-[#1b1815] dark:text-[#f4efe6] shadow-sm"
                          : "text-[#6b6257] dark:text-[#a99f92]"
                      }`}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>{locale === "ml" ? "മ്യൂസിയം ചിത്രം" : "Pictorial Plate"}</span>
                    </button>
                  </div>
                </div>

                {heroMediaMode === "3d" ? (
                  <Measure3DStage
                    locale={locale}
                    domain={active3DDomain}
                    onSelectDomain={(d) => setStageDomainOverride(d)}
                    unitId={activeUnit.id}
                    metricValue={active3DMetricValue}
                    labelEn={`${activeUnit.nameEn} (${activeConvertedSummary})`}
                    labelMl={`${activeUnit.nameMl} (${activeConvertedSummary})`}
                    subtitleEn={activePlate.scaleRuleEn}
                    subtitleMl={activePlate.scaleRuleMl}
                    heightClass="h-[310px] sm:h-[360px]"
                  />
                ) : (
                  <motion.figure
                    key={activePlate.id}
                    initial={{ opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="group relative overflow-hidden rounded-2xl border border-[#1b1815]/12 dark:border-white/12 bg-[#161310]"
                  >
                    <div className="relative h-[260px] sm:h-[320px] overflow-hidden">
                      <img
                        src={activePlate.imageSrc}
                        alt={locale === "ml" ? activePlate.altMl : activePlate.altEn}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#12100e] via-[#12100e]/35 to-transparent" />
                      <figcaption className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-[#f4efe6] space-y-1">
                        <p className="font-mono-tabular text-[11px] font-semibold text-[#d4b47b]">
                          {locale === "ml" ? activePlate.scaleRuleMl : activePlate.scaleRuleEn}
                        </p>
                        <h4 className="font-display text-lg sm:text-xl font-semibold">
                          {getPictorialTitle(activePlate, locale)}
                        </h4>
                        <p className="text-xs sm:text-sm text-[#ddd5c8] leading-relaxed max-w-2xl">
                          {locale === "ml" ? activePlate.captionMl : activePlate.captionEn}
                        </p>
                      </figcaption>
                    </div>
                  </motion.figure>
                )}
              </div>

              {/* At-a-Glance Modern Answer Cards */}
              {primaryEquivalent && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-[#f3efe8]/80 dark:bg-[#161310]/80 p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9a743b] dark:text-[#d4b47b]">
                      {locale === "ml" ? "മെട്രിക് അളവ്" : "Modern Size (Metric)"}
                    </p>
                    <p className="font-mono-tabular tabular-nums text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
                      {primaryEquivalent.metric}
                    </p>
                    <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                      {locale === "ml"
                        ? primaryEquivalent.labelMl
                        : primaryEquivalent.labelEn}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-[#f3efe8]/80 dark:bg-[#161310]/80 p-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b6257] dark:text-[#a99f92]">
                      {locale === "ml" ? "US / ഇംപീരിയൽ അളവ്" : "US / Everyday Equivalent"}
                    </p>
                    <p className="font-mono-tabular tabular-nums text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
                      {primaryEquivalent.imperial}
                    </p>
                    <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                      {locale === "ml"
                        ? activeUnit.shortEquivalentMl
                        : activeUnit.shortEquivalentEn}
                    </p>
                  </div>
                </div>
              )}

              {/* Gentle Caution Note if approximate */}
              {(activeUnit.approximateNoticeEn || activeUnit.approximateNoticeMl) && (
                <div className="rounded-xl border border-[#9a743b]/25 bg-[#9a743b]/[0.07] px-4 py-3 flex items-start gap-2.5 text-xs text-[#59421f] dark:text-[#ebd7b4] leading-relaxed">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#9a743b] dark:text-[#d4b47b]" />
                  <p>
                    {locale === "ml"
                      ? activeUnit.approximateNoticeMl
                      : activeUnit.approximateNoticeEn}
                  </p>
                </div>
              )}

              {/* Real-Life Bible Examples */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                  {locale === "ml"
                    ? "ബൈബിളിൽ എവിടെ ഉപയോഗിക്കുന്നു"
                    : "How It Appears in the Bible"}
                </h3>
                <ul className="space-y-2 text-sm text-[#3a332b] dark:text-[#d6cec2] list-disc pl-5 leading-relaxed">
                  {(locale === "ml"
                    ? activeUnit.practicalExamplesMl
                    : activeUnit.practicalExamplesEn
                  ).map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
              </div>

              {/* Direct Scripture Verses */}
              <div className="space-y-2.5 border-t border-[#1b1815]/10 dark:border-white/10 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                  {locale === "ml"
                    ? "ബൈബിൾ വാക്യങ്ങൾ വായിക്കുക"
                    : "Read It in the Bible"}
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {activeUnit.verseRefs.map((vref) => (
                    <button
                      key={`${vref.bookSlug}-${vref.chapter}-${vref.verse}`}
                      type="button"
                      onClick={() =>
                        onOpenBibleRef(vref.bookSlug, vref.chapter, vref.verse)
                      }
                      className="text-left rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-white/75 dark:bg-white/[0.02] p-3 hover:border-[#9a743b] dark:hover:border-[#d4b47b] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b] group-hover:underline">
                          {locale === "ml" ? vref.refMl : vref.refEn}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#8e8477] group-hover:text-[#9a743b] dark:group-hover:text-[#d4b47b]" />
                      </div>
                      <p className="text-xs text-[#6b6257] dark:text-[#b7ada0] mt-1 leading-relaxed">
                        {locale === "ml" ? vref.contextMl : vref.contextEn}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Expandable Deep Study Section (Sub-units, History, Worked Math) */}
              <div className="border-t border-[#1b1815]/10 dark:border-white/10 pt-4">
                <button
                  type="button"
                  aria-expanded={showMoreStudyDetails}
                  onClick={() => setShowMoreStudyDetails((prev) => !prev)}
                  className="w-full flex items-center justify-between rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#f3efe8]/70 dark:bg-white/[0.03] px-4 py-3 text-left text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]/60 cursor-pointer transition-colors"
                >
                  <span>
                    {locale === "ml"
                      ? showMoreStudyDetails
                        ? "ചരിത്രവും ഗണിത വിവരങ്ങളും മറയ്ക്കുക"
                        : "കൂടുതൽ പഠന വിവരങ്ങൾ (പട്ടിക, ചരിത്രം, കണക്കുകൾ)"
                      : showMoreStudyDetails
                        ? "Hide full study reference & history"
                        : "Show full study reference (all values, history & worked math)"}
                  </span>
                  {showMoreStudyDetails ? (
                    <ChevronUp className="h-4 w-4 text-[#9a743b] dark:text-[#d4b47b] shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#9a743b] dark:text-[#d4b47b] shrink-0" />
                  )}
                </button>

                {showMoreStudyDetails && (
                  <div className="mt-5 space-y-5 text-sm">
                    {/* Complete Metric & Imperial Table */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                        {locale === "ml"
                          ? "എല്ലാ തുല്യ അളവുകളും"
                          : "All Equivalents & Sub-Units"}
                      </h4>
                      <div className="overflow-x-auto rounded-xl border border-[#1b1815]/10 dark:border-white/10">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/55 dark:bg-white/[0.03] text-[#6b6257] dark:text-[#a99f92]">
                              <th className="py-2.5 px-3 font-semibold">
                                {locale === "ml" ? "വിവരണം" : "Standard"}
                              </th>
                              <th className="py-2.5 px-3 font-semibold">Metric</th>
                              <th className="py-2.5 px-3 font-semibold">US / Imperial</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1b1815]/8 dark:divide-white/8">
                            {activeUnit.modernEquivalents.map((eq) => (
                              <tr key={eq.labelEn}>
                                <td className="py-2.5 px-3 font-medium text-[#1b1815] dark:text-[#f4efe6]">
                                  {locale === "ml" ? eq.labelMl : eq.labelEn}
                                </td>
                                <td className="py-2.5 px-3 font-mono-tabular tabular-nums font-semibold text-[#7c5d2f] dark:text-[#d4b47b]">
                                  {eq.metric}
                                </td>
                                <td className="py-2.5 px-3 font-mono-tabular tabular-nums text-[#3a332b] dark:text-[#d6cec2]">
                                  {eq.imperial}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Ancient Unit Relations */}
                    {activeUnit.ancientRelations.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                          {locale === "ml"
                            ? "മറ്റു ബൈബിൾ അളവുകളുമായുള്ള ബന്ധം"
                            : "How It Connects to Other Bible Measures"}
                        </h4>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {activeUnit.ancientRelations.map((rel) => {
                            const canJump = Boolean(
                              rel.targetId && getMeasurementById(rel.targetId)
                            );
                            return (
                              <button
                                key={rel.labelEn + rel.ratioText}
                                type="button"
                                disabled={!canJump}
                                onClick={() =>
                                  canJump && rel.targetId && selectUnit(rel.targetId)
                                }
                                className={`text-left rounded-xl border border-[#1b1815]/10 dark:border-white/10 px-3.5 py-2.5 text-xs transition-colors ${
                                  canJump
                                    ? "hover:border-[#9a743b] bg-white/70 dark:bg-white/[0.02] cursor-pointer"
                                    : "bg-[#eae3d7]/40 dark:bg-white/[0.01] cursor-default"
                                }`}
                              >
                                <p className="font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                                  {locale === "ml" ? rel.labelMl : rel.labelEn}
                                </p>
                                <p className="font-mono-tabular text-[#6b6257] dark:text-[#a99f92] mt-0.5">
                                  {rel.ratioText}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* History & Variations */}
                    <div className="grid gap-5 sm:grid-cols-2 border-t border-[#1b1815]/8 dark:border-white/8 pt-4">
                      <div className="space-y-1.5">
                        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                          {locale === "ml"
                            ? "ബൈബിൾ കാലത്തെ ഉപയോഗം"
                            : "Usage in Bible Times"}
                        </h4>
                        <p className="text-[#3a332b] dark:text-[#d6cec2] leading-relaxed">
                          {locale === "ml"
                            ? activeUnit.historicalUsageMl
                            : activeUnit.historicalUsageEn}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                          {locale === "ml"
                            ? "ചരിത്ര വ്യത്യാസങ്ങൾ"
                            : "Historical Variations"}
                        </h4>
                        <p className="text-[#3a332b] dark:text-[#d6cec2] leading-relaxed">
                          {locale === "ml"
                            ? activeUnit.regionalVariationsMl
                            : activeUnit.regionalVariationsEn}
                        </p>
                      </div>
                    </div>

                    {(activeUnit.economicPurchasingPowerEn ||
                      activeUnit.economicPurchasingPowerMl) && (
                      <div className="rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-[#f3efe8]/75 dark:bg-white/[0.03] p-4 space-y-1">
                        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
                          {locale === "ml" ? "യഥാർത്ഥ വിലമതിപ്പ്" : "What It Could Buy"}
                        </h4>
                        <p className="text-[#3a332b] dark:text-[#d6cec2] leading-relaxed">
                          {locale === "ml"
                            ? activeUnit.economicPurchasingPowerMl
                            : activeUnit.economicPurchasingPowerEn}
                        </p>
                      </div>
                    )}

                    {activeUnit.workedCalculations &&
                      activeUnit.workedCalculations.length > 0 && (
                        <div className="space-y-3 border-t border-[#1b1815]/8 dark:border-white/8 pt-4">
                          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
                            {locale === "ml"
                              ? "ഘട്ടംഘട്ടമായുള്ള കണക്കുകൾ"
                              : "Step-by-Step Bible Math"}
                          </h4>
                          <div className="space-y-3">
                            {activeUnit.workedCalculations.map((calc) => (
                              <div
                                key={calc.titleEn}
                                className="rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-white/70 dark:bg-[#161310]/80 p-4 space-y-2 text-xs"
                              >
                                <h5 className="font-display text-base font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                                  {locale === "ml" ? calc.titleMl : calc.titleEn}
                                </h5>
                                <div className="grid gap-2 sm:grid-cols-3">
                                  <div>
                                    <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                                      In the Text
                                    </p>
                                    <p className="font-mono-tabular font-medium text-[#1b1815] dark:text-[#f4efe6]">
                                      {calc.originalExpression}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                                      Formula
                                    </p>
                                    <p className="font-mono-tabular font-medium text-[#1b1815] dark:text-[#f4efe6]">
                                      {calc.conversionFormula}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                                      Modern Result
                                    </p>
                                    <p className="font-mono-tabular font-semibold text-[#7c5d2f] dark:text-[#d4b47b]">
                                      {calc.modernMetricResult}
                                    </p>
                                  </div>
                                </div>
                                <p className="text-[#6b6257] dark:text-[#b7ada0] leading-relaxed">
                                  {locale === "ml" ? calc.notesMl : calc.notesEn}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    <div className="space-y-1.5 border-t border-[#1b1815]/8 dark:border-white/8 pt-4">
                      <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                        {locale === "ml"
                          ? "പുരാവസ്തു തെളിവുകൾ"
                          : "Archaeology & Notes"}
                      </h4>
                      <p className="text-[#3a332b] dark:text-[#d6cec2] leading-relaxed">
                        {locale === "ml"
                          ? activeUnit.archaeologyAndHistoryMl
                          : activeUnit.archaeologyAndHistoryEn}
                      </p>
                    </div>

                    <div className="border-t border-[#1b1815]/8 dark:border-white/8 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#6b6257] dark:text-[#a99f92]">
                          {locale === "ml" ? "ബന്ധപ്പെട്ട അളവുകൾ:" : "See also:"}
                        </span>
                        {activeUnit.relatedIds.map((rid) => {
                          const rel = getMeasurementById(rid);
                          if (!rel) return null;
                          return (
                            <button
                              key={rid}
                              type="button"
                              onClick={() => selectUnit(rid)}
                              className="rounded-lg border border-[#1b1815]/12 dark:border-white/12 px-2.5 py-1 font-medium text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
                            >
                              {locale === "ml" ? rel.nameMl : rel.nameEn}
                            </button>
                          );
                        })}
                      </div>

                      <div className="text-[#6b6257] dark:text-[#a99f92]">
                        {activeUnit.sources
                          .map((s) => `${s.title} (${s.detail})`)
                          .join(" · ")}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* AI Everyday Picture Assistant */}
            <MeasureAiAssistant
              locale={locale}
              unit={activeUnit}
              qty={activeQty}
              convertedSummary={activeConvertedSummary}
            />

            {/* Clean Visual Helper matching this measure */}
            {activeUnit.diagramType && (
              <MeasurementVisualizer
                locale={locale}
                diagramType={activeUnit.diagramType}
                onSelectUnitId={selectUnit}
              />
            )}
          </article>
        </section>
      )}
    </div>
  );
}
