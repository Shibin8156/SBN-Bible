import { CANON_66 } from "../data/canon";
import { getMeasurementById } from "../data/measurements";
import type { MeasurementEntry } from "../types/measurements";

export interface VerseMatchContext {
  /** Canonical 3-letter OSIS/USFM book ID, e.g. "GEN", "MAT", "1CH". */
  bookId?: string;
  /** Book slug, e.g. "genesis", "matthew", "1-chronicles". */
  bookSlug?: string;
  chapter?: number;
  verse?: number;
}

export interface NormalizedVerseContext {
  bookId?: string;
  testament?: "OT" | "NT";
  chapter?: number;
  verse?: number;
}

export interface VerseMeasurementMatch {
  id: string;
  start: number;
  end: number;
  matchedText: string;
  priority: number;
}

export interface NormalizedTextMap {
  norm: string;
  /** origStart[i] = starting UTF-16 index in original string of norm[i]. */
  origStart: number[];
  /** origEnd[i] = exclusive ending UTF-16 index in original string of norm[i]. */
  origEnd: number[];
}

const BOOK_BY_ID = new Map(CANON_66.map((b) => [b.id.toUpperCase(), b]));
const BOOK_BY_SLUG = new Map(CANON_66.map((b) => [b.slug.toLowerCase(), b]));

export function normalizeVerseContext(ctx?: VerseMatchContext): NormalizedVerseContext {
  if (!ctx) return {};
  const book =
    (ctx.bookId ? BOOK_BY_ID.get(ctx.bookId.toUpperCase()) : undefined) ??
    (ctx.bookSlug ? BOOK_BY_SLUG.get(ctx.bookSlug.toLowerCase()) : undefined);
  return {
    bookId: book?.id ?? ctx.bookId?.toUpperCase(),
    testament: book?.testament,
    chapter: ctx.chapter,
    verse: ctx.verse,
  };
}

export function isSameVerse(
  ctx: NormalizedVerseContext,
  bookId: string,
  chapter?: number,
  verse?: number
): boolean {
  if (ctx.bookId !== bookId) return false;
  if (chapter !== undefined && ctx.chapter !== chapter) return false;
  if (verse !== undefined && ctx.verse !== verse) return false;
  return true;
}

export function isVerseInRange(
  ctx: NormalizedVerseContext,
  bookId: string,
  chapter: number,
  startVerse: number,
  endVerse: number
): boolean {
  return (
    ctx.bookId === bookId &&
    ctx.chapter === chapter &&
    ctx.verse !== undefined &&
    ctx.verse >= startVerse &&
    ctx.verse <= endVerse
  );
}

const ZWJ_CHILLU_MAP: Record<string, string> = {
  "\u0d23": "\u0d7a", // ണ + ് + ZWJ -> ൺ
  "\u0d28": "\u0d7b", // ന + ് + ZWJ -> ൻ
  "\u0d30": "\u0d7c", // ര + ് + ZWJ -> ർ
  "\u0d32": "\u0d7d", // ല + ് + ZWJ -> ൽ
  "\u0d33": "\u0d7e", // ള + ് + ZWJ -> ൾ
};

/**
 * Normalizes Malayalam Unicode encoding quirks across Bible editions (IRV & Sathyavedapusthakam):
 * - Strips ZWNJ (\u200c) and ZWJ (\u200d) so ന്‍റെ == ന്റെ and ബേത്‌ലഹേം == ബേത്ലഹേം
 * - Collapses decomposed vowel signs (ൊ -> ൊ, ോ -> ോ, ൌ -> ൗ)
 * - Folds archaic AU sign ൌ (\u0d4c) -> modern ൗ (\u0d57)
 * - Collapses legacy ZWJ chillu sequences to atomic chillus
 * Preserves exact UTF-16 [origStart, origEnd) mappings so underlined spans slice the original text accurately.
 */
export function normalizeMlWithMap(text: string): NormalizedTextMap {
  let norm = "";
  const origStart: number[] = [];
  const origEnd: number[] = [];
  const len = text.length;

  for (let i = 0; i < len; i++) {
    const ch = text[i];

    // Drop invisible ZWNJ / ZWJ joiners
    if (ch === "\u200c" || ch === "\u200d") {
      continue;
    }

    // Legacy ZWJ chillu: consonant + virama + ZWJ -> atomic chillu
    const chillu = ZWJ_CHILLU_MAP[ch];
    if (chillu && i + 2 < len && text[i + 1] === "\u0d4d" && text[i + 2] === "\u200d") {
      // Only treat as chillu when not forming ന്‍റെ (ന + ് + ZWJ + റ)
      if (!(ch === "\u0d28" && i + 3 < len && text[i + 3] === "\u0d31")) {
        norm += chillu;
        origStart.push(i);
        origEnd.push(i + 3);
        i += 2;
        continue;
      }
    }

    // Decomposed vowel signs ൊ -> ൊ, ോ -> ോ, ൌ -> ൗ
    if (ch === "\u0d46" && i + 1 < len) {
      const next = text[i + 1];
      if (next === "\u0d3e") {
        norm += "\u0d4a";
        origStart.push(i);
        origEnd.push(i + 2);
        i += 1;
        continue;
      }
      if (next === "\u0d57" || next === "\u0d4c") {
        norm += "\u0d57";
        origStart.push(i);
        origEnd.push(i + 2);
        i += 1;
        continue;
      }
    }
    if (ch === "\u0d47" && i + 1 < len && text[i + 1] === "\u0d3e") {
      norm += "\u0d4b";
      origStart.push(i);
      origEnd.push(i + 2);
      i += 1;
      continue;
    }

    // Fold archaic ൌ (\u0d4c) -> ൗ (\u0d57)
    if (ch === "\u0d4c") {
      norm += "\u0d57";
      origStart.push(i);
      origEnd.push(i + 1);
      continue;
    }

    // Fold atomic ൻ + ് + റ -> ന + ് + റ so ൻ്റെ == ന്റെ
    if (ch === "\u0d7b" && i + 2 < len && text[i + 1] === "\u0d4d" && text[i + 2] === "\u0d31") {
      norm += "\u0d28\u0d4d\u0d31";
      origStart.push(i, i + 1, i + 2);
      origEnd.push(i + 1, i + 2, i + 3);
      i += 2;
      continue;
    }

    norm += ch;
    origStart.push(i);
    origEnd.push(i + 1);
  }

  return { norm, origStart, origEnd };
}

interface MeasurementPatternRule {
  id: string;
  priority: number;
  regex: RegExp;
  isMalayalam?: boolean;
  when?: (ctx: NormalizedVerseContext, rawText: string) => boolean;
}

const ML_RIGHT = "(?=$|[\\s”’\"')\\].,;:!?—–-])";
const ML_LEFT = "(^|[\\s“‘\"'(\\[,.;:!?—–-])";

function mlMeasure(
  id: string,
  priority: number,
  body: string,
  when?: (ctx: NormalizedVerseContext, rawText: string) => boolean
): MeasurementPatternRule {
  return {
    id,
    priority,
    isMalayalam: true,
    regex: new RegExp(`${ML_LEFT}(${body})${ML_RIGHT}`, "gu"),
    when,
  };
}

function enMeasure(
  id: string,
  priority: number,
  body: string,
  caseSensitive = false,
  when?: (ctx: NormalizedVerseContext, rawText: string) => boolean
): MeasurementPatternRule {
  return {
    id,
    priority,
    isMalayalam: false,
    regex: new RegExp(`\\b(?:${body})\\b`, caseSensitive ? "g" : "gi"),
    when,
  };
}

// Exact verses where IRV/WP translate Greek denarius as വെള്ളിക്കാശ് or പണത്തിന്
const DENARIUS_ML_VERSES = new Set([
  "MAT:18:28",
  "MAT:20:2",
  "MAT:20:9",
  "MAT:20:10",
  "MAT:20:13",
  "MAT:22:19",
  "MRK:6:37",
  "MRK:12:15",
  "MRK:14:5",
  "LUK:7:41",
  "LUK:10:35",
  "JHN:6:7",
  "JHN:12:5",
  "REV:6:6",
]);

function isDenariusMlVerse(ctx: NormalizedVerseContext): boolean {
  if (!ctx.bookId || ctx.chapter === undefined || ctx.verse === undefined) return false;
  return DENARIUS_ML_VERSES.has(`${ctx.bookId}:${ctx.chapter}:${ctx.verse}`);
}

const GERAH_WEIGHT_VERSES = new Set([
  "EXO:30:13",
  "LEV:27:25",
  "NUM:3:47",
  "NUM:18:16",
  "EZK:45:12",
]);

function isGerahWeightContext(ctx: NormalizedVerseContext, rawText: string): boolean {
  if (ctx.bookId && ctx.chapter !== undefined && ctx.verse !== undefined) {
    return GERAH_WEIGHT_VERSES.has(`${ctx.bookId}:${ctx.chapter}:${ctx.verse}`);
  }
  if (ctx.bookId) {
    return ctx.bookId === "EXO" || ctx.bookId === "LEV" || ctx.bookId === "NUM" || ctx.bookId === "EZK";
  }
  return /ഇരുപതു?\s+ഗേര|ശേക്ക|ശേക്കെ|shekel/i.test(rawText);
}

const MEASUREMENT_RULES: MeasurementPatternRule[] = [
  // Multi-word compound phrases first (highest priority)
  enMeasure("sabbath-journey", 98, "Sabbath\\s+day['’]s\\s+journey"),
  mlMeasure(
    "sabbath-journey",
    98,
    "ശബ്ബ(?:ത്ത്|ത്തു|ത്തി)\\s*(?:ദിവസത്തെ|നാളിലെ)\\s+വഴിദൂര[\\u0D00-\\u0D7F]*"
  ),

  enMeasure(
    "days-journey",
    96,
    "(?:a|one|three|seven|eleven)\\s+day['’]?s['’]?\\s+journey|day['’]s\\s+journey"
  ),
  mlMeasure(
    "days-journey",
    96,
    "(?:ഒരു|മൂന്നു?|ഏഴു?|പതിനൊന്നു?)\\s+ദിവസത്തെ\\s+(?:വഴി[\\u0D00-\\u0D7F]*|യാത്രാദൂര[\\u0D00-\\u0D7F]*|യാത്രചെയ്ത[\\u0D00-\\u0D7F]*)"
  ),

  // Royal cubit = 1 common cubit + 1 handbreadth ("ഒരു മുഴവും നാലു വിരലും" in Ezekiel 40:5 & 43:13)
  enMeasure("royal-cubit", 95, "(?:a\\s+)?cubit\\s+and\\s+a\\s+hand(?:breadth|\\s+width)"),
  mlMeasure(
    "royal-cubit",
    95,
    "ഒരു\\s+മുഴവും\\s+നാലു\\s*വിരലും|മുഴത്തോട്\\s+നാലു\\s*വിരലിന്റെ\\s+വീതിയും|മുഴവും\\s+കൈപ്പടവും"
  ),

  enMeasure("measuring-reed", 94, "measuring\\s+(?:reed|rod)|golden\\s+measuring\\s+rod"),
  mlMeasure(
    "measuring-reed",
    94,
    "അളവു\\s*കോൽ|അളവു\\s*കോല[\\u0D00-\\u0D7F]*|അളവുദണ്ഡ[\\u0D00-\\u0D7F]*"
  ),

  enMeasure(
    "three-seahs-flour",
    94,
    "three\\s+measures\\s+of\\s+(?:fine\\s+)?(?:flour|meal)|(?:a|three)\\s+choinix\\s+of\\s+(?:wheat|barley)|choinix\\s+of\\s+wheat"
  ),
  mlMeasure(
    "three-seahs-flour",
    94,
    "മൂന്നു?\\s*(?:പടി|പറ|ഇടങ്ങഴി)\\s*മാവ[\\u0D00-\\u0D7F]*|മൂന്നു?\\s+(?:സെയാ|സേയ)\\s+(?:നേരിയ\\s+)?മാവ[\\u0D00-\\u0D7F]*|ഒരിടങ്ങഴി\\s+ഗോതമ്പ[\\u0D00-\\u0D7F]*|മൂന്നിടങ്ങഴി\\s+യവ[\\u0D00-\\u0D7F]*"
  ),

  enMeasure(
    "biblical-day-hours",
    92,
    "(?:first|third|sixth|ninth|eleventh)\\s+hour(?:\\s+of\\s+the\\s+day)?"
  ),
  mlMeasure(
    "biblical-day-hours",
    92,
    "(?:ഒന്നാം|മൂന്നാം|ആറാം|ഒൻപതാം|ഒമ്പതാം|പതിനൊന്നാം)\\s*മണി(?:\\s*നേര[\\u0D00-\\u0D7F]*|വരെ|ക്ക്|ക്കു)?"
  ),

  enMeasure(
    "night-watches",
    92,
    "(?:first|second|third|fourth|middle|morning)\\s+watch(?:\\s+of\\s+the\\s+night)?|night\\s+watches"
  ),
  mlMeasure(
    "night-watches",
    92,
    "(?:രാത്രി\\s+)?(?:ആദ്യ|രണ്ടാം|മൂന്നാം|മധ്യ|മദ്ധ്യ|നാലാം|പ്രഭാത|ഉഷഃ?കാല)\\s*യാമ[\\u0D00-\\u0D7F]*|യാമങ്ങ[\\u0D00-\\u0D7F]*"
  ),

  enMeasure("military-weights-range", 92, "(?:about\\s+)?a\\s+(?:stone['’]s\\s+throw|bowshot)"),
  mlMeasure("military-weights-range", 92, "കല്ലേറു\\s*ദൂര[\\u0D00-\\u0D7F]*|അമ്പെയ്ത്തു\\s*ദൂര[\\u0D00-\\u0D7F]*"),

  enMeasure("city-walls-plumbline", 92, "plumb\\s+line|plummet"),
  mlMeasure("city-walls-plumbline", 92, "തൂക്കുകട്ട(?:യും|യുടെ|യ്ക്കു|യ്ക്ക്|യിൽ|യെ|ി|ിയും)?"),

  enMeasure("constellations-astronomy", 90, "Pleiades|Orion|Mazzaroth"),
  mlMeasure(
    "constellations-astronomy",
    90,
    "കാർത്തിക(?:യുടെ|യെയും|യും)?|മകയിര(?:ം|ത്തെയും|വും|ത്തിന്റെ)?"
  ),

  // Core Linear Units
  // Strictly avoid മുഴുവൻ/മുഴുവനും (entire/whole), മുഴക്കം/മുഴങ്ങി (sound/roar), മുഴുകി (immersed),
  // മുഴങ്കാൽ (knee), മുഴ (boil/swelling in Lev 22:22), and മുഴകളോടുകൂടി (shield bosses in Job 15:26).
  enMeasure("common-cubit", 82, "cubits?"),
  mlMeasure(
    "common-cubit",
    82,
    "മുഴം|മുഴവും|മുഴവുമായി(?:രുന്നു)?|മുഴവുമുള്ള|മുഴമായിരുന്നു|മുഴത്ത(?:ിൽ|ിന്|ിനു|ിന്റെ|ിനെതിരെ|ിനെതിരെയും|ോട്|ോളം|േ|െ|ാലോ|ാൽ)?|മുഴപ്രകാരം|മുഴങ്ങൾ|മുഴങ്ങള(?:ുടെ|ിൽ|ും|െ|െയും|ോട്|ോടുകൂടി)?|മുഴളവ[\\u0D00-\\u0D7F]*"
  ),

  // Handbreadth in Malayalam Bibles is "നാലു വിരൽ" / "നാലുവിരൽ" (Exo 25:25, 37:12; Ps 39:5; Jer 52:21)
  // — NOT "കൈപ്പടയിൽതന്നെ" (Paul's own handwriting in Gal 6:11).
  enMeasure("handbreadth", 82, "handbreadths?|hand['’]?s\\s+width|hand\\s+width"),
  mlMeasure(
    "handbreadth",
    82,
    "നാലു\\s*വിരൽ(?:\\s+വീതി[\\u0D00-\\u0D7F]*|\\s+നീള[\\u0D00-\\u0D7F]*|\\s+കന[\\u0D00-\\u0D7F]*)?|നാലു\\s*വിരലിന്റെ\\s+വീതി[\\u0D00-\\u0D7F]*|കൈപ്പടവ[\\u0D00-\\u0D7F]*|കൈപ്പത്തി(?:യോളം|വീതി[\\u0D00-\\u0D7F]*)"
  ),

  enMeasure("fingerbreadth", 82, "fingerbreadths?|four\\s+fingers"),
  mlMeasure("fingerbreadth", 82, "വിരൽ\\s*വീതി[\\u0D00-\\u0D7F]*"),

  // Strictly avoid ചാണകം (dung/manure).
  enMeasure("span", 78, "a\\s+span|spans"),
  mlMeasure(
    "span",
    80,
    "ചാൺ|ചാണും|ചാണുകൊണ്ട്|ചാണുകൊണ്ടു|ചാണിന്റെ|ചാണിനു|ചാണിന്|ചാണളവ[\\u0D00-\\u0D7F]*|ചാണുള്ള"
  ),

  // Strictly avoid മാറി/മാറ്റി/മാറ്റം/മാറിടം/മാറത്തടിച്ചു.
  enMeasure("fathom", 82, "fathoms?"),
  mlMeasure("fathom", 82, "മാറെന്ന്|മാറെന്നു|മാറാണ്|മാറാണു|മാറോളം|മാറളവ[\\u0D00-\\u0D7F]*|മാറുകൾ"),

  // Only match "നാഴിക" as stadion when used as a distance measure.
  enMeasure("stadion", 82, "stadia|stadion|furlongs?"),
  mlMeasure(
    "stadion",
    82,
    "സ്റ്റേഡിയ[\\u0D00-\\u0D7F]*|(?:ഏഴു?|പതിനഞ്ചു?|ഇരുപത്തഞ്ച്-മുപ്പത്|മുപ്പതു?|അറുപതു?|നൂറു?|ഇരുനൂറു?|ആയിരത്തിരുനൂറു?|ആയിരത്തിരുനൂറ്)\\s+നാഴിക(?:\\s+ദൂര[\\u0D00-\\u0D7F]*)?|നാഴിക\\s+ദൂര[\\u0D00-\\u0D7F]*"
  ),

  enMeasure("roman-mile", 82, "one\\s+mile|two\\s+miles|miles"),
  mlMeasure("roman-mile", 82, "മൈൽ|മൈല(?:ുകൾ|ുകളോളം|്|ും)?"),

  // Weight & Currency
  enMeasure("shekel-weight", 84, "shekels?(?:\\s+of\\s+(?:silver|gold|bronze|brass|iron))?"),
  mlMeasure(
    "shekel-weight",
    84,
    "ശേക്കെൽ|ശേക്കൽ|ശേ?ക്കെ?ല(?:ും|ിന്|ിനു|ിന്റെ|ിൽ|േ)?"
  ),

  // Strictly distinguish the weight "gerah" (Exo 30:13, Lev 27:25, Num 3:47, Num 18:16, Ezk 45:12)
  // from the Benjaminite man "Gera" (Gen 46:21, Jdg 3:15, 2Sa 16:5, 19:16, 19:18, 1Ki 2:8, 1Ch 8:3,5,7).
  enMeasure("gerah", 84, "gerahs?"),
  mlMeasure("gerah", 84, "ഗേരാ(?:വച്ച്|യും)?|ഗേര", isGerahWeightContext),

  enMeasure("bekah", 84, "bekahs?"),
  mlMeasure("bekah", 84, "ബെക്കാ(?:വും|യുടെ|യ്ക്ക്|യ്ക്കു)?"),

  enMeasure("pim", 84, "pim"),
  mlMeasure("pim", 84, "പീം"),

  // Distinguish Greek mina (Luke 19 "റാത്തൽ" / OT "മാനേ") from Roman pound ("ലിത്ര" / ointment in John 12:3 & 19:39).
  enMeasure("mina-weight", 84, "minas?|pounds?\\s+of\\s+gold"),
  mlMeasure(
    "mina-weight",
    84,
    "മാന[േെ](?:യും|കൾ|യുടെ)?|മനേ(?:യും|കൾ|യുടെ)?|പത്തു\\s*റാത്തൽ(?:\\s+വെള്ളി)?|റാത്തൽ\\s*കൊണ്ട[ു്]|റാത്തലുള്ളവ[\\u0D00-\\u0D7F]*"
  ),
  mlMeasure(
    "mina-weight",
    83,
    "റാത്തൽ",
    (ctx) => isSameVerse(ctx, "LUK", 19)
  ),

  enMeasure("talent-money", 85, "(?:ten\\s+thousand|five|two|one)\\s+talents?"),
  enMeasure("talent-weight", 80, "talents?"),
  mlMeasure(
    "talent-weight",
    82,
    "താലന്ത(?:്|ു|ും|ല്ലോ|ുകൂടെ|ുകൾ|ുകളുടെ|ിന്|ിനു|ിന്റെ)?"
  ),

  enMeasure("roman-pound", 82, "litra(?:i)?|pound(?:s)?\\s+of\\s+(?:ointment|nard|myrrh)"),
  mlMeasure(
    "roman-pound",
    84,
    "ലിത്ര(?:യും|യുടെ)?|[\\u0D00-\\u0D7F]*തൈലം\\s+ഒരു\\s+റാത്തൽ|നൂറു?\\s+റാത്തൽ\\s+മൂറ[\\u0D00-\\u0D7F]*"
  ),
  mlMeasure(
    "roman-pound",
    83,
    "റാത്തൽ",
    (ctx) => isSameVerse(ctx, "JHN", 12, 3) || isSameVerse(ctx, "JHN", 19, 39)
  ),

  enMeasure("denarius", 84, "denarii|denarius|tribute\\s+money|penny\\s+a\\s+day"),
  mlMeasure(
    "denarius",
    84,
    "ദ[ിീെ]നാ(?:ർ|റ്|രുകൾ|റിന്|റിനു|റിന്റെ|റും|രിന്|രിനു|രിന്റെ)|പണം\\s+കരം"
  ),
  mlMeasure(
    "denarius",
    84,
    "വെള്ളിക്കാശ(?:്|ു|ും|ിന്|ിനു)?",
    isDenariusMlVerse
  ),
  mlMeasure(
    "denarius",
    84,
    "ഇരുനൂറ്\\s+പണത്തിന്|ഒരു\\s+ദിവസക്കൂലിയായ\\s+ഒരു\\s+പണത്തിന്",
    (ctx) => isSameVerse(ctx, "JHN", 6, 7) || isSameVerse(ctx, "REV", 6, 6)
  ),

  // Avoid generic "pieces of silver" / "വെള്ളിക്കാശ്" which in OT & Mat 26:15 refer to silver shekels, not Greek drachma.
  enMeasure("drachma", 84, "drachmas?"),
  mlMeasure("drachma", 84, "ദ്രഹ്മ(?:യും|കൾ|യുടെ|യ്ക്ക്|യ്ക്കു|യോളം)?"),

  enMeasure("didrachma", 85, "didrachma|two-drachma|temple\\s+tax"),
  mlMeasure("didrachma", 85, "ദ്വിദ്രഹ്മ[\\u0D00-\\u0D7F]*"),

  enMeasure("stater", 85, "stater|tetradrachm(?:a)?"),
  mlMeasure("stater", 85, "സ്റ്റേറ്റ(?:ർ|റ്|റിന്|റിനു|റും)?|ചതുർദ്രഹ്മപ്പണ[\\u0D00-\\u0D7F]*"),

  enMeasure("lepton", 84, "lepta|lepton|two\\s+(?:small\\s+)?(?:copper\\s+)?coins|mites?"),
  mlMeasure("lepton", 84, "ലെപ്റ്റോൺ|രണ്ടു?\\s+കാശ്"),

  enMeasure("quadrans", 84, "quadrans|kodrantes"),
  mlMeasure(
    "quadrans",
    84,
    "കൊദ്രാന്തസ(?:്|ിന്|ിനു|ും)?|ഒരു\\s+പൈസയ്ക്ക്\\s+തുല്യമായ|ഒരു\\s+പൈസക്കു\\s+ശരിയായ|ഒടുവിലത്തെ\\s+കാശുപോലും|അവസാനത്തെ\\s+കാശുപോലും"
  ),

  enMeasure("assarion", 84, "assari(?:a|on)"),
  mlMeasure("assarion", 84, "അസ്സാര്യോ[\\u0D00-\\u0D7F]*"),
  mlMeasure(
    "assarion",
    84,
    "ചെറിയ\\s+നാണയത്തിന്",
    (ctx) => isSameVerse(ctx, "MAT", 10, 29)
  ),

  enMeasure("daric", 84, "darics?|drams?\\s+of\\s+gold"),
  mlMeasure(
    "daric",
    84,
    "ദാരിക്ക(?:കൾ|ും|്|ിന്)?|പൊൻപണം|തങ്കക്കാശ[\\u0D00-\\u0D7F]*|സ്വർണ്ണ\\s*നാണയ[\\u0D00-\\u0D7F]*"
  ),

  // Volume & Capacity
  enMeasure("ephah", 84, "ephahs?"),
  mlMeasure("ephah", 84, "ഏഫാ(?:യും|യുടെ|യ്ക്ക്|യ്ക്കു|യിൽ|വച്ച്)?"),
  mlMeasure(
    "ephah",
    82,
    "പറയുടെ|പറയും|പറ",
    (ctx) =>
      isSameVerse(ctx, "EXO", 16, 36) ||
      isSameVerse(ctx, "LEV", 19, 36) ||
      isVerseInRange(ctx, "EZK", 45, 10, 14)
  ),

  enMeasure("omer", 84, "omers?"),
  mlMeasure("omer", 84, "ഓമെ(?:ർ|റ്|റും|റിന്|റിനു|റിന്റെ|റിൽ)?"),
  mlMeasure(
    "omer",
    84,
    "ഇടങ്ങഴി(?:വീതം|കൊണ്ട്|കൊണ്ടു|യും)?",
    (ctx) => isSameVerse(ctx, "EXO", 16)
  ),

  // Strictly avoid സേയീർ (Mount Seir) and സേയീര്യർ (Seirites).
  enMeasure("seah", 84, "seahs?|sata"),
  mlMeasure(
    "seah",
    84,
    "സെയാ(?:വും|യിൽ|യുടെ|യ്ക്ക്|യ്ക്കു)?|സേയാ(?:വും|യിൽ|യുടെ|യ്ക്ക്|യ്ക്കു)?|സേയ(?:യും|യുടെ|യിൽ)?"
  ),

  // Strictly avoid കാബൂൽ (Cabul city in Josh 19:27).
  enMeasure("cab", 84, "quarter\\s+of\\s+a\\s+cab|cabs?"),
  mlMeasure("cab", 84, "കാൽ\\s*കബ്|കബ്"),

  enMeasure("homer-kor", 84, "homers?|kors?|measures\\s+of\\s+wheat"),
  mlMeasure(
    "homer-kor",
    84,
    "ഹോമെ(?:ർ|റ്|റും|റിന്|റിനു|റിന്റെ|രിനൊത്തതായിരിക്കേണം|രിൽ)?|ഹോമ(?:ർ|റും|റിന്|റിന്റെ)|കോർ\\s+കോതമ്പ[\\u0D00-\\u0D7F]*"
  ),

  // Strictly exclude ബത്ത്-ശേബ / ബത്ത്ശേബ (Bathsheba) and ബത്ത്-ശൂവ (Bath-shua)!
  enMeasure("bath", 84, "(?:thousand|hundred|one|a\\s+just)\\s+baths?(?:\\s+of\\s+oil)?|the\\s+bath"),
  mlMeasure(
    "bath",
    84,
    "(?:ബത്ത്|ബത്തും|ബത്തി(?:ന്റെ|ന്|നു|ൽ)?|ബത്തുക(?:ൾ|ൾക്ക്|ൾക്കു|ളും)?)(?!\\s*[-–]?\\s*ശ[േെൂു][ബവ])"
  ),

  // Strictly avoid ഹീനൻ/ഹീനപ്രവൃത്തി/ഹീനകാര്യം/ഹീനമായതും ("vile/dishonorable").
  enMeasure("hin", 84, "hins?(?:\\s+of\\s+(?:oil|water|wine))?"),
  mlMeasure("hin", 84, "ഹീൻ|ഹീനും|ഹീനിൽ|ഹീനി(?:ന്റെ|ന്|നു|നെയും)?|ഹീനോളം"),

  // Strictly avoid ലോദ് (city of Lod/Lydda) and ലോദെബാർ (Lo-debar).
  enMeasure("log", 84, "(?:one\\s+)?log\\s+of\\s+oil"),
  mlMeasure("log", 84, "ലോഗ്|ലോഗ(?:ും|ിന്|ിനു|ിന്റെ|ിൽ)?|ഒരു\\s+കുറ്റി\\s+എണ്ണ"),

  enMeasure("metretes", 85, "metret(?:es|ai)|firkins?|twenty\\s+or\\s+thirty\\s+gallons"),
  mlMeasure("metretes", 85, "മെത്രേതസ(?:്|ിന്|ിനു|ും)?|രണ്ടോ\\s+മൂന്നോ\\s+പറ"),

  // Area, Calendar, Harvest
  enMeasure("yoke-acre", 82, "ten\\s+acres\\s+of\\s+vineyard|half\\s+(?:an\\s+)?acre"),
  mlMeasure(
    "yoke-acre",
    82,
    "(?:പത്ത്|പത്തു|അര)\\s+ഏർ\\s+(?:മുന്തിരി|നില)[\\u0D00-\\u0D7F]*|പത്തേക്കർ\\s+മുന്തിരി[\\u0D00-\\u0D7F]*"
  ),

  enMeasure(
    "sabbatical-jubilee",
    82,
    "year\\s+of\\s+jubilee|fiftieth\\s+year|year\\s+of\\s+the\\s+Lord['’]s\\s+favor"
  ),
  mlMeasure(
    "sabbatical-jubilee",
    82,
    "യോബേൽ|യോബേല(?:ിന്റെ|ിൽ|ും)?|അൻപതാം\\s+വർഷ[\\u0D00-\\u0D7F]*|അമ്പതാം\\s+വർഷ[\\u0D00-\\u0D7F]*|പ്രസാദവർഷ[\\u0D00-\\u0D7F]*"
  ),

  enMeasure("harvest-yields", 80, "hundredfold|sixtyfold|thirtyfold"),
  mlMeasure("harvest-yields", 80, "നൂറുമേനി|അറുപതുമേനി|മുപ്പതുമേനി"),
];

export function findVerseMeasurements(
  text: string,
  context?: VerseMatchContext
): VerseMeasurementMatch[] {
  if (!text) return [];
  const ctx = normalizeVerseContext(context);
  const mlMap = normalizeMlWithMap(text);
  const candidates: VerseMeasurementMatch[] = [];

  for (const rule of MEASUREMENT_RULES) {
    if (rule.when && !rule.when(ctx, text)) continue;

    if (rule.isMalayalam) {
      rule.regex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = rule.regex.exec(mlMap.norm)) !== null) {
        const prefix = m[1] || "";
        const entityText = m[2] || "";
        if (!entityText) continue;
        const normStart = m.index + prefix.length;
        const normEnd = normStart + entityText.length;
        const start = mlMap.origStart[normStart];
        const end = mlMap.origEnd[normEnd - 1];
        candidates.push({
          id: rule.id,
          start,
          end,
          matchedText: text.slice(start, end),
          priority: rule.priority,
        });
        if (m[0].length === 0) rule.regex.lastIndex++;
      }
    } else {
      rule.regex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = rule.regex.exec(text)) !== null) {
        candidates.push({
          id: rule.id,
          start: m.index,
          end: m.index + m[0].length,
          matchedText: m[0],
          priority: rule.priority,
        });
        if (m[0].length === 0) rule.regex.lastIndex++;
      }
    }
  }

  if (candidates.length === 0) return [];
  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: VerseMeasurementMatch[] = [];
  for (const cand of candidates) {
    const overlaps = accepted.some(
      (acc) => !(cand.end <= acc.start || cand.start >= acc.end)
    );
    if (!overlaps) accepted.push(cand);
  }
  accepted.sort((a, b) => a.start - b.start);
  return accepted;
}

export function extractMeasurementsFromTexts(
  texts: string[],
  context?: VerseMatchContext
): MeasurementEntry[] {
  const seen = new Set<string>();
  const results: MeasurementEntry[] = [];
  for (const text of texts) {
    for (const m of findVerseMeasurements(text, context)) {
      if (!seen.has(m.id)) {
        const entry = getMeasurementById(m.id);
        if (entry) {
          seen.add(m.id);
          results.push(entry);
        }
      }
    }
  }
  return results;
}
