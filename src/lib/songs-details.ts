import type { Locale } from "../types/bible";
import type { SongDetail } from "../types/songs";

export interface SongDetailField {
  id: "category" | "key" | "author" | "slides";
  label: string;
  value: string;
  mono?: boolean;
}

export function sanitizeSafeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildSongDetailFields(
  song: Pick<
    SongDetail,
    "categoryLabelEn" | "categoryLabelMl" | "key" | "author"
  >,
  slideCount: number,
  locale: Locale
): SongDetailField[] {
  const isMl = locale === "ml";
  const fields: SongDetailField[] = [];

  const category = (isMl ? song.categoryLabelMl : song.categoryLabelEn)?.trim();
  if (category) {
    fields.push({
      id: "category",
      label: isMl ? "വിഭാഗം" : "Category",
      value: category,
    });
  }

  const key = song.key?.trim();
  if (key) {
    fields.push({
      id: "key",
      label: isMl ? "കീ" : "Key",
      value: key,
      mono: true,
    });
  }

  const author = song.author?.trim();
  if (author) {
    fields.push({
      id: "author",
      label: isMl ? "രചയിതാവ്" : "Author",
      value: author,
    });
  }

  const safeSlides = Number.isFinite(slideCount) ? Math.max(0, Math.floor(slideCount)) : 0;
  fields.push({
    id: "slides",
    label: isMl ? "ഭാഗങ്ങൾ" : "Slides",
    value: String(safeSlides),
    mono: true,
  });

  return fields;
}
