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
      { id: "fingerbreadth", labelEn: "Fingerbreadth", labelMl: "വിരൽവീതി", cm: 1.85, note: "1.9 cm · 0.7 in" },
      { id: "handbreadth", labelEn: "Handbreadth (4 fingers)", labelMl: "കൈപ്പടം", cm: 7.42, note: "7.4 cm · 2.9 in" },
      { id: "span", labelEn: "Span (3 palms)", labelMl: "ചാൺ", cm: 22.25, note: "22.3 cm · 8.8 in" },
      { id: "common-cubit", labelEn: "Common Cubit (6 palms)", labelMl: "സാധാരണ മുഴം", cm: 44.5, note: "44.5 cm · 17.5 in" },
      { id: "royal-cubit", labelEn: "Royal Cubit (7 palms)", labelMl: "രാജകീയ മുഴം", cm: 52.0, note: "52.0 cm · 20.5 in" },
      { id: "common-cubit-100", labelEn: "1 Modern Metre (Reference)", labelMl: "1 മീറ്റർ (താരതമ്യത്തിന്)", cm: 100.0, note: "100 cm · 39.4 in" },
    ];
    return (
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
              {locale === "ml" ? "ദൂര താരതമ്യ സ്കെയിൽ" : "Picture the Size"}
            </p>
            <h4 className="font-display text-lg font-semibold text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml"
                ? "ബൈബിൾ നീള അളവുകളും 1 മീറ്ററും"
                : "Bible Lengths Compared to 1 Metre"}
            </h4>
          </div>
          <span className="font-mono-tabular text-xs text-[#6b6257] dark:text-[#a99f92]">
            0 — 100 cm (1 m)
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
                  <span className="font-medium text-[#1b1815] dark:text-[#f4efe6] group-hover:text-[#9a743b] dark:group-hover:text-[#d4b47b] transition-colors">
                    {locale === "ml" ? bar.labelMl : bar.labelEn}
                  </span>
                  <span className="font-mono-tabular tabular-nums text-[#6b6257] dark:text-[#a99f92]">
                    {bar.note}
                  </span>
                </div>
                <div className="h-3 w-full rounded-md bg-[#1b1815]/10 dark:bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    style={{ width: `${bar.cm}%` }}
                    className={`h-full origin-left rounded-md transition-all ${
                      isRef
                        ? "bg-[#6b6257]/55 dark:bg-[#a99f92]/45"
                        : "bg-gradient-to-r from-[#9a743b] to-[#c7a46b] group-hover:brightness-110"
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
      { id: "lepton", nameEn: "Lepton (Widow's Mite)", nameMl: "ലെപ്റ്റോൺ (കാശ്)", ratio: "1/128 day", days: "~4 min work", metal: "1.5 g Bronze" },
      { id: "quadrans", nameEn: "Quadrans", nameMl: "കൊദ്രാന്തസ്", ratio: "1/64 day", days: "~9 min work", metal: "3 g Bronze" },
      { id: "assarion", nameEn: "Assarion", nameMl: "അസ്സാര്യോൻ", ratio: "1/16 day", days: "~37 min work", metal: "10 g Copper" },
      { id: "denarius", nameEn: "Denarius / Drachma", nameMl: "ദീനാർ / ദ്രഹ്മ", ratio: "1 day's wage", days: "1 full day", metal: "3.85 g Silver" },
      { id: "didrachma", nameEn: "Didrachma (Temple Tax)", nameMl: "ദ്വിദ്രഹ്മ", ratio: "2 denarii", days: "2 days' wages", metal: "7.1 g Silver" },
      { id: "stater", nameEn: "Stater / Shekel Coin", nameMl: "സ്റ്റേറ്റർ", ratio: "4 denarii", days: "4 days' wages", metal: "14.1 g Silver" },
      { id: "mina-weight", nameEn: "Mina (100 drachmas)", nameMl: "മ്നാ (100 ദ്രഹ്മ)", ratio: "100 denarii", days: "~3.3 months' pay", metal: "436 g Silver" },
      { id: "talent-money", nameEn: "Silver Talent", nameMl: "വെള്ളി താലന്ത്", ratio: "6,000 denarii", days: "~19 years' pay", metal: "26.2 kg Silver" },
    ];
    return (
      <div className="surface-panel rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
            {locale === "ml" ? "നാണയ താരതമ്യം" : "How Coins Compare"}
          </p>
          <h4 className="font-display text-lg font-semibold text-[#1b1815] dark:text-[#f4efe6]">
            {locale === "ml"
              ? "1 ദീനാർ = 1 ദിവസത്തെ കൂലി"
              : "From Pocket Change to a Fortune (1 Denarius = 1 Day's Pay)"}
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#1b1815]/10 dark:border-white/10 text-[#6b6257] dark:text-[#a99f92]">
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "നാണയം" : "Coin"}</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "മൂല്യം" : "Relative Value"}</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "തൊഴിൽ സമയം" : "Work Equivalent"}</th>
                <th className="py-2 font-semibold">{locale === "ml" ? "ഭാരം" : "Metal"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1b1815]/8 dark:divide-white/8">
              {coins.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => onSelectUnitId?.(c.id)}
                  className="hover:bg-[#9a743b]/8 dark:hover:bg-white/[0.04] cursor-pointer transition-colors"
                >
                  <td className="py-2 pr-3 font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                    {locale === "ml" ? c.nameMl : c.nameEn}
                  </td>
                  <td className="py-2 pr-3 font-mono-tabular tabular-nums text-[#1b1815] dark:text-[#f4efe6]">{c.ratio}</td>
                  <td className="py-2 pr-3 font-mono-tabular tabular-nums text-[#3a332b] dark:text-[#d6cec2]">{c.days}</td>
                  <td className="py-2 font-mono-tabular tabular-nums text-[#6b6257] dark:text-[#a99f92]">{c.metal}</td>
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
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
              {locale === "ml" ? "ബൈബിൾ സമയം" : "Day & Night Clock"}
            </p>
            <h4 className="font-display text-lg font-semibold text-[#1b1815] dark:text-[#f4efe6]">
              {locale === "ml" ? "ഏത് സമയവും തിരഞ്ഞെടുത്ത് കാണുക" : "Tap Any Bible Time to See Today's Clock Time"}
            </h4>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b]">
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
                    ? "border-[#9a743b] bg-[#9a743b]/15 dark:border-[#d4b47b] dark:bg-[#d4b47b]/18 text-[#1b1815] dark:text-[#f4efe6]"
                    : isDay
                    ? "border-[#9a743b]/20 bg-[#9a743b]/[0.06] text-[#3a332b] dark:text-[#d6cec2] hover:border-[#9a743b]/45"
                    : "border-[#1b1815]/15 dark:border-white/15 bg-[#1b1815]/[0.05] dark:bg-white/[0.04] text-[#3a332b] dark:text-[#d6cec2] hover:border-[#9a743b]/45"
                }`}
              >
                <p className="font-mono-tabular text-[10px] font-semibold text-[#6b6257] dark:text-[#a99f92]">
                  {isDay ? (locale === "ml" ? "പകൽ" : "DAY") : locale === "ml" ? "രാത്രി" : "NIGHT"}
                </p>
                <p className="text-[11px] font-semibold leading-tight mt-0.5 truncate">
                  {locale === "ml" ? slot.periodMl : slot.periodEn}
                </p>
                <p className="font-mono-tabular text-[10px] text-[#9a743b] dark:text-[#d4b47b] mt-1 truncate">
                  {slot.modernTime}
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] p-4 grid gap-3 sm:grid-cols-3 text-xs">
          <div>
            <p className="text-[11px] font-semibold text-[#6b6257] dark:text-[#a99f92]">
              {locale === "ml" ? "ഇന്നത്തെ സമയം" : "Today's Clock Time"}
            </p>
            <p className="font-mono-tabular text-sm font-semibold text-[#1b1815] dark:text-[#f4efe6] mt-0.5">
              {active.modernTime}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6b6257] dark:text-[#a99f92]">
              {locale === "ml" ? "യഹൂദ / റോമൻ ക്രമം" : "OT vs. NT Name"}
            </p>
            <p className="text-[#3a332b] dark:text-[#d6cec2] mt-0.5">
              {active.jewishDaytimeOrOt} · {active.romanOrNt}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#6b6257] dark:text-[#a99f92]">
              {locale === "ml" ? "വേദപുസ്തക സംഭവങ്ങൾ" : "What Happened Then"}
            </p>
            <p className="text-[#3a332b] dark:text-[#d6cec2] mt-0.5 leading-relaxed">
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
            {locale === "ml" ? "12 എബ്രായ മാസങ്ങൾ" : "Hebrew Calendar Months"}
          </p>
          <h4 className="font-display text-lg font-semibold text-[#1b1815] dark:text-[#f4efe6]">
            {locale === "ml"
              ? "ബൈബിൾ മാസങ്ങളും ഇന്നത്തെ മാസങ്ങളും"
              : "How Bible Months Match Our Modern Year"}
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#1b1815]/10 dark:border-white/10 text-[#6b6257] dark:text-[#a99f92]">
                <th className="py-2 pr-2 font-semibold">#</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "മാസം" : "Month"}</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "ഇന്നത്തെ മാസം" : "Modern Season"}</th>
                <th className="py-2 pr-3 font-semibold">{locale === "ml" ? "കാലാവസ്ഥ" : "Harvest / Weather"}</th>
                <th className="py-2 font-semibold">{locale === "ml" ? "ഉത്സവങ്ങൾ" : "Feasts & Events"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1b1815]/8 dark:divide-white/8">
              {HEBREW_CALENDAR_MONTHS.map((m) => (
                <tr key={m.nameEn} className="hover:bg-[#9a743b]/6 dark:hover:bg-white/[0.03]">
                  <td className="py-2 pr-2 font-mono-tabular tabular-nums text-[#6b6257] dark:text-[#a99f92]">
                    {m.sacredOrder}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-[#1b1815] dark:text-[#f4efe6] whitespace-nowrap">
                    {locale === "ml" ? m.nameMl : m.nameEn}{" "}
                    <span className="text-[11px] font-normal text-[#8e8477]">{m.hebrew}</span>
                  </td>
                  <td className="py-2 pr-3 font-mono-tabular text-[#9a743b] dark:text-[#d4b47b] whitespace-nowrap">
                    {m.gregorianOverlap}
                  </td>
                  <td className="py-2 pr-3 text-[#6b6257] dark:text-[#b7ada0]">
                    {locale === "ml" ? m.seasonMl : m.seasonEn}
                  </td>
                  <td className="py-2 text-[#3a332b] dark:text-[#d6cec2]">
                    {locale === "ml" ? m.festivalsAndEventsMl : m.festivalsAndEventsEn}{" "}
                    <span className="font-mono-tabular text-[11px] text-[#8e8477]">({m.scriptureRef})</span>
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
      { id: "log", nameEn: "Log (Liquid)", nameMl: "ലോദ്", liters: 0.306, ratio: "~1 cup", pct: 4 },
      { id: "cab", nameEn: "Cab (Dry)", nameMl: "കാബ്", liters: 1.22, ratio: "1.2 L", pct: 9 },
      { id: "omer", nameEn: "Omer (Manna)", nameMl: "ഓമെർ", liters: 2.2, ratio: "2.2 L bottle", pct: 15 },
      { id: "hin", nameEn: "Hin (Liquid)", nameMl: "ഹീൻ", liters: 3.67, ratio: "~1 US gallon", pct: 23 },
      { id: "seah", nameEn: "Seah (Dry)", nameMl: "സേയ", liters: 7.33, ratio: "7.3 L", pct: 37 },
      { id: "ephah", nameEn: "Ephah / Bath", nameMl: "ഏഫാ / ബാത്ത്", liters: 22.0, ratio: "22 L bucket", pct: 64 },
      { id: "metretes", nameEn: "Cana Water Jar", nameMl: "കാനാ ഭരണി", liters: 39.4, ratio: "~39 L", pct: 78 },
      { id: "homer-kor", nameEn: "Homer / Kor", nameMl: "ഹോമെർ / കോർ", liters: 220.0, ratio: "220 L drum", pct: 100 },
    ];
    return (
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
            {locale === "ml" ? "പാത്രങ്ങളുടെ അളവ്" : "Jar & Basket Sizes"}
          </p>
          <h4 className="font-display text-lg font-semibold text-[#1b1815] dark:text-[#f4efe6]">
            {locale === "ml"
              ? "ചെറിയ കപ്പ് മുതൽ വലിയ ഭരണി വരെ (ലിറ്ററിൽ)"
              : "From a Small Cup to a Full Drum (Litres)"}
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
                <span className="font-semibold text-[#1b1815] dark:text-[#f4efe6] group-hover:text-[#9a743b] dark:group-hover:text-[#d4b47b] transition-colors">
                  {locale === "ml" ? v.nameMl : v.nameEn}
                </span>
                <span className="font-mono-tabular tabular-nums text-[#6b6257] dark:text-[#a99f92]">
                  {v.liters < 1 ? `${Math.round(v.liters * 1000)} mL` : `${v.liters} L`} · {v.ratio}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-md bg-[#1b1815]/10 dark:bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  style={{ width: `${v.pct}%` }}
                  className="h-full origin-left rounded-md bg-gradient-to-r from-[#9a743b] to-[#c7a46b] group-hover:brightness-110 transition-all"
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
            {locale === "ml" ? "നിർമ്മിതികളുടെ വലിപ്പം" : "Buildings Side by Side"}
          </p>
          <h4 className="font-display text-lg font-semibold text-[#1b1815] dark:text-[#f4efe6]">
            {locale === "ml"
              ? "നോഹയുടെ പെട്ടകം · കൂടാരം · ശലോമോൻ ആലയം"
              : "Noah’s Ark vs. Tabernacle Court vs. Solomon’s Temple"}
          </h4>
        </div>

        <svg
          viewBox="0 0 680 230"
          role="img"
          aria-label="Scale architectural comparison of Noah's Ark, Tabernacle Courtyard, and Solomon's Temple"
          className="w-full h-auto rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#faf7f2] dark:bg-[#161310]"
        >
          <line x1="20" y1="205" x2="660" y2="205" stroke="currentColor" strokeOpacity="0.18" />
          <rect x="40" y="22" width="600" height="100" rx="4" fill="#c7a46b" fillOpacity="0.2" stroke="#9a743b" strokeWidth="1.5" />
          <text x="52" y="42" fontSize="12" fontWeight="600" fill="currentColor">
            Noah&apos;s Ark — 133.5 × 22.3 × 13.4 m (longer than a soccer field)
          </text>
          <text x="52" y="60" fontSize="11" fill="currentColor" opacity="0.72">
            300 × 50 × 30 cubits · 3 decks
          </text>

          <rect x="40" y="136" width="200" height="60" rx="3" fill="#2f6f5e" fillOpacity="0.14" stroke="#2f6f5e" strokeWidth="1.5" strokeDasharray="4 2" />
          <rect x="75" y="156" width="60" height="20" rx="2" fill="#2f6f5e" fillOpacity="0.45" stroke="#2f6f5e" strokeWidth="1.2" />
          <text x="40" y="218" fontSize="10.5" fill="currentColor">
            Tabernacle Court (44.5 × 22.3 m) · Tent
          </text>

          <rect x="280" y="146" width="120" height="40" rx="2" fill="#9a743b" fillOpacity="0.22" stroke="#9a743b" strokeWidth="1.5" />
          <rect x="280" y="146" width="40" height="40" fill="#9a743b" fillOpacity="0.4" stroke="#9a743b" strokeWidth="1.2" />
          <text x="280" y="218" fontSize="10.5" fill="currentColor">
            Solomon&apos;s Temple (26.7 × 8.9 m)
          </text>

          <line x1="460" y1="168" x2="572" y2="168" stroke="#a6462b" strokeWidth="2.5" />
          <text x="460" y="158" fontSize="10.5" fontWeight="600" fill="currentColor">
            Olympic Pool (50 m)
          </text>
        </svg>

        <div className="flex flex-wrap gap-3 text-xs">
          <button type="button" onClick={() => onSelectUnitId?.("noahs-ark")} className="font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer">
            {locale === "ml" ? "നോഹയുടെ പെട്ടകം" : "Noah’s Ark"} →
          </button>
          <button type="button" onClick={() => onSelectUnitId?.("tabernacle-dimensions")} className="font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer">
            {locale === "ml" ? "സമാഗമന കൂടാരം" : "Tabernacle"} →
          </button>
          <button type="button" onClick={() => onSelectUnitId?.("solomons-temple")} className="font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer">
            {locale === "ml" ? "ശലോമോൻ ആലയം" : "Solomon’s Temple"} →
          </button>
        </div>
      </div>
    );
  }

  if (diagramType === "molten_sea") {
    return (
      <div className="surface-panel rounded-2xl p-5 space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
          {locale === "ml" ? "1 രാജാക്കന്മാർ 7:23–26 ചെമ്പുതൊട്ടി" : "Solomon's Bronze Basin (1 Kings 7:23)"}
        </p>
        <div className="grid gap-4 sm:grid-cols-2 items-center">
          <svg viewBox="0 0 260 150" role="img" aria-label="Cross section of Solomon's Molten Sea showing inner vs outer circumference" className="w-full h-auto rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#faf7f2] dark:bg-[#161310]">
            <ellipse cx="130" cy="45" rx="95" ry="22" fill="none" stroke="#9a743b" strokeWidth="7" />
            <ellipse cx="130" cy="45" rx="87" ry="18" fill="#2f6f5e" fillOpacity="0.22" stroke="#2f6f5e" strokeWidth="1.2" strokeDasharray="3 2" />
            <path d="M 35 48 C 40 122, 220 122, 225 48" fill="none" stroke="#9a743b" strokeWidth="5" />
            <line x1="32" y1="18" x2="228" y2="18" stroke="currentColor" strokeWidth="1" />
            <text x="68" y="13" fontSize="10" fontWeight="600" fill="currentColor">Width = 4.45 m (10 cubits)</text>
            <text x="64" y="138" fontSize="10" fill="currentColor">Around = 13.35 m (30 cubits)</text>
          </svg>
          <div className="space-y-2 text-xs text-[#3a332b] dark:text-[#d6cec2] leading-relaxed">
            <p>
              <strong>{locale === "ml" ? "പുറം വീതി:" : "Width across:"}</strong> 10 cubits (≈ 4.45 m / 14.6 ft).
            </p>
            <p>
              <strong>{locale === "ml" ? "ഭിത്തി കനം:" : "Rim thickness:"}</strong> 1 handbreadth (~7.4 cm) on each side, explaining why the inner measurement is 30 cubits around.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ship_sounding
  return (
    <div className="surface-panel rounded-2xl p-5 space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
        {locale === "ml" ? "പ്രവൃത്തികൾ 27:28 കടൽ ആഴമളവ്" : "Water Depth in Paul's Shipwreck (Acts 27:28)"}
      </p>
      <svg viewBox="0 0 540 140" role="img" aria-label="Sounding depth profile from 20 fathoms to 15 fathoms" className="w-full h-auto rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#faf7f2] dark:bg-[#161310]">
        <line x1="20" y1="30" x2="520" y2="30" stroke="#2f6f5e" strokeWidth="2" />
        <path d="M 20 122 L 180 120 L 340 96 L 460 60 L 520 26 L 520 140 L 20 140 Z" fill="#9a743b" fillOpacity="0.22" />
        <line x1="180" y1="30" x2="180" y2="120" stroke="#9a743b" strokeWidth="1.8" strokeDasharray="3 2" />
        <text x="125" y="114" fontSize="10.5" fontWeight="600" fill="currentColor">20 fathoms (36.6 m)</text>
        <line x1="340" y1="30" x2="340" y2="96" stroke="#9a743b" strokeWidth="1.8" strokeDasharray="3 2" />
        <text x="290" y="88" fontSize="10.5" fontWeight="600" fill="currentColor">15 fathoms (27.4 m)</text>
        <text x="395" y="48" fontSize="10" fill="currentColor">4 Anchors</text>
      </svg>
    </div>
  );
}
