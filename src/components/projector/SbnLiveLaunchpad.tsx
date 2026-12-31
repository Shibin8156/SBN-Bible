import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  FileText,
  Layers,
  Loader2,
  Monitor,
  Music,
  Radio,
  Sparkles,
  Zap,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import stageHorizonImg from "../../assets/images/projector_home_stage_horizon_1798376735523.jpg";
import sanctuaryStageImg from "../../assets/images/sbn_live_sanctuary_stage_1798364058719.jpg";
import songsBackdropImg from "../../assets/images/songs_sanctuary_backdrop_1798267968074.jpg";
import boothConsoleImg from "../../assets/images/sbn_live_booth_console_1798364059488.jpg";

export interface QuickScriptureStarter {
  ref: string;
  labelEn: string;
  labelMl: string;
  themeEn: string;
  themeMl: string;
  accentClass: string;
}

export const QUICK_SCRIPTURE_STARTERS: QuickScriptureStarter[] = [
  {
    ref: "Psalm 23:1-4",
    labelEn: "Psalm 23",
    labelMl: "സങ്കീ. 23",
    themeEn: "The Lord is my shepherd",
    themeMl: "യഹോവ എന്റെ ഇടയൻ",
    accentClass: "border-emerald-400/25 bg-emerald-500/[0.08] hover:border-emerald-400/65 hover:bg-emerald-500/[0.15]",
  },
  {
    ref: "John 3:16",
    labelEn: "John 3:16",
    labelMl: "യോഹ. 3:16",
    themeEn: "For God so loved",
    themeMl: "ദൈവം ലോകത്തെ സ്നേഹിച്ചു",
    accentClass: "border-[#d4b47b]/30 bg-[#d4b47b]/[0.09] hover:border-[#d4b47b]/75 hover:bg-[#d4b47b]/[0.16]",
  },
  {
    ref: "Romans 8:28",
    labelEn: "Romans 8:28",
    labelMl: "റോമർ 8:28",
    themeEn: "All things work for good",
    themeMl: "സകലവും നന്മയ്ക്കായി",
    accentClass: "border-sky-400/25 bg-sky-500/[0.08] hover:border-sky-400/65 hover:bg-sky-500/[0.15]",
  },
  {
    ref: "Isaiah 40:31",
    labelEn: "Isaiah 40:31",
    labelMl: "യെശ. 40:31",
    themeEn: "Renew their strength",
    themeMl: "പുതിയ ശക്തി പ്രാപിക്കും",
    accentClass: "border-violet-400/25 bg-violet-500/[0.08] hover:border-violet-400/65 hover:bg-violet-500/[0.15]",
  },
  {
    ref: "Philippians 4:13",
    labelEn: "Philippians 4:13",
    labelMl: "ഫിലി. 4:13",
    themeEn: "Strength in Christ",
    themeMl: "എന്നെ ശക്തനാക്കുന്നവൻ",
    accentClass: "border-amber-400/25 bg-amber-500/[0.08] hover:border-amber-400/65 hover:bg-amber-500/[0.15]",
  },
];

interface SbnLiveLaunchpadProps {
  locale: Locale;
  isLight?: boolean;
  loadingRef: string | null;
  onOpenBible: () => void;
  onOpenSongs: () => void;
  onOpenNotes: () => void;
  onQuickProjectRef: (ref: string) => void;
}

export function SbnLiveLaunchpad({
  locale,
  isLight = false,
  loadingRef,
  onOpenBible,
  onOpenSongs,
  onOpenNotes,
  onQuickProjectRef,
}: SbnLiveLaunchpadProps) {
  const isMl = locale === "ml";

  const cards = [
    {
      id: "bible",
      title: isMl ? "ബൈബിൾ പ്രൊജക്ട്" : "Project Bible",
      meta: isMl ? "66 പുസ്തകങ്ങൾ · EN & ML" : "66 Books · Dual Script",
      desc: isMl
        ? "വാക്കുകൾ, മംഗ്ലീഷ് അല്ലെങ്കിൽ അധ്യായങ്ങൾ വേഗത്തിൽ തിരഞ്ഞ് ലൈവ് ആക്കുക."
        : "Instant chapter navigation, parallel versions, and Manglish search across all 66 books.",
      action: isMl ? "ബൈബിൾ തുറക്കുക" : "Open Bible",
      Icon: BookOpen,
      onClick: onOpenBible,
      image: sanctuaryStageImg,
      imageAlt: "Warm sunlit sanctuary stage ready for scripture projection",
      ringClass: isLight
        ? "border-amber-600/30 hover:border-amber-600/75 bg-white shadow-sm"
        : "border-[#d4b47b]/35 hover:border-[#d4b47b]/85",
      iconWrapClass: isLight
        ? "bg-amber-500/15 border-amber-600/35 text-amber-800"
        : "bg-[#d4b47b]/20 border-[#d4b47b]/45 text-[#f0d8a8]",
      metaClass: isLight ? "text-amber-800" : "text-[#e9cd96]",
      actionClass: isLight ? "text-amber-800" : "text-[#f0d8a8]",
      scrimClass: isLight
        ? "from-white/95 via-white/88 to-[#fffaf0]/75"
        : "from-[#17120c]/95 via-[#14100b]/82 to-[#0d0b09]/55",
      glowClass: isLight
        ? "from-amber-400/15 via-transparent to-transparent"
        : "from-[#d4b47b]/20 via-transparent to-transparent",
    },
    {
      id: "songs",
      title: isMl ? "ഗാനങ്ങൾ പ്രൊജക്ട്" : "Project Songs",
      meta: isMl ? "4,936 ഗാനങ്ങൾ · ക്രിസ്തീയ ശേഖരം" : "4,936 Songs · Worship Library",
      desc: isMl
        ? "മലയാളം, സൺഡേ സ്കൂൾ, ഇംഗ്ലീഷ് ഗാനങ്ങൾ വരികളോടെ സ്ക്രീനിലേക്ക് അയയ്ക്കുക."
        : "Search Malayalam, Sunday School, and English lyrics or build custom worship slides.",
      action: isMl ? "ഗാനങ്ങൾ തുറക്കുക" : "Open Songs",
      Icon: Music,
      onClick: onOpenSongs,
      image: songsBackdropImg,
      imageAlt: "Worship sanctuary lighting backdrop for song lyrics",
      ringClass: isLight
        ? "border-sky-600/30 hover:border-sky-600/75 bg-white shadow-sm"
        : "border-sky-400/30 hover:border-sky-400/80",
      iconWrapClass: isLight
        ? "bg-sky-500/15 border-sky-600/35 text-sky-800"
        : "bg-sky-500/20 border-sky-400/45 text-sky-300",
      metaClass: isLight ? "text-sky-700" : "text-sky-300/95",
      actionClass: isLight ? "text-sky-700" : "text-sky-200",
      scrimClass: isLight
        ? "from-white/95 via-white/88 to-[#f0f7ff]/75"
        : "from-[#09131f]/95 via-[#0a1421]/82 to-[#080f18]/55",
      glowClass: isLight
        ? "from-sky-400/15 via-transparent to-transparent"
        : "from-sky-400/20 via-transparent to-transparent",
    },
    {
      id: "notes",
      title: isMl ? "സ്റ്റേജ് കുറിപ്പുകൾ" : "Notes & Liturgy",
      meta: isMl ? "ടെംപ്ലേറ്റുകൾ · വിസ്പർ" : "Templates · Stage Whisper",
      desc: isMl
        ? "പ്രാർത്ഥനാ ക്രമങ്ങൾ, അറിയിപ്പുകൾ, സ്റ്റേജിനായുള്ള സ്വകാര്യ സന്ദേശങ്ങൾ."
        : "One-click bilingual liturgy slides, announcements, and private stage cues.",
      action: isMl ? "കുറിപ്പുകൾ തുറക്കുക" : "Open Notes",
      Icon: FileText,
      onClick: onOpenNotes,
      image: boothConsoleImg,
      imageAlt: "Live broadcast booth control console illuminated in amber and violet",
      ringClass: isLight
        ? "border-violet-600/25 hover:border-violet-600/70 bg-white shadow-sm"
        : "border-amber-400/30 hover:border-amber-400/80",
      iconWrapClass: isLight
        ? "bg-violet-500/15 border-violet-600/35 text-violet-800"
        : "bg-amber-500/20 border-amber-400/45 text-amber-300",
      metaClass: isLight ? "text-violet-700" : "text-amber-300/95",
      actionClass: isLight ? "text-violet-700" : "text-amber-200",
      scrimClass: isLight
        ? "from-white/95 via-white/88 to-[#f7f4ff]/75"
        : "from-[#171109]/95 via-[#18120c]/82 to-[#100c08]/55",
      glowClass: isLight
        ? "from-violet-400/15 via-transparent to-transparent"
        : "from-amber-400/20 via-transparent to-transparent",
    },
  ];

  const stats = [
    { label: isMl ? "ബൈബിൾ" : "66 Books", Icon: BookOpen, tone: "text-[#e9cd96]" },
    { label: isMl ? "ഗാനങ്ങൾ" : "4,936 Songs", Icon: Music, tone: "text-sky-300" },
    { label: isMl ? "4 സ്ക്രീൻ" : "4 Live Views", Icon: Monitor, tone: "text-emerald-300" },
    { label: isMl ? "OBS കീ" : "OBS & Remote", Icon: Radio, tone: "text-violet-300" },
  ];

  return (
    <div
      data-testid="sbn-live-empty-cues"
      className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto flex flex-col gap-4 sm:gap-5 px-1 py-1 sm:px-3 sm:py-2"
    >
      {/* Cinematic Stage Horizon Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={`relative overflow-hidden rounded-2xl border min-h-[146px] flex flex-col justify-between p-4 sm:p-6 ${
          isLight
            ? "border-slate-300/80 bg-white shadow-sm"
            : "border-white/[0.12] bg-[#0b0e15]"
        }`}
      >
        <img
          src={stageHorizonImg}
          alt="Wide worship sanctuary stage glowing with golden and sapphire beams"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover explore-ken-burns ${
            isLight ? "opacity-18" : "opacity-55"
          }`}
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-r ${
            isLight
              ? "from-white/95 via-[#F8FAFC]/88 to-[#EEF4FF]/70"
              : "from-[#07090e]/95 via-[#0a0f18]/80 to-[#0e1320]/45"
          }`}
        />
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            isLight
              ? "bg-[radial-gradient(ellipse_at_85%_20%,rgba(59,130,246,0.14),transparent_55%),radial-gradient(ellipse_at_20%_85%,rgba(217,150,42,0.15),transparent_55%)]"
              : "bg-[radial-gradient(ellipse_at_85%_20%,rgba(56,189,248,0.22),transparent_55%),radial-gradient(ellipse_at_20%_85%,rgba(212,180,123,0.24),transparent_55%)]"
          }`}
        />

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f0d8a8]">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>{isMl ? "SBN ലൈവ് സ്റ്റുഡിയോ" : "SBN Live Broadcast Studio"}</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl lg:text-[1.75rem] font-bold tracking-tight text-white text-balance">
              {isMl
                ? "ഇന്ന് എന്താണ് പ്രൊജക്ട് ചെയ്യേണ്ടത്?"
                : "Ready for Worship Projection"}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-200/85 leading-relaxed">
              {isMl
                ? "ഒരു ബൈബിൾ ഭാഗമോ ഗാനമോ തിരഞ്ഞെടുക്കൂ. Audience സ്ക്രീനിൽ ഇപ്പോൾ ചർച്ച് ലോഗോ കാണിക്കുന്നു."
                : "Choose a Scripture reading, Worship Song, or liturgy slide to go live instantly across every screen."}
            </p>
          </div>

          <div className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-[#081510]/85 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 shrink-0">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? "ലോഗോ മോഡ്" : "Logo Standby"}</span>
          </div>
        </div>

        <div className="relative z-10 mt-4 pt-3 border-t border-white/[0.12] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold">
          {stats.map(({ label, Icon, tone }) => (
            <span key={label} className={`inline-flex items-center gap-1.5 ${tone}`}>
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular whitespace-nowrap">{label}</span>
            </span>
          ))}
        </div>
      </motion.div>

      {/* 3 Vibrant Photo-Backed Interactive Launch Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {cards.map(
          (
            {
              id,
              title,
              meta,
              desc,
              action,
              Icon,
              onClick,
              image,
              imageAlt,
              ringClass,
              iconWrapClass,
              metaClass,
              actionClass,
              scrimClass,
              glowClass,
            },
            idx
          ) => (
            <motion.button
              key={id}
              type="button"
              data-testid={`sbn-launchpad-${id}-btn`}
              onClick={onClick}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.06 * (idx + 1), ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.985 }}
              className={`group relative overflow-hidden flex flex-col justify-between gap-4 rounded-2xl border p-4 text-left transition-colors duration-200 cursor-pointer explore-card-sheen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4b47b] ${ringClass}`}
            >
              <img
                src={image}
                alt={imageAlt}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
                  isLight ? "opacity-16 group-hover:opacity-24" : "opacity-40 group-hover:opacity-55"
                }`}
              />
              <div
                aria-hidden="true"
                className={`absolute inset-0 bg-gradient-to-t ${scrimClass}`}
              />
              <div
                aria-hidden="true"
                className={`absolute inset-0 bg-gradient-to-br ${glowClass} opacity-70`}
              />

              <div className="relative z-10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm ${iconWrapClass}`}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-200 group-hover:translate-x-0.5 ${
                      isLight
                        ? "border-slate-300 bg-slate-100/90 text-slate-700 group-hover:bg-slate-200"
                        : "border-white/[0.15] bg-white/[0.06] text-white/80 group-hover:bg-white/[0.14]"
                    }`}
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-display text-base font-bold text-white">{title}</h4>
                  <p className={`font-mono-tabular text-[11px] font-medium ${metaClass}`}>
                    {meta}
                  </p>
                </div>
                <p className="text-xs text-zinc-200/80 leading-relaxed">{desc}</p>
              </div>

              <span
                className={`relative z-10 inline-flex items-center gap-1.5 text-xs font-bold ${actionClass}`}
              >
                <span>{action}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </motion.button>
          )
        )}
      </div>

      {/* Color-Coded 1-Click Quick Scripture Starters */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c1018]/80 p-3.5 sm:p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-300">
          <Zap className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>
            {isMl ? "ഒറ്റ ക്ലിക്കിൽ പ്രൊജക്ട് ചെയ്യാം" : "Quick Go-Live Scripture"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK_SCRIPTURE_STARTERS.map((starter) => {
            const isLoading = loadingRef === starter.ref;
            return (
              <motion.button
                key={starter.ref}
                type="button"
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.97 }}
                disabled={loadingRef !== null}
                onClick={() => onQuickProjectRef(starter.ref)}
                className={`group inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs disabled:opacity-50 cursor-pointer transition-colors ${starter.accentClass}`}
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#f0d8a8]" aria-hidden="true" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5 text-white/85 group-hover:text-white" aria-hidden="true" />
                )}
                <span className="font-bold text-white whitespace-nowrap">
                  {isMl ? starter.labelMl : starter.labelEn}
                </span>
                <span className="hidden sm:inline text-zinc-300/80 whitespace-nowrap">
                  · {isMl ? starter.themeMl : starter.themeEn}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
