import { useState } from "react";
import { motion } from "motion/react";
import type { Locale } from "../types/bible";
import type { MeasurementEntry } from "../types/measurements";
import {
  BIBLICAL_CLOCK_COMPARISON,
  HEBREW_CALENDAR_MONTHS,
} from "../data/measurements";

interface VisualizerProps {
  locale: Locale;
  diagramType: NonNullable<MeasurementEntry["diagramType"]>;
  onSelectUnitId?: (unitId: string) => void;
}

export function MeasurementVisualizer({
  locale,
  diagramType,
  onSelectUnitId,
}: VisualizerProps) {
  const [selectedClockIdx, setSelectedClockIdx] = useState(2); // 6th hour default

  if (diagramType === "length_ruler") {
    const bars = [
      { id: "fingerbreadth", labelEn: "Fingerbreadth", labelMl: "വിരൽവീതി", cm: 1.85, note: "18.5 mm · 0.73 in" },
      { id: "handbreadth", labelEn: "Handbreadth (4 digits)", labelMl: "കൈപ്പടം", cm: 7.42, note: "7.4 cm · 2.9 in" },
      { id: "span", labelEn: "Span (3 palms)", labelMl: "ചാൺ", cm: 22.25, note: "22.3 cm · 8.8 in" },
      { id: "common-cubit", labelEn: "Common Cubit (6 palms)", labelMl: "സാധാരണ മുഴം", cm: 44.5, note: "44.5 cm · 17.5 in" },
      { id: "royal-cubit", labelEn: "Royal / Long Cubit (7 palms)", labelMl: "രാജകീയ മുഴം", cm: 52.0, note: "52.0 cm · 20.5 in" },
      { id: "common-cubit-100", labelEn: "1 Modern Metre Reference", labelMl: "1 മീറ്റർ (100 സെ.മീ)", cm: 100.0, note: "100 cm · 39.4 in (2.25 cubits)" },
    ];
    return (
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#2563eb] dark:text-[#60a5fa]">
              {locale === "ml" ? "ദൂര താരതമ്യ സ്കെയിൽ" : "Scale Comparison vs. 1 Modern Metre"}
            </p>
            <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {locale === "ml"
                ? "പുരാതന മുഴവും 1 മീറ്ററും തമ്മിലുള്ള താരതമ്യം"
                : "Ancient Anatomical Units vs. 100 cm Metre"}
            </h4>
          </div>
          <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            0 cm — 100 cm (1 m)
          </span>
        </div>

        <div className="space-y-3">
          {bars.map((bar) => {
            const isRef = bar.id === "common-cubit-100";
            return (
              <button
                key={bar.id}
                type="button"
                onClick={() => !isRef && onSelectUnitId?.(bar.id)}
                className={`w-full text-left space-y-1 group ${isRef ? "cursor-default" : "cursor-pointer"}`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-[#2563eb] dark:group-hover:text-[#60a5fa] transition-colors">
                    {locale === "ml" ? bar.labelMl : bar.labelEn}
                  </span>
                  <span className="font-mono-tabular tabular-nums text-slate-500 dark:text-slate-400">
                    {bar.note}
                  </span>
                </div>
                <div className="h-3 w-full rounded-md bg-slate-200/75 dark:bg-white/8 overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    style={{ width: `${bar.cm}%` }}
                    className={`h-full origin-left rounded-md transition-all ${
                      isRef
                        ? "bg-slate-500/70 dark:bg-slate-400/50"
                        : "bg-gradient-to-r from-[#2563eb] to-[#0d9488] group-hover:brightness-110"
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (diagramType === "coin_ladder") {
    const coins = [
      { id: "lepton", nameEn: "Lepton (Widow's Mite)", nameMl: "ലെപ്റ്റോൺ (കാശ്)", ratio: "1/128", days: "1/128 day (~4 min)", metal: "1.5 g Bronze" },
      { id: "quadrans", nameEn: "Quadrans (Kodrantes)", nameMl: "കൊദ്രാന്തസ്", ratio: "1/64 (2 lepta)", days: "1/64 day (~9 min)", metal: "3 g Bronze" },
      { id: "assarion", nameEn: "Assarion", nameMl: "അസ്സാര്യോൻ", ratio: "1/16 (4 quad.)", days: "1/16 day (~37 min)", metal: "10 g Copper" },
      { id: "denarius", nameEn: "Denarius / Drachma", nameMl: "ദീനാർ / ദ്രഹ്മ", ratio: "1 (Base Wage)", days: "1 full day's wage", metal: "3.85 g Silver" },
      { id: "didrachma", nameEn: "Didrachma (Temple Tax)", nameMl: "ദ്വിദ്രഹ്മ", ratio: "2 denarii", days: "2 days' wages", metal: "7.1 g Silver" },
      { id: "stater", nameEn: "Stater / Tetradrachma", nameMl: "സ്റ്റേറ്റർ", ratio: "4 denarii", days: "4 days' wages", metal: "14.1 g Silver" },
      { id: "mina-weight", nameEn: "Attic Mina (Mna)", nameMl: "മ്നാ (100 ദ്രഹ്മ)", ratio: "100 denarii", days: "~3.3 months' wages", metal: "436 g Silver" },
      { id: "talent-money", nameEn: "Silver Talent", nameMl: "വെള്ളി താലന്ത്", ratio: "6,000 denarii", days: "~19.2 years' wages", metal: "26.2 kg Silver" },
    ];
    return (
      <div className="surface-panel rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9a7623] dark:text-[#d4af63]">
            {locale === "ml" ? "നാണയ വിനിമയ ക്രമം" : "Relative Denomination & Wage Scale (Not Modern Cash Prices)"}
          </p>
          <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {locale === "ml"
              ? "ലോഹഭാരവും ദിവസക്കൂലിയും അടിസ്ഥാനമാക്കിയുള്ള താരതമ്യം"
              : "1st Century Coin Hierarchy (1 Denarius = 1 Day’s Labor)"}
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "നാണയം" : "Unit"}</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "ദീനാർ അനുപാതം" : "Denarius Ratio"}</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "തൊഴിൽ മൂല്യം" : "Purchasing Power"}</th>
                <th className="py-2 font-semibold">{locale === "ml" ? "ലോഹം" : "Metal Weight"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
              {coins.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => onSelectUnitId?.(c.id)}
                  className="hover:bg-slate-100/70 dark:hover:bg-white/[0.04] cursor-pointer transition-colors"
                >
                  <td className="py-2 pr-3 font-semibold text-[#2563eb] dark:text-[#60a5fa]">
                    {locale === "ml" ? c.nameMl : c.nameEn}
                  </td>
                  <td className="py-2 pr-3 font-mono-tabular tabular-nums text-slate-800 dark:text-slate-200">{c.ratio}</td>
                  <td className="py-2 pr-3 font-mono-tabular tabular-nums text-slate-700 dark:text-slate-300">{c.days}</td>
                  <td className="py-2 font-mono-tabular tabular-nums text-slate-500 dark:text-slate-400">{c.metal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (diagramType === "clock_watches") {
    const active = BIBLICAL_CLOCK_COMPARISON[selectedClockIdx] || BIBLICAL_CLOCK_COMPARISON[0];
    return (
      <div className="surface-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#2563eb] dark:text-[#60a5fa]">
              {locale === "ml" ? "24-മണിക്കൂർ സമയ താരതമ്യം" : "24-Hour Biblical vs. Modern Timekeeping"}
            </p>
            <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {locale === "ml" ? "പകൽ 12 മണിക്കൂറും രാത്രി യാമങ്ങളും" : "Select Any Biblical Time Block to Inspect"}
            </h4>
          </div>
          <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            {active.modernTime}
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
          {BIBLICAL_CLOCK_COMPARISON.map((slot, idx) => {
            const isDay = idx < 5;
            const selected = idx === selectedClockIdx;
            return (
              <button
                key={slot.periodEn}
                type="button"
                onClick={() => setSelectedClockIdx(idx)}
                className={`rounded-xl px-2 py-2.5 text-left border transition-all cursor-pointer ${
                  selected
                    ? "border-[#3b82f6] bg-[#2563eb]/12 dark:bg-[#3b82f6]/18 text-slate-950 dark:text-white"
                    : isDay
                    ? "border-amber-500/25 bg-amber-500/[0.06] text-slate-700 dark:text-slate-300 hover:border-amber-500/50"
                    : "border-indigo-500/25 bg-indigo-500/[0.06] text-slate-700 dark:text-slate-300 hover:border-indigo-500/50"
                }`}
              >
                <p className="font-mono-tabular text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {isDay ? (locale === "ml" ? "പകൽ" : "DAY") : locale === "ml" ? "രാത്രി" : "NIGHT"}
                </p>
                <p className="text-[11px] font-semibold leading-tight mt-0.5 truncate">
                  {locale === "ml" ? slot.periodMl : slot.periodEn}
                </p>
                <p className="font-mono-tabular text-[10px] text-[#2563eb] dark:text-[#60a5fa] mt-1 truncate">
                  {slot.modernTime}
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] p-4 grid gap-3 sm:grid-cols-3 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {locale === "ml" ? "ആധുനിക സമയം (ഏകദേശം)" : "Modern Equivalent Clock"}
            </p>
            <p className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
              {active.modernTime}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {locale === "ml" ? "യഹൂദ / റോമൻ ക്രമം" : "Jewish (OT) vs. Roman (NT)"}
            </p>
            <p className="text-slate-800 dark:text-slate-200 mt-0.5">
              {active.jewishDaytimeOrOt} · {active.romanOrNt}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {locale === "ml" ? "വേദപുസ്തക സംഭവങ്ങൾ" : "Biblical Events"}
            </p>
            <p className="text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
              {locale === "ml" ? active.scriptureEventsMl : active.scriptureEventsEn}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (diagramType === "calendar_months") {
    return (
      <div className="surface-panel rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9a7623] dark:text-[#d4af63]">
            {locale === "ml" ? "12 എബ്രായ മാസങ്ങളും ഉത്സവങ്ങളും" : "Complete Lunisolar Year"}
          </p>
          <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {locale === "ml"
              ? "യഹൂദ കലണ്ടറും ആധുനിക മാസങ്ങളും തമ്മിലുള്ള താരതമ്യം"
              : "Hebrew Months, Agricultural Seasons & Sacred Festivals"}
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-2 font-semibold"># (Sacred/Civil)</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "മാസം" : "Month"}</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "ആധുനിക കാലം" : "Gregorian"}</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "കാലാവസ്ഥ" : "Season"}</th>
                <th className="py-2 font-semibold">{locale === "ml" ? "ഉത്സവങ്ങളും സംഭവങ്ങളും" : "Festivals & Biblical Events"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
              {HEBREW_CALENDAR_MONTHS.map((m) => (
                <tr key={m.nameEn} className="hover:bg-slate-100/60 dark:hover:bg-white/[0.03]">
                  <td className="py-2 pr-2 font-mono-tabular tabular-nums text-slate-500 dark:text-slate-400">
                    {m.sacredOrder} / {m.civilOrder}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {locale === "ml" ? m.nameMl : m.nameEn}{" "}
                    <span className="text-[11px] font-normal text-slate-400">{m.hebrew}</span>
                  </td>
                  <td className="py-2 pr-3 font-mono-tabular text-[#2563eb] dark:text-[#60a5fa] whitespace-nowrap">
                    {m.gregorianOverlap} ({m.days}d)
                  </td>
                  <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">
                    {locale === "ml" ? m.seasonMl : m.seasonEn}
                  </td>
                  <td className="py-2 text-slate-700 dark:text-slate-200">
                    {locale === "ml" ? m.festivalsAndEventsMl : m.festivalsAndEventsEn}{" "}
                    <span className="font-mono-tabular text-[11px] text-slate-400">({m.scriptureRef})</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (diagramType === "vessels") {
    const vessels = [
      { id: "log", nameEn: "Log (Liquid)", nameMl: "ലോദ് (ദ്രാവകം)", liters: 0.306, ratio: "1/72 bath", pct: 4 },
      { id: "cab", nameEn: "Cab (Dry)", nameMl: "കാബ് (ധാന്യം)", liters: 1.22, ratio: "4 logs", pct: 9 },
      { id: "omer", nameEn: "Omer (Dry Manna)", nameMl: "ഓമെർ (മന്ന)", liters: 2.2, ratio: "1/10 ephah", pct: 15 },
      { id: "hin", nameEn: "Hin (Liquid)", nameMl: "ഹീൻ (ദ്രാവകം)", liters: 3.67, ratio: "12 logs / 1/6 bath", pct: 23 },
      { id: "seah", nameEn: "Seah (Dry)", nameMl: "സേയ (ധാന്യം)", liters: 7.33, ratio: "1/3 ephah", pct: 37 },
      { id: "ephah", nameEn: "Ephah (Dry) = Bath (Liquid)", nameMl: "ഏഫാ = ബാത്ത്", liters: 22.0, ratio: "Baseline Standard", pct: 64 },
      { id: "metretes", nameEn: "NT Metretes (Cana Jar)", nameMl: "മെത്രേതസ് (കാനാ)", liters: 39.4, ratio: "~1.8 archaeol. baths", pct: 78 },
      { id: "homer-kor", nameEn: "Homer / Kor", nameMl: "ഹോമെർ / കോർ", liters: 220.0, ratio: "10 ephahs / 10 baths", pct: 100 },
    ];
    return (
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#0d9488] dark:text-[#2dd4bf]">
            {locale === "ml" ? "ധാന്യ-ദ്രാവക പാത്ര താരതമ്യം" : "Dry & Liquid Capacity Interlocking System"}
          </p>
          <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {locale === "ml"
              ? "ലോദ് മുതൽ ഹോമെർ വരെയുള്ള ശേഷി (ലിറ്ററിൽ)"
              : "Archaeological Judean Capacity Ladder (Litres)"}
          </h4>
        </div>

        <div className="space-y-2.5">
          {vessels.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => onSelectUnitId?.(v.id)}
              className="w-full text-left space-y-1 group cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-[#0d9488] dark:group-hover:text-[#2dd4bf] transition-colors">
                  {locale === "ml" ? v.nameMl : v.nameEn}
                </span>
                <span className="font-mono-tabular tabular-nums text-slate-500 dark:text-slate-400">
                  {v.liters < 1 ? `${Math.round(v.liters * 1000)} mL` : `${v.liters} L`} · {v.ratio}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-md bg-slate-200/75 dark:bg-white/8 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  style={{ width: `${v.pct}%` }}
                  className="h-full origin-left rounded-md bg-gradient-to-r from-[#0d9488] to-[#3b82f6] group-hover:brightness-110 transition-all"
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (diagramType === "ark_tabernacle") {
    return (
      <div className="surface-panel rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9a7623] dark:text-[#d4af63]">
            {locale === "ml" ? "താരതമ്യ വാസ്തുവിദ്യാ പ്ലാൻ (ഒരേ സ്കെയിൽ)" : "To-Scale Architectural Footprint Comparison"}
          </p>
          <h4 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {locale === "ml"
              ? "നോഹയുടെ പെട്ടകം · കൂടാരം · ശലോമോൻ ആലയം"
              : "Noah’s Ark vs. Tabernacle Court vs. Solomon’s Temple (44.5 cm Cubit)"}
          </h4>
        </div>

        <svg
          viewBox="0 0 680 230"
          role="img"
          aria-label="Scale architectural comparison of Noah's Ark, Tabernacle Courtyard, and Solomon's Temple"
          className="w-full h-auto rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f8fafc] dark:bg-[#0d111a]"
        >
          {/* Grid subtle */}
          <line x1="20" y1="205" x2="660" y2="205" stroke="currentColor" strokeOpacity="0.18" />
          {/* Noah's Ark: 300 x 50 cubits => 600 x 100 px (scale 2px = 1 cubit) */}
          <rect x="40" y="22" width="600" height="100" rx="4" fill="#d4af63" fillOpacity="0.16" stroke="#b8933c" strokeWidth="1.5" />
          <text x="52" y="42" fontSize="12" fontWeight="600" fill="currentColor">
            Noah&apos;s Ark — 300 × 50 × 30 cubits (133.5 × 22.3 × 13.4 m)
          </text>
          <text x="52" y="60" fontSize="11" fill="currentColor" opacity="0.72">
            3 decks · ≈ 8,911 m² total floor · 6:1 hull stability ratio
          </text>

          {/* Tabernacle Courtyard: 100 x 50 cubits => 200 x 100 px */}
          <rect x="40" y="136" width="200" height="60" rx="3" fill="#3b82f6" fillOpacity="0.14" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="4 2" />
          {/* Tabernacle Tent inside courtyard: 30 x 10 cubits => 60 x 20 px */}
          <rect x="75" y="156" width="60" height="20" rx="2" fill="#2563eb" fillOpacity="0.45" stroke="#2563eb" strokeWidth="1.2" />
          <text x="40" y="218" fontSize="10.5" fill="currentColor">
            Tabernacle Court 100×50 cu (44.5×22.3 m) · Tent 30×10 cu
          </text>

          {/* Solomon's Temple: 60 x 20 cubits => 120 x 40 px */}
          <rect x="280" y="146" width="120" height="40" rx="2" fill="#0d9488" fillOpacity="0.22" stroke="#0d9488" strokeWidth="1.5" />
          {/* Holy of Holies 20 x 20 cubits => 40 x 40 */}
          <rect x="280" y="146" width="40" height="40" fill="#0d9488" fillOpacity="0.38" stroke="#0d9488" strokeWidth="1.2" />
          <text x="280" y="218" fontSize="10.5" fill="currentColor">
            Solomon&apos;s Temple 60×20×30 cu (26.7×8.9×13.4 m)
          </text>

          {/* Reference 50m bar */}
          <line x1="460" y1="168" x2="572" y2="168" stroke="#ef4444" strokeWidth="2.5" />
          <text x="460" y="158" fontSize="10.5" fontWeight="600" fill="currentColor">
            Olympic Pool (50 m ≈ 112 cubits)
          </text>
        </svg>

        <div className="flex flex-wrap gap-3 text-xs">
          <button type="button" onClick={() => onSelectUnitId?.("noahs-ark")} className="font-semibold text-[#9a7623] dark:text-[#d4af63] hover:underline cursor-pointer">
            {locale === "ml" ? "നോഹയുടെ പെട്ടകം" : "Noah’s Ark Dossier"} →
          </button>
          <button type="button" onClick={() => onSelectUnitId?.("tabernacle-dimensions")} className="font-semibold text-[#2563eb] dark:text-[#60a5fa] hover:underline cursor-pointer">
            {locale === "ml" ? "സമാഗമന കൂടാരം" : "Tabernacle Architecture"} →
          </button>
          <button type="button" onClick={() => onSelectUnitId?.("solomons-temple")} className="font-semibold text-[#0d9488] dark:text-[#2dd4bf] hover:underline cursor-pointer">
            {locale === "ml" ? "ശലോമോൻ ആലയം" : "Solomon’s Temple"} →
          </button>
        </div>
      </div>
    );
  }

  if (diagramType === "molten_sea") {
    return (
      <div className="surface-panel rounded-2xl p-5 space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#2563eb] dark:text-[#60a5fa]">
          {locale === "ml" ? "1 രാജാക്കന്മാർ 7:23–26 ജ്യാമിതി വിശകലനം" : "Cross-Section Geometry: 1 Kings 7:23 & 7:26"}
        </p>
        <div className="grid gap-4 sm:grid-cols-2 items-center">
          <svg viewBox="0 0 260 150" role="img" aria-label="Cross section of Solomon's Molten Sea showing inner vs outer circumference" className="w-full h-auto rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f8fafc] dark:bg-[#0d111a]">
            <ellipse cx="130" cy="45" rx="95" ry="22" fill="none" stroke="#b8933c" strokeWidth="7" />
            <ellipse cx="130" cy="45" rx="87" ry="18" fill="#3b82f6" fillOpacity="0.22" stroke="#3b82f6" strokeWidth="1.2" strokeDasharray="3 2" />
            <path d="M 35 48 C 40 122, 220 122, 225 48" fill="none" stroke="#b8933c" strokeWidth="5" />
            <line x1="32" y1="18" x2="228" y2="18" stroke="currentColor" strokeWidth="1" />
            <text x="68" y="13" fontSize="10" fontWeight="600" fill="currentColor">Outer Ø = 10 cubits (4.45 m)</text>
            <text x="68" y="138" fontSize="10" fill="currentColor">Inner C = 9.55 × π = 30.0 cubits</text>
          </svg>
          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>{locale === "ml" ? "പുറം വ്യാസം:" : "Outer Rim:"}</strong> 10 cubits (≈ 4.45 m).
            </p>
            <p>
              <strong>{locale === "ml" ? "ഭിത്തിയുടെ കനം (7:26):" : "Wall Thickness (7:26):"}</strong> 1 handbreadth (~7.4 cm) on each side reduces inner diameter to ~9.67 cubits (or ~9.55 below the flared lily lip).
            </p>
            <p>
              <strong>{locale === "ml" ? "ചുറ്റളവ് (7:23):" : "Resulting Circumference:"}</strong>{" "}
              <span className="font-mono-tabular font-semibold text-[#2563eb] dark:text-[#60a5fa]">
                9.55 × 3.1416 = 30.00 cubits
              </span>
              !
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ship_sounding
  return (
    <div className="surface-panel rounded-2xl p-5 space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#0d9488] dark:text-[#2dd4bf]">
        {locale === "ml" ? "പ്രവൃത്തികൾ 27:28–29 കടൽത്തട്ട് ആഴമളവ്" : "Bathymetric Approach off Malta (Acts 27:28)"}
      </p>
      <svg viewBox="0 0 540 140" role="img" aria-label="Sounding depth profile from 20 fathoms to 15 fathoms" className="w-full h-auto rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#f8fafc] dark:bg-[#0d111a]">
        <line x1="20" y1="30" x2="520" y2="30" stroke="#3b82f6" strokeWidth="2" />
        <path d="M 20 122 L 180 120 L 340 96 L 460 60 L 520 26 L 520 140 L 20 140 Z" fill="#b8933c" fillOpacity="0.22" />
        <line x1="180" y1="30" x2="180" y2="120" stroke="#0d9488" strokeWidth="1.8" strokeDasharray="3 2" />
        <text x="125" y="114" fontSize="10.5" fontWeight="600" fill="currentColor">20 fathoms (36.6 m)</text>
        <line x1="340" y1="30" x2="340" y2="96" stroke="#0d9488" strokeWidth="1.8" strokeDasharray="3 2" />
        <text x="290" y="88" fontSize="10.5" fontWeight="600" fill="currentColor">15 fathoms (27.4 m)</text>
        <text x="395" y="48" fontSize="10" fill="currentColor">4 Stern Anchors</text>
      </svg>
    </div>
  );
}
