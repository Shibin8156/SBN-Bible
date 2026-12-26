import {
  CHARACTERS_DATA,
  PLACES_DATA,
  type CharacterProfile,
  type PlaceData,
} from "../data/encyclopedia";
import { getMeasurementById } from "../data/measurements";
import type { MeasurementEntry } from "../types/measurements";
import {
  findVerseMeasurements,
  isSameVerse,
  isVerseInRange,
  normalizeMlWithMap,
  normalizeVerseContext,
  type NormalizedVerseContext,
  type VerseMatchContext,
} from "./verse-measurements";

export type { VerseMatchContext } from "./verse-measurements";

export type EntityKind = "character" | "place" | "measurement";

export interface VerseEntityMatch {
  kind: EntityKind;
  id: string;
  start: number;
  end: number;
  matchedText: string;
}

export type VerseToken =
  | { type: "text"; text: string }
  | { type: "entity"; text: string; kind: EntityKind; id: string };

interface EntityPatternRule {
  kind: EntityKind;
  id: string;
  priority: number;
  regex: RegExp;
  isMalayalam?: boolean;
  when?: (ctx: NormalizedVerseContext, rawText: string) => boolean;
}

const ML_RIGHT = "(?=$|[\\s”’\"')\\].,;:!?—–-])";
const ML_LEFT = "(^|[\\s“‘\"'(\\[,.;:!?—–-])";

function mlRule(
  kind: EntityKind,
  id: string,
  priority: number,
  body: string,
  when?: (ctx: NormalizedVerseContext, rawText: string) => boolean
): EntityPatternRule {
  return {
    kind,
    id,
    priority,
    isMalayalam: true,
    regex: new RegExp(`${ML_LEFT}(${body})${ML_RIGHT}`, "gu"),
    when,
  };
}

function enRule(
  kind: EntityKind,
  id: string,
  priority: number,
  body: string,
  caseSensitive = false,
  when?: (ctx: NormalizedVerseContext, rawText: string) => boolean
): EntityPatternRule {
  return {
    kind,
    id,
    priority,
    isMalayalam: false,
    regex: new RegExp(`\\b(?:${body})\\b`, caseSensitive ? "g" : "gi"),
    when,
  };
}

function isJohnTheBaptistContext(ctx: NormalizedVerseContext): boolean {
  if (!ctx.bookId || ctx.chapter === undefined) return false;
  const { bookId, chapter, verse } = ctx;
  if (bookId === "MAT") {
    if (chapter === 3) return true;
    if (verse === undefined) return false;
    return (
      isVerseInRange(ctx, "MAT", 11, 2, 18) ||
      isVerseInRange(ctx, "MAT", 14, 2, 10) ||
      verse === 14 && chapter === 16 ||
      isSameVerse(ctx, "MAT", 17, 13) ||
      isVerseInRange(ctx, "MAT", 21, 25, 32)
    );
  }
  if (bookId === "MRK") {
    if (verse === undefined) return chapter === 1;
    return (
      isVerseInRange(ctx, "MRK", 1, 4, 14) ||
      isVerseInRange(ctx, "MRK", 6, 14, 29) ||
      isSameVerse(ctx, "MRK", 8, 28) ||
      isVerseInRange(ctx, "MRK", 11, 30, 32)
    );
  }
  if (bookId === "LUK") {
    if (chapter === 1 || chapter === 3) return true;
    if (verse === undefined) return false;
    return (
      isVerseInRange(ctx, "LUK", 7, 18, 33) ||
      isVerseInRange(ctx, "LUK", 9, 7, 19) ||
      isVerseInRange(ctx, "LUK", 20, 4, 6)
    );
  }
  if (bookId === "JHN") {
    if (verse === undefined) return false;
    return (
      isVerseInRange(ctx, "JHN", 1, 6, 36) ||
      isVerseInRange(ctx, "JHN", 3, 23, 36) ||
      isSameVerse(ctx, "JHN", 4, 1) ||
      isVerseInRange(ctx, "JHN", 5, 33, 36) ||
      isVerseInRange(ctx, "JHN", 10, 40, 41)
    );
  }
  if (bookId === "ACT") {
    if (verse === undefined) return false;
    return (
      isSameVerse(ctx, "ACT", 1, 5) ||
      isSameVerse(ctx, "ACT", 1, 22) ||
      isSameVerse(ctx, "ACT", 10, 37) ||
      isSameVerse(ctx, "ACT", 11, 16) ||
      isVerseInRange(ctx, "ACT", 13, 24, 25) ||
      isVerseInRange(ctx, "ACT", 19, 3, 4)
    );
  }
  return false;
}

function isMaryOfBethanyContext(ctx: NormalizedVerseContext): boolean {
  return (
    isSameVerse(ctx, "JHN", 11) ||
    isVerseInRange(ctx, "JHN", 12, 1, 8) ||
    isVerseInRange(ctx, "LUK", 10, 39, 42)
  );
}

function isMaryMagdaleneBareContext(ctx: NormalizedVerseContext): boolean {
  return isVerseInRange(ctx, "JHN", 20, 11, 18);
}

function isCarmelInJudahContext(ctx: NormalizedVerseContext): boolean {
  return (
    isSameVerse(ctx, "JOS", 15, 55) ||
    isSameVerse(ctx, "1SA", 15, 12) ||
    isSameVerse(ctx, "1SA", 25) ||
    isSameVerse(ctx, "1SA", 30, 5) ||
    isSameVerse(ctx, "2SA", 2, 2) ||
    isSameVerse(ctx, "2SA", 3, 3) ||
    isSameVerse(ctx, "2SA", 23, 35) ||
    isSameVerse(ctx, "1CH", 3, 1) ||
    isSameVerse(ctx, "1CH", 11, 37)
  );
}

const AMOZ_VERSES = new Set([
  "2KI:19:2",
  "2KI:19:20",
  "2KI:20:1",
  "2CH:26:22",
  "2CH:32:20",
  "2CH:32:32",
  "ISA:1:1",
  "ISA:2:1",
  "ISA:13:1",
  "ISA:20:2",
  "ISA:37:2",
  "ISA:37:21",
  "ISA:38:1",
  "MAT:1:10",
]);

function isAmozFatherOfIsaiah(ctx: NormalizedVerseContext): boolean {
  if (!ctx.bookId || ctx.chapter === undefined || ctx.verse === undefined) return false;
  return AMOZ_VERSES.has(`${ctx.bookId}:${ctx.chapter}:${ctx.verse}`);
}

function isJeshaiahNotIsaiah(ctx: NormalizedVerseContext): boolean {
  return (
    isSameVerse(ctx, "1CH", 3, 21) ||
    isSameVerse(ctx, "1CH", 25, 3) ||
    isSameVerse(ctx, "1CH", 25, 15) ||
    isSameVerse(ctx, "1CH", 26, 25) ||
    isSameVerse(ctx, "EZR", 8, 7) ||
    isSameVerse(ctx, "EZR", 8, 19)
  );
}

function isStephanasNotStephen(ctx: NormalizedVerseContext): boolean {
  return (
    isSameVerse(ctx, "1CO", 1, 16) ||
    isSameVerse(ctx, "1CO", 16, 15) ||
    isSameVerse(ctx, "1CO", 16, 17)
  );
}

function isCaesareaPhilippiVerse(ctx: NormalizedVerseContext): boolean {
  return isSameVerse(ctx, "MAT", 16, 13) || isSameVerse(ctx, "MRK", 8, 27);
}

function isSerahDaughterOfAsher(ctx: NormalizedVerseContext): boolean {
  return (
    isSameVerse(ctx, "GEN", 46, 17) ||
    isSameVerse(ctx, "NUM", 26, 46) ||
    isSameVerse(ctx, "1CH", 7, 30)
  );
}

function isSelahMusicalPause(ctx: NormalizedVerseContext): boolean {
  return ctx.bookId === "PSA" || ctx.bookId === "HAB";
}

/**
 * Curated entity recognition rules ordered with compound phrases first (higher priority)
 * so e.g. "Jacob's well" resolves to Sychar (Place) rather than Jacob (Character),
 * "Mary Magdalene" resolves to Mary Magdalene rather than Mary of Nazareth,
 * and verse context disambiguates John the Baptist vs Apostle John, Mary of Bethany,
 * Pathros vs Peter, Gera vs gerah, and Carmel in Judah vs Mount Carmel.
 */
const ENTITY_RULES: EntityPatternRule[] = [
  // Compound Places (highest priority)
  enRule("place", "sychar", 100, "Jacob['’]s\\s+well|Sychar|Shechem"),
  mlRule(
    "place",
    "sychar",
    100,
    "യാക്കോബിന്റെ\\s+കിണ[\\u0D00-\\u0D7F]*|സുഖാർ|സുഖാര[\\u0D00-\\u0D7F]*|ശ[െേ]ഖ[േെ]ം[\\u0D00-\\u0D7F]*|ശ[െേ]ഖ[േെ]മ[\\u0D00-\\u0D7F]*"
  ),

  enRule(
    "place",
    "sea-of-galilee",
    95,
    "Sea\\s+of\\s+Galilee|Sea\\s+of\\s+Tiberias|Lake\\s+of\\s+Gennesaret|Sea\\s+of\\s+Chinnereth"
  ),
  mlRule(
    "place",
    "sea-of-galilee",
    95,
    "ഗല[ിീ]ല(?:ക്ക|ക)ട[\\u0D00-\\u0D7F]*|ഗല[ിീ]ല\\s+കട[\\u0D00-\\u0D7F]*|തിബെര്യാസ്\\s*കട[\\u0D00-\\u0D7F]*|ഗെന്നേസരെത്ത്\\s*തടാക[\\u0D00-\\u0D7F]*"
  ),

  enRule("place", "caesarea-philippi", 94, "Caesarea\\s+Philippi"),
  mlRule(
    "place",
    "caesarea-philippi",
    94,
    "കൈസര്യാ?\\s+ഫിലിപ്പി[\\u0D00-\\u0D7F]*|ഫിലിപ്പിന്റെ\\s+കൈസര്യ[\\u0D00-\\u0D7F]*"
  ),

  enRule("place", "jerusalem", 90, "New\\s+Jerusalem|City\\s+of\\s+David|Jerusalem|Zion"),
  mlRule(
    "place",
    "jerusalem",
    90,
    "ദാവീദിന്റെ\\s+(?:നഗര|പട്ടണ)[\\u0D00-\\u0D7F]*|യെരൂശലേം|യെരൂശലേമ[\\u0D00-\\u0D7F]*|ജറുസലേം|ജറുസലേമ[\\u0D00-\\u0D7F]*|സീയോൻ|സീയോന[\\u0D00-\\u0D7F]*"
  ),

  enRule(
    "place",
    "ur",
    90,
    "Ur\\s+of\\s+the\\s+Chaldeans|Ur\\s+of\\s+the\\s+Chaldees|(?<!son\\s+of\\s+)Ur(?!\\s*['’]s)",
    true
  ),
  mlRule("place", "ur", 90, "കൽദായരുടെ\\s+ഊർ|കൽദായരുടെ\\s+ഊര[\\u0D00-\\u0D7F]*|ഊരിൽനിന്ന(?:ു|്)"),

  enRule("place", "sinai", 88, "Mount\\s+Sinai|Mount\\s+Horeb|Sinai|Horeb"),
  mlRule("place", "sinai", 88, "സീനായി[\\u0D00-\\u0D7F]*|ഹോരേബ്|ഹോരേബ[\\u0D00-\\u0D7F]*"),

  enRule(
    "place",
    "mount-carmel",
    88,
    "Mount\\s+Carmel|Carmel",
    false,
    (ctx) => !isCarmelInJudahContext(ctx)
  ),
  mlRule(
    "place",
    "mount-carmel",
    88,
    "കർമ്മേൽ(?:\\s*പർവ്വത[\\u0D00-\\u0D7F]*)?|കർമ്മേല[\\u0D00-\\u0D7F]*",
    (ctx) => !isCarmelInJudahContext(ctx)
  ),

  enRule(
    "place",
    "caesarea-maritima",
    86,
    "Caesarea\\s+Maritima|Caesarea(?!\\s+Philippi)",
    false,
    (ctx) => !isCaesareaPhilippiVerse(ctx)
  ),
  mlRule(
    "place",
    "caesarea-maritima",
    86,
    "കൈസര്യ[\\u0D00-\\u0D7F]*(?!\\s*ഫിലിപ്പി)",
    (ctx) => !isCaesareaPhilippiVerse(ctx)
  ),

  // Compound Characters (prioritized before single names)
  enRule("character", "samaritan-woman", 95, "(?:the\\s+)?Samaritan\\s+woman|(?:a|the)\\s+woman\\s+of\\s+Samaria"),
  mlRule(
    "character",
    "samaritan-woman",
    95,
    "ശമര്യാ?സ്ത്രീ[\\u0D00-\\u0D7F]*|ശമര്യക്കാരത്തി[\\u0D00-\\u0D7F]*|ശമര്യക്കാരി[\\u0D00-\\u0D7F]*(?:\\s+സ്ത്രീ[\\u0D00-\\u0D7F]*)?"
  ),

  enRule("character", "mary-magdalene", 94, "Mary\\s+Magdalene|Mary,?\\s+called\\s+Magdalene"),
  mlRule(
    "character",
    "mary-magdalene",
    94,
    "മഗ്ദലക്കാരത്തി\\s+മറിയ[\\u0D00-\\u0D7F]*|മഗ്ദലന\\s*മറിയ[\\u0D00-\\u0D7F]*"
  ),
  enRule("character", "mary-magdalene", 92, "Mary", true, isMaryMagdaleneBareContext),
  mlRule(
    "character",
    "mary-magdalene",
    92,
    "മറിയ(?:യ[\\u0D00-\\u0D7F]*|യ്ക്ക[\\u0D00-\\u0D7F]*|ക്ക[\\u0D00-\\u0D7F]*)?",
    isMaryMagdaleneBareContext
  ),

  enRule("character", "mary-of-bethany", 94, "Mary\\s+of\\s+Bethany"),
  enRule("character", "mary-of-bethany", 92, "Mary", true, isMaryOfBethanyContext),
  mlRule(
    "character",
    "mary-of-bethany",
    92,
    "മറിയ(?:യ[\\u0D00-\\u0D7F]*|യ്ക്ക[\\u0D00-\\u0D7F]*|ക്ക[\\u0D00-\\u0D7F]*)?",
    isMaryOfBethanyContext
  ),

  enRule(
    "character",
    "john-the-baptist",
    94,
    "John\\s+the\\s+(?:Baptist|Baptizer)|the\\s+(?:Baptist|Baptizer)"
  ),
  mlRule(
    "character",
    "john-the-baptist",
    94,
    "സ്നാപക\\s*യോഹന്നാൻ|സ്നാപക\\s*യോഹന്നാന[\\u0D00-\\u0D7F]*|യോഹന്നാൻ\\s*സ്നാപക[\\u0D00-\\u0D7F]*"
  ),
  enRule("character", "john-the-baptist", 91, "John", true, isJohnTheBaptistContext),
  mlRule(
    "character",
    "john-the-baptist",
    91,
    "യോഹന്നാൻ|യോഹന്നാന[\\u0D00-\\u0D7F]*",
    isJohnTheBaptistContext
  ),

  // Exclude OT "യേശുവ" (Jeshua / Joshua son of Jozadak) while preserving "യേശുവേ" (vocative) & "യേശുവി..."
  enRule("character", "jesus", 92, "Jesus\\s+Christ|Christ\\s+Jesus|Jesus\\s+of\\s+Nazareth|Jesus|Christ"),
  mlRule(
    "character",
    "jesus",
    92,
    "നസറായനായ\\s+യേശു[\\u0D00-\\u0D7F]*|യേശുക്രിസ്തു[\\u0D00-\\u0D7F]*|യേശു(?!വ(?![േി]))[\\u0D00-\\u0D7F]*|ക്രിസ്തു[\\u0D00-\\u0D7F]*"
  ),

  // Standard Places (including all 12 newly mapped encyclopedia places)
  enRule("place", "bethlehem", 70, "Bethlehem|Ephrathah|Ephrath"),
  mlRule(
    "place",
    "bethlehem",
    70,
    "ബ[േെ]ത്(?:ത്)?-?ല[േെ]ഹ[േെ](?:ം|മ[\\u0D00-\\u0D7F]*)|എഫ്രാത്ത[\\u0D00-\\u0D7F]*"
  ),

  enRule("place", "hebron", 70, "Hebron|Kiriath-Arba|Mamre"),
  mlRule(
    "place",
    "hebron",
    70,
    "ഹെബ്രോൻ|ഹെബ്രോന[\\u0D00-\\u0D7F]*|കിര്യത്ത്-?അർബ്ബാ[\\u0D00-\\u0D7F]*|മമ്രേ[\\u0D00-\\u0D7F]*"
  ),

  enRule("place", "beersheba", 70, "Beersheba|Beer-sheba"),
  mlRule("place", "beersheba", 70, "ബേർ-?ശേബ[\\u0D00-\\u0D7F]*"),

  enRule("place", "bethany", 70, "Bethany"),
  mlRule("place", "bethany", 70, "ബ[േെ]ഥാന്യ[\\u0D00-\\u0D7F]*"),

  enRule("place", "samaria-city", 70, "Samaria"),
  mlRule(
    "place",
    "samaria-city",
    70,
    "ശമര്യ(?:യ[\\u0D00-\\u0D7F]*|യ്ക്ക[\\u0D00-\\u0D7F]*|ക്ക[\\u0D00-\\u0D7F]*|രിൽ|ർക്കും)?"
  ),

  enRule("place", "nazareth", 70, "Nazareth"),
  mlRule("place", "nazareth", 70, "നസറ[െേ]?ത്ത്|നസറ[െേ]?ത്ത[\\u0D00-\\u0D7F]*|നസ്രത്ത്|നസ്രത്ത[\\u0D00-\\u0D7F]*"),

  enRule("place", "galilee-cana", 70, "Cana(?:\\s+of\\s+Galilee)?", true),
  mlRule("place", "galilee-cana", 70, "കാനാ(?:യ[\\u0D00-\\u0D7F]*|യ്ക്ക[\\u0D00-\\u0D7F]*)?"),

  enRule("place", "capernaum", 70, "Capernaum"),
  mlRule("place", "capernaum", 70, "കഫർന്നഹൂം|കഫർന്നഹൂമ[\\u0D00-\\u0D7F]*"),

  enRule("place", "qumran", 70, "Qumran|Secacah"),
  mlRule("place", "qumran", 70, "കുമ്രാൻ|കുമ്രാന[\\u0D00-\\u0D7F]*|സെഖാഖ[\\u0D00-\\u0D7F]*"),

  enRule("place", "damascus", 70, "Damascus"),
  mlRule(
    "place",
    "damascus",
    70,
    "ദമ്മ[േെ]ശ[െേ]ക്|ദമ്മ[േെ]ശ[െേ]ക്ക[\\u0D00-\\u0D7F]*|ദമസ്ക[ൊോ]സ്|ദമസ്ക[ൊോ]സ[\\u0D00-\\u0D7F]*|ദമാസ്ക?ക?സ്|ദമാസ്ക?ക?സ[\\u0D00-\\u0D7F]*"
  ),

  enRule("place", "antioch", 70, "Antioch"),
  mlRule("place", "antioch", 70, "അന്ത്യ[ൊോ]ക്യ[\\u0D00-\\u0D7F]*"),

  enRule("place", "tarsus", 70, "Tarsus"),
  mlRule("place", "tarsus", 70, "തർസ[ൊോ]സ്|തർസ[ൊോ]സ[\\u0D00-\\u0D7F]*"),

  enRule("place", "ephesus", 70, "Ephesus"),
  mlRule("place", "ephesus", 70, "എഫെസ[ൊോ]സ്|എഫെസ[ൊോ]സ[\\u0D00-\\u0D7F]*"),

  enRule("place", "corinth", 70, "Corinth"),
  mlRule("place", "corinth", 70, "കൊരിന്ത്|കൊരിന്ത[\\u0D00-\\u0D7F]*"),

  enRule("place", "athens", 70, "Athens|Areopagus|Mars['’]?\\s+Hill"),
  mlRule("place", "athens", 70, "അഥേന[\\u0D00-\\u0D7F]*|അരയോപഗ[\\u0D00-\\u0D7F]*"),

  enRule("place", "philippi", 70, "(?<!Caesarea\\s)Philippi"),
  mlRule(
    "place",
    "philippi",
    70,
    "(?<!കൈസര്യ\\s+|കൈസര്യാ\\s+)(?:ഫിലിപ്പി[\\u0D00-\\u0D7F]*|ഫിലിപ്യ[\\u0D00-\\u0D7F]*)"
  ),

  enRule("place", "thessalonica", 70, "Thessalonica"),
  mlRule("place", "thessalonica", 70, "തെസ്സല[ൊോ]ന[ിീ]ക്യ[\\u0D00-\\u0D7F]*|തെസ്സല[ൊോ]നിക്ക[\\u0D00-\\u0D7F]*"),

  enRule("place", "rome", 70, "Rome"),
  mlRule("place", "rome", 70, "റോം|റോമാ|റോമാനഗര[\\u0D00-\\u0D7F]*|റോമിൽ|റോമിലേ[\\u0D00-\\u0D7F]*|റോമയ[\\u0D00-\\u0D7F]*"),

  enRule("place", "bethel", 70, "Bethel|Beth-el"),
  mlRule("place", "bethel", 70, "ബ[േെ]ഥേൽ|ബ[േെ]ഥേല[\\u0D00-\\u0D7F]*"),

  enRule("place", "jericho", 70, "Jericho"),
  mlRule("place", "jericho", 70, "യ[െേ]ര[ിീ]ഹ[ോൊ][\\u0D00-\\u0D7F]*|ജെറിക്കോ[\\u0D00-\\u0D7F]*"),

  enRule("place", "babylon", 70, "Babylon|Babel|Shinar"),
  mlRule(
    "place",
    "babylon",
    70,
    "ബാബ[േെ]ൽ|ബാബ[േെ]ല്|ബാബ[േെ]ല[\\u0D00-\\u0D7F]*|ബാബ[േെ]ൽരാജാവ[\\u0D00-\\u0D7F]*|ബാബില[ോൊ]ൺ|ബാബില[ോൊ]ൻ|ബാബില[ോൊ]ണ[\\u0D00-\\u0D7F]*|ബാബില[ോൊ]ന[\\u0D00-\\u0D7F]*|ശിനാർ|ശിനാര[\\u0D00-\\u0D7F]*"
  ),

  enRule("place", "nineveh", 70, "Nineveh"),
  mlRule("place", "nineveh", 70, "ന[ിീ]നെവേ[\\u0D00-\\u0D7F]*"),

  enRule("place", "susa", 70, "Susa|Shushan"),
  mlRule(
    "place",
    "susa",
    70,
    "ശൂശൻ|ശൂശന(?:ിൽ|ിലെ|ിലേക്ക്|ിലേക്കു|ിലും|ിന്|ിനു|ിന്റെ|ും|േ)|ശൂശന്യർ|(?<!-)സൂസ(?:യിൽ|യിലെ|യിലേക്കു|യിലേക്ക്)?"
  ),

  enRule("place", "patmos", 70, "Patmos"),
  mlRule("place", "patmos", 70, "പത്മ[ൊോ]സ്|പത്മ[ൊോ]സ[\\u0D00-\\u0D7F]*"),

  // Newly mapped 12 places from encyclopedia.ts
  enRule("place", "haran", 70, "Paddan-aram|Padan-aram|Haran", true, (ctx) => {
    // Exclude Abraham's brother Haran (Gen 11:26-29); in 11:31 both appear, let city win via "Haran വരെ"
    return !(
      isVerseInRange(ctx, "GEN", 11, 26, 29) ||
      isSameVerse(ctx, "1CH", 2, 46)
    );
  }),
  mlRule(
    "place",
    "haran",
    70,
    "പദ്ദൻ-?അരാം|പദ്ദൻ-?അരാമ[\\u0D00-\\u0D7F]*|ഹാരാൻ(?!ന്റെ\\s+മകനായ)|ഹാരാന(?:ിൽ[\\u0D00-\\u0D7F]*|ിലേക്ക[ു്]?|ിലേക്കും|ിന്റെ)",
    (ctx) => !(isVerseInRange(ctx, "GEN", 11, 26, 29) || isSameVerse(ctx, "1CH", 2, 46))
  ),

  enRule("place", "shiloh", 70, "Shiloh", true),
  mlRule("place", "shiloh", 70, "ശീലോ|ശീലോവ[\\u0D00-\\u0D7F]*|ശീലോവി[\\u0D00-\\u0D7F]*"),

  enRule("place", "jordan-river", 72, "Jordan\\s+River|River\\s+Jordan|Bethabara|Jordan", true),
  mlRule("place", "jordan-river", 72, "യോർദ്ദാൻ|യോർദ്ദാന[\\u0D00-\\u0D7F]*|ബേഥബര[\\u0D00-\\u0D7F]*"),

  enRule("place", "mount-tabor", 72, "Mount\\s+Tabor|Tabor", true),
  mlRule("place", "mount-tabor", 72, "താബോർ[\\u0D00-\\u0D7F]*|താബോര[\\u0D00-\\u0D7F]*"),

  enRule("place", "megiddo", 72, "Megiddo|Armageddon|Harmagedon"),
  mlRule(
    "place",
    "megiddo",
    72,
    "മെഗിദ്ദോ[\\u0D00-\\u0D7F]*|[ഹഅ]ർമ്മഗെദ്ദോൻ|[ഹഅ]ർമ്മഗെദ്ദോന[\\u0D00-\\u0D7F]*"
  ),

  enRule("place", "joppa", 70, "Joppa|Jaffa"),
  mlRule(
    "place",
    "joppa",
    70,
    "യോപ്പ(?:യിൽ|യിലെ|യിലേക്ക്|യിലേക്കു|യ്ക്കു|യ്ക്ക്|യും|യുടെ|യേ|\\s*തുറമുഖ[\\u0D00-\\u0D7F]*)?"
  ),

  enRule("place", "tyre", 70, "Tyre", true),
  mlRule(
    "place",
    "tyre",
    70,
    "സോർ(?:\\s*രാജാവ[\\u0D00-\\u0D7F]*|\\s*കോട്ട[\\u0D00-\\u0D7F]*|\\s*നഗര[\\u0D00-\\u0D7F]*|\\s*പട്ടണ[\\u0D00-\\u0D7F]*)?|സോരി(?:ൽ[\\u0D00-\\u0D7F]*|ലെ|ലേക്ക[ു്]?|ലേക്കും|ന്|നു|നെ|ന്റെ|നോട്|ന്റെയും|ലൂടെ)|സോര്യ[\\u0D00-\\u0D7F]*|സോറിനെതിര[\\u0D00-\\u0D7F]*"
  ),

  enRule("place", "emmaus", 70, "Emmaus"),
  mlRule("place", "emmaus", 70, "എമ്മവുസ്സ്|എമ്മവുസ്സ[\\u0D00-\\u0D7F]*|എമ്മാവൂസ്|എമ്മാവൂസ[\\u0D00-\\u0D7F]*"),

  enRule(
    "place",
    "petra-sela",
    70,
    "Bozrah|Sela|Selah",
    true,
    (ctx) => !isSelahMusicalPause(ctx)
  ),
  mlRule(
    "place",
    "petra-sela",
    70,
    "ബൊസ്ര[\\u0D00-\\u0D7F]*|സേല(?:യിൽ|യിലെ|യിലേക്കു|യിലേക്ക്|യും|പട്ടണ[\\u0D00-\\u0D7F]*|\\s+പട്ടണ[\\u0D00-\\u0D7F]*)?(?=\\s|$|[.,;:!?])",
    (ctx) => !isSelahMusicalPause(ctx)
  ),

  enRule("place", "beroea", 70, "Beroea|Berea"),
  mlRule("place", "beroea", 70, "ബെരോവ[\\u0D00-\\u0D7F]*|ബെറോയ[\\u0D00-\\u0D7F]*"),

  enRule("place", "colossae", 70, "Colossae"),
  mlRule("place", "colossae", 70, "കൊല[ൊോ]സ്സ്യ[\\u0D00-\\u0D7F]*|കൊല[ൊോ]സ്യ[\\u0D00-\\u0D7F]*"),

  enRule("place", "smyrna", 70, "Smyrna"),
  mlRule("place", "smyrna", 70, "സ്മുർന്ന[\\u0D00-\\u0D7F]*|സ്മിർണ്ണ[\\u0D00-\\u0D7F]*"),

  // Standard Characters (including all 12 newly mapped encyclopedia characters)
  // Exclude Joshua 3:16 (city of Adam, not the first man)
  enRule("character", "adam", 65, "Adam", true, (ctx) => !isSameVerse(ctx, "JOS", 3, 16)),
  mlRule(
    "character",
    "adam",
    65,
    "ആദാം|ആദാമ[\\u0D00-\\u0D7F]*",
    (ctx) => !isSameVerse(ctx, "JOS", 3, 16)
  ),

  enRule("character", "noah", 65, "Noah"),
  mlRule("character", "noah", 65, "നോഹ[\\u0D00-\\u0D7F]*"),

  enRule("character", "job", 65, "Job", true),
  mlRule("character", "job", 65, "ഇയ്യോബ്|ഇയ്യോബ[\\u0D00-\\u0D7F]*"),

  enRule("character", "melchizedek", 66, "Melchizedek"),
  mlRule("character", "melchizedek", 66, "മ[ൽല്]ക്കീസേദെക്|മ[ൽല്]ക്കീസേദെക്ക[\\u0D00-\\u0D7F]*"),

  enRule("character", "abraham", 65, "Abraham|Abram"),
  mlRule(
    "character",
    "abraham",
    65,
    "അബ്രഹാം|അബ്രഹാമ[\\u0D00-\\u0D7F]*|അബ്രാഹാം|അബ്രാഹാമ[\\u0D00-\\u0D7F]*|അബ്രാം|അബ്രാമ[\\u0D00-\\u0D7F]*"
  ),

  // Exact Sarah/Sarai inflections to strictly exclude സാറാഫുകൾ (Seraphim in Isaiah 6:2,6)
  // and context-exclude Serah daughter of Asher (Gen 46:17, Num 26:46, 1Ch 7:30).
  enRule(
    "character",
    "sarah",
    65,
    "Sarah|Sarai",
    false,
    (ctx) => !isSerahDaughterOfAsher(ctx)
  ),
  mlRule(
    "character",
    "sarah",
    65,
    "സാറായി(?:യുടെ|യും|യെ|യെയും|യ്ക്ക്|യ്ക്കു|യോട്|യോടു|യേ)?|സാറാ(?:യുടെ|യും|യെ|യെയും|യ്ക്ക്|യ്ക്കു|യോട്|യോടു|യേ)?|സാറ(?:യുടെ|യും|യെ|യെയും|യ്ക്ക്|യ്ക്കു|യോട്|യോടു|യേ)",
    (ctx) => !isSerahDaughterOfAsher(ctx)
  ),

  enRule("character", "isaac", 65, "Isaac"),
  mlRule("character", "isaac", 65, "യിസ്ഹാക്[\\u0D00-\\u0D7F]*|യിസ്ഹാക്ക[\\u0D00-\\u0D7F]*|ഇസ്ഹാക്[\\u0D00-\\u0D7F]*"),

  enRule("character", "rebekah", 65, "Rebekah|Rebecca"),
  mlRule("character", "rebekah", 65, "റിബെക്കാ[\\u0D00-\\u0D7F]*|റിബെക്ക[\\u0D00-\\u0D7F]*|റിബേക്ക[\\u0D00-\\u0D7F]*"),

  enRule("character", "jacob", 65, "Jacob"),
  mlRule("character", "jacob", 65, "യാക്കോബ്|യാക്കോബ[\\u0D00-\\u0D7F]*"),

  enRule("character", "joseph", 65, "Joseph"),
  mlRule("character", "joseph", 65, "യോസേഫ്|യോസേഫ[\\u0D00-\\u0D7F]*|യോസഫ്|യോസഫ[\\u0D00-\\u0D7F]*"),

  enRule("character", "moses", 65, "Moses"),
  mlRule("character", "moses", 65, "മോശെ[\\u0D00-\\u0D7F]*"),

  enRule("character", "miriam", 65, "Miriam"),
  mlRule("character", "miriam", 65, "മിര്യാം|മിര്യാമ[\\u0D00-\\u0D7F]*"),

  enRule("character", "joshua", 65, "Joshua"),
  mlRule("character", "joshua", 65, "യോശുവ[\\u0D00-\\u0D7F]*"),

  enRule("character", "deborah", 65, "Deborah"),
  mlRule("character", "deborah", 65, "ദെബോരാ[\\u0D00-\\u0D7F]*|ദെബോറ[\\u0D00-\\u0D7F]*"),

  enRule("character", "gideon", 65, "Gideon|Jerubbaal"),
  mlRule("character", "gideon", 65, "ഗിദെയോൻ|ഗിദെയോന[\\u0D00-\\u0D7F]*|യെരുബ്ബാൽ|യെരുബ്ബാല[\\u0D00-\\u0D7F]*"),

  enRule("character", "samson", 65, "Samson"),
  mlRule("character", "samson", 65, "ശിംശോൻ|ശിംശോന[\\u0D00-\\u0D7F]*|ശംശോൻ|ശംശോന[\\u0D00-\\u0D7F]*"),

  enRule("character", "ruth", 65, "Ruth"),
  mlRule("character", "ruth", 65, "രൂത്ത്|രൂത്ത[\\u0D00-\\u0D7F]*"),

  enRule("character", "boaz", 65, "Boaz", true),
  mlRule("character", "boaz", 65, "ബോവസ്|ബോവസ[\\u0D00-\\u0D7F]*|ബോവോസ്|ബോവോസ[\\u0D00-\\u0D7F]*"),

  // Exclude Luke 2:36 (prophetess Anna, spelled ഹന്നാ in IRV) and Annas (ഹന്നാവ്)
  enRule("character", "hannah", 65, "Hannah", false, (ctx) => !isSameVerse(ctx, "LUK", 2, 36)),
  mlRule(
    "character",
    "hannah",
    65,
    "ഹന്നാ(?:യും|യുടെ|യെ|യ്ക്കു|യ്ക്ക്|യോടു|യോട്|യിൽ)?|ഹന്ന(?:യും|യുടെ|യെ|യ്ക്ക്|യ്ക്കു|യോട്|യോടു|േ)?",
    (ctx) => !isSameVerse(ctx, "LUK", 2, 36)
  ),

  enRule("character", "samuel", 65, "Samuel"),
  mlRule("character", "samuel", 65, "ശമൂവേൽ|ശമൂവേല[\\u0D00-\\u0D7F]*|സാമുവൽ|സാമുവല[\\u0D00-\\u0D7F]*"),

  enRule("character", "david", 65, "King\\s+David|David"),
  mlRule("character", "david", 65, "ദാവീദ്(?:\\s+രാജാവ[\\u0D00-\\u0D7F]*)?|ദാവീദ[\\u0D00-\\u0D7F]*"),

  enRule("character", "solomon", 65, "King\\s+Solomon|Solomon"),
  mlRule(
    "character",
    "solomon",
    65,
    "ശലോമോൻ(?:\\s*രാജാവ[\\u0D00-\\u0D7F]*)?|ശലോമോന[\\u0D00-\\u0D7F]*|സോളമൻ|സോളമന[\\u0D00-\\u0D7F]*"
  ),

  enRule("character", "elijah", 65, "Elijah|Elias"),
  mlRule("character", "elijah", 65, "ഏല[ിീ]യാവ്|ഏല[ിീ]യാവ[\\u0D00-\\u0D7F]*|ഏല[ിീ]യാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "josiah", 65, "King\\s+Josiah|Josiah", true),
  mlRule("character", "josiah", 65, "യോശീയാവ്|യോശീയാവ[\\u0D00-\\u0D7F]*|യോശീയാ[\\u0D00-\\u0D7F]*"),

  // Exclude Amoz (father of Isaiah, spelled ആമോസ് in Malayalam)
  enRule("character", "amos", 65, "Amos", true, (ctx) => !isAmozFatherOfIsaiah(ctx)),
  mlRule(
    "character",
    "amos",
    65,
    "ആമോസ്|ആമോസ[\\u0D00-\\u0D7F]*(?!\\s+മകനായ)",
    (ctx) => !isAmozFatherOfIsaiah(ctx)
  ),

  enRule("character", "jonah", 65, "Jonah|Jonas"),
  mlRule(
    "character",
    "jonah",
    65,
    "യോനാ(?:യ്ക്കു|യ്ക്ക്|യുടെ|യും|യെ|യോട്|യോടു|യിൽ|യേ)?|യോന(?:യുടെ|യും|യെ|യോട്|യോടു|യ്ക്ക്|യ്ക്കു)?"
  ),

  // Exclude Jeshaiah (1CH 3:21, 25:3, 25:15)
  enRule("character", "isaiah", 65, "Isaiah|Esaias", false, (ctx) => !isJeshaiahNotIsaiah(ctx)),
  mlRule(
    "character",
    "isaiah",
    65,
    "യെശയ്യാവ്|യെശയ്യാവ[\\u0D00-\\u0D7F]*|യശയ്യ[\\u0D00-\\u0D7F]*",
    (ctx) => !isJeshaiahNotIsaiah(ctx)
  ),

  enRule("character", "jeremiah", 65, "Jeremiah|Jeremias"),
  mlRule("character", "jeremiah", 65, "യിരെമ്യാവ്|യിരെമ്യാവ[\\u0D00-\\u0D7F]*|യിരെമ്യാ[\\u0D00-\\u0D7F]*"),

  // Exclude 1CH 24:16 (priest Jehezkel, spelled യെഹെസ്കേൽ in IRV)
  enRule("character", "ezekiel", 65, "Ezekiel", false, (ctx) => !isSameVerse(ctx, "1CH", 24, 16)),
  mlRule(
    "character",
    "ezekiel",
    65,
    "യെഹെസ്കേൽ|യെഹെസ്കേല[\\u0D00-\\u0D7F]*",
    (ctx) => !isSameVerse(ctx, "1CH", 24, 16)
  ),

  enRule("character", "daniel", 65, "Daniel"),
  mlRule("character", "daniel", 65, "ദാന[ിീ]യേൽ|ദാന[ിീ]യേല[\\u0D00-\\u0D7F]*"),

  enRule("character", "esther", 65, "Queen\\s+Esther|Esther|Hadassah"),
  mlRule("character", "esther", 65, "എസ്ഥേർ(?:\\s+രാജ്ഞി[\\u0D00-\\u0D7F]*)?|എസ്ഥേര[\\u0D00-\\u0D7F]*|എസ്ഥേറ[\\u0D00-\\u0D7F]*|ഹദസ്സാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "ezra", 65, "Ezra"),
  mlRule(
    "character",
    "ezra",
    65,
    "എസ്രാ(?:പുരോഹിത[\\u0D00-\\u0D7F]*|ശാസ്ത്രി[\\u0D00-\\u0D7F]*|യും|യുടെ|യെ|യ്ക്കു|യ്ക്ക്|യോട്|യോടു|യേ)?"
  ),

  enRule("character", "nehemiah", 65, "Nehemiah"),
  mlRule("character", "nehemiah", 65, "നെഹെമ്യാവ്|നെഹെമ്യാവ[\\u0D00-\\u0D7F]*|നെഹെമ്യാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "nicodemus", 65, "Nicodemus"),
  mlRule("character", "nicodemus", 65, "നിക്കോദ[െേ]മ[ൊോ]സ്|നിക്കോദ[െേ]മ[ൊോ]സ[\\u0D00-\\u0D7F]*"),

  enRule("character", "martha", 65, "Martha"),
  mlRule(
    "character",
    "martha",
    65,
    "മാർത്താ?(?:യെ|യെയും|യും|യുടെ|യ്ക്ക്|യ്ക്കു|യോട്|യോടു|യേ|േ)?"
  ),

  enRule("character", "lazarus", 65, "Lazarus"),
  mlRule("character", "lazarus", 65, "ലാസർ|ലാസറ[\\u0D00-\\u0D7F]*|ലാസരി[\\u0D00-\\u0D7F]*"),

  // Exclude Stephanas (1 Corinthians 1:16, 16:15, 16:17)
  enRule("character", "stephen", 65, "Stephen", false, (ctx) => !isStephanasNotStephen(ctx)),
  mlRule(
    "character",
    "stephen",
    65,
    "സ്ത[െേ]ഫാന[ൊോ]സ്|സ്ത[െേ]ഫാന[ൊോ]സ[\\u0D00-\\u0D7F]*",
    (ctx) => !isStephanasNotStephen(ctx)
  ),

  enRule("character", "barnabas", 65, "Barnabas"),
  mlRule("character", "barnabas", 65, "ബർന്നബാസ്|ബർന്നബാസ[\\u0D00-\\u0D7F]*"),

  enRule("character", "luke", 65, "Luke|Lucas"),
  mlRule("character", "luke", 65, "ലൂക്ക[ൊോ]സ്|ലൂക്ക[ൊോ]സ[\\u0D00-\\u0D7F]*"),

  enRule("character", "lydia", 65, "Lydia"),
  mlRule("character", "lydia", 65, "ലുദിയ[\\u0D00-\\u0D7F]*"),

  enRule("character", "priscilla", 65, "Priscilla|Prisca"),
  mlRule(
    "character",
    "priscilla",
    65,
    "പ്രിസ്കില്ല[\\u0D00-\\u0D7F]*|പ്രിസ്ക(?:യും|യെ|യെയും|യുടെ|യ്ക്ക്|യ്ക്കു|യോട്|യോടു)?"
  ),

  enRule("character", "thomas", 65, "Apostle\\s+Thomas|Thomas|Didymus"),
  mlRule("character", "thomas", 65, "തോമസ്|തോമസ[\\u0D00-\\u0D7F]*|തോമ്മാ[\\u0D00-\\u0D7F]*|ദിദിമ[ൊോ]സ്|ദിദിമ[ൊോ]സ[\\u0D00-\\u0D7F]*"),

  enRule("character", "timothy", 65, "Timothy|Timotheus"),
  mlRule("character", "timothy", 65, "തിമ[ൊോ]ഥെയ[ൊോ]സ്|തിമ[ൊോ]ഥെയ[ൊോ]സ[\\u0D00-\\u0D7F]*|തിമോത്തിയോസ്|തിമോത്തിയോസ[\\u0D00-\\u0D7F]*"),

  // Distinguish Apostle Peter (NT, ശിമോൻ പത്രൊസ് / പത്രൊസ് / പത്രോസ്) from Pathros in Upper Egypt (OT പത്രോസ്).
  enRule("character", "peter", 65, "Simon\\s+Peter|Peter|Cephas"),
  mlRule(
    "character",
    "peter",
    65,
    "ശിമോൻ\\s+പത്ര[ൊോ]സ[\\u0D00-\\u0D7F]*|പത്രൊസ്|പത്രൊസ[\\u0D00-\\u0D7F]*|കേഫാ[\\u0D00-\\u0D7F]*",
    (ctx) => ctx.testament !== "OT"
  ),
  mlRule(
    "character",
    "peter",
    65,
    "പത്രോസ്|പത്രോസ[\\u0D00-\\u0D7F]*",
    (ctx) => ctx.testament === "NT"
  ),

  enRule("character", "paul", 65, "Apostle\\s+Paul|Saul\\s+of\\s+Tarsus|Paul"),
  mlRule("character", "paul", 65, "പൗല[ൊോ]സ്|പൗല[ൊോ]സ[\\u0D00-\\u0D7F]*"),

  enRule("character", "john", 60, "John(?!\\s+the\\s+(?:Baptist|Baptizer))", true),
  mlRule("character", "john", 60, "യോഹന്നാൻ(?!\\s+സ്നാപക)|യോഹന്നാന[\\u0D00-\\u0D7F]*"),

  enRule("character", "mary-mother", 58, "Mary", true),
  mlRule("character", "mary-mother", 58, "മറിയ(?:യ[\\u0D00-\\u0D7F]*|യ്ക്ക[\\u0D00-\\u0D7F]*|ക്ക[\\u0D00-\\u0D7F]*)?"),
];

const CHARACTER_MAP = new Map<string, CharacterProfile>(
  CHARACTERS_DATA.map((c) => [c.id, c])
);
const PLACE_MAP = new Map<string, PlaceData>(
  PLACES_DATA.map((p) => [p.id, p])
);

export function getCharacterById(id: string): CharacterProfile | undefined {
  return CHARACTER_MAP.get(id);
}

export function getPlaceById(id: string): PlaceData | undefined {
  return PLACE_MAP.get(id);
}

/**
 * Finds all non-overlapping character & place matches in a single verse text,
 * resolving overlaps by higher priority, then longer span, then earlier index.
 */
export function findVerseEntities(
  text: string,
  context?: VerseMatchContext
): VerseEntityMatch[] {
  if (!text) return [];
  const ctx = normalizeVerseContext(context);
  const mlMap = normalizeMlWithMap(text);

  const candidates: Array<VerseEntityMatch & { priority: number }> = [];

  for (const rule of ENTITY_RULES) {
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
          kind: rule.kind,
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
          kind: rule.kind,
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

  // Sort by highest priority, then longest matched text, then earliest start
  candidates.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: VerseEntityMatch[] = [];
  for (const cand of candidates) {
    const overlaps = accepted.some(
      (acc) => !(cand.end <= acc.start || cand.start >= acc.end)
    );
    if (!overlaps) {
      accepted.push({
        kind: cand.kind,
        id: cand.id,
        start: cand.start,
        end: cand.end,
        matchedText: cand.matchedText,
      });
    }
  }

  accepted.sort((a, b) => a.start - b.start);
  return accepted;
}

/**
 * Splits a verse string into plain text segments and interactive character, place,
 * and biblical measurement tokens (resolving any overlapping spans cleanly).
 */
export function tokenizeVerseWithEntities(
  text: string,
  context?: VerseMatchContext
): VerseToken[] {
  const charPlaceMatches = findVerseEntities(text, context);
  const measureMatches = findVerseMeasurements(text, context).map<VerseEntityMatch>((m) => ({
    kind: "measurement",
    id: m.id,
    start: m.start,
    end: m.end,
    matchedText: m.matchedText,
  }));

  const merged: VerseEntityMatch[] = [...charPlaceMatches];
  for (const mm of measureMatches) {
    const overlaps = merged.some(
      (existing) => !(mm.end <= existing.start || mm.start >= existing.end)
    );
    if (!overlaps) {
      merged.push(mm);
    }
  }
  merged.sort((a, b) => a.start - b.start);

  if (merged.length === 0) {
    return [{ type: "text", text }];
  }

  const tokens: VerseToken[] = [];
  let cursor = 0;

  for (const match of merged) {
    if (match.start > cursor) {
      tokens.push({ type: "text", text: text.slice(cursor, match.start) });
    }
    tokens.push({
      type: "entity",
      text: match.matchedText,
      kind: match.kind,
      id: match.id,
    });
    cursor = match.end;
  }

  if (cursor < text.length) {
    tokens.push({ type: "text", text: text.slice(cursor) });
  }

  return tokens;
}

export type StudyLinksMode = "first" | "all" | "off";

export const STUDY_LINKS_MODE_STORAGE_KEY = "sbn_bible_study_links_mode";

export function parseStudyLinksMode(raw: string | null | undefined): StudyLinksMode {
  if (raw === "all" || raw === "off" || raw === "first") {
    return raw;
  }
  return "first";
}

/**
 * Tokenizes a verse according to the reader's Smart Study Links display mode:
 * - "off": pure plain reading text (zero inline study links)
 * - "all": every matched person, place, and measurement occurrence
 * - "first": only the first occurrence of each unique entity (`kind:id`) within `seenEntityKeys`
 */
export function tokenizeVerseWithStudyMode(
  text: string,
  context?: VerseMatchContext,
  mode: StudyLinksMode = "first",
  seenEntityKeys?: Set<string>
): VerseToken[] {
  if (mode === "off") {
    return [{ type: "text", text }];
  }

  const rawTokens = tokenizeVerseWithEntities(text, context);
  if (mode === "all" || !seenEntityKeys) {
    return rawTokens;
  }

  const result: VerseToken[] = [];
  for (const token of rawTokens) {
    let nextToken: VerseToken = token;
    if (token.type === "entity") {
      const entityKey = `${token.kind}:${token.id}`;
      if (seenEntityKeys.has(entityKey)) {
        nextToken = { type: "text", text: token.text };
      } else {
        seenEntityKeys.add(entityKey);
      }
    }

    const prev = result[result.length - 1];
    if (nextToken.type === "text" && prev && prev.type === "text") {
      prev.text += nextToken.text;
    } else {
      result.push(nextToken.type === "text" ? { ...nextToken } : nextToken);
    }
  }

  return result;
}

export interface ExtractedVerseEntities {
  characters: CharacterProfile[];
  places: PlaceData[];
  measurements: MeasurementEntry[];
}

export interface ContextualVerseText {
  text: string;
  context?: VerseMatchContext;
}

/**
 * Aggregates unique CharacterProfile, PlaceData, and MeasurementEntry records across
 * one or more verse strings (optionally paired with per-verse context), preserving appearance order.
 */
export function extractEntitiesFromTexts(
  texts: Array<string | ContextualVerseText>,
  sharedContext?: VerseMatchContext
): ExtractedVerseEntities {
  const seenCharIds = new Set<string>();
  const seenPlaceIds = new Set<string>();
  const seenMeasureIds = new Set<string>();
  const characters: CharacterProfile[] = [];
  const places: PlaceData[] = [];
  const measurements: MeasurementEntry[] = [];

  for (const item of texts) {
    const text = typeof item === "string" ? item : item.text;
    const context = typeof item === "string" ? sharedContext : (item.context ?? sharedContext);
    const matches = findVerseEntities(text, context);
    for (const m of matches) {
      if (m.kind === "character") {
        if (!seenCharIds.has(m.id)) {
          const profile = CHARACTER_MAP.get(m.id);
          if (profile) {
            seenCharIds.add(m.id);
            characters.push(profile);
          }
        }
      } else if (m.kind === "place") {
        if (!seenPlaceIds.has(m.id)) {
          const place = PLACE_MAP.get(m.id);
          if (place) {
            seenPlaceIds.add(m.id);
            places.push(place);
          }
        }
      }
    }

    const measureMatches = findVerseMeasurements(text, context);
    for (const mm of measureMatches) {
      if (!seenMeasureIds.has(mm.id)) {
        const entry = getMeasurementById(mm.id);
        if (entry) {
          seenMeasureIds.add(mm.id);
          measurements.push(entry);
        }
      }
    }
  }

  return { characters, places, measurements };
}
