import type { BookCategory } from "../types/bible";
import type { HighlightRecord } from "./offline-db";

export interface BookCategoryTheme {
  category: BookCategory;
  labelEn: string;
  labelMl: string;
  headerBgClass: string;
  headerBorderClass: string;
  eyebrowTextClass: string;
  accentTextClass: string;
  sectionHeadingClass: string;
  verseNumClass: string;
  badgeClass: string;
  progressBarClass: string;
  ambientGlow: string;
}

export const BOOK_CATEGORY_THEMES: Record<BookCategory, BookCategoryTheme> = {
  law: {
    category: "law",
    labelEn: "Torah · Law",
    labelMl: "തോറ · ന്യായപ്രമാണം",
    headerBgClass:
      "bg-gradient-to-br from-[#faf4e8] via-[#f5ead6] to-[#efe0c4] dark:from-[#262018] dark:via-[#201b14] dark:to-[#191510]",
    headerBorderClass: "border-[#9a743b]/22 dark:border-[#d4b47b]/24",
    eyebrowTextClass: "text-[#8a632b] dark:text-[#e2c287]",
    accentTextClass: "text-[#7d5721] dark:text-[#e5c78f]",
    sectionHeadingClass: "text-[#8a5d22] dark:text-[#e2c287]",
    verseNumClass: "text-[#9a743b] dark:text-[#d4b47b]",
    badgeClass: "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#1b1815]",
    progressBarClass: "bg-gradient-to-r from-[#c7a46b] to-[#9a743b]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(199, 164, 107, 0.24), transparent 58%)",
  },
  historical: {
    category: "historical",
    labelEn: "Historical Books",
    labelMl: "ചരിത്ര പുസ്തകങ്ങൾ",
    headerBgClass:
      "bg-gradient-to-br from-[#fbf3ef] via-[#f5e5dd] to-[#edd6ca] dark:from-[#271c18] dark:via-[#211814] dark:to-[#1a1310]",
    headerBorderClass: "border-[#9a4a31]/22 dark:border-[#e08d72]/24",
    eyebrowTextClass: "text-[#94422a] dark:text-[#e79d84]",
    accentTextClass: "text-[#883a23] dark:text-[#eda891]",
    sectionHeadingClass: "text-[#94422a] dark:text-[#e79d84]",
    verseNumClass: "text-[#a34e35] dark:text-[#e08d72]",
    badgeClass: "bg-[#9a4a31] text-[#faf7f2] dark:bg-[#e08d72] dark:text-[#1b1815]",
    progressBarClass: "bg-gradient-to-r from-[#e08d72] to-[#9a4a31]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(201, 106, 78, 0.22), transparent 58%)",
  },
  poetry_wisdom: {
    category: "poetry_wisdom",
    labelEn: "Poetry & Wisdom",
    labelMl: "കാവ്യവും ജ്ഞാനവും",
    headerBgClass:
      "bg-gradient-to-br from-[#f3f3fa] via-[#e7e8f5] to-[#dbddf0] dark:from-[#1b1c2a] dark:via-[#171925] dark:to-[#13141f]",
    headerBorderClass: "border-[#434d7a]/22 dark:border-[#9eb0e0]/24",
    eyebrowTextClass: "text-[#3b4570] dark:text-[#a8b8e6]",
    accentTextClass: "text-[#313b63] dark:text-[#b6c5f0]",
    sectionHeadingClass: "text-[#3b4570] dark:text-[#a8b8e6]",
    verseNumClass: "text-[#48558a] dark:text-[#9eb0e0]",
    badgeClass: "bg-[#3f4b78] text-[#faf7f2] dark:bg-[#9eb0e0] dark:text-[#12151f]",
    progressBarClass: "bg-gradient-to-r from-[#8f9fd4] to-[#434d7a]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(122, 138, 199, 0.22), transparent 58%)",
  },
  major_prophets: {
    category: "major_prophets",
    labelEn: "Major Prophets",
    labelMl: "വലിയ പ്രവാചകന്മാർ",
    headerBgClass:
      "bg-gradient-to-br from-[#faf2f1] via-[#f4e4e2] to-[#ecd4d1] dark:from-[#261817] dark:via-[#201413] dark:to-[#19100f]",
    headerBorderClass: "border-[#7a352e]/22 dark:border-[#dc8f86]/24",
    eyebrowTextClass: "text-[#7a352e] dark:text-[#e2988f]",
    accentTextClass: "text-[#6d2b25] dark:text-[#eba59d]",
    sectionHeadingClass: "text-[#7a352e] dark:text-[#e2988f]",
    verseNumClass: "text-[#8a3c34] dark:text-[#dc8f86]",
    badgeClass: "bg-[#7a352e] text-[#faf7f2] dark:bg-[#dc8f86] dark:text-[#1c1211]",
    progressBarClass: "bg-gradient-to-r from-[#d48278] to-[#7a352e]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(186, 94, 84, 0.22), transparent 58%)",
  },
  minor_prophets: {
    category: "minor_prophets",
    labelEn: "Minor Prophets",
    labelMl: "ചെറിയ പ്രവാചകന്മാർ",
    headerBgClass:
      "bg-gradient-to-br from-[#f9f3eb] via-[#f2e6d5] to-[#e9d7bf] dark:from-[#241d15] dark:via-[#1e1812] dark:to-[#17130e]",
    headerBorderClass: "border-[#8c5a2b]/22 dark:border-[#dba56d]/24",
    eyebrowTextClass: "text-[#7d4e23] dark:text-[#e0ad76]",
    accentTextClass: "text-[#6f431b] dark:text-[#ebb984]",
    sectionHeadingClass: "text-[#7d4e23] dark:text-[#e0ad76]",
    verseNumClass: "text-[#8c5a2b] dark:text-[#dba56d]",
    badgeClass: "bg-[#8c5a2b] text-[#faf7f2] dark:bg-[#dba56d] dark:text-[#1b150e]",
    progressBarClass: "bg-gradient-to-r from-[#dba56d] to-[#8c5a2b]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(204, 139, 75, 0.22), transparent 58%)",
  },
  gospels: {
    category: "gospels",
    labelEn: "The Four Gospels",
    labelMl: "സുവിശേഷങ്ങൾ",
    headerBgClass:
      "bg-gradient-to-br from-[#f0f5fa] via-[#e2ecf5] to-[#d4e2ef] dark:from-[#15202b] dark:via-[#131b24] dark:to-[#10161e]",
    headerBorderClass: "border-[#295173]/22 dark:border-[#85b2d9]/24",
    eyebrowTextClass: "text-[#224869] dark:text-[#8ebae0]",
    accentTextClass: "text-[#1b3c59] dark:text-[#a2c8eb]",
    sectionHeadingClass: "text-[#224869] dark:text-[#8ebae0]",
    verseNumClass: "text-[#2b587d] dark:text-[#85b2d9]",
    badgeClass: "bg-[#295173] text-[#faf7f2] dark:bg-[#85b2d9] dark:text-[#12161c]",
    progressBarClass: "bg-gradient-to-r from-[#74a7d4] to-[#295173]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(94, 146, 194, 0.24), transparent 58%)",
  },
  acts: {
    category: "acts",
    labelEn: "Acts of the Apostles",
    labelMl: "അപ്പൊസ്തലന്മാരുടെ പ്രവൃത്തികൾ",
    headerBgClass:
      "bg-gradient-to-br from-[#eef7f5] via-[#dff0ec] to-[#cfe7e1] dark:from-[#132320] dark:via-[#111d1b] dark:to-[#0e1715]",
    headerBorderClass: "border-[#1d6358]/22 dark:border-[#6bc4b5]/24",
    eyebrowTextClass: "text-[#17574d] dark:text-[#74cbbe]",
    accentTextClass: "text-[#124840] dark:text-[#8ed9ce]",
    sectionHeadingClass: "text-[#17574d] dark:text-[#74cbbe]",
    verseNumClass: "text-[#1d6358] dark:text-[#6bc4b5]",
    badgeClass: "bg-[#1d6358] text-[#faf7f2] dark:bg-[#6bc4b5] dark:text-[#0e1a18]",
    progressBarClass: "bg-gradient-to-r from-[#6bc4b5] to-[#1d6358]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(75, 168, 154, 0.22), transparent 58%)",
  },
  pauline_epistles: {
    category: "pauline_epistles",
    labelEn: "Pauline Epistles",
    labelMl: "പൗലൊസിന്റെ ലേഖനങ്ങൾ",
    headerBgClass:
      "bg-gradient-to-br from-[#f1f7f3] via-[#e3efe7] to-[#d4e6da] dark:from-[#152219] dark:via-[#121c16] dark:to-[#0f1712]",
    headerBorderClass: "border-[#2e5a44]/22 dark:border-[#7ec49f]/24",
    eyebrowTextClass: "text-[#26513c] dark:text-[#88cca8]",
    accentTextClass: "text-[#1d4230] dark:text-[#9dd8b9]",
    sectionHeadingClass: "text-[#26513c] dark:text-[#88cca8]",
    verseNumClass: "text-[#2e5a44] dark:text-[#7ec49f]",
    badgeClass: "bg-[#2e5a44] text-[#faf7f2] dark:bg-[#7ec49f] dark:text-[#101c16]",
    progressBarClass: "bg-gradient-to-r from-[#7ec49f] to-[#2e5a44]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(96, 163, 126, 0.22), transparent 58%)",
  },
  general_epistles: {
    category: "general_epistles",
    labelEn: "General Epistles",
    labelMl: "പൊതു ലേഖനങ്ങൾ",
    headerBgClass:
      "bg-gradient-to-br from-[#f3f6f2] via-[#e7ede5] to-[#dae4d7] dark:from-[#192018] dark:via-[#161c15] dark:to-[#121711]",
    headerBorderClass: "border-[#3f5e42]/22 dark:border-[#95ba98]/24",
    eyebrowTextClass: "text-[#355238] dark:text-[#9dc2a0]",
    accentTextClass: "text-[#2a422d] dark:text-[#b1d2b3]",
    sectionHeadingClass: "text-[#355238] dark:text-[#9dc2a0]",
    verseNumClass: "text-[#3f5e42] dark:text-[#95ba98]",
    badgeClass: "bg-[#3f5e42] text-[#faf7f2] dark:bg-[#95ba98] dark:text-[#121912]",
    progressBarClass: "bg-gradient-to-r from-[#95ba98] to-[#3f5e42]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(116, 158, 119, 0.22), transparent 58%)",
  },
  revelation: {
    category: "revelation",
    labelEn: "Apocalyptic Prophecy",
    labelMl: "വെളിപ്പാട് പ്രവചനം",
    headerBgClass:
      "bg-gradient-to-br from-[#f5f2f8] via-[#eae3f2] to-[#dfd5ec] dark:from-[#211a29] dark:via-[#1b1622] dark:to-[#16111c]",
    headerBorderClass: "border-[#5d427a]/22 dark:border-[#b79ad6]/24",
    eyebrowTextClass: "text-[#51386e] dark:text-[#c1a5de]",
    accentTextClass: "text-[#432c5c] dark:text-[#d0b7eb]",
    sectionHeadingClass: "text-[#51386e] dark:text-[#c1a5de]",
    verseNumClass: "text-[#5d427a] dark:text-[#b79ad6]",
    badgeClass: "bg-[#5d427a] text-[#faf7f2] dark:bg-[#b79ad6] dark:text-[#17111f]",
    progressBarClass: "bg-gradient-to-r from-[#b79ad6] to-[#5d427a]",
    ambientGlow: "radial-gradient(circle at 86% 18%, rgba(154, 121, 194, 0.24), transparent 58%)",
  },
};

export interface VerseHighlightSwatch {
  id: HighlightRecord["color"];
  labelEn: string;
  labelMl: string;
  verseBgClass: string;
  swatchClass: string;
}

export const VERSE_HIGHLIGHT_SWATCHES: VerseHighlightSwatch[] = [
  {
    id: "amber",
    labelEn: "Saffron Gold",
    labelMl: "സ്വർണ്ണ നിറം",
    verseBgClass:
      "bg-gradient-to-r from-[#f7e7c0]/75 via-[#f6ebd0]/60 to-transparent dark:from-[#c7a46b]/22 dark:via-[#c7a46b]/14 dark:to-transparent",
    swatchClass: "bg-gradient-to-br from-[#f1d18a] to-[#c79a42]",
  },
  {
    id: "sage",
    labelEn: "Botanical Sage",
    labelMl: "പച്ച നിറം",
    verseBgClass:
      "bg-gradient-to-r from-[#cfe8d7]/75 via-[#def0e4]/60 to-transparent dark:from-[#4f8f67]/24 dark:via-[#4f8f67]/14 dark:to-transparent",
    swatchClass: "bg-gradient-to-br from-[#89c9a1] to-[#46825c]",
  },
  {
    id: "sky",
    labelEn: "Lapis Blue",
    labelMl: "നീല നിറം",
    verseBgClass:
      "bg-gradient-to-r from-[#cfe2f4]/75 via-[#dfecf8]/60 to-transparent dark:from-[#4f86b8]/24 dark:via-[#4f86b8]/14 dark:to-transparent",
    swatchClass: "bg-gradient-to-br from-[#8dbde8] to-[#3f71a1]",
  },
  {
    id: "rose",
    labelEn: "Terracotta Rose",
    labelMl: "ചുവപ്പ് നിറം",
    verseBgClass:
      "bg-gradient-to-r from-[#f5d5ce]/75 via-[#f8e3de]/60 to-transparent dark:from-[#c96a56]/24 dark:via-[#c96a56]/14 dark:to-transparent",
    swatchClass: "bg-gradient-to-br from-[#eba091] to-[#b55543]",
  },
];

export const VERSE_HIGHLIGHT_CLASS_MAP: Record<HighlightRecord["color"], string> = {
  amber: VERSE_HIGHLIGHT_SWATCHES[0].verseBgClass,
  sage: VERSE_HIGHLIGHT_SWATCHES[1].verseBgClass,
  sky: VERSE_HIGHLIGHT_SWATCHES[2].verseBgClass,
  rose: VERSE_HIGHLIGHT_SWATCHES[3].verseBgClass,
};

export function getBookCategoryTheme(category: BookCategory): BookCategoryTheme {
  return BOOK_CATEGORY_THEMES[category] ?? BOOK_CATEGORY_THEMES.gospels;
}
