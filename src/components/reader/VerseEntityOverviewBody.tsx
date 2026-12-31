import { ArrowRight, MapPin, Scale, User, X } from "lucide-react";
import type { CharacterProfile, PlaceData } from "../../data/encyclopedia";
import type { Locale } from "../../types/bible";
import type { MeasurementEntry, ReturnPassageContext } from "../../types/measurements";

export type SelectedEntityItem =
  | { kind: "character"; id: string; character: CharacterProfile }
  | { kind: "place"; id: string; place: PlaceData }
  | { kind: "measurement"; id: string; measurement: MeasurementEntry };

export function getEntityChipLabel(item: SelectedEntityItem, locale: Locale): string {
  if (item.kind === "character") {
    return locale === "ml" ? item.character.nameMl : item.character.nameEn;
  }
  if (item.kind === "measurement") {
    return locale === "ml" ? item.measurement.nameMl : item.measurement.nameEn;
  }
  return locale === "ml" ? item.place.ancientNameMl : item.place.ancientNameEn;
}

interface Props {
  locale: Locale;
  activeItem: SelectedEntityItem;
  bookSlug: string;
  chapter: number;
  selectedVerse?: number;
  selectedRefLabel: string;
  bookDisplayName: string;
  onClose?: () => void;
  onOpenCharacterProfile: (charId: string) => void;
  onOpenPlaceProfile: (placeId: string) => void;
  onOpenMeasurementProfile?: (unitId: string, returnContext?: ReturnPassageContext) => void;
  compactHeader?: boolean;
}

export function VerseEntityOverviewBody({
  locale,
  activeItem,
  bookSlug,
  chapter,
  selectedVerse,
  selectedRefLabel,
  bookDisplayName,
  onClose,
  onOpenCharacterProfile,
  onOpenPlaceProfile,
  onOpenMeasurementProfile,
  compactHeader = false,
}: Props) {
  const isChar = activeItem.kind === "character";
  const isMeasure = activeItem.kind === "measurement";

  const title = isChar
    ? locale === "ml"
      ? activeItem.character.nameMl
      : activeItem.character.nameEn
    : isMeasure
      ? locale === "ml"
        ? activeItem.measurement.nameMl
        : activeItem.measurement.nameEn
      : locale === "ml"
        ? activeItem.place.ancientNameMl
        : activeItem.place.ancientNameEn;

  const subtitle = isChar
    ? locale === "ml"
      ? activeItem.character.titleRoleMl
      : activeItem.character.titleRoleEn
    : isMeasure
      ? `${locale === "ml" ? "ആധുനിക അളവ്" : "Approx. Modern"}: ${
          locale === "ml"
            ? activeItem.measurement.shortEquivalentMl
            : activeItem.measurement.shortEquivalentEn
        }`
      : `${activeItem.place.modernName} · ${activeItem.place.country}`;

  const eyebrow = isChar
    ? `${locale === "ml" ? "ബൈബിൾ വ്യക്തിത്വം" : "Character"} · ${activeItem.character.period} · ${activeItem.character.testament}`
    : isMeasure
      ? `${locale === "ml" ? "ബൈബിൾ അളവ്" : "Biblical Measurement"} · ${activeItem.measurement.originalScript} (${activeItem.measurement.transliteration}) · ${activeItem.measurement.certainty}`
      : `${locale === "ml" ? "ബൈബിൾ സ്ഥലം" : "Biblical Place"} · ${activeItem.place.region.toUpperCase()} · ${activeItem.place.testament}`;

  const summary = isChar
    ? locale === "ml"
      ? activeItem.character.bioMl
      : activeItem.character.bioEn
    : isMeasure
      ? locale === "ml"
        ? activeItem.measurement.meaningOriginMl
        : activeItem.measurement.meaningOriginEn
      : locale === "ml"
        ? activeItem.place.contextMl
        : activeItem.place.contextEn;

  const imageUrl = isChar
    ? activeItem.character.imageUrl
    : !isMeasure
      ? activeItem.place.imageUrl
      : "";

  const imageAlt = isChar
    ? activeItem.character.imageAltEn
    : !isMeasure
      ? activeItem.place.imageAltEn
      : title;

  return (
    <div className="space-y-2.5">
      {compactHeader && (
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                isChar
                  ? "bg-[#5948ca]/14 text-[#5948ca] dark:text-[#b7b0ff]"
                  : isMeasure
                    ? "bg-[#0d9488]/14 text-[#0f766e] dark:text-[#2dd4bf]"
                    : "bg-[#3a5a40]/14 text-[#3a5a40] dark:text-[#86efac]"
              }`}
            >
              {isChar ? (
                <User className="h-3.5 w-3.5" />
              ) : isMeasure ? (
                <Scale className="h-3.5 w-3.5" />
              ) : (
                <MapPin className="h-3.5 w-3.5" />
              )}
            </span>
            <p
              className={`text-[11px] font-semibold tracking-tight truncate ${
                isMeasure
                  ? "text-[#0f766e] dark:text-[#2dd4bf]"
                  : "text-[#6b5331] dark:text-[#b7b0ff]"
              }`}
            >
              {eyebrow}
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              data-testid="mobile-entity-detail-close-btn"
              onClick={onClose}
              aria-label={locale === "ml" ? "വിശദാംശങ്ങൾ അടയ്ക്കുക" : "Close character or place details"}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:text-[#19223c] dark:hover:text-white cursor-pointer transition-colors"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div className="flex items-start gap-3">
        {isMeasure ? (
          <div className="h-14 w-14 sm:h-20 sm:w-20 shrink-0 rounded-xl border border-[#0d9488]/25 bg-gradient-to-br from-[#0d9488]/12 via-white to-[#b7b0ff]/12 dark:from-[#0d9488]/20 dark:via-[#19223c] dark:to-[#b7b0ff]/14 flex flex-col items-center justify-center p-1.5 text-center">
            <Scale className="h-4 w-4 sm:h-5 sm:w-5 text-[#0f766e] dark:text-[#2dd4bf] mb-0.5" />
            <span className="text-[11px] sm:text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] leading-tight line-clamp-1">
              {activeItem.measurement.originalScript}
            </span>
            <span className="text-[10px] font-mono-tabular text-neutral-600 dark:text-neutral-400 truncate max-w-full">
              {activeItem.measurement.transliteration}
            </span>
          </div>
        ) : (
          <img
            src={imageUrl}
            alt={imageAlt}
            referrerPolicy="no-referrer"
            className="h-14 w-14 sm:h-20 sm:w-20 shrink-0 rounded-xl object-cover border border-black/10 dark:border-white/12 bg-neutral-100 dark:bg-neutral-800"
          />
        )}

        <div className="min-w-0 flex-1 space-y-1">
          {!compactHeader && (
            <p
              className={`text-[11px] font-semibold tracking-tight truncate ${
                isMeasure
                  ? "text-[#0f766e] dark:text-[#2dd4bf]"
                  : "text-[#5948ca] dark:text-[#b7b0ff]"
              }`}
            >
              {eyebrow}
            </p>
          )}
          <h3 className="font-display text-base sm:text-lg font-bold text-[#19223c] dark:text-[#eef2ff] leading-snug truncate">
            {title}
          </h3>
          <p
            className={`text-xs font-medium truncate ${
              isMeasure
                ? "font-mono-tabular text-[#0f766e] dark:text-[#2dd4bf]"
                : "text-neutral-600 dark:text-neutral-400"
            }`}
          >
            {subtitle}
          </p>
          <p className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed line-clamp-3">
            {summary}
          </p>
          <div className="pt-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 tabular-nums truncate">
              {isChar
                ? `${activeItem.character.definingMoments.length} ${locale === "ml" ? "പ്രധാന സംഭവങ്ങൾ" : "defining moments"} · ${activeItem.character.booksAppearingIn.length} ${locale === "ml" ? "പുസ്തകങ്ങൾ" : "books"}`
                : isMeasure
                  ? `${activeItem.measurement.verseRefs.length} ${locale === "ml" ? "തിരുവെഴുത്ത് റഫറൻസുകൾ" : "scripture references"} · ${activeItem.measurement.category.toUpperCase()}`
                  : `${activeItem.place.keyEvents.length} ${locale === "ml" ? "പ്രധാന സംഭവങ്ങൾ" : "historical events"} · ${activeItem.place.elevation}`}
            </span>
            <button
              type="button"
              onClick={() => {
                if (isChar) {
                  onOpenCharacterProfile(activeItem.id);
                } else if (isMeasure) {
                  onOpenMeasurementProfile?.(activeItem.id, {
                    bookSlug,
                    chapter,
                    verse: selectedVerse,
                    label: selectedRefLabel || `${bookDisplayName} ${chapter}`,
                  });
                } else {
                  onOpenPlaceProfile(activeItem.id);
                }
              }}
              className={`inline-flex w-full sm:w-auto justify-center items-center gap-1.5 rounded-xl sm:rounded-full px-3.5 py-2 sm:py-1.5 text-xs font-semibold hover:opacity-90 cursor-pointer transition-opacity whitespace-nowrap shrink-0 ${
                isMeasure
                  ? "bg-[#0d9488] text-white"
                  : "bg-[#19223c] dark:bg-[#eef2ff] text-[#eef2ff] dark:text-[#19223c]"
              }`}
            >
              <span>
                {isMeasure
                  ? locale === "ml"
                    ? "ബൈബിൾ അളവുകളിൽ തുറക്കുക"
                    : "Open in Biblical Measurements"
                  : locale === "ml"
                    ? "പൂർണ്ണ പ്രൊഫൈൽ തുറക്കുക"
                    : "Open Full Profile in Explore"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
