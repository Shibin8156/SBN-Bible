import { parseSlideSections, type SlideSectionKind } from "./projector-studio.ts";

export interface SongArrangementSection {
  id: string;
  shortLabel: string;
  label: string;
  kind: SlideSectionKind | "slide";
  slideIndices: number[];
}

export interface RebuiltArrangementSlides {
  slides: string[];
  slidesSecondary: string[];
}

/**
 * Groups consecutive slides sharing a section tag (e.g. Verse 1, Chorus, Bridge)
 * into reusable live arrangement blocks for ProPresenter/FreeShow-style reordering.
 */
export function buildSongArrangementSections(
  slides: string[],
  slidesSecondary: string[] = []
): SongArrangementSection[] {
  const total = Math.max(slides.length, slidesSecondary.length);
  if (total === 0) return [];

  const tags = parseSlideSections(slides);
  const sections: SongArrangementSection[] = [];

  for (let i = 0; i < total; i++) {
    const tag = tags[i];
    const shortLabel = tag?.shortLabel || `S${i + 1}`;
    const label = tag?.label || `Slide ${i + 1}`;
    const kind = tag?.kind || "slide";

    const prev = sections[sections.length - 1];
    if (prev && kind !== "slide" && prev.shortLabel === shortLabel && prev.kind === kind) {
      prev.slideIndices.push(i);
    } else {
      sections.push({
        id: `${shortLabel.toLowerCase()}-${i}`,
        shortLabel,
        label,
        kind,
        slideIndices: [i],
      });
    }
  }

  return sections;
}

export function getDefaultArrangementOrder(sections: SongArrangementSection[]): string[] {
  return sections.map((s) => s.id);
}

export function appendArrangementBlock(order: string[], sectionId: string): string[] {
  return [...order, sectionId];
}

export function removeArrangementBlockAt(order: string[], index: number): string[] {
  if (order.length <= 1 || index < 0 || index >= order.length) return order;
  return order.filter((_, idx) => idx !== index);
}

export function moveArrangementBlock(
  order: string[],
  index: number,
  direction: -1 | 1
): string[] {
  const target = index + direction;
  if (index < 0 || index >= order.length || target < 0 || target >= order.length) {
    return order;
  }
  const next = [...order];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

export function applySongArrangement(
  sections: SongArrangementSection[],
  order: string[],
  slides: string[],
  slidesSecondary: string[] = []
): RebuiltArrangementSlides {
  if (sections.length === 0 || order.length === 0) {
    return { slides: [...slides], slidesSecondary: [...slidesSecondary] };
  }
  const byId = new Map(sections.map((s) => [s.id, s]));
  const nextSlides: string[] = [];
  const nextSecondary: string[] = [];
  const hasSecondary = slidesSecondary.some((s) => s.trim().length > 0);

  for (const id of order) {
    const sec = byId.get(id);
    if (!sec) continue;
    for (const idx of sec.slideIndices) {
      nextSlides.push(slides[idx] ?? "");
      if (hasSecondary) {
        nextSecondary.push(slidesSecondary[idx] ?? "");
      }
    }
  }

  if (nextSlides.length === 0) {
    return { slides: [...slides], slidesSecondary: [...slidesSecondary] };
  }

  return {
    slides: nextSlides,
    slidesSecondary: hasSecondary ? nextSecondary : [],
  };
}
