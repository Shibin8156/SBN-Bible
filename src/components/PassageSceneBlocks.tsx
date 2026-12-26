import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, EyeOff, ImageIcon, Maximize2, X } from "lucide-react";
import type { Locale } from "../types/bible";
import type { BookCategoryTheme } from "../lib/bible-themes";
import type { PassageScene } from "../lib/passage-scenes";
import { getPassageSceneImageUrl } from "./passage-scene-assets";

interface ChapterVisualBannerProps {
  locale: Locale;
  bookName: string;
  chapter: number;
  scenes: PassageScene[];
  showScenes: boolean;
  onToggleShowScenes: () => void;
  onJumpToScene: (scene: PassageScene) => void;
  onInspectScene: (scene: PassageScene) => void;
  bookTheme: BookCategoryTheme;
}

export function ChapterVisualBanner({
  locale,
  bookName,
  chapter,
  scenes,
  showScenes,
  onToggleShowScenes,
  onJumpToScene,
  onInspectScene,
  bookTheme,
}: ChapterVisualBannerProps) {
  if (scenes.length === 0) return null;

  return (
    <section
      data-testid="passage-visual-banner"
      aria-label={locale === "ml" ? "അധ്യായത്തിന്റെ ദൃശ്യാവിഷ്കാരങ്ങൾ" : "Illustrated Passage Scenes"}
      className="no-print mb-3.5 sm:mb-4 rounded-[18px] border border-[#1b1815]/10 dark:border-white/10 bg-[#f9f5ed]/95 dark:bg-[#191613]/92 px-3.5 py-3 sm:px-4 sm:py-3.5 shadow-[0_10px_24px_-18px_rgba(27,24,21,0.18)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <p className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${bookTheme.eyebrowTextClass}`}>
            {locale === "ml"
              ? `ദൃശ്യ പഠന പതിപ്പ് · ${scenes.length} രംഗങ്ങൾ`
              : `Illustrated Passage Guide · ${scenes.length} Dramatic Scenes`}
          </p>
          <p className="mt-0.5 text-xs sm:text-sm text-[#4a4136] dark:text-[#cfc7bc]">
            {locale === "ml"
              ? `${bookName} ${chapter}-ലെ ഓരോ ഭാഗത്തിന്റെയും സാഹചര്യവും അർത്ഥവും ചിത്രങ്ങളിലൂടെ എളുപ്പത്തിൽ മനസ്സിലാക്കാം.`
              : `Scene-by-scene imagery illustrating the drama and meaning of ${bookName} ${chapter}.`}
          </p>
        </div>

        <button
          type="button"
          data-testid="toggle-passage-visuals-btn"
          aria-pressed={showScenes}
          onClick={onToggleShowScenes}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
            showScenes
              ? "border-[#9a743b]/35 dark:border-[#d4b47b]/35 bg-[#f2e8d5] dark:bg-[#2a2218] text-[#6d4c1d] dark:text-[#edd3a3] hover:bg-[#ebdec4]"
              : "border-[#1b1815]/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] text-[#574f46] dark:text-[#c7bfb4] hover:border-[#9a743b]"
          }`}
        >
          {showScenes ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === "ml" ? "ചിത്രങ്ങൾ മറയ്ക്കുക" : "Hide Scenes"}</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === "ml" ? "ചിത്രങ്ങൾ കാണിക്കുക" : "Show Scenes"}</span>
            </>
          )}
        </button>
      </div>

      {/* Compact editorial scene index grid — all 5 scenes visible without clipping */}
      <div className="mt-2.5 pt-2.5 border-t border-[#1b1815]/8 dark:border-white/8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
        {scenes.map((scene) => (
          <button
            key={scene.id}
            type="button"
            onClick={() => (showScenes ? onJumpToScene(scene) : onInspectScene(scene))}
            title={locale === "ml" ? scene.titleMl : scene.titleEn}
            className="group flex flex-col justify-between rounded-lg border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2] dark:bg-white/[0.03] hover:border-[#9a743b]/55 dark:hover:border-[#d4b47b]/55 px-2.5 py-1.5 text-left cursor-pointer transition-colors min-w-0"
          >
            <div className="flex items-center justify-between gap-1.5 w-full">
              <span className={`font-mono-tabular text-[11px] font-bold ${bookTheme.verseNumClass}`}>
                {String(scene.sceneNumber).padStart(2, "0")}
              </span>
              <span className="font-mono-tabular text-[11px] font-medium text-[#574f46] dark:text-[#b5aba0] whitespace-nowrap">
                {locale === "ml"
                  ? `വാ. ${scene.startVerse}–${scene.endVerse}`
                  : `v.${scene.startVerse}–${scene.endVerse}`}
              </span>
            </div>
            <span className="mt-0.5 text-[11px] font-medium text-[#1b1815] dark:text-[#f4efe6] truncate w-full group-hover:text-[#8a632b] dark:group-hover:text-[#e2c287]">
              {locale === "ml" ? scene.titleMl : scene.titleEn}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function ResilientSceneImage({
  scene,
  locale,
  className = "",
}: {
  scene: PassageScene;
  locale: Locale;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = getPassageSceneImageUrl(scene.imageKey);

  useEffect(() => {
    setFailed(false);
  }, [scene.imageKey]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={locale === "ml" ? scene.altMl : scene.altEn}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#2a221b] via-[#1c1814] to-[#12100e] text-[#e5c78f] p-6 text-center ${className}`}
      >
        <ImageIcon className="h-8 w-8 opacity-75 mb-2" aria-hidden="true" />
        <p className="font-display text-base font-semibold text-[#f4efe6]">
          {locale === "ml" ? scene.titleMl : scene.titleEn}
        </p>
        <p className="mt-1 text-xs text-[#c7bfb4]">
          {locale === "ml" ? scene.verseRangeLabelMl : scene.verseRangeLabelEn}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={locale === "ml" ? scene.altMl : scene.altEn}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${scene.needsEdgeCrop ? "scale-[1.09]" : ""} ${className}`}
    />
  );
}

interface PassageSceneInlinePlateProps {
  scene: PassageScene;
  locale: Locale;
  bookTheme: BookCategoryTheme;
  onInspectScene: (scene: PassageScene) => void;
  onJumpToStartVerse?: (verse: number) => void;
}

export function PassageSceneInlinePlate({
  scene,
  locale,
  bookTheme,
  onInspectScene,
}: PassageSceneInlinePlateProps) {
  const kicker = locale === "ml" ? scene.kickerMl : scene.kickerEn;
  const rangeLabel = locale === "ml" ? scene.verseRangeLabelMl : scene.verseRangeLabelEn;
  const title = locale === "ml" ? scene.titleMl : scene.titleEn;
  const summary = locale === "ml" ? scene.situationSummaryMl : scene.situationSummaryEn;

  return (
    <figure
      id={`scene-${scene.id}`}
      data-testid={`passage-scene-plate-${scene.sceneNumber}`}
      className="my-3.5 first:mt-1 rounded-[18px] border border-[#1b1815]/12 dark:border-white/12 bg-[#f7f2e8]/85 dark:bg-[#15120f]/90 overflow-hidden transition-colors"
    >
      <button
        type="button"
        onClick={() => onInspectScene(scene)}
        aria-label={
          locale === "ml"
            ? `${title} — പൂർണ്ണ ദൃശ്യവും വിശദീകരണവും കാണുക`
            : `${title} — inspect scene artwork and passage meaning`
        }
        className="group relative block w-full aspect-[16/9] max-h-[340px] overflow-hidden bg-[#181512] cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9a743b]"
      >
        <ResilientSceneImage
          scene={scene}
          locale={locale}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/45 to-transparent"
        />
        <span className="no-print absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-[#141210]/80 backdrop-blur-md border border-white/18 px-2.5 py-1 text-[11px] font-medium text-[#f4efe6] opacity-90 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="h-3 w-3 text-[#e2c287]" aria-hidden="true" />
          <span>{locale === "ml" ? "വിശദമായി കാണുക" : "Inspect Scene"}</span>
        </span>
      </button>

      <figcaption className="px-3.5 py-3 sm:px-4 sm:py-3.5 border-t border-[#1b1815]/10 dark:border-white/10 space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${bookTheme.eyebrowTextClass}`}>
            {locale === "ml"
              ? `ദൃശ്യം ${String(scene.sceneNumber).padStart(2, "0")} · ${rangeLabel} · ${kicker}`
              : `Scene ${String(scene.sceneNumber).padStart(2, "0")} · ${rangeLabel} · ${kicker}`}
          </p>
          <button
            type="button"
            onClick={() => onInspectScene(scene)}
            className="no-print text-[11px] font-semibold text-[#8a632b] dark:text-[#e2c287] hover:underline cursor-pointer shrink-0"
          >
            {locale === "ml" ? "അർത്ഥവും പ്രതീകങ്ങളും →" : "Meaning & Symbols →"}
          </button>
        </div>

        <h3
          className={`font-display text-lg sm:text-xl font-bold text-[#1b1815] dark:text-[#f4efe6] ${
            locale === "ml" ? "leading-normal" : "leading-snug"
          }`}
        >
          {title}
        </h3>

        <p className="text-xs sm:text-[13.5px] text-[#3d352d] dark:text-[#d5cdc2] leading-relaxed">
          {summary}
        </p>
      </figcaption>
    </figure>
  );
}

interface PassageSceneLightboxProps {
  scene: PassageScene | null;
  totalScenes: number;
  locale: Locale;
  bookTheme: BookCategoryTheme;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  onJumpToVerse: (verse: number) => void;
}

export function PassageSceneLightbox({
  scene,
  totalScenes,
  locale,
  bookTheme,
  onClose,
  onPrev,
  onNext,
  onJumpToVerse,
}: PassageSceneLightboxProps) {
  useEffect(() => {
    if (!scene) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && onPrev) onPrev();
      if (e.key === "ArrowRight" && onNext) onNext();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [scene, onClose, onPrev, onNext]);

  if (!scene) return null;

  const symbols = locale === "ml" ? scene.visualSymbolsMl : scene.visualSymbolsEn;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="passage-scene-modal-title"
      data-testid="passage-scene-lightbox"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-4xl max-h-[92vh] rounded-[22px] border border-[#1b1815]/20 dark:border-white/15 bg-[#faf7f2] dark:bg-[#161411] text-[#1b1815] dark:text-[#f4efe6] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Utility Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5 border-b border-[#1b1815]/10 dark:border-white/10">
          <div className="min-w-0">
            <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] truncate ${bookTheme.eyebrowTextClass}`}>
              {locale === "ml"
                ? `ദൃശ്യം ${scene.sceneNumber} / ${totalScenes} · ${scene.verseRangeLabelMl}`
                : `Scene ${scene.sceneNumber} of ${totalScenes} · ${scene.verseRangeLabelEn}`}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!onPrev}
              onClick={onPrev ?? undefined}
              aria-label={locale === "ml" ? "മുമ്പത്തെ ദൃശ്യം" : "Previous scene"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1b1815]/12 dark:border-white/12 text-[#1b1815] dark:text-[#f4efe6] disabled:opacity-35 hover:border-[#9a743b] cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!onNext}
              onClick={onNext ?? undefined}
              aria-label={locale === "ml" ? "അടുത്ത ദൃശ്യം" : "Next scene"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1b1815]/12 dark:border-white/12 text-[#1b1815] dark:text-[#f4efe6] disabled:opacity-35 hover:border-[#9a743b] cursor-pointer transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-testid="passage-scene-lightbox-close"
              onClick={onClose}
              aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Close scene view"}
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/8 dark:hover:bg-white/10 cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* High-res Artwork Plate */}
        <div className="shrink-0 relative aspect-[16/9] max-h-[42vh] w-full overflow-hidden bg-[#12100e]">
          <ResilientSceneImage scene={scene} locale={locale} />
        </div>

        {/* Scrollable Curatorial Meaning & Symbol Breakdown */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:px-6 sm:py-4 space-y-3.5">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a632b] dark:text-[#d4b47b]">
              {locale === "ml" ? scene.kickerMl : scene.kickerEn}
            </p>
            <h2
              id="passage-scene-modal-title"
              className={`font-display text-xl sm:text-2xl font-bold ${
                locale === "ml" ? "leading-normal" : "leading-snug"
              }`}
            >
              {locale === "ml" ? scene.titleMl : scene.titleEn}
            </h2>
            <p className="text-sm text-[#3d352d] dark:text-[#ded6ca] leading-relaxed">
              {locale === "ml" ? scene.situationSummaryMl : scene.situationSummaryEn}
            </p>
          </div>

          <div className="border-t border-[#1b1815]/10 dark:border-white/10 pt-3 grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                {locale === "ml" ? "വേദഭാഗത്തിന്റെ അർത്ഥം" : "What This Passage Means"}
              </h3>
              <p className="text-xs sm:text-[13px] text-[#3d352d] dark:text-[#cfc7bc] leading-relaxed">
                {locale === "ml" ? scene.meaningDetailMl : scene.meaningDetailEn}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                {locale === "ml" ? "ചിത്രത്തിലെ പ്രധാന സൂചനകൾ" : "Imagery & Visual Symbols"}
              </h3>
              <ul className="space-y-1 text-xs sm:text-[13px] text-[#3d352d] dark:text-[#cfc7bc]">
                {symbols.map((sym, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#9a743b] dark:bg-[#d4b47b] shrink-0" />
                    <span>{sym}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Pinned Bottom Action Bar */}
        <div className="shrink-0 px-4 py-3 sm:px-6 border-t border-[#1b1815]/10 dark:border-white/10 bg-[#f4efe5]/80 dark:bg-[#1b1814]/90 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#6b6257] dark:text-[#a99f92]">
            {locale === "ml"
              ? `വാക്യങ്ങൾ ${scene.startVerse} മുതൽ ${scene.endVerse} വരെ`
              : `Covers verses ${scene.startVerse} through ${scene.endVerse}`}
          </span>
          <button
            type="button"
            data-testid="lightbox-jump-verse-btn"
            onClick={() => {
              onJumpToVerse(scene.startVerse);
              onClose();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer hover:opacity-92 transition-opacity ${bookTheme.badgeClass}`}
          >
            <span>
              {locale === "ml"
                ? `വാക്യം ${scene.startVerse} വായിക്കുക`
                : `Read from Verse ${scene.startVerse}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
