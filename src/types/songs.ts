export interface SongCategoryInfo {
  id: string;
  labelEn: string;
  labelMl: string;
  count: number;
}

export interface RawSongRecord {
  id: number;
  t: string; // primary/transliterated title
  t2: string; // native script title
  c: string; // category slug
  k: string; // musical key
  a: string; // author / copyright
  n: string; // notes
  g: string; // tags
  y: string; // youtube link
  s: string[]; // primary lyrics slides
  s2?: string[]; // secondary/transliterated slides
}

export interface RawSongsCatalog {
  source: string;
  categories: Array<{
    id: string;
    labelEn: string;
    labelMl: string;
  }>;
  songs: RawSongRecord[];
}

export interface SongSummary {
  id: number;
  songNumber?: number;
  catalogNumber?: number;
  title: string;
  nativeTitle: string;
  category: string;
  categoryLabelEn: string;
  categoryLabelMl: string;
  key: string;
  author: string;
  hasDualScript: boolean;
  hasYoutube: boolean;
  slideCount: number;
  previewLine: string;
  matchedLine?: string;
}

export interface SongDetail {
  id: number;
  songNumber?: number;
  catalogNumber?: number;
  title: string;
  nativeTitle: string;
  category: string;
  categoryLabelEn: string;
  categoryLabelMl: string;
  key: string;
  author: string;
  notes: string;
  tags: string;
  youtubeUrl: string;
  slides: string[];
  slidesSecondary: string[];
}

export interface SongSearchResult {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  items: SongSummary[];
}
