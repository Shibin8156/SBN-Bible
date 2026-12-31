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
      className="no-print mb-3.5 sm:mb-4 rounded-[18px] border border-[#19223c]/10 dark:border-white/10 bg-[#eeecff]/95 dark:bg-[#141c31]/92 px-3.5 py-3 sm:px-4 sm:py-3.5 shadow-[0_10px_24px_-18px_rgba(27,24,21,0.18)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <p className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${bookTheme.eyebrowTextClass}`}>
            {locale === "ml"
              ? `ദൃശ്യ പഠന പതിപ്പ് · ${scenes.length} രംഗങ്ങൾ`
              : `${scenes.length} illustrated scenes`}
          </p>
        </div>

        <button
          type="button"
          data-testid="toggle-passage-visuals-btn"
          aria-pressed={showScenes}
          onClick={onToggleShowScenes}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
            showScenes
              ? "border-[#5948ca]/35 dark:border-[#b7b0ff]/35 bg-[#eeecff] dark:bg-[#2a2851] text-[#43399d] dark:text-[#d8d5ff] hover:bg-[#ebdec4]"
              : "border-[#19223c]/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] text-[#56647e] dark:text-[#b0bed8] hover:border-[#5948ca]"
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
      <div className="mt-2.5 pt-2.5 border-t border-[#19223c]/8 dark:border-white/8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
        {scenes.map((scene) => (
          <button
            key={scene.id}
            type="button"
            onClick={() => (showScenes ? onJumpToScene(scene) : onInspectScene(scene))}
            title={locale === "ml" ? scene.titleMl : scene.titleEn}
            className="group flex flex-col justify-between rounded-lg border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-white/[0.03] hover:border-[#5948ca]/55 dark:hover:border-[#b7b0ff]/55 px-2.5 py-1.5 text-left cursor-pointer transition-colors min-w-0"
          >
            <div className="flex items-center justify-between gap-1.5 w-full">
              <span className={`font-mono-tabular text-[11px] font-bold ${bookTheme.verseNumClass}`}>
                {String(scene.sceneNumber).padStart(2, "0")}
              </span>
              <span className="font-mono-tabular text-[11px] font-medium text-[#56647e] dark:text-[#b0bed8] whitespace-nowrap">
                {locale === "ml"
                  ? `വാ. ${scene.startVerse}–${scene.endVerse}`
                  : `v.${scene.startVerse}–${scene.endVerse}`}
              </span>
            </div>
            <span className="mt-0.5 text-[11px] font-medium text-[#19223c] dark:text-[#eef2ff] truncate w-full group-hover:text-[#5948ca] dark:group-hover:text-[#b7b0ff]">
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
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#2a221b] via-[#1c1814] to-[#090e1d] text-[#b7b0ff] p-6 text-center ${className}`}
      >
        <ImageIcon className="h-8 w-8 opacity-75 mb-2" aria-hidden="true" />
        <p className="font-display text-base font-semibold text-[#eef2ff]">
          {locale === "ml" ? scene.titleMl : scene.titleEn}
        </p>
        <p className="mt-1 text-xs text-[#b0bed8]">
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
      className="my-3.5 first:mt-1 rounded-[18px] border border-[#19223c]/12 dark:border-white/12 bg-[#f7f2e8]/85 dark:bg-[#15120f]/90 overflow-hidden transition-colors"
    >
      <button
        type="button"
        onClick={() => onInspectScene(scene)}
        aria-label={
          locale === "ml"
            ? `${title} — പൂർണ്ണ ദൃശ്യവും വിശദീകരണവും കാണുക`
            : `${title} — inspect scene artwork and passage meaning`
        }
        className="group relative block w-full aspect-[16/9] max-h-[340px] overflow-hidden bg-[#181512] cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5948ca]"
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
        <span className="no-print absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-[#090e1d]/80 backdrop-blur-md border border-white/18 px-2.5 py-1 text-[11px] font-medium text-[#eef2ff] opacity-90 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="h-3 w-3 text-[#b7b0ff]" aria-hidden="true" />
          <span>{locale === "ml" ? "വിശദമായി കാണുക" : "Inspect Scene"}</span>
        </span>
      </button>

      <figcaption className="px-3.5 py-3 sm:px-4 sm:py-3.5 border-t border-[#19223c]/10 dark:border-white/10 space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${bookTheme.eyebrowTextClass}`}>
            {locale === "ml"
              ? `ദൃശ്യം ${String(scene.sceneNumber).padStart(2, "0")} · ${rangeLabel} · ${kicker}`
              : `Scene ${String(scene.sceneNumber).padStart(2, "0")} · ${rangeLabel} · ${kicker}`}
          </p>
          <button
            type="button"
            onClick={() => onInspectScene(scene)}
            className="no-print text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer shrink-0"
          >
            {locale === "ml" ? "അർത്ഥവും പ്രതീകങ്ങളും →" : "Meaning & Symbols →"}
          </button>
        </div>

        <h3
          className={`font-display text-lg sm:text-xl font-bold text-[#19223c] dark:text-[#eef2ff] ${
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
        className="relative flex flex-col w-full max-w-4xl max-h-[92vh] rounded-[22px] border border-[#19223c]/20 dark:border-white/15 bg-[#f6f7fc] dark:bg-[#161411] text-[#19223c] dark:text-[#eef2ff] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Utility Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5 border-b border-[#19223c]/10 dark:border-white/10">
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#19223c]/12 dark:border-white/12 text-[#19223c] dark:text-[#eef2ff] disabled:opacity-35 hover:border-[#5948ca] cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!onNext}
              onClick={onNext ?? undefined}
              aria-label={locale === "ml" ? "അടുത്ത ദൃശ്യം" : "Next scene"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#19223c]/12 dark:border-white/12 text-[#19223c] dark:text-[#eef2ff] disabled:opacity-35 hover:border-[#5948ca] cursor-pointer transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-testid="passage-scene-lightbox-close"
              onClick={onClose}
              aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Close scene view"}
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#56647e] dark:text-[#b0bed8] hover:bg-[#19223c]/8 dark:hover:bg-white/10 cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* High-res Artwork Plate */}
        <div className="shrink-0 relative aspect-[16/9] max-h-[42vh] w-full overflow-hidden bg-[#090e1d]">
          <ResilientSceneImage scene={scene} locale={locale} />
        </div>

        {/* Scrollable Curatorial Meaning & Symbol Breakdown */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:px-6 sm:py-4 space-y-3.5">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5948ca] dark:text-[#b7b0ff]">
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

          <div className="border-t border-[#19223c]/10 dark:border-white/10 pt-3 grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#56647e] dark:text-[#b0bed8]">
                {locale === "ml" ? "വേദഭാഗത്തിന്റെ അർത്ഥം" : "What This Passage Means"}
              </h3>
              <p className="text-xs sm:text-[13px] text-[#3d352d] dark:text-[#b0bed8] leading-relaxed">
                {locale === "ml" ? scene.meaningDetailMl : scene.meaningDetailEn}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#56647e] dark:text-[#b0bed8]">
                {locale === "ml" ? "ചിത്രത്തിലെ പ്രധാന സൂചനകൾ" : "Imagery & Visual Symbols"}
              </h3>
              <ul className="space-y-1 text-xs sm:text-[13px] text-[#3d352d] dark:text-[#b0bed8]">
                {symbols.map((sym, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#5948ca] dark:bg-[#b7b0ff] shrink-0" />
                    <span>{sym}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Pinned Bottom Action Bar */}
        <div className="shrink-0 px-4 py-3 sm:px-6 border-t border-[#19223c]/10 dark:border-white/10 bg-[#f4efe5]/80 dark:bg-[#1b1814]/90 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#56647e] dark:text-[#b0bed8]">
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
