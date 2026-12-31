import { CANON_66 } from "../data/canon.ts";

export interface ExtractedMalayalamRef {
  bookSlug: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  matchedText: string;
}

export interface MalayalamStoryClue {
  id: string;
  patterns: RegExp[];
  bookSlug: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  hintEn: string;
  hintMl: string;
}

const MALAYALAM_DIGITS = "൦൧൨൩൪൫൬൭൮൯";

/**
 * Normalizes Malayalam speech-to-text transcripts:
 * - Converts Malayalam digits (൦-൯) to ASCII (0-9)
 * - Converts legacy virama+ZWJ chillu sequences to atomic Unicode chillus
 * - Strips remaining zero-width chars, normalizes dashes/punctuation/spaces
 */
export function normalizeMalayalamText(input: string): string {
  if (!input) return "";
  let s = input
    // Convert Malayalam numerals to ASCII
    .replace(/[\u0d66-\u0d6f]/g, (ch) => String(MALAYALAM_DIGITS.indexOf(ch)))
    // Legacy ZWJ chillu -> atomic chillu (MUST happen before stripping ZWJ/ZWNJ)
    .replace(/\u0d23\u0d4d\u200d/g, "\u0d7a") // ൺ
    .replace(/\u0d28\u0d4d\u200d/g, "\u0d7b") // ൻ
    .replace(/\u0d30\u0d4d\u200d/g, "\u0d7c") // ർ
    .replace(/\u0d32\u0d4d\u200d/g, "\u0d7d") // ൽ
    .replace(/\u0d33\u0d4d\u200d/g, "\u0d7e") // ൾ
    .replace(/\u0d15\u0d4d\u200d/g, "\u0d7f") // ൿ
    // Common alternate chillu spellings emitted by STT (e.g. "മര്ക്കൊസ്", "യേശൂ", "വര്")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/[–—−]/g, "-")
    .replace(/[,;!?“”"‘’`()\[\]{}]/g, " ")
    // Replace rare dot between digits when spoken as chapter.verse
    .replace(/(\d+)\s*\.\s*(\d+)/g, "$1:$2")
    .replace(/\s+/g, " ")
    .trim();

  return s;
}

/**
 * Strips common Malayalam trailing case suffixes / vowel variants so book stems match
 * regardless of how a speaker inflects the book name ("യോഹന്നാന്റെ", "മത്തായിയുടെ", "റോമർക്ക്", "സങ്കീർത്തനത്തിൽ").
 */
export function stripMalayalamInflection(word: string): string {
  let w = normalizeMalayalamText(word).toLowerCase();
  // Strip common spoken trailing suffixes (longest first)
  const suffixes = [
    "യോട്",
    "യോടു",
    "യിൽനിന്ന്",
    "ിൽനിന്ന്",
    "ിൽനിന്നു",
    "ൽനിന്ന്",
    "ന്റെയും",
    "യുടെയും",
    "ത്തിലുള്ള",
    "ത്തിലൂടെ",
    "ത്തിൻറെ",
    "ത്തിന്റെ",
    "ത്തിലെ",
    "ത്തിൽ",
    "ത്തിന്",
    "ത്തിനു",
    "ത്തിന്",
    "ത്തിനെ",
    "ത്തോട്",
    "ത്തോടു",
    "ന്റെ",
    "ൻറെ",
    "യുടെ",
    "ുടെ",
    "യ്ക്ക്",
    "യ്ക്കു",
    "ക്ക്",
    "ക്കു",
    "ിന്",
    "ിനു",
    "ിന്റെ",
    "ിൻറെ",
    "ിനെ",
    "ിലെ",
    "ിൽ",
    "ിലും",
    "ോട്",
    "ോടു",
    "ായ്",
    "ആയി",
    "ിലെ",
    "ലെ",
    "ൽ",
    "ും",
    "ഉം",
    "ക്ക്",
    "ക്ക്",
    "ക്",
    "ന്റെ",
    "യുടെ",
    "യിലെ",
    "യിൽ",
    "യുടെ",
    "േ",
    "ോ",
  ];
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    for (const suf of suffixes) {
      if (w.length > suf.length + 2 && w.endsWith(suf)) {
        w = w.slice(0, -suf.length);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
  return w.replace(/ു$/, "്");
}

// ---------- Complete Malayalam Number Parser (1..150+) ----------

const ML_UNITS: Array<[string, number]> = [
  ["ഒന്നാമത്തെ", 1],
  ["ഒന്നാമത്", 1],
  ["ഒന്നാം", 1],
  ["ഒന്നിന്റെ", 1],
  ["ഒന്നിൻറെ", 1],
  ["ഒന്നിൽ", 1],
  ["ഒന്നിലെ", 1],
  ["ഒന്നും", 1],
  ["ഒന്നേ", 1],
  ["ഒന്ന്", 1],
  ["ഒന്നു", 1],
  ["ഒന്ന", 1],
  ["രണ്ടാമത്തെ", 2],
  ["രണ്ടാമത്", 2],
  ["രണ്ടാം", 2],
  ["രണ്ടിന്റെ", 2],
  ["രണ്ടിൻറെ", 2],
  ["രണ്ടിൽ", 2],
  ["രണ്ടിലെ", 2],
  ["രണ്ടും", 2],
  ["രണ്ടേ", 2],
  ["രണ്ട്", 2],
  ["രണ്ടു", 2],
  ["രണ്ട", 2],
  ["മൂന്നാമത്തെ", 3],
  ["മൂന്നാമത്", 3],
  ["മൂന്നാം", 3],
  ["മൂന്നിന്റെ", 3],
  ["മൂന്നിൻറെ", 3],
  ["മൂന്നിൽ", 3],
  ["മൂന്നിലെ", 3],
  ["മൂന്നും", 3],
  ["മൂന്നേ", 3],
  ["മൂന്ന്", 3],
  ["മൂന്നു", 3],
  ["മൂന്ന", 3],
  ["നാലാമത്തെ", 4],
  ["നാലാം", 4],
  ["നാലിന്റെ", 4],
  ["നാലിൽ", 4],
  ["നാലും", 4],
  ["നാലേ", 4],
  ["നാല്", 4],
  ["നാലു", 4],
  ["നാല", 4],
  ["അഞ്ചാമത്തെ", 5],
  ["അഞ്ചാം", 5],
  ["അഞ്ചിന്റെ", 5],
  ["അഞ്ചിൽ", 5],
  ["അഞ്ചും", 5],
  ["അഞ്ചേ", 5],
  ["അഞ്ച്", 5],
  ["അഞ്ചു", 5],
  ["അഞ്ച", 5],
  ["ആറാമത്തെ", 6],
  ["ആറാം", 6],
  ["ആറിന്റെ", 6],
  ["ആറിൽ", 6],
  ["ആറും", 6],
  ["ആറേ", 6],
  ["ആറ്", 6],
  ["ആറു", 6],
  ["ആറ", 6],
  ["ഏഴാമത്തെ", 7],
  ["ഏഴാം", 7],
  ["ഏഴിന്റെ", 7],
  ["ഏഴിൽ", 7],
  ["ഏഴും", 7],
  ["ഏഴേ", 7],
  ["ഏഴ്", 7],
  ["ഏഴു", 7],
  ["ഏഴ", 7],
  ["എട്ടാമത്തെ", 8],
  ["എട്ടാം", 8],
  ["എട്ടിന്റെ", 8],
  ["എട്ടിൽ", 8],
  ["എട്ടും", 8],
  ["എട്ടേ", 8],
  ["എട്ട്", 8],
  ["എട്ടു", 8],
  ["എട്ട", 8],
  ["ഒമ്പതാമത്തെ", 9],
  ["ഒൻപതാമത്തെ", 9],
  ["ഒമ്പതാം", 9],
  ["ഒൻപതാം", 9],
  ["ഒമ്പതിന്റെ", 9],
  ["ഒൻപതിന്റെ", 9],
  ["ഒമ്പതിൽ", 9],
  ["ഒൻപതിൽ", 9],
  ["ഒമ്പതും", 9],
  ["ഒൻപതും", 9],
  ["ഒമ്പതേ", 9],
  ["ഒൻപതേ", 9],
  ["ഒമ്പത്", 9],
  ["ഒൻപത്", 9],
  ["ഒമ്പതു", 9],
  ["ഒൻപതു", 9],
  ["ഒമ്പത", 9],
  ["ഒൻപത", 9],
];

const ML_TEENS: Array<[string, number]> = [
  ["പത്തൊമ്പത്", 19],
  ["പത്തൊൻപത്", 19],
  ["പത്തൊമ്പതു", 19],
  ["പത്തൊൻപതു", 19],
  ["പത്തൊമ്പത", 19],
  ["പത്തൊൻപത", 19],
  ["പതിനെട്ട്", 18],
  ["പതിനെട്ടു", 18],
  ["പതിനെട്ട", 18],
  ["പതിനേഴ്", 17],
  ["പതിനേഴു", 17],
  ["പതിനേഴ", 17],
  ["പതിനാറ്", 16],
  ["പതിനാറു", 16],
  ["പതിനാറ", 16],
  ["പതിനഞ്ച്", 15],
  ["പതിനഞ്ചു", 15],
  ["പതിനഞ്ച", 15],
  ["പതിനാല്", 14],
  ["പതിനാലു", 14],
  ["പതിനാല", 14],
  ["പതിമ്മൂന്ന്", 13],
  ["പതിമൂന്ന്", 13],
  ["പതിമ്മൂന്നു", 13],
  ["പതിമൂന്നു", 13],
  ["പതിമ്മൂന്ന", 13],
  ["പതിമൂന്ന", 13],
  ["പന്ത്രണ്ട്", 12],
  ["പന്ത്രണ്ടു", 12],
  ["പന്ത്രണ്ട", 12],
  ["പതിനൊന്ന്", 11],
  ["പതിനൊന്നു", 11],
  ["പതിനൊന്ന", 11],
  ["പത്ത്", 10],
  ["പത്തു", 10],
  ["പത്ത", 10],
];

const ML_TENS: Array<{ combine: string[]; exact: string[]; value: number }> = [
  { combine: ["തൊണ്ണൂറ്റി", "തൊണ്ണൂറ്റിയ", "തൊണ്ണൂറ്റ", "തൊണ്ണൂറ്", "തൊണ്ണൂറു"], exact: ["തൊണ്ണൂറ്", "തൊണ്ണൂറു", "തൊണ്ണൂറ"], value: 90 },
  { combine: ["എൺപത്തി", "എൺപത്തിയ", "എൺപത്ത", "എമ്പത്തി", "എമ്പത്തിയ", "എമ്പത്ത"], exact: ["എൺപത്", "എൺപതു", "എൺപത", "എമ്പത്", "എമ്പതു", "എമ്പത"], value: 80 },
  { combine: ["എഴുപത്തി", "എഴുപത്തിയ", "എഴുപത്ത"], exact: ["എഴുപത്", "എഴുപതു", "എഴുപത"], value: 70 },
  { combine: ["അറുപത്തി", "അറുപത്തിയ", "അറുപത്ത"], exact: ["അറുപത്", "അറുപതു", "അറുപത"], value: 60 },
  { combine: ["അൻപ്പത്തി", "അൻപത്തി", "അൻപത്തിയ", "അൻപത്ത", "അമ്പത്തി", "അമ്പത്തിയ", "അമ്പത്ത"], exact: ["അൻപത്", "അൻപതു", "അൻപത", "അമ്പത്", "അമ്പതു", "അമ്പത"], value: 50 },
  { combine: ["നാൽപ്പത്തി", "നാല്പത്തി", "നാൽപത്തി", "നാൽപ്പത്തിയ", "നാല്പത്തിയ", "നാൽപത്തിയ", "നാൽപ്പത്ത", "നാല്പത്ത", "നാൽപത്ത"], exact: ["നാൽപ്പത്", "നാല്പത്", "നാൽപത്", "നാൽപ്പതു", "നാല്പതു", "നാൽപതു", "നാൽപ്പത", "നാല്പത", "നാൽപത"], value: 40 },
  { combine: ["മുപ്പത്തി", "മുപ്പത്തിയ", "മുപ്പത്ത"], exact: ["മുപ്പത്", "മുപ്പതു", "മുപ്പത"], value: 30 },
  { combine: ["ഇരുപത്തി", "ഇരുപത്തിയ", "ഇരുപത്ത"], exact: ["ഇരുപത്", "ഇരുപതു", "ഇരുപത"], value: 20 },
];

const ML_NUMBER_SUFFIX_RE = /^(?:ാമത്തെ|ആമത്തെ|ാമത്|ആമത്|ാം|ആം|ന്റെ|ൻറെ|ിന്റെ|ിൻറെ|ിലെ|ിൽ|ലെ|ൽ|ിലും|ിന്|ിനു|ഉം|ും|േ|്|ു)?$/;
const ML_SIMPLE_NUM_SUFFIX_RE = /(?:ാമത്തെ|ആമത്തെ|ാമത്|ആമത്|ാം|ആം|ന്റെ|ൻറെ|ിന്റെ|ിൻറെ|ിലെ|ിൽ|ലെ|ൽ|ിലും|ഉം|ും|േ)$/;

function stripNumSuffix(token: string): string {
  return token
    .replace(/^-+|-+$/g, "")
    .replace(ML_SIMPLE_NUM_SUFFIX_RE, "");
}

function parseExactUnitOrTeen(raw: string): number | null {
  const s = stripNumSuffix(raw);
  if (!s) return null;
  for (const [k, v] of ML_TEENS) {
    if (s === k) return v;
  }
  for (const [k, v] of ML_UNITS) {
    if (s === k) return v;
  }
  return null;
}

/**
 * Parses a single Malayalam number token or hyphenated compound (1..199).
 * Handles cardinals ("ഇരുപത്തിമൂന്ന്"), ordinals ("പതിനാറാം"), genitives ("മൂന്നിന്റെ"),
 * locatives ("എട്ടിൽ"), and STT variants ("നാല്പത്തിനാല്"/"നാൽപ്പത്തിനാല്", "ഒമ്പത്"/"ഒൻപത്").
 */
export function parseMalayalamNumberToken(rawToken: string): number | null {
  const cleaned = rawToken.replace(/^-+|-+$/g, "");
  if (!cleaned) return null;
  if (/^\d+$/.test(cleaned)) {
    const n = parseInt(cleaned, 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  let s = cleaned;
  // Also handle optional trailing "-ാം" or "ാം" on compounds
  s = stripNumSuffix(s);
  if (!s) return null;

  // Handle exact "നൂറ്" (100) or "നൂറ്റി..." / "നൂറ്റ..." (101..199)
  if (s === "നൂറ്" || s === "നൂറു" || s === "നൂറ") return 100;

  let base = 0;
  const hundredPrefixes = ["നൂറ്റിയ", "നൂറ്റിപ്പ", "നൂറ്റിപ", "നൂറ്റി", "നൂറ്റ"];
  for (const hp of hundredPrefixes) {
    if (s.startsWith(hp) && s.length > hp.length) {
      base = 100;
      const tail = s.slice(hp.length);
      // Restore leading "പ" when "നൂറ്റിപ്പ"/"നൂറ്റിപ" matched
      s = hp === "നൂറ്റിപ്പ" || hp === "നൂറ്റിപ" ? `പ${tail}` : tail;
      // Handle "നൂറ്റൊന്ന്" -> base=100, s="ൊന്ന്" -> "ഒന്ന്"
      if (s.startsWith("ൊ")) s = `ഒ${s.slice(1)}`;
      if (s.startsWith("െ")) s = `എ${s.slice(1)}`;
      break;
    }
  }

  // Exact teen / unit check (also covers 101..119 after hundred stripping)
  const unitOrTeen = parseExactUnitOrTeen(s);
  if (unitOrTeen !== null) {
    return base + unitOrTeen;
  }

  // Check tens + optional unit (e.g. "ഇരുപത്തിമൂന്ന്", "ഇരുപത്തെട്ട്", "തൊണ്ണൂറ്റൊന്ന്")
  for (const tens of ML_TENS) {
    for (const ex of tens.exact) {
      if (s === ex) return base + tens.value;
    }
    for (const comb of tens.combine) {
      if (s.startsWith(comb)) {
        let rest = s.slice(comb.length);
        if (!rest) return base + tens.value;
        // Strip leading vowel sign 'യ' left by sandhi ("ഇരുപത്തിയെട്ട്" -> "യെട്ട്" / "െട്ട്")
        if (rest.startsWith("ൊ")) rest = `ഒ${rest.slice(1)}`;
        else if (rest.startsWith("െ")) rest = `എ${rest.slice(1)}`;
        else if (rest.startsWith("ാ")) rest = `ആ${rest.slice(1)}`;
        else if (rest.startsWith("ീ") || rest.startsWith("ി")) rest = `ഇ${rest.slice(1)}`;
        else if (rest.startsWith("േ")) rest = `ഏ${rest.slice(1)}`;
        if (rest.startsWith("യ")) {
          const alt = rest.slice(1);
          const vAlt = parseExactUnitOrTeen(alt);
          if (vAlt !== null && vAlt >= 1 && vAlt <= 9) return base + tens.value + vAlt;
        }
        const unit = parseExactUnitOrTeen(rest);
        if (unit !== null && unit >= 1 && unit <= 9) {
          return base + tens.value + unit;
        }
        // Handle sandhi with bare "ഒ" etc. or trailing suffix
        if (ML_NUMBER_SUFFIX_RE.test(rest)) {
          return base + tens.value;
        }
      }
    }
  }

  // Handle "നൂറ്റിയഞ്ച്" (105), "നൂറ്റിയാറ്" (106), "നൂറ്റിയേഴ്" (107), "നൂറ്റിയെട്ട്" (108),
  // "നൂറ്റിയൊന്ന്" (101), "നൂറ്റിയൻപത്"/"നൂറ്റിയമ്പത്" (150) where "നൂറ്റിയ" absorbed the leading vowel
  if (base === 100) {
    const firstChar = s[0];
    if (firstChar === "ഞ" || firstChar === "ഞ" || s.startsWith("ഞ്ച") || s.startsWith("ൻ") || s.startsWith("മ്പ")) {
      const v = parseMalayalamNumberToken(`അ${s}`);
      if (v !== null) return 100 + v;
    }
    if (s.startsWith("ാ")) {
      const v = parseMalayalamNumberToken(`ആ${s.slice(1)}`);
      if (v !== null) return 100 + v;
    }
    if (s.startsWith("േ")) {
      const v = parseMalayalamNumberToken(`ഏ${s.slice(1)}`);
      if (v !== null) return 100 + v;
    }
    if (s.startsWith("െ")) {
      const v = parseMalayalamNumberToken(`എ${s.slice(1)}`);
      if (v !== null) return 100 + v;
    }
    if (s.startsWith("ൊ")) {
      const v = parseMalayalamNumberToken(`ഒ${s.slice(1)}`);
      if (v !== null) return 100 + v;
    }
    if (s.startsWith("യ")) {
      const vAfterY = parseMalayalamNumberToken(s.slice(1));
      if (vAfterY !== null) return 100 + vAfterY;
    }
    if (s.startsWith("ന്ന")) {
      const v = parseMalayalamNumberToken(`ഒ${s}`);
      if (v !== null) return 100 + v;
    }
    if (s.startsWith("റ")) {
      const v = parseMalayalamNumberToken(`ആ${s}`);
      if (v !== null) return 100 + v;
    }
    if (s.startsWith("ഴ")) {
      const v = parseMalayalamNumberToken(`ഏ${s}`);
      if (v !== null) return 100 + v;
    }
    if (s.startsWith("ട്ട")) {
      const v = parseMalayalamNumberToken(`എ${s}`);
      if (v !== null) return 100 + v;
    }
  }

  return null;
}

/**
 * Normalizes Malayalam text so ALL spoken Malayalam numbers (1..150+),
 * chapter/verse markers, ordinal prefixes, and range connectors become clean numeric syntax.
 *
 * Examples:
 * - "യോഹന്നാന്റെ സുവിശേഷം മൂന്നാം അധ്യായം പതിനാറാം വാക്യം" -> "യോഹന്നാന്റെ സുവിശേഷം 3 അധ്യായം 16 വാക്യം"
 * - "സങ്കീർത്തനം നൂറ്റിപ്പത്തൊൻപത് നൂറ്റിയഞ്ച്" -> "സങ്കീർത്തനം 119 105"
 * - "ഒന്നാം കൊരിന്ത്യർ പതിമൂന്ന് നാലു മുതൽ ഏഴു വരെ" -> "1 കൊരിന്ത്യർ 13 4 മുതൽ 7 വരെ"
 */
export function convertMalayalamNumbersToDigits(rawInput: string): string {
  const normalized = normalizeMalayalamText(rawInput);
  if (!normalized) return "";

  const tokens = normalized.split(" ");
  const out: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const next = tokens[i + 1];
    const next2 = tokens[i + 2];

    // Look ahead for 2-word spoken numbers like "നൂറ്റി ഇരുപത്തി മൂന്ന്" or "ഇരുപത്തി മൂന്ന്"
    if (t === "നൂറ്റി" || t === "നൂറ്റി" || t === "നൂറ്റ") {
      if (next && next2) {
        const comb2 = parseMalayalamNumberToken(`നൂറ്റി${next}${next2}`);
        if (comb2 !== null) {
          out.push(String(comb2));
          i += 2;
          continue;
        }
      }
      if (next) {
        const comb1 = parseMalayalamNumberToken(`നൂറ്റി${next}`);
        if (comb1 !== null) {
          out.push(String(comb1));
          i += 1;
          continue;
        }
      }
    }

    // Look ahead for split tens + unit: "ഇരുപത്തി മൂന്ന്" -> "23"
    if (next && /ത്തി$|ത്ത$/.test(t)) {
      const comb = parseMalayalamNumberToken(`${t}${next}`);
      if (comb !== null) {
        out.push(String(comb));
        i += 1;
        continue;
      }
    }

    // Look ahead for "നൂറും ഇരുപത്തിമൂന്നും" / "നൂറ് ഇരുപത്തിമൂന്ന്"
    if (parseMalayalamNumberToken(t) === 100 && next) {
      const sub = parseMalayalamNumberToken(next);
      if (sub !== null && sub >= 1 && sub <= 99) {
        out.push(String(100 + sub));
        i += 1;
        continue;
      }
    }

    // Split hyphenated Malayalam forms like "3-ാം", "23-ൽ", "16-ന്റെ", "1-10"
    const hyphenNum = /^(\d+)-(?:ാം|ആം|ാമത്തെ|ന്റെ|ൻറെ|ിലെ|ിൽ|ലെ|ൽ|ഉം|ും|ന്റെയും|ൻറെയും)$/.exec(t);
    if (hyphenNum) {
      out.push(hyphenNum[1]);
      continue;
    }

    // Also handle attached suffix on digits: "23ൽ", "3ന്റെ", "16ാം", "8ലെ", "28ഉം", "16ആം"
    const gluedNum = /^(\d+)(?:ാം|ആം|ാമത്തെ|ന്റെ|ൻറെ|ിലെ|ിൽ|ലെ|ൽ|ഉം|ും|ന്റെയും|ൻറെയും)$/.exec(t);
    if (gluedNum) {
      out.push(gluedNum[1]);
      continue;
    }

    // Do NOT convert bare "ഒന്ന" if part of a word like "ഒന്നിച്ചു" — parseMalayalamNumberToken only matches exact forms.
    const parsed = parseMalayalamNumberToken(t);
    if (parsed !== null) {
      // Preserve whether it had a connector suffix like "മൂന്നേ" ("3േ" -> "3:")
      const hadColonHint = /േ$/.test(t);
      out.push(hadColonHint ? `${parsed}:` : String(parsed));
      continue;
    }

    out.push(t);
  }

  return out
    .join(" ")
    .replace(/(\d+)\s*:\s*(\d+)/g, "$1:$2")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Complete 66-Book Malayalam & Manglish Alias Map ----------

export const MALAYALAM_BOOK_ALIASES: Record<string, string[]> = {
  genesis: ["ഉല്പത്തി", "ഉൽപ്പത്തി", "ഉൽപത്തി", "ഉത്പത്തി", "ഉല്പത്തിപുസ്തകം", "ulpathi", "ulppathi", "utpathi"],
  exodus: ["പുറപ്പാട്", "പുറപ്പാടു", "പുറപ്പാടുപുസ്തകം", "purappadu", "purappad"],
  leviticus: ["ലേവ്യപുസ്തകം", "ലേവ്യർ", "ലേവ്യ", "levyar", "levyapusthakam"],
  numbers: ["സംഖ്യാപുസ്തകം", "സംഖ്യ", "സംഖ്യാ", "samkhya", "sankhyapusthakam"],
  deuteronomy: ["ആവർത്തനം", "ആവർത്തനപുസ്തകം", "ആവർത്തന", "ആവർത്തനപ്പുസ്തകം", "avarthanam", "aavarthanam"],
  joshua: ["യോശുവ", "യോശുവാ", "ജോഷ്വ", "ജോഷ്വാ", "yoshuva", "yoshua"],
  judges: ["ന്യായാധിപന്മാർ", "ന്യായാധിപൻ", "ന്യായാധിപന്മാർ", "nyayadhipanmar"],
  ruth: ["രൂത്ത്", "രൂത്തു", "റൂത്ത്", "ruthu", "roothu"],
  "1-samuel": ["1 ശമൂവേൽ", "1 ശമുവേൽ", "1 സാമുവൽ", "1 സാമുവേൽ", "1 samuel", "1 samuvel", "1 samuval", "1 shamuel"],
  "2-samuel": ["2 ശമൂവേൽ", "2 ശമുവേൽ", "2 സാമുവൽ", "2 സാമുവേൽ", "2 samuel", "2 samuvel", "2 samuval", "2 shamuel"],
  "1-kings": ["1 രാജാക്കന്മാർ", "1 രാജാക്കൻ", "1 രാജാ", "1 rajakkanmar"],
  "2-kings": ["2 രാജാക്കന്മാർ", "2 രാജാക്കൻ", "2 രാജാ", "2 rajakkanmar"],
  "1-chronicles": ["1 ദിനവൃത്താന്തം", "1 ദിനവൃത്താന്തങ്ങൾ", "1 dinavrithantham"],
  "2-chronicles": ["2 ദിനവൃത്താന്തം", "2 ദിനവൃത്താന്തങ്ങൾ", "2 dinavrithantham"],
  ezra: ["എസ്രാ", "എസ്ര", "esra", "ezra"],
  nehemiah: ["നെഹെമ്യാവു", "നെഹെമ്യാവ്", "നെഹമ്യാവ്", "നെഹമ്യ", "നെഹെമ്യാ", "nehemyavu", "nehemya"],
  esther: ["എസ്ഥേർ", "എസ്തേർ", "എസ്തർ", "esther"],
  job: ["ഇയ്യോബ്", "ഇയ്യോബു", "ജോബ്", "iyyob", "iyyobu"],
  psalms: ["സങ്കീർത്തനങ്ങൾ", "സങ്കീർത്തനം", "സങ്കീർത്തന", "സങ്കീർ", "സങ്കീ", "ദാവീദിന്റെ സങ്കീർത്തനം", "sankeerthanam", "sankeerthanangal", "sankirthanam", "sank"],
  proverbs: ["സദൃശവാക്യങ്ങൾ", "സദൃശവാക്യം", "സദൃശ്യവാക്യങ്ങൾ", "സദൃശ്യവാക്യം", "സദൃശ", "സദൃശ്യ", "sadrishyavakyangal", "sadrishyam", "sadrisya"],
  ecclesiastes: ["സഭാപ്രസംഗി", "സഭാപ്രസംഗം", "സഭാ പ്രസംഗി", "sabhaprasangi"],
  "song-of-solomon": ["ഉത്തമഗീതം", "ഉത്തമഗീതങ്ങൾ", "സോളമന്റെ ഗീതം", "ഉത്തമ ഗീതം", "uthamageetham", "uthamageethangal"],
  isaiah: ["യെശയ്യാവു", "യെശയ്യാവ്", "യെശയ്യാ", "ഏശയ്യ", "ഏശയ്യാ", "യശയ്യാ", "യേശയ്യാവ്", "ഐസയ്യ", "yesayya", "yeshayya", "yesayyavu", "eshayya"],
  jeremiah: ["യിരെമ്യാവു", "യിരെമ്യാവ്", "യിരെമ്യാ", "യിരമ്യാവ്", "ജെറമിയ", "ജറമിയ", "yiremya", "yiremyavu", "yeremiya"],
  lamentations: ["വിലാപങ്ങൾ", "വിലാപം", "വിലാപപുസ്തകം", "vilapangal", "vilapam"],
  ezekiel: ["യെഹെസ്കേൽ", "എസെക്കിയേൽ", "യഹെസ്കേൽ", "എസെക്കീൽ", "yeheskel", "esekkiyel"],
  daniel: ["ദാനീയേൽ", "ദാനിയേൽ", "ഡാനിയൽ", "ഡാനിയേൽ", "daniyel", "daaniyel"],
  hosea: ["ഹോശേയ", "ഹോസേയ", "ഹോശയ", "hoseya"],
  joel: ["യോവേൽ", "ജോയൽ", "യോവൽ", "yovel"],
  amos: ["ആമോസ്", "അമോസ്", "amos"],
  obadiah: ["ഓബദ്യാവു", "ഓബദ്യാവ്", "ഓബദ്യ", "obadyavu", "obadya"],
  jonah: ["യോനാ", "യോന", "ജോനാ", "yona"],
  micah: ["മീഖാ", "മീഖ", "മൈക്ക", "mikha", "meekha"],
  nahum: ["നഹൂം", "നാഹൂം", "nahoom"],
  habakkuk: ["ഹബക്കൂക്", "ഹബക്കൂക്ക്", "ഹബക്കുക്ക്", "habakkook"],
  zephaniah: ["സെഫന്യാവു", "സെഫന്യാവ്", "സെഫന്യാ", "സെഫന്യ", "sefanyavu", "sefanya"],
  haggai: ["ഹഗ്ഗായി", "ഹഗ്ഗായ്", "haggai"],
  zechariah: ["സെഖര്യാവു", "സെഖര്യാവ്", "സെഖര്യ", "സെക്കറിയ", "സക്കറിയ", "sekharyavu", "sakhariya"],
  malachi: ["മലാഖി", "മലാക്കി", "മലാകി", "malakhi", "malaakhi"],
  matthew: ["മത്തായി", "മത്തായിയുടെ", "മത്തായിയുടെ സുവിശേഷം", "വിശുദ്ധ മത്തായി", "മാത്യു", "mathai", "mathayi", "matthai"],
  mark: ["മർക്കൊസ്", "മർക്കോസ്", "മർക്കോസിന്റെ", "മർക്കോസിന്റെ സുവിശേഷം", "മർക്കൊസിന്റെ", "വിശുദ്ധ മർക്കോസ്", "മാർക്ക്", "markkos", "markos", "markkose"],
  luke: ["ലൂക്കൊസ്", "ലൂക്കോസ്", "ലൂക്കൊസിന്റെ", "ലൂക്കോസിന്റെ", "ലൂക്ക", "ലൂക്ക്", "വിശുദ്ധ ലൂക്കോസ്", "lukkos", "lukos", "lukkose", "lookos"],
  john: ["യോഹന്നാൻ", "യോഹന്നാന്റെ", "യോഹന്നാന്റെ സുവിശേഷം", "വിശുദ്ധ യോഹന്നാൻ", "ജോൺ", "yohannan", "yohannante", "yohannaan"],
  acts: ["പ്രവൃത്തികൾ", "അപ്പൊസ്തലപ്രവൃത്തികൾ", "അപ്പോസ്തലപ്രവൃത്തികൾ", "അപ്പൊസ്തല പ്രവർത്തികൾ", "അപ്പോസ്തല പ്രവർത്തികൾ", "പ്രവർത്തികൾ", "പ്രവർത്തി", "pravarthikal", "pravruthikal", "apposthalapravarthikal"],
  romans: ["റോമർ", "റോമാ", "റോമാലേഖനം", "റോമർക്കുള്ള", "റോമർക്ക്", "റോമർക്കു", "റോമാക്കാർ", "romar", "roma", "romarkku"],
  "1-corinthians": ["1 കൊരിന്ത്യർ", "1 കൊറിന്ത്യർ", "1 കൊരിന്ത്യ", "1 കൊറിന്ത്യ", "1 കൊരിന്ത്യർക്ക്", "1 korinthyar", "1 corinthyar"],
  "2-corinthians": ["2 കൊരിന്ത്യർ", "2 കൊറിന്ത്യർ", "2 കൊരിന്ത്യ", "2 കൊറിന്ത്യ", "2 കൊരിന്ത്യർക്ക്", "2 korinthyar", "2 corinthyar"],
  galatians: ["ഗലാത്യർ", "ഗലാത്തിയർ", "ഗലാത്യ", "ഗലാത്തിയ", "ഗലാത്യലേഖനം", "galathyar", "galathiyar"],
  ephesians: ["എഫെസ്യർ", "എഫേസ്യർ", "എഫെസിയർ", "എഫെസ്യ", "എഫേസ്യ", "എഫെസ്യലേഖനം", "efesyar", "ephesyar"],
  philippians: ["ഫിലിപ്പിയർ", "ഫിലിപ്യർ", "ഫിലിപ്പ്യർ", "ഫിലിപ്പിയ", "ഫിലിപ്പി", "filippyar", "philippyar", "filippiyar"],
  colossians: ["കൊലൊസ്സ്യർ", "കൊലോസ്യർ", "കൊലൊസ്യർ", "കൊലോസ്സ്യർ", "കൊലൊസ്സ്യ", "കൊലോസ്യ", "kolosyar", "colosyar"],
  "1-thessalonians": ["1 തെസ്സലൊനീക്യർ", "1 തെസ്സലോനീക്യർ", "1 തെസ്സലോനിക്കർ", "1 തെസലോനീക്യർ", "1 തെസ്സലൊനീക്യ", "1 thessalonikyar"],
  "2-thessalonians": ["2 തെസ്സലൊനീക്യർ", "2 തെസ്സലോനീക്യർ", "2 തെസ്സലോനിക്കർ", "2 തെസലോനീക്യർ", "2 തെസ്സലൊനീക്യ", "2 thessalonikyar"],
  "1-timothy": ["1 തിമൊഥെയൊസ്", "1 തിമോത്തിയോസ്", "1 തിമോഥെയോസ്", "1 തിമൊഥെയോസ്", "1 തിമൊ", "1 തിമോ", "1 timothyos", "1 thimothiyos"],
  "2-timothy": ["2 തിമൊഥെയൊസ്", "2 തിമോത്തിയോസ്", "2 തിമോഥെയോസ്", "2 തിമൊഥെയോസ്", "2 തിമൊ", "2 തിമോ", "2 timothyos", "2 thimothiyos"],
  titus: ["തീത്തൊസ്", "തീത്തോസ്", "തീത്തൊ", "തീത്തോ", "ടൈറ്റസ്", "theethos", "thithos"],
  philemon: ["ഫിലേമോൻ", "ഫിലേമൊൻ", "ഫിലെമോൻ", "filemon", "philemon"],
  hebrews: ["എബ്രായർ", "ഹെബ്രായർ", "എബ്രായ", "ഹെബ്രായ", "എബ്രായലേഖനം", "ebrayar", "hebrayar"],
  james: ["യാക്കോബ്", "യാക്കോബു", "യാക്കൊബ്", "ജെയിംസ്", "yakkob", "yakob"],
  "1-peter": ["1 പത്രൊസ്", "1 പത്രോസ്", "1 പത്രോ", "1 പീറ്റർ", "1 pathros", "1 pathrose"],
  "2-peter": ["2 പത്രൊസ്", "2 പത്രോസ്", "2 പത്രോ", "2 പീറ്റർ", "2 pathros", "2 pathrose"],
  "1-john": ["1 യോഹന്നാൻ", "1 യോഹന്നാന്റെ", "1 യോഹന്നാൻ ലേഖനം", "1 yohannan"],
  "2-john": ["2 യോഹന്നാൻ", "2 യോഹന്നാന്റെ", "2 യോഹന്നാൻ ലേഖനം", "2 yohannan"],
  "3-john": ["3 യോഹന്നാൻ", "3 യോഹന്നാന്റെ", "3 യോഹന്നാൻ ലേഖനം", "3 yohannan"],
  jude: ["യൂദാ", "യൂദ", "യൂദാസ്", "ജൂഡ്", "yooda", "yuda"],
  revelation: ["വെളിപ്പാട്", "വെളിപാട്", "വെളിപ്പാടു", "വെളിപാടു", "വെളിപ്പാടുപുസ്തകം", "വെളിപാടുപുസ്തകം", "velippadu", "velipadu"],
};

interface CompiledAlias {
  slug: string;
  aliasNorm: string;
  aliasStripped: string;
  maxChapters: number;
  hasLeadingDigit: boolean;
}

let cachedAliases: CompiledAlias[] | null = null;

function getCompiledAliases(): CompiledAlias[] {
  if (cachedAliases) return cachedAliases;
  const list: CompiledAlias[] = [];
  for (const book of CANON_66) {
    const rawSet = new Set<string>([
      book.nameMl,
      book.nameEn.toLowerCase(),
      ...(MALAYALAM_BOOK_ALIASES[book.slug] || []),
    ]);
    for (const raw of rawSet) {
      const aliasNorm = normalizeMalayalamText(raw).toLowerCase();
      if (!aliasNorm || aliasNorm.length < 2) continue;
      list.push({
        slug: book.slug,
        aliasNorm,
        aliasStripped: stripMalayalamInflection(aliasNorm),
        maxChapters: book.chapterCount,
        hasLeadingDigit: /^[1-3]\s/.test(aliasNorm),
      });
    }
  }
  // Longest aliases first so "1 യോഹന്നാൻ" matches before "യോഹന്നാൻ" and "2 കൊരിന്ത്യർ" before "കൊരിന്ത്യർ"
  list.sort((a, b) => b.aliasNorm.length - a.aliasNorm.length);
  cachedAliases = list;
  return list;
}

/**
 * Resolves a Malayalam or Manglish book phrase (even inflected, e.g. "യോഹന്നാന്റെ സുവിശേഷം",
 * "കൊരിന്ത്യർക്ക്", "1 പത്രോസിന്റെ") to a canonical book slug.
 */
export function resolveMalayalamBookSlug(phrase: string): string | null {
  const norm = normalizeMalayalamText(phrase).toLowerCase();
  if (!norm) return null;
  const stripped = stripMalayalamInflection(norm);
  const aliases = getCompiledAliases();

  for (const a of aliases) {
    if (norm === a.aliasNorm || stripped === a.aliasNorm || stripped === a.aliasStripped) {
      return a.slug;
    }
  }
  return null;
}

/**
 * Extracts Bible references from natural spoken Malayalam sentences in ANY common phrasing:
 * - "യോഹന്നാന്റെ സുവിശേഷം മൂന്നാം അധ്യായം പതിനാറാം വാക്യം വായിക്കാം" -> John 3:16
 * - "കൊരിന്ത്യർക്ക് എഴുതിയ ഒന്നാം ലേഖനം പതിമൂന്നാം അധ്യായം നാലു മുതൽ ഏഴു വരെ" -> 1 Corinthians 13:4-7
 * - "സങ്കീർത്തനം ഇരുപത്തിമൂന്നിൽ നിന്ന് ഒന്നാം വാക്യം" -> Psalms 23:1
 * - "റോമർ 8-ന്റെ 28" / "റോമർ 8ൽ 28" / "യോഹന്നാൻ മൂന്നേ പതിനാറ്" -> Romans 8:28 / John 3:16
 * - "മൂന്നാം അധ്യായം പതിനാറാം വാക്യം യോഹന്നാൻ" (reversed word order!) -> John 3:16
 * - "സങ്കീർത്തനം തൊണ്ണൂറ്റൊന്ന് വായിക്കാം" -> Psalms 91:1
 */
export function extractMalayalamBookReferences(rawInput: string): ExtractedMalayalamRef[] {
  if (!rawInput || !rawInput.trim()) return [];

  // Step 1: Normalize Malayalam unicode & convert all spoken numbers to digits
  let s = convertMalayalamNumbersToDigits(rawInput);

  // Step 2: Reorder common Malayalam epistle phrasing:
  // "കൊരിന്ത്യർക്ക് എഴുതിയ 1 ലേഖനം 13" -> "1 കൊരിന്ത്യർ 13"
  // "യോഹന്നാൻ എഴുതിയ 2 ലേഖനം 1" -> "2 യോഹന്നാൻ 1"
  // "പത്രോസ് എഴുതിയ 1 ലേഖനം 5" -> "1 പത്രോസ് 5"
  s = s.replace(
    /([\u0d00-\u0d7f]+)\s+എഴുതിയ\s+([1-3])\s+(?:ലേഖനം|ലേഖനത്തിൽ|ലേഖനത്തിന്റെ|പുസ്തകം|സുവിശേഷം)/g,
    "$2 $1"
  );

  // Step 3: Normalize verse ranges FIRST (before stripping suffixes like "ൽ" inside "മുതൽ"!)
  const rangeNormalized = s
    .replace(
      /(\d+)\s+(?:മുതൽ|മുതല്|തൊട്ട്|തൊട്ടു)\s+(\d+)(?:\s*(?:വരെയുള്ള|വരെ))?/g,
      "$1-$2"
    );

  // Also detect Malayalam "അഞ്ചും ആറും" / "5 ഉം 6 ഉം" consecutive pair when original had "-ഉം" / "ും"
  const origNorm = normalizeMalayalamText(rawInput);
  const hasConsecutiveUm = /ും\s+[\u0d00-\u0d7f\d]+ും/.test(origNorm);

  // Step 4: Remove standalone filler devotional words while preserving book stems (e.g. "മത്തായി", "സദൃശവാക്യങ്ങൾ", "യോഹന്നാന്റെ")
  const fillerRe =
    /(?:^|\s)(?:വിശുദ്ധ|അപ്പൊസ്തലനായ|അപ്പോസ്തലനായ|പ്രവാചകനായ|ദാവീദിന്റെ|പൗലോസ്|പൗലൊസ്|എഴുതിയ|സുവിശേഷം|സുവിശേഷത്തിൽ|സുവിശേഷത്തിന്റെ|ലേഖനം|ലേഖനത്തിൽ|ലേഖനത്തിന്റെ|പുസ്തകം|പുസ്തകത്തിൽ|പുസ്തകത്തിന്റെ|അദ്ധ്യായം|അധ്യായം|അദ്ധ്യായത്തിൽ|അധ്യായത്തിൽ|അദ്ധ്യായത്തിന്റെ|അധ്യായത്തിന്റെ|അധ്യായത്തിലെ|അദ്ധ്യായത്തിലെ|അദ്ധ്യായ|അധ്യായ|പ്രവചനം|ഭാഗം|ഭാഗത്ത്|നമുക്ക്|ദയവായി|നിങ്ങൾ|എല്ലാവരും|വായിക്കാം|വായിക്കുക|നോക്കാം|നോക്കുക|തുറക്കാം|തുറക്കുക|കേൾക്കാം|കണ്ടുവരുന്നു|എന്ന്|എന്നു|പറയുന്നു|പറഞ്ഞിരിക്കുന്നു|കാണാം|നിൽക്കാം|ആയ|ആയി)(?=\s|$)/g;
  const cleanForScan = rangeNormalized
    .replace(fillerRe, " ")
    .replace(fillerRe, " ")
    .replace(/(?:^|\s)(?:വാക്യം|വാക്യങ്ങൾ|വാക്യത്തിൽ|വാക്യത്തിലെ|വാക്യത്തിന്റെ|വചനം|വചനത്തിൽ|വചനത്തിന്റെ|വചനങ്ങൾ)(?=\s|$)/g, " വാ ")
    // Restore trailing chillu on genitive book forms ("യോഹന്നാന്റെ" -> "യോഹന്നാൻ")
    .replace(/([\u0d00-\u0d7f]{3,})ാന്റെ(?=\s|$)/g, "$1ാൻ")
    .replace(/([\u0d00-\u0d7f]{3,})ന്റെ(?=\s|$)/g, "$1ൻ")
    .replace(/([\u0d00-\u0d7f]{3,})യുടെ(?=\s|$)/g, "$1")
    .replace(/([\u0d00-\u0d7f]{3,})ത്തിൽ(?=\s|$)/g, "$1ം")
    .replace(/([\u0d00-\u0d7f]{3,})ിൽ(?=\s|$)/g, "$1്")
    .replace(/([\u0d00-\u0d7f]{3,})ക്ക്(?=\s|$)/g, "$1")
    .replace(/\s+(?:നിന്ന്|നിന്നു|ഉള്ള)(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const results: ExtractedMalayalamRef[] = [];
  const seen = new Set<string>();
  const pushRef = (bookSlug: string, chapter: number, verse: number, endVerse?: number) => {
    const book = CANON_66.find((b) => b.slug === bookSlug);
    if (!book) return;
    const ch = Math.max(1, Math.min(book.chapterCount, chapter));
    const v = Math.max(1, verse);
    const ev = endVerse && endVerse > v ? endVerse : undefined;
    const key = `${bookSlug}:${ch}:${v}:${ev || ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push({ bookSlug, chapter: ch, verse: v, endVerse: ev, matchedText: rawInput.trim() });
  };

  const aliases = getCompiledAliases();

  // Pass A: Direct alias scan with following chapter/verse numbers in `cleanForScan`
  // Track consumed indices so "1 യോഹന്നാൻ" doesn't also trigger "യോഹന്നാൻ"
  const consumedSpans: Array<[number, number]> = [];
  const overlaps = (start: number, end: number) =>
    consumedSpans.some(([s0, e0]) => Math.max(s0, start) < Math.min(e0, end));

  const lowerScan = cleanForScan.toLowerCase();

  for (const a of aliases) {
    // Only test Malayalam or Manglish aliases long enough to avoid false positives
    if (a.aliasNorm.length < 2) continue;
    let searchFrom = 0;
    while (searchFrom < lowerScan.length) {
      const idx = lowerScan.indexOf(a.aliasNorm, searchFrom);
      if (idx === -1) break;
      searchFrom = idx + 1;

      const endIdx = idx + a.aliasNorm.length;
      // Ensure left boundary is start of string or space
      if (idx > 0 && lowerScan[idx - 1] !== " ") continue;
      // Allow right boundary to be space, end of string, or Malayalam inflection chars
      const afterSlice = lowerScan.slice(endIdx, endIdx + 64);
      // Require at least one explicit separator (space, colon, dot, or "വാ") between chapter and verse digits!
      const numTail =
        /^(?:[\u0d00-\u0d7f]{0,8})?\s*(\d{1,3})(?:\s*[:.]\s*|\s+വാ\s+|\s+)(\d{1,3})(?:\s*-\s*(\d{1,3}))?(?:\s+(\d{1,3}))?(?=\s|$)/.exec(
          afterSlice
        );
      const chOnlyTail =
        /^(?:[\u0d00-\u0d7f]{0,8})?\s*(\d{1,3})(?=\s|$)/.exec(afterSlice);

      // Avoid matching a Malayalam book stem inside an unrelated long word
      const rightChar = lowerScan[endIdx];
      if (rightChar && /[a-z0-9]/.test(rightChar)) continue;
      if (rightChar && rightChar !== " " && a.aliasNorm.length <= 3) continue;

      if (overlaps(idx, endIdx)) continue;

      if (numTail && (!a.aliasNorm.match(/^[a-z]/) || rightChar === " " || !rightChar)) {
        const ch = parseInt(numTail[1], 10);
        const v1 = parseInt(numTail[2], 10);
        const explicitEnd = numTail[3] ? parseInt(numTail[3], 10) : undefined;
        const umEnd =
          !explicitEnd && hasConsecutiveUm && numTail[4]
            ? parseInt(numTail[4], 10)
            : undefined;
        const v2 =
          explicitEnd ??
          (umEnd !== undefined && umEnd === v1 + 1 ? umEnd : undefined);
        // Sanity check: chapter must be within book's chapter count
        if (ch >= 1 && ch <= a.maxChapters && v1 >= 1 && v1 <= 176) {
          pushRef(a.slug, ch, v1, v2);
          consumedSpans.push([idx, endIdx + numTail[0].length]);
          break;
        }
      }

      if (chOnlyTail && (!a.aliasNorm.match(/^[a-z]/) || rightChar === " " || !rightChar)) {
        const ch = parseInt(chOnlyTail[1], 10);
        if (ch >= 1 && ch <= a.maxChapters) {
          pushRef(a.slug, ch, 1);
          consumedSpans.push([idx, endIdx + chOnlyTail[0].length]);
          break;
        }
      }
    }
  }

  // Pass B0: Malayalam Psalm-chapter-first phrasing:
  // "ദാവീദിന്റെ 23-ാം സങ്കീർത്തനം", "തൊണ്ണൂറ്റൊന്നാം സങ്കീർത്തനം ഒന്നാം വാക്യം"
  if (results.length === 0) {
    const psalmFirst = /(?:^|\s)(\d{1,3})\s+(?:സങ്കീർത്തനം|സങ്കീർത്തനങ്ങൾ|സങ്കീർത്തനത്തിൽ)(?:\s+(?:വാ\s+)?(\d{1,3})(?:\s*-\s*(\d{1,3}))?)?(?=\s|$)/.exec(
      cleanForScan
    );
    if (psalmFirst) {
      const ch = parseInt(psalmFirst[1], 10);
      const v1 = psalmFirst[2] ? parseInt(psalmFirst[2], 10) : 1;
      const v2 = psalmFirst[3] ? parseInt(psalmFirst[3], 10) : undefined;
      if (ch >= 1 && ch <= 150) {
        pushRef("psalms", ch, v1, v2);
      }
    }
  }

  // Pass B: Reversed Malayalam word order, e.g. "മൂന്നാം അധ്യായം പതിനാറാം വാക്യം യോഹന്നാൻ"
  // or "3 16 യോഹന്നാന്റെ സുവിശേഷം"
  if (results.length === 0) {
    const revMatch = /(\d{1,3})(?:\s*[:.]\s*|\s+വാ\s+|\s+)(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s+(?:വാ\s+)?((?:[1-3]\s+)?[\u0d00-\u0d7f]{2,30})/.exec(
      cleanForScan
    );
    if (revMatch) {
      const ch = parseInt(revMatch[1], 10);
      const v1 = parseInt(revMatch[2], 10);
      const v2 = revMatch[3] ? parseInt(revMatch[3], 10) : undefined;
      const slug = resolveMalayalamBookSlug(revMatch[4]);
      if (slug) {
        pushRef(slug, ch, v1, v2);
      }
    }
  }

  // Pass C: Standalone chapter/verse with Malayalam book name separated by a couple of words
  // e.g., "യോഹന്നാൻ സുവിശേഷത്തിൽ നമ്മൾ വായിക്കുന്നത് 3 അധ്യായം 16 വാക്യം"
  if (results.length === 0) {
    for (const a of aliases) {
      if (a.aliasNorm.length < 3) continue;
      if (lowerScan.includes(a.aliasNorm)) {
        const chVerse = /(\d{1,3})(?:\s*[:.]\s*|\s+വാ\s+|\s+)(\d{1,3})(?:\s*-\s*(\d{1,3}))?/.exec(
          lowerScan
        );
        if (chVerse) {
          const ch = parseInt(chVerse[1], 10);
          const v1 = parseInt(chVerse[2], 10);
          const v2 = chVerse[3] ? parseInt(chVerse[3], 10) : undefined;
          if (ch >= 1 && ch <= a.maxChapters && v1 >= 1 && v1 <= 176) {
            pushRef(a.slug, ch, v1, v2);
            break;
          }
        }
      }
    }
  }

  return results;
}

// ---------- Rich Malayalam Sermon Story, Quote & Theme Corpus (45+ clues) ----------

export const MALAYALAM_STORY_CLUES: MalayalamStoryClue[] = [
  {
    id: "genesis-creation",
    patterns: [/ആദിയിൽ\s*ദൈവം\s*ആകാശ/, /വെളിച്ചം\s*ഉണ്ടാകട്ടെ/],
    bookSlug: "genesis",
    chapter: 1,
    verse: 1,
    hintEn: "Creation",
    hintMl: "സൃഷ്ടി",
  },
  {
    id: "noah-ark",
    patterns: [/നോഹയുടെ\s*പെട്ടകം/, /നോഹ\s*പെട്ടകം/, /മഹാപ്രളയം/],
    bookSlug: "genesis",
    chapter: 6,
    verse: 14,
    hintEn: "Noah's Ark",
    hintMl: "നോഹയുടെ പെട്ടകം",
  },
  {
    id: "burning-bush",
    patterns: [/കത്തുന്ന\s*മുൾപ്പടർപ്പ/, /മുൾപ്പടർപ്പിൽ\s*കണ്ട/, /ആകുന്നവൻ\s*ഞാൻ\s*ആകുന്നു/],
    bookSlug: "exodus",
    chapter: 3,
    verse: 14,
    hintEn: "Burning Bush",
    hintMl: "കത്തുന്ന മുൾപ്പടർപ്പ്",
  },
  {
    id: "red-sea",
    patterns: [/ചെങ്കടൽ\s*പിളർ/, /ചെങ്കടൽ\s*രണ്ടായി/, /മോശെ\s*ചെങ്കടൽ/],
    bookSlug: "exodus",
    chapter: 14,
    verse: 21,
    hintEn: "Parting of the Red Sea",
    hintMl: "ചെങ്കടൽ വിഭജനം",
  },
  {
    id: "ten-commandments",
    patterns: [/പത്ത്\s*കല്പന/, /പത്തു\s*കല്പന/, /10\s*കല്പന/],
    bookSlug: "exodus",
    chapter: 20,
    verse: 1,
    endVerse: 3,
    hintEn: "Ten Commandments",
    hintMl: "പത്ത് കല്പനകൾ",
  },
  {
    id: "joshua-strong",
    patterns: [/ഉറപ്പും\s*ധൈര്യവും/, /ഭയപ്പെടുകയോ\s*ഭ്രമിക്കുകയോ/],
    bookSlug: "joshua",
    chapter: 1,
    verse: 9,
    hintEn: "Be Strong & Courageous",
    hintMl: "ഉറപ്പും ധൈര്യവും",
  },
  {
    id: "jericho-wall",
    patterns: [/യെരീഹോ\s*മതിൽ/, /യെരീഹോവിന്റെ\s*മതിൽ/, /ജെറിക്കോ\s*മതിൽ/],
    bookSlug: "joshua",
    chapter: 6,
    verse: 20,
    hintEn: "Walls of Jericho",
    hintMl: "യെരീഹോ മതിൽ",
  },
  {
    id: "david-goliath",
    patterns: [/ദാവീദും\s*ഗോലിയാത്തും/, /ഗോലിയാത്തിനെ/, /കവിണയും\s*കല്ലും/, /മിനുസമുള്ള\s*കല്ലു/],
    bookSlug: "1-samuel",
    chapter: 17,
    verse: 45,
    hintEn: "David & Goliath",
    hintMl: "ദാവീദും ഗോലിയാത്തും",
  },
  {
    id: "esther-time",
    patterns: [/ഇങ്ങനെയൊരു\s*സമയത്തേ/, /എസ്ഥേർ\s*രാജ്ഞി/],
    bookSlug: "esther",
    chapter: 4,
    verse: 14,
    hintEn: "For Such a Time as This",
    hintMl: "ഇങ്ങനെയൊരു സമയത്തേക്കു",
  },
  {
    id: "psalm-1",
    patterns: [/ദുഷ്ടന്മാരുടെ\s*ആലോചന/, /നീർത്തോടരികെ\s*നട്ടിരിക്കുന്ന/],
    bookSlug: "psalms",
    chapter: 1,
    verse: 1,
    endVerse: 3,
    hintEn: "Blessed Is the One",
    hintMl: "ആലോചനപ്രകാരം നടക്കാത്തവൻ",
  },
  {
    id: "good-shepherd",
    patterns: [
      /നല്ല\s*ഇടയൻ/,
      /യഹോവ\s*എന്റെ\s*ഇടയൻ/,
      /എനിക്ക്\s*ഒരു\s*കുറവും/,
      /പച്ചയായ\s*പുൽപ്പുറ/,
      /സ്വസ്ഥതയുള്ള\s*വെള്ള/,
      /മരണനിഴലിൻ/,
      /അന്ധകാര\s*താഴ്വര/,
    ],
    bookSlug: "psalms",
    chapter: 23,
    verse: 1,
    endVerse: 4,
    hintEn: "The Lord Is My Shepherd",
    hintMl: "യഹോവ എന്റെ ഇടയൻ",
  },
  {
    id: "psalm-27",
    patterns: [/യഹോവ\s*എന്റെ\s*വെളിച്ചവും/, /എന്റെ\s*രക്ഷയുമാകുന്നു/, /ഞാൻ\s*ആരെ\s*ഭയപ്പെടും/],
    bookSlug: "psalms",
    chapter: 27,
    verse: 1,
    hintEn: "The Lord Is My Light",
    hintMl: "യഹോവ എന്റെ വെളിച്ചം",
  },
  {
    id: "psalm-34",
    patterns: [/രുചിച്ചറിവിൻ/, /യഹോവ\s*നല്ലവനെന്നു/],
    bookSlug: "psalms",
    chapter: 34,
    verse: 8,
    hintEn: "Taste and See",
    hintMl: "രുചിച്ചറിവിൻ",
  },
  {
    id: "psalm-46",
    patterns: [/സങ്കേതവും\s*ബലവും/, /കഷ്ടതകളിൽ\s*ഏറ്റവും\s*അടുത്ത/, /അടങ്ങിയിരിപ്പിൻ/],
    bookSlug: "psalms",
    chapter: 46,
    verse: 1,
    hintEn: "God Our Refuge & Strength",
    hintMl: "സങ്കേതവും ബലവും",
  },
  {
    id: "psalm-51",
    patterns: [/നിർമ്മലഹൃദയം\s*സൃഷ്ടി/, /ശുദ്ധഹൃദയം\s*സൃഷ്ടി/, /സ്ഥിരമായൊരു\s*ആത്മാവിനെ/],
    bookSlug: "psalms",
    chapter: 51,
    verse: 10,
    hintEn: "Create a Clean Heart",
    hintMl: "നിർമ്മലഹൃദയം സൃഷ്ടിക്കേണമേ",
  },
  {
    id: "psalm-91",
    patterns: [/അത്യുന്നതന്റെ\s*മറവിൽ/, /സർവ്വശക്തന്റെ\s*നിഴലിൽ/, /നിനക്കൊരു\s*അനർത്ഥവും/, /നിന്റെ\s*കൂടാരത്തിനടുത്ത്/],
    bookSlug: "psalms",
    chapter: 91,
    verse: 1,
    endVerse: 2,
    hintEn: "Shelter of the Most High",
    hintMl: "അത്യുന്നതന്റെ മറവിൽ",
  },
  {
    id: "psalm-100",
    patterns: [/യഹോവയ്ക്ക്\s*ആർപ്പിടുവിൻ/, /സന്തോഷത്തോടെ\s*സേവിപ്പിൻ/, /സ്തുതികളോടെ\s*അവന്റെ\s*ഗോപുര/],
    bookSlug: "psalms",
    chapter: 100,
    verse: 1,
    endVerse: 4,
    hintEn: "Shout for Joy",
    hintMl: "യഹോവയ്ക്ക് ആർപ്പിടുവിൻ",
  },
  {
    id: "psalm-103",
    patterns: [/എന്റെ\s*മനമേ\s*യഹോവയെ/, /അവന്റെ\s*സകല\s*ഉപകാരങ്ങളെയും/, /ഉപകാരങ്ങളെ\s*മറക്കരുത്/],
    bookSlug: "psalms",
    chapter: 103,
    verse: 1,
    endVerse: 2,
    hintEn: "Bless the Lord, O My Soul",
    hintMl: "എന്റെ മനമേ യഹോവയെ വാഴ്ത്തുക",
  },
  {
    id: "psalm-119-105",
    patterns: [/കാലിനു\s*ദീപവും/, /പാതയ്ക്കു\s*പ്രകാശവും/, /വചനം\s*എന്റെ\s*കാലിനു/],
    bookSlug: "psalms",
    chapter: 119,
    verse: 105,
    hintEn: "Lamp to My Feet",
    hintMl: "കാലിനു ദീപവും പാതയ്ക്കു പ്രകാശവും",
  },
  {
    id: "psalm-121",
    patterns: [/പർവ്വതങ്ങളിലേക്ക്\s*എന്റെ\s*കണ്ണ/, /പർവ്വതങ്ങളിലേക്കു/, /എന്റെ\s*സഹായം\s*എവിടെ\s*നിന്നു/],
    bookSlug: "psalms",
    chapter: 121,
    verse: 1,
    endVerse: 2,
    hintEn: "Where Does My Help Come From",
    hintMl: "എന്റെ സഹായം എവിടെ നിന്നു വരും",
  },
  {
    id: "psalm-139",
    patterns: [/അതിശയമായും\s*ഭയങ്കരമായും/, /ഭയങ്കരമായും\s*അത്ഭുതമായും/],
    bookSlug: "psalms",
    chapter: 139,
    verse: 14,
    hintEn: "Fearfully & Wonderfully Made",
    hintMl: "അതിശയമായും ഭയങ്കരമായും",
  },
  {
    id: "proverbs-3-5",
    patterns: [/പൂർണ്ണഹൃദയത്തോടെ\s*യഹോവയിൽ\s*ആശ്രയി/, /സ്വന്ത\s*വിവേകത്തിൽ\s*ഊന്നരുത്/],
    bookSlug: "proverbs",
    chapter: 3,
    verse: 5,
    endVerse: 6,
    hintEn: "Trust in the Lord",
    hintMl: "പൂർണ്ണഹൃദയത്തോടെ ആശ്രയിക്കുക",
  },
  {
    id: "ecclesiastes-3",
    patterns: [/എല്ലാത്തിനും\s*ഒരു\s*സമയമുണ്ട്/, /കരയുവാൻ\s*ഒരു\s*കാലം/],
    bookSlug: "ecclesiastes",
    chapter: 3,
    verse: 1,
    hintEn: "A Time for Everything",
    hintMl: "എല്ലാത്തിനും ഒരു സമയമുണ്ട്",
  },
  {
    id: "isaiah-40-31",
    patterns: [/കഴുകന്മാരെപ്പോലെ\s*ചിറകടിച്ചു/, /യഹോവയ്ക്കായി\s*കാത്തിരിക്കുന്നവർ/, /പുതിയ\s*ശക്തി\s*പ്രാപിക്കും/],
    bookSlug: "isaiah",
    chapter: 40,
    verse: 31,
    hintEn: "Wings Like Eagles",
    hintMl: "കഴുകന്മാരെപ്പോലെ",
  },
  {
    id: "isaiah-41-10",
    patterns: [/ഭയപ്പെടേണ്ട\s*ഞാൻ\s*നിന്നോടുകൂടെ/, /ഞാൻ\s*നിന്റെ\s*ദൈവമാകുന്നു/, /നീതിയുടെ\s*വലങ്കൈ/],
    bookSlug: "isaiah",
    chapter: 41,
    verse: 10,
    hintEn: "Fear Not, I Am With You",
    hintMl: "ഭയപ്പെടേണ്ട ഞാൻ നിന്നോടുകൂടെയുണ്ട്",
  },
  {
    id: "isaiah-43-2",
    patterns: [/വെള്ളത്തിൽകൂടി\s*കടക്കുമ്പോൾ/, /തീയിൽകൂടി\s*നടക്കുമ്പോൾ/, /തീജ്വാല\s*നിന്നെ\s*ദഹിപ്പിക്കുകയില്ല/],
    bookSlug: "isaiah",
    chapter: 43,
    verse: 2,
    hintEn: "Through the Waters & Fire",
    hintMl: "വെള്ളത്തിലും തീയിലും കൂടെ",
  },
  {
    id: "isaiah-53-5",
    patterns: [/അടിപ്പിണരുകളാൽ\s*നമുക്കു\s*സൗഖ്യം/, /നമ്മുടെ\s*അതിക്രമങ്ങൾക്കുവേണ്ടി/, /നമ്മുടെ\s*സമാധാനത്തിനുള്ള\s*ശിക്ഷ/],
    bookSlug: "isaiah",
    chapter: 53,
    verse: 5,
    hintEn: "By His Stripes We Are Healed",
    hintMl: "അവന്റെ അടിപ്പിണരുകളാൽ",
  },
  {
    id: "jeremiah-29-11",
    patterns: [/നിങ്ങളെക്കുറിച്ചുള്ള\s*എന്റെ\s*വിചാര/, /സമാധാനത്തിനുള്ള\s*വിചാര/, /പ്രത്യാശയുള്ള\s*ഒരു\s*ഭാവി/],
    bookSlug: "jeremiah",
    chapter: 29,
    verse: 11,
    hintEn: "Plans to Prosper You",
    hintMl: "സമാധാനത്തിനുള്ള വിചാരങ്ങൾ",
  },
  {
    id: "daniel-lions",
    patterns: [/സിംഹക്കുഴി/, /സിംഹങ്ങളുടെ\s*കുഴി/, /ദാനിയേലും\s*സിംഹങ്ങളും/],
    bookSlug: "daniel",
    chapter: 6,
    verse: 22,
    hintEn: "Daniel in the Lions' Den",
    hintMl: "സിംഹക്കുഴിയിലെ ദാനിയേൽ",
  },
  {
    id: "jonah-fish",
    patterns: [/മത്സ്യത്തിന്റെ\s*വയറ്റിൽ/, /യോനയും\s*മത്സ്യവും/, /തിമിംഗലത്തിന്റെ\s*വയറ്റിൽ/],
    bookSlug: "jonah",
    chapter: 2,
    verse: 1,
    hintEn: "Jonah & the Great Fish",
    hintMl: "യോനയും മത്സ്യവും",
  },
  {
    id: "beatitudes",
    patterns: [/ആത്മാവിൽ\s*ദരിദ്രരായവർ\s*ഭാഗ്യവാന്മാർ/, /മലയിലെ\s*പ്രസംഗം/, /സ്വർഗ്ഗരാജ്യം\s*അവരുടെത്/],
    bookSlug: "matthew",
    chapter: 5,
    verse: 3,
    endVerse: 6,
    hintEn: "The Beatitudes",
    hintMl: "മലയിലെ പ്രസംഗം",
  },
  {
    id: "lords-prayer",
    patterns: [/സ്വർഗ്ഗസ്ഥനായ\s*ഞങ്ങളുടെ\s*പിതാവേ/, /കർത്താവിന്റെ\s*പ്രാർത്ഥന/, /നിന്റെ\s*നാമം\s*വിശുദ്ധീകരിക്ക/],
    bookSlug: "matthew",
    chapter: 6,
    verse: 9,
    endVerse: 10,
    hintEn: "The Lord's Prayer",
    hintMl: "കർത്താവിന്റെ പ്രാർത്ഥന",
  },
  {
    id: "seek-first",
    patterns: [/ആദ്യം\s*ദൈവരാജ്യവും/, /മറ്റെല്ലാം\s*നിങ്ങളോടു\s*കൂട്ടി/],
    bookSlug: "matthew",
    chapter: 6,
    verse: 33,
    hintEn: "Seek First the Kingdom",
    hintMl: "ആദ്യം ദൈവരാജ്യം അന്വേഷിക്കുക",
  },
  {
    id: "ask-seek-knock",
    patterns: [/ചോദിക്കുവിൻ\s*നിങ്ങൾക്കു\s*ലഭിക്കും/, /അന്വേഷിക്കുവിൻ\s*നിങ്ങൾ\s*കണ്ടെത്തും/, /മുട്ടുവിൻ\s*നിങ്ങൾക്കു\s*തുറക്കും/],
    bookSlug: "matthew",
    chapter: 7,
    verse: 7,
    hintEn: "Ask, Seek, Knock",
    hintMl: "ചോദിക്കുവിൻ ലഭിക്കും",
  },
  {
    id: "come-to-me",
    patterns: [/അദ്ധ്വാനിക്കുന്നവരും\s*ഭാരം\s*ചുമക്കുന്നവരും/, /എന്റെ\s*അടുക്കൽ\s*വരുവിൻ/, /ഞാൻ\s*നിങ്ങൾക്ക്\s*ആശ്വാസം/],
    bookSlug: "matthew",
    chapter: 11,
    verse: 28,
    hintEn: "Come to Me All Who Are Weary",
    hintMl: "അദ്ധ്വാനിക്കുന്നവരും ഭാരം ചുമക്കുന്നവരും",
  },
  {
    id: "great-commission",
    patterns: [/സകല\s*ജാതികളെയും\s*ശിഷ്യരാ/, /മഹാനിയോഗം/, /ആകയാൽ\s*നിങ്ങൾ\s*പുറപ്പെട്ടു/],
    bookSlug: "matthew",
    chapter: 28,
    verse: 19,
    endVerse: 20,
    hintEn: "Great Commission",
    hintMl: "മഹാനിയോഗം",
  },
  {
    id: "good-samaritan",
    patterns: [/നല്ല\s*ശമര്യൻ/, /നല്ല\s*സമരിയാക്കാരൻ/, /കള്ളന്മാരുടെ\s*കയ്യിൽ\s*അകപ്പെട്ട/],
    bookSlug: "luke",
    chapter: 10,
    verse: 30,
    endVerse: 34,
    hintEn: "The Good Samaritan",
    hintMl: "നല്ല ശമര്യൻ",
  },
  {
    id: "prodigal-son",
    patterns: [/മുടിയൻ\s*പുത്രൻ/, /കാണാതെയായ\s*മകൻ/, /ദുർവ്യയക്കാരനായ\s*പുത്രൻ/],
    bookSlug: "luke",
    chapter: 15,
    verse: 20,
    hintEn: "The Prodigal Son",
    hintMl: "മുടിയൻ പുത്രൻ",
  },
  {
    id: "zacchaeus",
    patterns: [/സക്കായി/, /അത്തിമരത്തിൽ\s*കയറി/, /കാട്ടത്തിമരത്തിൽ/],
    bookSlug: "luke",
    chapter: 19,
    verse: 4,
    endVerse: 5,
    hintEn: "Zacchaeus",
    hintMl: "സക്കായി",
  },
  {
    id: "john-1-1",
    patterns: [/ആദിയിൽ\s*വചനം\s*ഉണ്ടായിരുന്നു/, /വചനം\s*ദൈവത്തോടുകൂടെ/],
    bookSlug: "john",
    chapter: 1,
    verse: 1,
    hintEn: "In the Beginning Was the Word",
    hintMl: "ആദിയിൽ വചനം ഉണ്ടായിരുന്നു",
  },
  {
    id: "god-so-loved",
    patterns: [/ലോകത്തെ\s*അത്രയധികം\s*സ്നേഹിച്ചു/, /ഏകജാതനായ\s*പുത്രനിൽ/, /നശിച്ചുപോകാതെ\s*നിത്യജീവൻ/],
    bookSlug: "john",
    chapter: 3,
    verse: 16,
    hintEn: "For God So Loved the World",
    hintMl: "ദൈവസ്നേഹം",
  },
  {
    id: "woman-at-well",
    patterns: [/ശമര്യ\s*സ്ത്രീ/, /സമരിയാ\s*സ്ത്രീ/, /കിണറ്റിൻകരയിലെ\s*സ്ത്രീ/, /ജീവജലം/],
    bookSlug: "john",
    chapter: 4,
    verse: 14,
    hintEn: "Woman at the Well",
    hintMl: "കിണറ്റിൻകരയിലെ സ്ത്രീ",
  },
  {
    id: "abundant-life",
    patterns: [/സമൃദ്ധിയായി\s*ജീവൻ/, /കള്ളൻ\s*മോഷ്ടിക്കുവാനും/, /സമൃദ്ധമായി\s*ഉണ്ടാകുവാൻ/],
    bookSlug: "john",
    chapter: 10,
    verse: 10,
    hintEn: "Abundant Life",
    hintMl: "സമൃദ്ധിയായ ജീവൻ",
  },
  {
    id: "lazarus-wept",
    patterns: [/ലാസറെ\s*പുറത്തു\s*വരിക/, /ലാസറേ\s*പുറത്തുവരിക/, /യേശു\s*കരഞ്ഞു/],
    bookSlug: "john",
    chapter: 11,
    verse: 35,
    hintEn: "Jesus Wept / Lazarus",
    hintMl: "ലാസറിന്റെ ഉയിർപ്പ്",
  },
  {
    id: "way-truth-life",
    patterns: [/വഴിയും\s*സത്യവും\s*ജീവനും/, /ഞാൻ\s*തന്നെ\s*വഴി/],
    bookSlug: "john",
    chapter: 14,
    verse: 6,
    hintEn: "The Way, the Truth & the Life",
    hintMl: "വഴിയും സത്യവും ജീവനും",
  },
  {
    id: "my-peace",
    patterns: [/എന്റെ\s*സമാധാനം\s*ഞാൻ\s*നിങ്ങൾക്കു/, /ഹൃദയം\s*കലങ്ങിപ്പോകരുത്/],
    bookSlug: "john",
    chapter: 14,
    verse: 27,
    hintEn: "Peace I Leave With You",
    hintMl: "എന്റെ സമാധാനം",
  },
  {
    id: "true-vine",
    patterns: [/സാക്ഷാൽ\s*മുന്തിരിവള്ളി/, /ഞാൻ\s*മുന്തിരിവള്ളിയും\s*നിങ്ങൾ\s*കൊമ്പുകളും/],
    bookSlug: "john",
    chapter: 15,
    verse: 5,
    hintEn: "I Am the True Vine",
    hintMl: "സാക്ഷാൽ മുന്തിരിവള്ളി",
  },
  {
    id: "acts-1-8",
    patterns: [/പരിശുദ്ധാത്മാവ്\s*നിങ്ങളുടെ\s*മേൽ\s*വരുമ്പോൾ/, /ഭൂമിയുടെ\s*അറ്റത്തോളം/],
    bookSlug: "acts",
    chapter: 1,
    verse: 8,
    hintEn: "Power of the Holy Spirit",
    hintMl: "പരിശുദ്ധാത്മ ശക്തി",
  },
  {
    id: "pentecost",
    patterns: [/പെന്തെക്കൊസ്ത്/, /പെന്തക്കോസ്ത്/, /അഗ്നിനാവുകൾ/, /അന്യഭാഷകളിൽ\s*സംസാരി/],
    bookSlug: "acts",
    chapter: 2,
    verse: 4,
    hintEn: "Day of Pentecost",
    hintMl: "പെന്തെക്കൊസ്ത്",
  },
  {
    id: "romans-8-1",
    patterns: [/ഒരു\s*ശിക്ഷാവിധിയുമില്ല/, /ക്രിസ്തുയേശുവിലുള്ളവർക്ക്/],
    bookSlug: "romans",
    chapter: 8,
    verse: 1,
    hintEn: "No Condemnation",
    hintMl: "ശിക്ഷാവിധിയില്ല",
  },
  {
    id: "work-together-good",
    patterns: [/സകലവും\s*നന്മയ്ക്കായി/, /നന്മയ്ക്കായി\s*കൂടിവ്യാപരി/, /എല്ലാം\s*നന്മയ്ക്കായി/],
    bookSlug: "romans",
    chapter: 8,
    verse: 28,
    hintEn: "All Things Work for Good",
    hintMl: "സകലവും നന്മയ്ക്കായി",
  },
  {
    id: "romans-8-31",
    patterns: [/ദൈവം\s*നമുക്ക്\s*അനുകൂലമെങ്കിൽ/, /നമുക്കനുകൂലമെങ്കിൽ\s*ആർ/],
    bookSlug: "romans",
    chapter: 8,
    verse: 31,
    hintEn: "If God Is For Us",
    hintMl: "ദൈവം നമുക്കനുകൂലമെങ്കിൽ",
  },
  {
    id: "living-sacrifice",
    patterns: [/ജീവനുള്ള\s*യാഗം/, /മനസ്സ്\s*പുതുക്കി\s*രൂപാന്തര/],
    bookSlug: "romans",
    chapter: 12,
    verse: 1,
    endVerse: 2,
    hintEn: "Living Sacrifice",
    hintMl: "ജീവനുള്ള യാഗം",
  },
  {
    id: "faith-hope-love",
    patterns: [/സ്നേഹം\s*ദീർഘക്ഷമയുള്ളത്/, /വിശ്വാസം\s*പ്രത്യാശ\s*സ്നേഹം/, /ഏറ്റവും\s*വലിയതു\s*സ്നേഹം/],
    bookSlug: "1-corinthians",
    chapter: 13,
    verse: 13,
    hintEn: "Way of Love",
    hintMl: "സ്നേഹത്തിന്റെ വഴി",
  },
  {
    id: "new-creation",
    patterns: [/പുതിയ\s*സൃഷ്ടി/, /പഴയത്\s*കഴിഞ്ഞുപോയി/, /പഴയതു\s*കഴിഞ്ഞുപോയി/],
    bookSlug: "2-corinthians",
    chapter: 5,
    verse: 17,
    hintEn: "New Creation in Christ",
    hintMl: "പുതിയ സൃഷ്ടി",
  },
  {
    id: "grace-sufficient",
    patterns: [/എന്റെ\s*കൃപ\s*നിനക്കു\s*മതി/, /ബലഹീനതയിൽ\s*തികഞ്ഞുവരുന്നു/],
    bookSlug: "2-corinthians",
    chapter: 12,
    verse: 9,
    hintEn: "My Grace Is Sufficient",
    hintMl: "എന്റെ കൃപ നിനക്കു മതി",
  },
  {
    id: "fruit-of-spirit",
    patterns: [/ആത്മാവിന്റെ\s*ഫലം/, /സ്നേഹം\s*സന്തോഷം\s*സമാധാനം/],
    bookSlug: "galatians",
    chapter: 5,
    verse: 22,
    endVerse: 23,
    hintEn: "Fruit of the Spirit",
    hintMl: "ആത്മാവിന്റെ ഫലം",
  },
  {
    id: "saved-by-grace",
    patterns: [/കൃപയാൽ\s*വിശ്വാസം\s*മൂലം/, /കൃപയാലല്ലോ\s*നിങ്ങൾ\s*വിശ്വാസം/],
    bookSlug: "ephesians",
    chapter: 2,
    verse: 8,
    endVerse: 9,
    hintEn: "Saved by Grace Through Faith",
    hintMl: "കൃപയാൽ വിശ്വാസം മൂലം രക്ഷ",
  },
  {
    id: "armor-of-god",
    patterns: [/സർവ്വായുധവർഗ്ഗം/, /സർവ്വായുധവർഗം/, /വിശ്വാസത്തിന്റെ\s*പരിച/, /ആത്മാവിന്റെ\s*വാൾ/],
    bookSlug: "ephesians",
    chapter: 6,
    verse: 11,
    hintEn: "Armor of God",
    hintMl: "സർവ്വായുധവർഗ്ഗം",
  },
  {
    id: "do-not-be-anxious",
    patterns: [/ഒന്നിനെക്കുറിച്ചും\s*വിചാരപ്പെടരുത്/, /എല്ലാ\s*ബുദ്ധിയെയും\s*കവിയുന്ന\s*ദൈവത്തിന്റെ\s*സമാധാനം/],
    bookSlug: "philippians",
    chapter: 4,
    verse: 6,
    endVerse: 7,
    hintEn: "Do Not Be Anxious",
    hintMl: "ഒന്നിനെക്കുറിച്ചും വിചാരപ്പെടരുത്",
  },
  {
    id: "strengthens-me",
    patterns: [/എന്നെ\s*ശക്തനാക്കുന്നവൻ/, /ശക്തനാക്കുന്നവൻ\s*മുഖാന്തരം/, /എല്ലാം\s*ചെയ്യാൻ\s*കഴിയും/],
    bookSlug: "philippians",
    chapter: 4,
    verse: 13,
    hintEn: "Christ Who Strengthens Me",
    hintMl: "ശക്തനാക്കുന്നവൻ മുഖാന്തരം",
  },
  {
    id: "faith-substance",
    patterns: [/ആശിക്കുന്നതിന്റെ\s*ഉറപ്പും/, /കാണാത്ത\s*കാര്യങ്ങളുടെ\s*നിശ്ചയവും/],
    bookSlug: "hebrews",
    chapter: 11,
    verse: 1,
    hintEn: "Definition of Faith",
    hintMl: "വിശ്വാസത്തിന്റെ ഉറപ്പ്",
  },
  {
    id: "hebrews-13-8",
    patterns: [/ഇന്നലെയും\s*ഇന്നും\s*എന്നേക്കും/, /യേശുക്രിസ്തു\s*ഇന്നലെയും/],
    bookSlug: "hebrews",
    chapter: 13,
    verse: 8,
    hintEn: "Same Yesterday, Today & Forever",
    hintMl: "ഇന്നലെയും ഇന്നും എന്നേക്കും",
  },
  {
    id: "james-1-5",
    patterns: [/ജ്ഞാനം\s*കുറവാണെങ്കിൽ/, /ദൈവത്തോട്\s*യാചിക്കട്ടെ/],
    bookSlug: "james",
    chapter: 1,
    verse: 5,
    hintEn: "Ask God for Wisdom",
    hintMl: "ജ്ഞാനത്തിനായി യാചിക്കുക",
  },
  {
    id: "cast-anxiety",
    patterns: [/നിങ്ങളുടെ\s*സകല\s*ചിന്താഭാരവും/, /ഭാരമെല്ലാം\s*അവന്റെ\s*മേൽ/],
    bookSlug: "1-peter",
    chapter: 5,
    verse: 7,
    hintEn: "Cast All Your Anxiety",
    hintMl: "ചിന്താഭാരം അവനിൽ വയ്ക്കുക",
  },
  {
    id: "rev-3-20",
    patterns: [/വാതിൽക്കൽ\s*നിന്നു\s*മുട്ടുന്നു/, /ഇതാ\s*ഞാൻ\s*വാതിൽക്കൽ/],
    bookSlug: "revelation",
    chapter: 3,
    verse: 20,
    hintEn: "Standing at the Door",
    hintMl: "വാതിൽക്കൽ നിന്നു മുട്ടുന്നു",
  },
  {
    id: "rev-21-4",
    patterns: [/കണ്ണുനീരെല്ലാം\s*തുടച്ചുകളയും/, /ഇനി\s*മരണമില്ല/],
    bookSlug: "revelation",
    chapter: 21,
    verse: 4,
    hintEn: "Every Tear Wiped Away",
    hintMl: "കണ്ണുനീരെല്ലാം തുടച്ചുകളയും",
  },
];
