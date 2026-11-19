import {
  CHARACTERS_DATA,
  PLACES_DATA,
  type CharacterProfile,
  type PlaceData,
} from "../data/encyclopedia";
import { getMeasurementById } from "../data/measurements";
import type { MeasurementEntry } from "../types/measurements";
import { findVerseMeasurements } from "./verse-measurements";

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
}

const ML_RIGHT = "(?=$|[\\s”’\"')\\].,;:!?—–-])";
const ML_LEFT = "(^|[\\s“‘\"'(\\[,.;:!?—–-])";

function mlRule(kind: EntityKind, id: string, priority: number, body: string): EntityPatternRule {
  return {
    kind,
    id,
    priority,
    isMalayalam: true,
    regex: new RegExp(`${ML_LEFT}(${body})${ML_RIGHT}`, "gu"),
  };
}

function enRule(
  kind: EntityKind,
  id: string,
  priority: number,
  body: string,
  caseSensitive = false
): EntityPatternRule {
  return {
    kind,
    id,
    priority,
    isMalayalam: false,
    regex: new RegExp(`\\b(?:${body})\\b`, caseSensitive ? "g" : "gi"),
  };
}

/**
 * Curated entity recognition rules ordered with compound phrases first (higher priority)
 * so e.g. "Jacob's well" resolves to Sychar (Place) rather than Jacob (Character),
 * and "Mary Magdalene" resolves to Mary Magdalene rather than Mary of Nazareth.
 */
const ENTITY_RULES: EntityPatternRule[] = [
  // Compound Places (highest priority)
  enRule("place", "sychar", 100, "Jacob['’]s\\s+well|Sychar|Shechem"),
  mlRule("place", "sychar", 100, "യാക്കോബിന്റെ\\s+കിണ[\\u0D00-\\u0D7F]*|സുഖാർ|സുഖാര[\\u0D00-\\u0D7F]*|ശേഖേം|ശേഖേമ[\\u0D00-\\u0D7F]*"),

  enRule("place", "sea-of-galilee", 95, "Sea\\s+of\\s+Galilee|Sea\\s+of\\s+Tiberias|Lake\\s+of\\s+Gennesaret|Sea\\s+of\\s+Chinnereth"),
  mlRule("place", "sea-of-galilee", 95, "(?:ഗലീല|തിബെര്യാസ്)\\s*കടൽ|(?:ഗലീല|തിബെര്യാസ്)\\s*കടല[\\u0D00-\\u0D7F]*|ഗെന്നേസരെത്ത്\\s*തടാക[\\u0D00-\\u0D7F]*"),

  enRule("place", "jerusalem", 90, "New\\s+Jerusalem|City\\s+of\\s+David|Jerusalem|Zion"),
  mlRule("place", "jerusalem", 90, "ദാവീദിന്റെ\\s+നഗര[\\u0D00-\\u0D7F]*|യെരൂശലേം|യെരൂശലേമ[\\u0D00-\\u0D7F]*|ജറുസലേം|ജറുസലേമ[\\u0D00-\\u0D7F]*|സീയോൻ|സീയോന[\\u0D00-\\u0D7F]*"),

  enRule("place", "ur", 90, "Ur\\s+of\\s+the\\s+Chaldeans|Ur\\s+of\\s+the\\s+Chaldees|Ur", true),
  mlRule("place", "ur", 90, "കൽദായരുടെ\\s+ഊർ|കൽദായരുടെ\\s+ഊര[\\u0D00-\\u0D7F]*|ഊർ|ഊരിൽ|ഊരിൽനിന്ന[\\u0D00-\\u0D7F]*"),

  enRule("place", "sinai", 88, "Mount\\s+Sinai|Mount\\s+Horeb|Sinai|Horeb"),
  mlRule("place", "sinai", 88, "സീനായി[\\u0D00-\\u0D7F]*|ഹോരേബ്|ഹോരേബ[\\u0D00-\\u0D7F]*"),

  enRule("place", "mount-carmel", 88, "Mount\\s+Carmel|Carmel"),
  mlRule("place", "mount-carmel", 88, "കർമ്മേൽ(?:\\s+പർവ്വത[\\u0D00-\\u0D7F]*)?|കർമ്മേല[\\u0D00-\\u0D7F]*"),

  enRule("place", "caesarea-maritima", 86, "Caesarea\\s+Maritima|Caesarea(?!\\s+Philippi)"),
  mlRule("place", "caesarea-maritima", 86, "കൈസര്യ[\\u0D00-\\u0D7F]*(?!\\s*ഫിലിപ്പി)"),

  enRule("place", "caesarea-philippi", 92, "Caesarea\\s+Philippi"),
  mlRule("place", "caesarea-philippi", 92, "കൈസര്യാ?\\s+ഫിലിപ്പി[\\u0D00-\\u0D7F]*"),

  // Compound Characters (prioritized before single names)
  enRule("character", "samaritan-woman", 95, "(?:the\\s+)?Samaritan\\s+woman|(?:a|the)\\s+woman\\s+of\\s+Samaria"),
  mlRule("character", "samaritan-woman", 95, "ശമര്യാസ്ത്രീ[\\u0D00-\\u0D7F]*|ശമര്യക്കാരി[\\u0D00-\\u0D7F]*(?:\\s+സ്ത്രീ[\\u0D00-\\u0D7F]*)?"),

  enRule("character", "mary-magdalene", 94, "Mary\\s+Magdalene|Mary,?\\s+called\\s+Magdalene"),
  mlRule("character", "mary-magdalene", 94, "മഗ്ദലക്കാരത്തി\\s+മറിയ[\\u0D00-\\u0D7F]*|മഗ്ദലന\\s*മറിയ[\\u0D00-\\u0D7F]*"),

  enRule("character", "john-the-baptist", 94, "John\\s+the\\s+Baptist|the\\s+Baptist"),
  mlRule("character", "john-the-baptist", 94, "സ്നാപക\\s*യോഹന്നാൻ|സ്നാപക\\s*യോഹന്നാന[\\u0D00-\\u0D7F]*|യോഹന്നാൻ\\s*സ്നാപക[\\u0D00-\\u0D7F]*"),

  enRule("character", "jesus", 92, "Jesus\\s+Christ|Christ\\s+Jesus|Jesus\\s+of\\s+Nazareth|Jesus|Christ"),
  mlRule("character", "jesus", 92, "നസറായനായ\\s+യേശു[\\u0D00-\\u0D7F]*|യേശുക്രിസ്തു[\\u0D00-\\u0D7F]*|യേശു[\\u0D00-\\u0D7F]*|ക്രിസ്തു[\\u0D00-\\u0D7F]*"),

  // Standard Places
  enRule("place", "bethlehem", 70, "Bethlehem|Ephrathah|Ephrath"),
  mlRule("place", "bethlehem", 70, "ബേത്ത്ലഹേം|ബേത്ത്ലഹേമ[\\u0D00-\\u0D7F]*|ബേത്ലഹേം|ബേത്ലഹേമ[\\u0D00-\\u0D7F]*|ബേത്‌ലഹേം|ബേത്‌ലഹേമ[\\u0D00-\\u0D7F]*|എഫ്രാത്ത[\\u0D00-\\u0D7F]*"),

  enRule("place", "hebron", 70, "Hebron|Kiriath-Arba|Mamre"),
  mlRule("place", "hebron", 70, "ഹെബ്രോൻ|ഹെബ്രോന[\\u0D00-\\u0D7F]*|കിര്യത്ത്-അർബ്ബാ[\\u0D00-\\u0D7F]*|മമ്രേ[\\u0D00-\\u0D7F]*"),

  enRule("place", "beersheba", 70, "Beersheba|Beer-sheba"),
  mlRule("place", "beersheba", 70, "ബേർശേബ[\\u0D00-\\u0D7F]*|ബേർ-ശേബ[\\u0D00-\\u0D7F]*"),

  enRule("place", "bethany", 70, "Bethany"),
  mlRule("place", "bethany", 70, "ബേഥാന്യ[\\u0D00-\\u0D7F]*|ബെഥാന്യ[\\u0D00-\\u0D7F]*"),

  enRule("place", "samaria-city", 70, "Samaria"),
  mlRule("place", "samaria-city", 70, "ശമര്യ(?:യ[\\u0D00-\\u0D7F]*|യ്ക്ക[\\u0D00-\\u0D7F]*|ക്ക[\\u0D00-\\u0D7F]*)?"),

  enRule("place", "nazareth", 70, "Nazareth"),
  mlRule("place", "nazareth", 70, "നസറെത്ത്|നസറെത്ത[\\u0D00-\\u0D7F]*|നസ്രത്ത്|നസ്രത്ത[\\u0D00-\\u0D7F]*"),

  enRule("place", "galilee-cana", 70, "Cana(?:\\s+of\\s+Galilee)?", true),
  mlRule("place", "galilee-cana", 70, "കാനാ(?:യ[\\u0D00-\\u0D7F]*|യ്ക്ക[\\u0D00-\\u0D7F]*)?"),

  enRule("place", "capernaum", 70, "Capernaum"),
  mlRule("place", "capernaum", 70, "കഫർന്നഹൂം|കഫർന്നഹൂമ[\\u0D00-\\u0D7F]*"),

  enRule("place", "qumran", 70, "Qumran|Secacah"),
  mlRule("place", "qumran", 70, "കുമ്രാൻ|കുമ്രാന[\\u0D00-\\u0D7F]*"),

  enRule("place", "damascus", 70, "Damascus"),
  mlRule("place", "damascus", 70, "ദമസ്കൊസ്|ദമസ്കൊസ[\\u0D00-\\u0D7F]*|ദമാസ്കസ്|ദമാസ്കസ[\\u0D00-\\u0D7F]*"),

  enRule("place", "antioch", 70, "Antioch"),
  mlRule("place", "antioch", 70, "അന്ത്യൊക്യ[\\u0D00-\\u0D7F]*|അന്ത്യോക്യ[\\u0D00-\\u0D7F]*"),

  enRule("place", "tarsus", 70, "Tarsus"),
  mlRule("place", "tarsus", 70, "തർസൊസ്|തർസൊസ[\\u0D00-\\u0D7F]*|തർസോസ്|തർസോസ[\\u0D00-\\u0D7F]*"),

  enRule("place", "ephesus", 70, "Ephesus"),
  mlRule("place", "ephesus", 70, "എഫെസൊസ്|എഫെസൊസ[\\u0D00-\\u0D7F]*|എഫെസോസ്|എഫെസോസ[\\u0D00-\\u0D7F]*"),

  enRule("place", "corinth", 70, "Corinth"),
  mlRule("place", "corinth", 70, "കൊരിന്ത്|കൊരിന്ത[\\u0D00-\\u0D7F]*"),

  enRule("place", "athens", 70, "Athens|Areopagus|Mars['’]?\\s+Hill"),
  mlRule("place", "athens", 70, "അഥേന[\\u0D00-\\u0D7F]*|അരയോപഗ[\\u0D00-\\u0D7F]*"),

  enRule("place", "philippi", 70, "(?<!Caesarea\\s)Philippi"),
  mlRule("place", "philippi", 70, "(?<!കൈസര്യ\\s+|കൈസര്യാ\\s+)(?:ഫിലിപ്പി[\\u0D00-\\u0D7F]*|ഫിലിപ്യ[\\u0D00-\\u0D7F]*)"),

  enRule("place", "thessalonica", 70, "Thessalonica"),
  mlRule("place", "thessalonica", 70, "തെസ്സലോനിക്ക[\\u0D00-\\u0D7F]*|തെസ്സലോനിക്യ[\\u0D00-\\u0D7F]*"),

  enRule("place", "rome", 70, "Rome"),
  mlRule("place", "rome", 70, "റോം|റോമാ|റോമിൽ|റോമിലേ[\\u0D00-\\u0D7F]*|റോമയ[\\u0D00-\\u0D7F]*"),

  enRule("place", "bethel", 70, "Bethel|Beth-el"),
  mlRule("place", "bethel", 70, "ബേഥേൽ|ബേഥേല[\\u0D00-\\u0D7F]*|ബെഥേൽ|ബെഥേല[\\u0D00-\\u0D7F]*"),

  enRule("place", "jericho", 70, "Jericho"),
  mlRule("place", "jericho", 70, "യെരീഹോ[\\u0D00-\\u0D7F]*|ജെറിക്കോ[\\u0D00-\\u0D7F]*"),

  enRule("place", "babylon", 70, "Babylon|Babel|Shinar"),
  mlRule("place", "babylon", 70, "ബാബിലോൺ|ബാബിലോണ[\\u0D00-\\u0D7F]*|ബാബേൽ|ബാബേല[\\u0D00-\\u0D7F]*|ശിനാർ|ശിനാര[\\u0D00-\\u0D7F]*"),

  enRule("place", "nineveh", 70, "Nineveh"),
  mlRule("place", "nineveh", 70, "നീനെവേ[\\u0D00-\\u0D7F]*|നിനെവേ[\\u0D00-\\u0D7F]*"),

  enRule("place", "susa", 70, "Susa|Shushan"),
  mlRule("place", "susa", 70, "ശൂശൻ|ശൂശന[\\u0D00-\\u0D7F]*|സൂസ[\\u0D00-\\u0D7F]*"),

  enRule("place", "patmos", 70, "Patmos"),
  mlRule("place", "patmos", 70, "പത്മോസ്|പത്മോസ[\\u0D00-\\u0D7F]*"),

  // Standard Characters
  enRule("character", "noah", 65, "Noah"),
  mlRule("character", "noah", 65, "നോഹ[\\u0D00-\\u0D7F]*"),

  enRule("character", "job", 65, "Job", true),
  mlRule("character", "job", 65, "ഇയ്യോബ്|ഇയ്യോബ[\\u0D00-\\u0D7F]*"),

  enRule("character", "abraham", 65, "Abraham|Abram"),
  mlRule("character", "abraham", 65, "അബ്രഹാം|അബ്രഹാമ[\\u0D00-\\u0D7F]*|അബ്രാഹാം|അബ്രാഹാമ[\\u0D00-\\u0D7F]*|അബ്രാം|അബ്രാമ[\\u0D00-\\u0D7F]*"),

  enRule("character", "sarah", 65, "Sarah|Sarai"),
  mlRule("character", "sarah", 65, "സാറാ[\\u0D00-\\u0D7F]*|സാറായ[\\u0D00-\\u0D7F]*|സാറായി[\\u0D00-\\u0D7F]*|സാറയ[\\u0D00-\\u0D7F]*"),

  enRule("character", "isaac", 65, "Isaac"),
  mlRule("character", "isaac", 65, "യിസ്ഹാക്[\\u0D00-\\u0D7F]*|യിസ്ഹാക്ക[\\u0D00-\\u0D7F]*|ഇസ്ഹാക്[\\u0D00-\\u0D7F]*"),

  enRule("character", "jacob", 65, "Jacob"),
  mlRule("character", "jacob", 65, "യാക്കോബ്|യാക്കോബ[\\u0D00-\\u0D7F]*"),

  enRule("character", "joseph", 65, "Joseph"),
  mlRule("character", "joseph", 65, "യോസേഫ്|യോസേഫ[\\u0D00-\\u0D7F]*"),

  enRule("character", "moses", 65, "Moses"),
  mlRule("character", "moses", 65, "മോശെ[\\u0D00-\\u0D7F]*"),

  enRule("character", "joshua", 65, "Joshua"),
  mlRule("character", "joshua", 65, "യോശുവ[\\u0D00-\\u0D7F]*"),

  enRule("character", "deborah", 65, "Deborah"),
  mlRule("character", "deborah", 65, "ദെബോരാ[\\u0D00-\\u0D7F]*|ദെബോറ[\\u0D00-\\u0D7F]*"),

  enRule("character", "gideon", 65, "Gideon|Jerubbaal"),
  mlRule("character", "gideon", 65, "ഗിദെയോൻ|ഗിദെയോന[\\u0D00-\\u0D7F]*|യെരുബ്ബാൽ|യെരുബ്ബാല[\\u0D00-\\u0D7F]*"),

  enRule("character", "ruth", 65, "Ruth"),
  mlRule("character", "ruth", 65, "രൂത്ത്|രൂത്ത[\\u0D00-\\u0D7F]*"),

  enRule("character", "hannah", 65, "Hannah"),
  mlRule("character", "hannah", 65, "ഹന്നാ[\\u0D00-\\u0D7F]*|ഹന്ന[\\u0D00-\\u0D7F]*"),

  enRule("character", "samuel", 65, "Samuel"),
  mlRule("character", "samuel", 65, "ശമൂവേൽ|ശമൂവേല[\\u0D00-\\u0D7F]*|സാമുവൽ|സാമുവല[\\u0D00-\\u0D7F]*"),

  enRule("character", "david", 65, "King\\s+David|David"),
  mlRule("character", "david", 65, "ദാവീദ്(?:\\s+രാജാവ[\\u0D00-\\u0D7F]*)?|ദാവീദ[\\u0D00-\\u0D7F]*"),

  enRule("character", "solomon", 65, "King\\s+Solomon|Solomon"),
  mlRule("character", "solomon", 65, "ശലോമോൻ(?:\\s+രാജാവ[\\u0D00-\\u0D7F]*)?|ശലോമോന[\\u0D00-\\u0D7F]*|സോളമൻ|സോളമന[\\u0D00-\\u0D7F]*"),

  enRule("character", "elijah", 65, "Elijah|Elias"),
  mlRule("character", "elijah", 65, "ഏലിയാവ്|ഏലിയാവ[\\u0D00-\\u0D7F]*|ഏലിയാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "jonah", 65, "Jonah|Jonas"),
  mlRule("character", "jonah", 65, "യോനാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "isaiah", 65, "Isaiah|Esaias"),
  mlRule("character", "isaiah", 65, "യെശയ്യാവ്|യെശയ്യാവ[\\u0D00-\\u0D7F]*|യശയ്യ[\\u0D00-\\u0D7F]*"),

  enRule("character", "jeremiah", 65, "Jeremiah|Jeremias"),
  mlRule("character", "jeremiah", 65, "യിരെമ്യാവ്|യിരെമ്യാവ[\\u0D00-\\u0D7F]*|യിരെമ്യാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "ezekiel", 65, "Ezekiel"),
  mlRule("character", "ezekiel", 65, "യെഹെസ്കേൽ|യെഹെസ്കേല[\\u0D00-\\u0D7F]*"),

  enRule("character", "daniel", 65, "Daniel"),
  mlRule("character", "daniel", 65, "ദാനീയേൽ|ദാനീയേല[\\u0D00-\\u0D7F]*|ദാനിയേൽ|ദാനിയേല[\\u0D00-\\u0D7F]*"),

  enRule("character", "esther", 65, "Queen\\s+Esther|Esther|Hadassah"),
  mlRule("character", "esther", 65, "എസ്ഥേർ(?:\\s+രാജ്ഞി[\\u0D00-\\u0D7F]*)?|എസ്ഥേര[\\u0D00-\\u0D7F]*|ഹദസ്സാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "ezra", 65, "Ezra"),
  mlRule("character", "ezra", 65, "എസ്രാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "nehemiah", 65, "Nehemiah"),
  mlRule("character", "nehemiah", 65, "നെഹെമ്യാവ്|നെഹെമ്യാവ[\\u0D00-\\u0D7F]*|നെഹെമ്യാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "stephen", 65, "Stephen"),
  mlRule("character", "stephen", 65, "സ്തെഫാനൊസ്|സ്തെഫാനൊസ[\\u0D00-\\u0D7F]*|സ്തേഫാനോസ്|സ്തേഫാനോസ[\\u0D00-\\u0D7F]*"),

  enRule("character", "barnabas", 65, "Barnabas"),
  mlRule("character", "barnabas", 65, "ബർന്നബാസ്|ബർന്നബാസ[\\u0D00-\\u0D7F]*"),

  enRule("character", "luke", 65, "Luke|Lucas"),
  mlRule("character", "luke", 65, "ലൂക്കൊസ്|ലൂക്കൊസ[\\u0D00-\\u0D7F]*|ലൂക്കോസ്|ലൂക്കോസ[\\u0D00-\\u0D7F]*"),

  enRule("character", "lazarus", 65, "Lazarus"),
  mlRule("character", "lazarus", 65, "ലാസർ|ലാസറ[\\u0D00-\\u0D7F]*"),

  enRule("character", "lydia", 65, "Lydia"),
  mlRule("character", "lydia", 65, "ലുദിയ[\\u0D00-\\u0D7F]*"),

  enRule("character", "thomas", 65, "Apostle\\s+Thomas|Thomas|Didymus"),
  mlRule("character", "thomas", 65, "തോമസ്|തോമസ[\\u0D00-\\u0D7F]*|തോമ്മാ[\\u0D00-\\u0D7F]*|ദിദിമൊസ്|ദിദിമൊസ[\\u0D00-\\u0D7F]*"),

  enRule("character", "timothy", 65, "Timothy|Timotheus"),
  mlRule("character", "timothy", 65, "തിമൊഥെയൊസ്|തിമൊഥെയൊസ[\\u0D00-\\u0D7F]*|തിമോത്തിയോസ്|തിമോത്തിയോസ[\\u0D00-\\u0D7F]*"),

  enRule("character", "peter", 65, "Simon\\s+Peter|Peter|Cephas"),
  mlRule("character", "peter", 65, "ശിമോൻ\\s+പത്രൊസ[\\u0D00-\\u0D7F]*|പത്രൊസ്|പത്രൊസ[\\u0D00-\\u0D7F]*|പത്രോസ്|പത്രോസ[\\u0D00-\\u0D7F]*|കേഫാ[\\u0D00-\\u0D7F]*"),

  enRule("character", "paul", 65, "Apostle\\s+Paul|Saul\\s+of\\s+Tarsus|Paul"),
  mlRule("character", "paul", 65, "പൗലോസ്|പൗലോസ[\\u0D00-\\u0D7F]*|പൌലോസ്|പൌലോസ[\\u0D00-\\u0D7F]*"),

  enRule("character", "john", 60, "John(?!\\s+the\\s+Baptist)"),
  mlRule("character", "john", 60, "യോഹന്നാൻ(?!\\s+സ്നാപക)|യോഹന്നാന[\\u0D00-\\u0D7F]*"),

  enRule("character", "mary-mother", 58, "Mary"),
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
export function findVerseEntities(text: string): VerseEntityMatch[] {
  if (!text) return [];

  const candidates: Array<VerseEntityMatch & { priority: number }> = [];

  for (const rule of ENTITY_RULES) {
    rule.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rule.regex.exec(text)) !== null) {
      if (rule.isMalayalam) {
        const prefix = m[1] || "";
        const entityText = m[2] || "";
        if (!entityText) continue;
        const start = m.index + prefix.length;
        const end = start + entityText.length;
        candidates.push({
          kind: rule.kind,
          id: rule.id,
          start,
          end,
          matchedText: entityText,
          priority: rule.priority,
        });
      } else {
        candidates.push({
          kind: rule.kind,
          id: rule.id,
          start: m.index,
          end: m.index + m[0].length,
          matchedText: m[0],
          priority: rule.priority,
        });
      }
      if (m[0].length === 0) rule.regex.lastIndex++;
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
export function tokenizeVerseWithEntities(text: string): VerseToken[] {
  const charPlaceMatches = findVerseEntities(text);
  const measureMatches = findVerseMeasurements(text).map<VerseEntityMatch>((m) => ({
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

export interface ExtractedVerseEntities {
  characters: CharacterProfile[];
  places: PlaceData[];
  measurements: MeasurementEntry[];
}

/**
 * Aggregates unique CharacterProfile, PlaceData, and MeasurementEntry records across
 * one or more verse strings, preserving appearance order.
 */
export function extractEntitiesFromTexts(texts: string[]): ExtractedVerseEntities {
  const seenCharIds = new Set<string>();
  const seenPlaceIds = new Set<string>();
  const seenMeasureIds = new Set<string>();
  const characters: CharacterProfile[] = [];
  const places: PlaceData[] = [];
  const measurements: MeasurementEntry[] = [];

  for (const text of texts) {
    const matches = findVerseEntities(text);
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

    const measureMatches = findVerseMeasurements(text);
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
