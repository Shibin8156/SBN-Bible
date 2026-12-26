import { ArrowRight, BookOpen, FileText, Loader2, Music } from "lucide-react";
import type { Locale } from "../../types/bible";

export interface QuickScriptureStarter {
  ref: string;
  labelEn: string;
  labelMl: string;
  themeEn: string;
  themeMl: string;
}

export const QUICK_SCRIPTURE_STARTERS: QuickScriptureStarter[] = [
  {
    ref: "Psalm 23:1-4",
    labelEn: "Psalm 23",
    labelMl: "സങ്കീ. 23",
    themeEn: "The Lord is my shepherd",
    themeMl: "യഹോവ എന്റെ ഇടയൻ",
  },
  {
    ref: "John 3:16",
    labelEn: "John 3:16",
    labelMl: "യോഹ. 3:16",
    themeEn: "For God so loved",
    themeMl: "ദൈവം ലോകത്തെ സ്നേഹിച്ചു",
  },
  {
    ref: "Romans 8:28",
    labelEn: "Romans 8:28",
    labelMl: "റോമർ 8:28",
    themeEn: "All things work for good",
    themeMl: "സകലവും നന്മയ്ക്കായി",
  },
  {
    ref: "Isaiah 40:31",
    labelEn: "Isaiah 40:31",
    labelMl: "യെശ. 40:31",
    themeEn: "Renew their strength",
    themeMl: "പുതിയ ശക്തി പ്രാപിക്കും",
  },
  {
    ref: "Philippians 4:13",
    labelEn: "Philippians 4:13",
    labelMl: "ഫിലി. 4:13",
    themeEn: "Strength in Christ",
    themeMl: "എന്നെ ശക്തനാക്കുന്നവൻ",
  },
];

interface SbnLiveLaunchpadProps {
  locale: Locale;
  loadingRef: string | null;
  onOpenBible: () => void;
  onOpenSongs: () => void;
  onOpenNotes: () => void;
  onQuickProjectRef: (ref: string) => void;
}

export function SbnLiveLaunchpad({
  locale,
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
      meta: isMl ? "66 പുസ്തകങ്ങൾ · EN & ML" : "66 Books · EN, ML & Manglish",
      desc: isMl
        ? "വാക്കുകൾ, മംഗ്ലീഷ് അല്ലെങ്കിൽ അധ്യായങ്ങൾ വേഗത്തിൽ തിരഞ്ഞ് ലൈവ് ആക്കുക."
        : "Instant chapter navigation and Manglish keyword search across all 66 books.",
      action: isMl ? "ബൈബിൾ തുറക്കുക" : "Open Bible",
      Icon: BookOpen,
      onClick: onOpenBible,
      primary: true,
    },
    {
      id: "songs",
      title: isMl ? "ഗാനങ്ങൾ പ്രൊജക്ട്" : "Project Songs",
      meta: isMl ? "4,936 ഗാനങ്ങൾ · ക്രിസ്തീയ ശേഖരം" : "4,936 Songs · Dual Script",
      desc: isMl
        ? "മലയാളം, സൺഡേ സ്കൂൾ, ഇംഗ്ലീഷ് ഗാനങ്ങൾ വരികളോടെ സ്ക്രീനിലേക്ക് അയയ്ക്കുക."
        : "Search Malayalam, Sunday School, and English lyrics or add custom songs.",
      action: isMl ? "ഗാനങ്ങൾ തുറക്കുക" : "Open Songs",
      Icon: Music,
      onClick: onOpenSongs,
      primary: false,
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
      primary: false,
    },
  ];

  return (
    <div
      data-testid="sbn-live-empty-cues"
      className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto flex flex-col px-2 py-4 sm:px-7 sm:py-8 gap-6"
    >
      {/* Calm Header */}
      <div className="space-y-1.5 max-w-xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4b47b]">
          {isMl ? "SBN ലൈവ് സ്റ്റുഡിയോ" : "SBN Live Studio"}
        </p>
        <h3 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-[#f5f2eb] text-balance">
          {isMl
            ? "ഇന്ന് എന്താണ് പ്രൊജക്ട് ചെയ്യേണ്ടത്?"
            : "Ready for Worship Projection"}
        </h3>
        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
          {isMl
            ? "ഒരു ബൈബിൾ ഭാഗമോ ഗാനമോ തിരഞ്ഞെടുക്കൂ. ഇപ്പോൾ Audience സ്ക്രീനിൽ ചർച്ച് ലോഗോ കാണിക്കുന്നു."
            : "Choose a Scripture reading, Worship Song, or liturgy slide to go live. Your audience screen currently displays the welcome logo."}
        </p>
      </div>

      {/* 3 Clean Action Cards (Single Elevation, Hairline Borders) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {cards.map(({ id, title, meta, desc, action, Icon, onClick, primary }) => (
          <button
            key={id}
            type="button"
            data-testid={`sbn-launchpad-${id}-btn`}
            onClick={onClick}
            className={`group flex flex-col justify-between gap-4 rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4b47b] ${
              primary
                ? "border-[#d4b47b]/40 bg-[#1a1611] hover:border-[#d4b47b]/80 hover:bg-[#201b14]"
                : "border-white/[0.08] bg-[#16161a] hover:border-white/20 hover:bg-[#1c1c22]"
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                    primary
                      ? "border-[#d4b47b]/35 bg-[#d4b47b]/15 text-[#d4b47b]"
                      : "border-white/[0.08] bg-white/[0.04] text-zinc-200 group-hover:text-[#d4b47b]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <ArrowRight
                  className="h-4 w-4 text-zinc-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#d4b47b]"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1">
                <h4 className="font-display text-sm sm:text-base font-semibold text-[#f5f2eb]">
                  {title}
                </h4>
                <p className="font-mono-tabular text-[11px] text-zinc-400">{meta}</p>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">{desc}</p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                primary ? "text-[#d4b47b]" : "text-zinc-200 group-hover:text-[#d4b47b]"
              }`}
            >
              <span>{action}</span>
            </span>
          </button>
        ))}
      </div>

      {/* 1-Click Quick Scripture Starters */}
      <div className="border-t border-white/[0.07] pt-4 space-y-2.5">
        <p className="text-[11px] font-medium text-zinc-400">
          {isMl ? "ഒറ്റ ക്ലിക്കിൽ പ്രൊജക്ട് ചെയ്യാം:" : "Quick Go-Live Scripture"}
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_SCRIPTURE_STARTERS.map((starter) => {
            const isLoading = loadingRef === starter.ref;
            return (
              <button
                key={starter.ref}
                type="button"
                disabled={loadingRef !== null}
                onClick={() => onQuickProjectRef(starter.ref)}
                className="group inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-left text-xs hover:border-[#d4b47b]/55 hover:bg-[#d4b47b]/10 disabled:opacity-50 cursor-pointer transition-colors"
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#d4b47b]" aria-hidden="true" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5 text-[#d4b47b]/80 group-hover:text-[#d4b47b]" aria-hidden="true" />
                )}
                <span className="font-semibold text-[#f5f2eb] whitespace-nowrap">
                  {isMl ? starter.labelMl : starter.labelEn}
                </span>
                <span className="hidden sm:inline text-zinc-500 whitespace-nowrap">
                  · {isMl ? starter.themeMl : starter.themeEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
