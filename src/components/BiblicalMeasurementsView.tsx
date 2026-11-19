import { useEffect, useMemo, useState } from "react";
import type { Locale } from "../types/bible";
import type {
  MeasurementCategoryId,
  MeasurementEntry,
  ReturnPassageContext,
} from "../types/measurements";
import {
  CALCULATOR_PRESETS,
  MEASUREMENT_CATEGORIES,
  MEASUREMENTS_DATA,
  getMeasurementById,
} from "../data/measurements";
import { MeasurementVisualizer } from "./MeasurementVisualizer";
import { VisualComparisonPanel } from "./VisualComparisonPanel";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  Info,
  Layers,
  Ruler,
  Scale,
  Search,
  Table2,
} from "lucide-react";

interface Props {
  locale: Locale;
  selectedUnitId?: string;
  onSelectUnitId?: (unitId: string) => void;
  returnPassage?: ReturnPassageContext | null;
  onClearReturnPassage?: () => void;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
}

type BrowseMode = "categories" | "visual" | "frequent" | "alphabetical" | "tables";
type UnitSystem = "metric" | "imperial";

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Math.abs(n) >= 10000) return Math.round(n).toLocaleString("en-US");
  if (Math.abs(n) >= 100) return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
  if (Math.abs(n) >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

function formatClockTimeFromHour(hourNum: number): string {
  // 1st hour starts after 6 AM sunrise: e.g., 3rd hour = ~9:00 AM, 6th hour = ~12:00 PM
  const rawHour24 = (6 + hourNum) % 24;
  const wholeH = Math.floor(rawHour24);
  const mins = Math.round((rawHour24 - wholeH) * 60);
  const period = wholeH >= 12 ? "PM" : "AM";
  const h12 = wholeH % 12 === 0 ? 12 : wholeH % 12;
  return `${h12}:${mins.toString().padStart(2, "0")} ${period}`;
}

export function BiblicalMeasurementsView({
  locale,
  selectedUnitId,
  onSelectUnitId,
  returnPassage,
  onClearReturnPassage,
  onOpenBibleRef,
}: Props) {
  const [browseMode, setBrowseMode] = useState<BrowseMode>("categories");
  const [activeCategory, setActiveCategory] = useState<MeasurementCategoryId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [localUnitId, setLocalUnitId] = useState<string>(
    selectedUnitId || "common-cubit"
  );

  // Interactive Calculator State
  const convertibleUnits = useMemo(
    () => MEASUREMENTS_DATA.filter((m) => Boolean(m.converter)),
    []
  );
  const [calcUnitId, setCalcUnitId] = useState<string>("common-cubit");
  const [calcQtyStr, setCalcQtyStr] = useState<string>("50");
  const [calcStandardId, setCalcStandardId] = useState<string>("israelite-common");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("metric");

  const effectiveUnitId = selectedUnitId || localUnitId;
  const activeUnit: MeasurementEntry =
    getMeasurementById(effectiveUnitId) || MEASUREMENTS_DATA[0];

  function selectUnit(id: string) {
    setLocalUnitId(id);
    onSelectUnitId?.(id);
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
      if (browseMode === "tables" || browseMode === "visual") {
        setBrowseMode("categories");
      }
    }
  }, [selectedUnitId]);

  const calcUnit =
    convertibleUnits.find((u) => u.id === calcUnitId) || convertibleUnits[0];
  const calcSpec = calcUnit.converter!;
  const calcStandard =
    calcSpec.standards.find((s) => s.id === calcStandardId) || calcSpec.standards[0];
  const calcQty = Math.max(0, parseFloat(calcQtyStr) || 0);

  // Compute formatted converter output across Metric & Imperial
  const computedConversion = useMemo(() => {
    const qty = calcQty;
    const std = calcStandard;
    const kind = calcSpec.kind;

    if (kind === "length") {
      const totalCm = qty * std.metricValue;
      const totalMm = totalCm * 10;
      const totalM = totalCm / 100;
      const totalKm = totalM / 1000;
      const totalIn = qty * (std.imperialValue ?? std.metricValue / 2.54);
      const totalFt = totalIn / 12;
      const totalMi = totalFt / 5280;

      const primaryMetric =
        totalKm >= 1
          ? `${formatNumber(totalKm)} km (${formatNumber(totalM)} m)`
          : totalM >= 1
          ? `${formatNumber(totalM)} m (${formatNumber(totalCm)} cm)`
          : `${formatNumber(totalCm)} cm (${formatNumber(totalMm)} mm)`;
      const primaryImperial =
        totalMi >= 0.25
          ? `${formatNumber(totalMi)} mi (${formatNumber(totalFt)} ft)`
          : totalFt >= 2
          ? `${formatNumber(totalFt)} ft (${formatNumber(totalIn)} in)`
          : `${formatNumber(totalIn)} in`;

      return {
        primary: unitSystem === "metric" ? primaryMetric : primaryImperial,
        secondary: unitSystem === "metric" ? primaryImperial : primaryMetric,
        breakdown: [
          { label: "mm / cm", val: `${formatNumber(totalMm)} mm · ${formatNumber(totalCm)} cm` },
          { label: "m / km", val: `${formatNumber(totalM)} m · ${formatNumber(totalKm)} km` },
          { label: "in / ft / mi", val: `${formatNumber(totalIn)} in · ${formatNumber(totalFt)} ft · ${formatNumber(totalMi)} mi` },
        ],
        formula: `${formatNumber(qty)} × ${std.metricValue} cm (${std.labelEn}) = ${formatNumber(totalM)} m`,
      };
    }

    if (kind === "weight") {
      const totalG = qty * std.metricValue;
      const totalKg = totalG / 1000;
      const totalTonnes = totalKg / 1000;
      const totalOz = totalG / 28.3495;
      const totalLb = totalOz / 16;

      const primaryMetric =
        totalTonnes >= 1
          ? `${formatNumber(totalTonnes)} tonnes (${formatNumber(totalKg)} kg)`
          : totalKg >= 1
          ? `${formatNumber(totalKg)} kg (${formatNumber(totalG)} g)`
          : `${formatNumber(totalG)} g`;
      const primaryImperial =
        totalLb >= 1 ? `${formatNumber(totalLb)} lb (${formatNumber(totalOz)} oz)` : `${formatNumber(totalOz)} oz`;

      return {
        primary: unitSystem === "metric" ? primaryMetric : primaryImperial,
        secondary: unitSystem === "metric" ? primaryImperial : primaryMetric,
        breakdown: [
          { label: "grams (g)", val: `${formatNumber(totalG)} g` },
          { label: "kg / tonnes", val: `${formatNumber(totalKg)} kg · ${formatNumber(totalTonnes)} t` },
          { label: "oz / lb", val: `${formatNumber(totalOz)} oz · ${formatNumber(totalLb)} lb` },
        ],
        formula: `${formatNumber(qty)} × ${formatNumber(std.metricValue)} g = ${formatNumber(totalKg)} kg`,
      };
    }

    if (kind === "volume") {
      const totalL = qty * std.metricValue;
      const totalMl = totalL * 1000;
      const totalGal = totalL / 3.78541;
      const totalQt = totalGal * 4;

      const primaryMetric =
        totalL >= 1 ? `${formatNumber(totalL)} L (${formatNumber(totalMl)} mL)` : `${formatNumber(totalMl)} mL`;
      const primaryImperial = `${formatNumber(totalGal)} US gal (${formatNumber(totalQt)} qt)`;

      return {
        primary: unitSystem === "metric" ? primaryMetric : primaryImperial,
        secondary: unitSystem === "metric" ? primaryImperial : primaryMetric,
        breakdown: [
          { label: "mL / L", val: `${formatNumber(totalMl)} mL · ${formatNumber(totalL)} L` },
          { label: "US gal / qt", val: `${formatNumber(totalGal)} gal · ${formatNumber(totalQt)} qt` },
          { label: "Imperial gal", val: `${formatNumber(totalL / 4.54609)} imp gal` },
        ],
        formula: `${formatNumber(qty)} × ${std.metricValue} L = ${formatNumber(totalL)} L`,
      };
    }

    if (kind === "area") {
      const totalM2 = qty * std.metricValue;
      const totalHa = totalM2 / 10000;
      const totalAcres = totalM2 / 4046.86;
      const totalSqFt = totalM2 * 10.7639;

      const primaryMetric =
        totalHa >= 0.5 ? `${formatNumber(totalHa)} ha (${formatNumber(totalM2)} m²)` : `${formatNumber(totalM2)} m²`;
      const primaryImperial = `${formatNumber(totalAcres)} acres (${formatNumber(totalSqFt)} sq ft)`;

      return {
        primary: unitSystem === "metric" ? primaryMetric : primaryImperial,
        secondary: unitSystem === "metric" ? primaryImperial : primaryMetric,
        breakdown: [
          { label: "m² / hectares", val: `${formatNumber(totalM2)} m² · ${formatNumber(totalHa)} ha` },
          { label: "acres / sq ft", val: `${formatNumber(totalAcres)} acres · ${formatNumber(totalSqFt)} sq ft` },
        ],
        formula: `${formatNumber(qty)} × ${formatNumber(std.metricValue)} m² = ${formatNumber(totalHa)} ha`,
      };
    }

    if (kind === "time_hours") {
      const clampedHr = Math.min(12, Math.max(0, qty));
      const approxClock = formatClockTimeFromHour(clampedHr);
      const winterMins = clampedHr * 50.5;
      const summerMins = clampedHr * 71.0;
      return {
        primary: `~${approxClock} (${formatNumber(clampedHr)} hrs past ~6:00 AM sunrise)`,
        secondary: `Equinox: ${formatNumber(clampedHr * 60)} min · Winter: ~${Math.round(winterMins)} min · Summer: ~${Math.round(summerMins)} min`,
        breakdown: [
          { label: "Approximate Modern Clock", val: approxClock },
          { label: "Seasonal Daylight Variance (Jerusalem)", val: `50.5 min/hr (Dec) to 71.0 min/hr (Jun)` },
          { label: "Sunset New Day", val: "12th hour (~6:00 PM) starts next biblical day" },
        ],
        formula: `6:00 AM Sunrise + (${formatNumber(clampedHr)} × ~60 min equinox hour) ≈ ${approxClock}`,
      };
    }

    // currency_denarii
    const silverG = qty * std.metricValue;
    const totalDays = qty * (std.imperialValue ?? 1);
    const totalYears = totalDays / 312; // ~312 working days excluding Sabbaths/festivals
    const kgSilver = silverG / 1000;

    return {
      primary:
        totalYears >= 1
          ? `≈ ${formatNumber(totalDays)} days' wages (~${formatNumber(totalYears)} working yrs)`
          : `≈ ${formatNumber(totalDays)} day(s)' laborer wages`,
      secondary:
        kgSilver >= 1
          ? `${formatNumber(kgSilver)} kg (${formatNumber(silverG)} g) precious metal eq.`
          : `${formatNumber(silverG)} g precious metal eq.`,
      breakdown: [
        { label: "Purchasing Power (Labor)", val: `${formatNumber(totalDays)} agricultural workdays (~${formatNumber(totalYears)} yrs)` },
        { label: "Metal Weight Reference", val: `${formatNumber(silverG)} g (${formatNumber(silverG / 31.1035)} troy oz)` },
        { label: "Historical Caution", val: "No exact modern cash price — compare labor value & metal weight" },
      ],
      formula: `${formatNumber(qty)} × ${formatNumber(std.imperialValue ?? 1)} days' wages = ${formatNumber(totalDays)} workdays (${formatNumber(silverG)} g metal)`,
    };
  }, [calcQty, calcStandard, calcSpec.kind, unitSystem]);

  // Filtered entries
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MEASUREMENTS_DATA.filter((item) => {
      if (browseMode === "frequent" && !item.frequentlyUsed) return false;
      if (
        browseMode === "categories" &&
        activeCategory !== "all" &&
        item.category !== activeCategory
      ) {
        return false;
      }
      if (!q) return true;
      const inRefs = item.verseRefs.some(
        (r) =>
          r.refEn.toLowerCase().includes(q) ||
          r.refMl.includes(searchQuery.trim()) ||
          r.bookSlug.includes(q)
      );
      const inModern = item.modernEquivalents.some(
        (m) =>
          m.metric.toLowerCase().includes(q) ||
          m.imperial.toLowerCase().includes(q) ||
          m.labelEn.toLowerCase().includes(q)
      );
      return (
        item.nameEn.toLowerCase().includes(q) ||
        item.nameMl.includes(searchQuery.trim()) ||
        item.transliteration.toLowerCase().includes(q) ||
        item.originalScript.includes(searchQuery.trim()) ||
        item.category.toLowerCase().includes(q) ||
        item.meaningOriginEn.toLowerCase().includes(q) ||
        inRefs ||
        inModern
      );
    });
  }, [searchQuery, browseMode, activeCategory]);

  // Alphabetical index grouping
  const alphabeticalGroups = useMemo(() => {
    const sorted = [...filteredEntries].sort((a, b) => a.nameEn.localeCompare(b.nameEn));
    const map = new Map<string, MeasurementEntry[]>();
    for (const entry of sorted) {
      const letter = entry.nameEn.charAt(0).toUpperCase();
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter)!.push(entry);
    }
    return Array.from(map.entries());
  }, [filteredEntries]);

  const activeCategoryMeta = MEASUREMENT_CATEGORIES.find(
    (c) => c.id === activeUnit.category
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* Return to Bible Passage Banner (when navigated from Bible Reader) */}
      {returnPassage && (
        <div className="surface-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-[#3b82f6]/40 bg-[#3b82f6]/6">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <BookOpen className="h-4 w-4 text-[#2563eb] dark:text-[#60a5fa] shrink-0" />
            <span className="text-slate-700 dark:text-slate-200">
              {locale === "ml"
                ? `നിങ്ങൾ വായിച്ചുകൊണ്ടിരുന്ന ഭാഗം: ${returnPassage.label}`
                : `Navigated from Scripture passage: ${returnPassage.label}`}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onOpenBibleRef(
                  returnPassage.bookSlug,
                  returnPassage.chapter,
                  returnPassage.verse
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563eb] dark:bg-[#3b82f6] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 cursor-pointer transition-all"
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
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                {locale === "ml" ? "മറയ്ക്കുക" : "Dismiss"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <header className="space-y-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0d9488] dark:text-[#2dd4bf]">
            {locale === "ml"
              ? "പൗരാണിക മെട്രോളജിയും സാങ്കേതിക ശാസ്ത്രവും"
              : "Biblical Metrology, Calculations & Ancient Engineering"}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-white [text-wrap:balance]">
            {locale === "ml"
              ? "ബൈബിൾ അളവുകളും പൗരാണിക ഏകകങ്ങളും"
              : "Biblical Measurements & Ancient Units"}
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {locale === "ml"
              ? "തിരുവെഴുത്തുകളിലെ നീളം, ഭാരം, നാണയങ്ങൾ, സമയം, പാത്രങ്ങൾ, ഭൂമി, ഗണിത-വാസ്തുവിദ്യാ കണക്കുകൾ എന്നിവയുടെ കൃത്യമായ ആധുനിക തുല്യതയും ചരിത്രപശ്ചാത്തലവും."
              : "Authoritative bilingual reference translating ancient biblical lengths, weights, coins, calendars, vessels, land areas, architecture, and calculations into modern metric and imperial terms."}
          </p>
        </div>
      </header>

      {/* Interactive Biblical Measurement Converter */}
      <section
        aria-label="Interactive Biblical Measurement Converter"
        className="surface-panel rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <Calculator className="h-5 w-5 text-[#2563eb] dark:text-[#60a5fa] shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                {locale === "ml"
                  ? "സംവേദനാത്മക ബൈബിൾ അളവ് കൺവെർട്ടർ"
                  : "Interactive Biblical Measurement Converter"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {locale === "ml"
                  ? "ഏകകവും ചരിത്ര മാനദണ്ഡവും തിരഞ്ഞെടുത്ത് ആധുനിക അളവുകൾ തൽക്ഷണം കണക്കാക്കുക."
                  : "Select any ancient unit, compare historical standards, and toggle Metric / Imperial output."}
              </p>
            </div>
          </div>

          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center rounded-xl border border-slate-300/80 dark:border-white/12 bg-slate-100/80 dark:bg-white/[0.04] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setUnitSystem("metric")}
              className={`rounded-lg px-3 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                unitSystem === "metric"
                  ? "bg-white dark:bg-[#1e2638] text-slate-950 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              Metric (m / kg / L)
            </button>
            <button
              type="button"
              onClick={() => setUnitSystem("imperial")}
              className={`rounded-lg px-3 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                unitSystem === "imperial"
                  ? "bg-white dark:bg-[#1e2638] text-slate-950 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              Imperial (ft / lb / gal)
            </button>
          </div>
        </div>

        {/* Quick Examples */}
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto sm:overflow-visible no-scrollbar pb-1 sm:pb-0 text-xs">
          <span className="font-semibold text-slate-500 dark:text-slate-400 mr-1 whitespace-nowrap shrink-0">
            {locale === "ml" ? "ഉദാഹരണങ്ങൾ:" : "Try Preset:"}
          </span>
          {CALCULATOR_PRESETS.map((preset) => (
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
              className={`rounded-lg border px-2.5 py-1 font-medium cursor-pointer transition-colors whitespace-nowrap ${
                calcUnitId === preset.unitId && Number(calcQtyStr) === preset.qty
                  ? "border-[#3b82f6] bg-[#3b82f6]/12 text-[#2563eb] dark:text-[#60a5fa]"
                  : "border-slate-200 dark:border-white/10 hover:border-[#3b82f6] text-slate-700 dark:text-slate-300"
              }`}
            >
              {locale === "ml" ? preset.labelMl : preset.labelEn}
            </button>
          ))}
        </div>

        {/* Inputs Grid */}
        <div className="grid gap-4 md:grid-cols-12 items-end">
          <div className="md:col-span-2 space-y-1.5">
            <label
              htmlFor="calc-qty"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {locale === "ml" ? "അളവ് (Quantity)" : "Quantity"}
            </label>
            <input
              id="calc-qty"
              type="number"
              min="0"
              step="any"
              value={calcQtyStr}
              onChange={(e) => setCalcQtyStr(e.target.value)}
              className="w-full rounded-xl border border-slate-300/80 dark:border-white/15 bg-white dark:bg-[#0d111a] px-3.5 py-2.5 font-mono-tabular text-sm font-semibold text-slate-900 dark:text-white focus:border-[#3b82f6] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="calc-unit"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {locale === "ml" ? "ബൈബിൾ ഏകകം" : "Biblical Unit"}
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
              className="w-full rounded-xl border border-slate-300/80 dark:border-white/15 bg-white dark:bg-[#0d111a] px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:border-[#3b82f6] focus:outline-none"
            >
              {convertibleUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {locale === "ml" ? u.nameMl : u.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6 space-y-1.5">
            <label
              htmlFor="calc-standard"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {locale === "ml" ? "ചരിത്ര മാനദണ്ഡം (Historical Standard)" : "Historical / Regional Standard"}
            </label>
            <select
              id="calc-standard"
              value={calcStandard.id}
              onChange={(e) => setCalcStandardId(e.target.value)}
              className="w-full rounded-xl border border-slate-300/80 dark:border-white/15 bg-white dark:bg-[#0d111a] px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white focus:border-[#3b82f6] focus:outline-none"
            >
              {calcSpec.standards.map((s) => (
                <option key={s.id} value={s.id}>
                  {locale === "ml" ? s.labelMl : s.labelEn} — {s.eraOrRegion}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Result & Formula Box */}
        <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-[#0d111a]/90 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0d9488] dark:text-[#2dd4bf]">
                {locale === "ml" ? "ആധുനിക ഏകദേശ മൂല്യം" : "Approximate Modern Equivalent"} ·{" "}
                {calcUnit.certainty}
              </p>
              <p className="font-mono-tabular tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                {computedConversion.primary}
              </p>
              <p className="font-mono-tabular tabular-nums text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                {computedConversion.secondary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectUnit(calcUnit.id)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline cursor-pointer"
            >
              <span>{locale === "ml" ? "പൂർണ്ണ വിവരങ്ങൾ തുറക്കുക" : "Open Full Dossier"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 border-t border-slate-200/70 dark:border-white/8 pt-3 text-xs">
            {computedConversion.breakdown.map((row) => (
              <div key={row.label}>
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {row.label}
                </p>
                <p className="font-mono-tabular tabular-nums text-slate-800 dark:text-slate-200 mt-0.5">
                  {row.val}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 dark:border-white/8 pt-2.5 text-xs text-slate-500 dark:text-slate-400">
            <p className="font-mono-tabular">
              {locale === "ml" ? "സൂത്രവാക്യം:" : "Formula:"} {computedConversion.formula}
            </p>
            <p className="italic">
              {locale === "ml" ? calcStandard.noteMl : calcStandard.noteEn}
            </p>
          </div>
        </div>
      </section>

      {/* Search & Browse Toolbar */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (browseMode === "tables" || browseMode === "visual") setBrowseMode("categories");
              }}
              placeholder={
                locale === "ml"
                  ? "അളവ്, ആധുനിക യൂണിറ്റ്, അല്ലെങ്കിൽ വാക്യം തിരയുക (ഉദാ: Cubit, kg, Gen 6, ദീനാർ)..."
                  : "Search ancient unit, Hebrew/Greek term, modern unit (metre, kg, L), or reference (Gen 6, Matt 17)..."
              }
              className="w-full rounded-xl border border-slate-300/80 dark:border-white/12 bg-white/90 dark:bg-[#11151e]/90 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#3b82f6] focus:outline-none"
            />
          </div>

          <div className="flex flex-nowrap md:flex-wrap items-center gap-1 overflow-x-auto no-scrollbar max-w-full rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-200/60 dark:bg-[#11151e]/90 p-1 text-xs font-semibold">
            {(
              [
                { id: "categories", labelEn: "By Category (A–J)", labelMl: "വിഭാഗങ്ങൾ (A–J)", Icon: Layers },
                { id: "visual", labelEn: "Visual Comparison", labelMl: "ദൃശ്യ താരതമ്യം", Icon: Ruler },
                { id: "frequent", labelEn: "Frequently Used", labelMl: "പ്രധാന അളവുകൾ", Icon: Scale },
                { id: "alphabetical", labelEn: "A–Z Index", labelMl: "അക്ഷരമാല", Icon: Compass },
                { id: "tables", labelEn: "Tables & Diagrams", labelMl: "പട്ടികകളും ചിത്രങ്ങളും", Icon: Table2 },
              ] as const
            ).map(({ id, labelEn, labelMl, Icon }) => {
              const active = browseMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBrowseMode(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? "bg-white dark:bg-[#1b2232] text-slate-950 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{locale === "ml" ? labelMl : labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Filter Chips when in Categories Mode */}
        {browseMode === "categories" && (
          <div className="flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                activeCategory === "all"
                  ? "border-[#3b82f6] bg-[#2563eb] text-white"
                  : "border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 hover:border-[#3b82f6]"
              }`}
            >
              {locale === "ml" ? `എല്ലാ വിഭാഗങ്ങളും (${MEASUREMENTS_DATA.length})` : `All Categories (${MEASUREMENTS_DATA.length})`}
            </button>
            {MEASUREMENT_CATEGORIES.map((cat) => {
              const count = MEASUREMENTS_DATA.filter((m) => m.category === cat.id).length;
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    const firstInCat = MEASUREMENTS_DATA.find((m) => m.category === cat.id);
                    if (firstInCat && activeUnit.category !== cat.id) {
                      selectUnit(firstInCat.id);
                    }
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    isSelected
                      ? "border-[#3b82f6] bg-[#2563eb] text-white font-semibold"
                      : "border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 hover:border-[#3b82f6]"
                  }`}
                >
                  {cat.code}. {locale === "ml" ? cat.titleMl : cat.titleEn} ({count})
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Mode 2: Visual Comparison Workbench */}
      {browseMode === "visual" ? (
        <VisualComparisonPanel
          locale={locale}
          onSelectUnitId={(id) => {
            selectUnit(id);
            setBrowseMode("categories");
          }}
        />
      ) : browseMode === "tables" ? (
        <section className="space-y-6">
          <MeasurementVisualizer
            locale={locale}
            diagramType="length_ruler"
            onSelectUnitId={(id) => {
              selectUnit(id);
              setBrowseMode("categories");
            }}
          />
          <MeasurementVisualizer
            locale={locale}
            diagramType="coin_ladder"
            onSelectUnitId={(id) => {
              selectUnit(id);
              setBrowseMode("categories");
            }}
          />
          <MeasurementVisualizer locale={locale} diagramType="clock_watches" />
          <MeasurementVisualizer
            locale={locale}
            diagramType="vessels"
            onSelectUnitId={(id) => {
              selectUnit(id);
              setBrowseMode("categories");
            }}
          />
          <MeasurementVisualizer locale={locale} diagramType="calendar_months" />
          <MeasurementVisualizer
            locale={locale}
            diagramType="ark_tabernacle"
            onSelectUnitId={(id) => {
              selectUnit(id);
              setBrowseMode("categories");
            }}
          />
          <MeasurementVisualizer locale={locale} diagramType="molten_sea" />
        </section>
      ) : (
        /* Master-Detail Workspace */
        <section className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Left Navigation List */}
          <aside className="lg:col-span-4 space-y-4">
            {browseMode === "alphabetical" ? (
              <div className="space-y-4">
                {alphabeticalGroups.map(([letter, entries]) => (
                  <div key={letter} className="space-y-1.5">
                    <p className="font-mono-tabular text-xs font-bold text-[#2563eb] dark:text-[#60a5fa] border-b border-slate-200 dark:border-white/10 pb-1">
                      {letter}
                    </p>
                    <div className="space-y-1">
                      {entries.map((item) => {
                        const isActive = item.id === activeUnit.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectUnit(item.id)}
                            className={`w-full text-left rounded-xl px-3 py-2 text-xs transition-colors cursor-pointer ${
                              isActive
                                ? "bg-[#2563eb] text-white font-semibold"
                                : "hover:bg-slate-200/60 dark:hover:bg-white/[0.05] text-slate-800 dark:text-slate-200"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate">{locale === "ml" ? item.nameMl : item.nameEn}</span>
                              <span className={`font-mono-tabular text-[11px] shrink-0 ${isActive ? "text-blue-100" : "text-slate-400"}`}>
                                {item.transliteration.split("(")[0].trim()}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2 max-h-[260px] lg:max-h-[75vh] overflow-y-auto pr-1">
                {filteredEntries.length === 0 ? (
                  <div className="surface-panel rounded-2xl p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    {locale === "ml"
                      ? "തിരയലിന് അനുയോജ്യമായ അളവുകളൊന്നും കണ്ടെത്തിയില്ല."
                      : "No matching measurements found. Try searching 'cubit', 'shekel', 'Matt 17', or 'ephah'."}
                  </div>
                ) : (
                  filteredEntries.map((item) => {
                    const isActive = item.id === activeUnit.id;
                    const catMeta = MEASUREMENT_CATEGORIES.find((c) => c.id === item.category);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectUnit(item.id)}
                        className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                          isActive
                            ? "border-[#3b82f6] bg-[#2563eb]/10 dark:bg-[#3b82f6]/15 shadow-sm"
                            : "border-slate-200/80 dark:border-white/8 bg-white/75 dark:bg-[#11151e]/75 hover:border-[#3b82f6]/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>
                            {catMeta?.code}. {locale === "ml" ? catMeta?.titleMl : catMeta?.titleEn}
                          </span>
                          <span className="font-mono-tabular">{item.originalScript.split("/")[0].trim()}</span>
                        </div>
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-0.5">
                          {locale === "ml" ? item.nameMl : item.nameEn}
                        </h3>
                        <p className="font-mono-tabular text-xs font-medium text-[#0d9488] dark:text-[#2dd4bf] mt-1">
                          {locale === "ml" ? item.shortEquivalentMl : item.shortEquivalentEn}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </aside>

          {/* Right Detailed Measurement Dossier */}
          <article className="lg:col-span-8 space-y-6">
            <div className="surface-panel rounded-2xl p-4 sm:p-7 space-y-5 sm:space-y-6">
              {/* Unit Title & Original Script Header */}
              <div className="space-y-3 border-b border-slate-200/80 dark:border-white/10 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {activeCategoryMeta?.code}.{" "}
                    {locale === "ml" ? activeCategoryMeta?.titleMl : activeCategoryMeta?.titleEn}
                    {" · "}
                    {activeUnit.originalLanguage}
                    {" · "}
                    <strong className="text-[#9a7623] dark:text-[#d4af63] font-semibold">
                      {activeUnit.certainty}
                    </strong>
                  </span>
                  {activeUnit.converter && (
                    <button
                      type="button"
                      onClick={() => {
                        setCalcUnitId(activeUnit.id);
                        setCalcQtyStr(String(activeUnit.converter!.defaultQty));
                        setCalcStandardId(activeUnit.converter!.standards[0]?.id || "");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline cursor-pointer"
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      <span>{locale === "ml" ? "കൺവെർട്ടറിൽ കണക്കാക്കുക" : "Calculate in Converter"}</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline justify-between gap-2 sm:gap-4">
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white">
                    {locale === "ml" ? activeUnit.nameMl : activeUnit.nameEn}
                  </h2>
                  <div className="text-left sm:text-right">
                    <p className="text-lg sm:text-xl font-semibold text-slate-800 dark:text-slate-100">
                      {activeUnit.originalScript}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <em>{activeUnit.transliteration}</em> · [{activeUnit.pronunciation}]
                    </p>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                  {locale === "ml" ? activeUnit.meaningOriginMl : activeUnit.meaningOriginEn}
                </p>
              </div>

              {/* Approximate Notice if applicable */}
              {(activeUnit.approximateNoticeEn || activeUnit.approximateNoticeMl) && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <p>
                    {locale === "ml"
                      ? activeUnit.approximateNoticeMl
                      : activeUnit.approximateNoticeEn}
                  </p>
                </div>
              )}

              {/* Modern Metric & Imperial Equivalents Table */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
                  {locale === "ml" ? "ആധുനിക തുല്യ അളവുകൾ" : "Modern Equivalent Values (Metric & Imperial)"}
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/10">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 px-3 font-semibold">{locale === "ml" ? "മാനദണ്ഡം / വിവരണം" : "Standard / Sub-unit"}</th>
                        <th className="py-2.5 px-3 font-semibold">{locale === "ml" ? "മെട്രിക് (Metric)" : "Metric"}</th>
                        <th className="py-2.5 px-3 font-semibold">{locale === "ml" ? "ഇംപീരിയൽ (Imperial)" : "Imperial / Contextual"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
                      {activeUnit.modernEquivalents.map((eq) => (
                        <tr key={eq.labelEn}>
                          <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                            {locale === "ml" ? eq.labelMl : eq.labelEn}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular tabular-nums font-semibold text-[#0d9488] dark:text-[#2dd4bf]">
                            {eq.metric}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular tabular-nums text-slate-700 dark:text-slate-300">
                            {eq.imperial}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Relationship to Other Ancient Units */}
              {activeUnit.ancientRelations.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
                    {locale === "ml" ? "മറ്റു പുരാതന ഏകകങ്ങളുമായുള്ള ബന്ധം" : "Relationship to Other Ancient Units"}
                  </h3>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {activeUnit.ancientRelations.map((rel) => {
                      const canJump = Boolean(rel.targetId && getMeasurementById(rel.targetId));
                      return (
                        <button
                          key={rel.labelEn + rel.ratioText}
                          type="button"
                          disabled={!canJump}
                          onClick={() => canJump && rel.targetId && selectUnit(rel.targetId)}
                          className={`text-left rounded-xl border border-slate-200/80 dark:border-white/10 px-3.5 py-2.5 text-xs transition-colors ${
                            canJump
                              ? "hover:border-[#3b82f6] bg-white/60 dark:bg-white/[0.02] cursor-pointer"
                              : "bg-slate-50/50 dark:bg-white/[0.01] cursor-default"
                          }`}
                        >
                          <p className="font-semibold text-[#2563eb] dark:text-[#60a5fa]">
                            {locale === "ml" ? rel.labelMl : rel.labelEn}
                          </p>
                          <p className="font-mono-tabular text-slate-600 dark:text-slate-400 mt-0.5">
                            {rel.ratioText}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Historical Usage, Regional Variations & Purchasing Power */}
              <div className="grid gap-5 sm:grid-cols-2 border-t border-slate-200/80 dark:border-white/10 pt-5 text-sm">
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
                    {locale === "ml" ? "വേദപുസ്തക കാലത്തെ ഉപയോഗം" : "Usage in Biblical Times"}
                  </h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {locale === "ml" ? activeUnit.historicalUsageMl : activeUnit.historicalUsageEn}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
                    {locale === "ml" ? "പ്രാദേശിക-ചരിത്ര വ്യതിയാനങ്ങൾ" : "Historical & Regional Variations"}
                  </h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {locale === "ml" ? activeUnit.regionalVariationsMl : activeUnit.regionalVariationsEn}
                  </p>
                </div>
              </div>

              {(activeUnit.economicPurchasingPowerEn || activeUnit.economicPurchasingPowerMl) && (
                <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] p-4 space-y-1.5 text-sm">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#9a7623] dark:text-[#d4af63]">
                    {locale === "ml" ? "ക്രയശേഷിയും സാമ്പത്തിക മൂല്യവും" : "Purchasing Power & Economic Significance"}
                  </h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {locale === "ml"
                      ? activeUnit.economicPurchasingPowerMl
                      : activeUnit.economicPurchasingPowerEn}
                  </p>
                </div>
              )}

              {/* Worked Mathematical Calculations (Step-by-Step) */}
              {activeUnit.workedCalculations && activeUnit.workedCalculations.length > 0 && (
                <div className="space-y-3 border-t border-slate-200/80 dark:border-white/10 pt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[#2563eb] dark:text-[#60a5fa]">
                    {locale === "ml"
                      ? "ഘട്ടംഘട്ടമായുള്ള ഗണിത വിശകലനം"
                      : "Step-by-Step Scriptural Calculation"}
                  </h3>
                  <div className="space-y-3">
                    {activeUnit.workedCalculations.map((calc) => (
                      <div
                        key={calc.titleEn}
                        className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-[#0d111a]/80 p-4 space-y-2 text-xs"
                      >
                        <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                          {locale === "ml" ? calc.titleMl : calc.titleEn}
                        </h4>
                        <div className="grid gap-2 sm:grid-cols-3">
                          <div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">Original Expression</p>
                            <p className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
                              {calc.originalExpression}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">Calculation Step</p>
                            <p className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
                              {calc.conversionFormula}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">Modern Result</p>
                            <p className="font-mono-tabular font-semibold text-[#0d9488] dark:text-[#2dd4bf]">
                              {calc.modernMetricResult}
                            </p>
                            {calc.modernImperialResult && (
                              <p className="font-mono-tabular text-slate-500 dark:text-slate-400">
                                {calc.modernImperialResult}
                              </p>
                            )}
                          </div>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                          {locale === "ml" ? calc.notesMl : calc.notesEn}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Practical Examples & Archaeological Evidence */}
              <div className="grid gap-5 sm:grid-cols-2 border-t border-slate-200/80 dark:border-white/10 pt-5 text-sm">
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
                    {locale === "ml" ? "വേദപുസ്തകത്തിലെ ഉദാഹരണങ്ങൾ" : "Practical Scriptural Examples"}
                  </h3>
                  <ul className="space-y-1.5 text-slate-700 dark:text-slate-300 list-disc pl-4 leading-relaxed">
                    {(locale === "ml" ? activeUnit.practicalExamplesMl : activeUnit.practicalExamplesEn).map(
                      (ex) => (
                        <li key={ex}>{ex}</li>
                      )
                    )}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
                    {locale === "ml" ? "ചരിത്ര-പുരാവസ്തു തെളിവുകൾ" : "Archaeology & Historical Research"}
                  </h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {locale === "ml"
                      ? activeUnit.archaeologyAndHistoryMl
                      : activeUnit.archaeologyAndHistoryEn}
                  </p>
                </div>
              </div>

              {/* Relevant Bible Verses with Direct Bible Reader Links */}
              <div className="space-y-2.5 border-t border-slate-200/80 dark:border-white/10 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
                  {locale === "ml" ? "പ്രസക്തമായ ബൈബിൾ വാക്യങ്ങൾ (വായനക്കാരനിൽ തുറക്കുക)" : "Direct Scripture Passages"}
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {activeUnit.verseRefs.map((vref) => (
                    <button
                      key={`${vref.bookSlug}-${vref.chapter}-${vref.verse}`}
                      type="button"
                      onClick={() => onOpenBibleRef(vref.bookSlug, vref.chapter, vref.verse)}
                      className="text-left rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.02] p-3 hover:border-[#3b82f6] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-xs font-semibold text-[#2563eb] dark:text-[#60a5fa] group-hover:underline">
                          {locale === "ml" ? vref.refMl : vref.refEn}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#3b82f6]" />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {locale === "ml" ? vref.contextMl : vref.contextEn}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Related Units & Sources */}
              <div className="border-t border-slate-200/80 dark:border-white/10 pt-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    {locale === "ml" ? "ബന്ധപ്പെട്ട അളവുകൾ:" : "Related Units:"}
                  </span>
                  {activeUnit.relatedIds.map((rid) => {
                    const rel = getMeasurementById(rid);
                    if (!rel) return null;
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => selectUnit(rid)}
                        className="rounded-lg border border-slate-200 dark:border-white/12 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 hover:border-[#3b82f6] hover:text-[#2563eb] dark:hover:text-[#60a5fa] cursor-pointer transition-colors"
                      >
                        {locale === "ml" ? rel.nameMl : rel.nameEn}
                      </button>
                    );
                  })}
                </div>

                <div className="text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">{locale === "ml" ? "അവലംബം: " : "Sources: "}</span>
                  {activeUnit.sources.map((s) => `${s.title} (${s.detail})`).join(" · ")}
                </div>
              </div>
            </div>

            {/* Interactive Visual Diagram for this Topic */}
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
