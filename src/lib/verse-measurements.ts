import { getMeasurementById } from "../data/measurements";
import type { MeasurementEntry } from "../types/measurements";

export interface VerseMeasurementMatch {
  id: string;
  start: number;
  end: number;
  matchedText: string;
  priority: number;
}

interface MeasurementPatternRule {
  id: string;
  priority: number;
  regex: RegExp;
  isMalayalam?: boolean;
}

const ML_RIGHT = "(?=$|[\\s”’\"')\\].,;:!?—–-])";
const ML_LEFT = "(^|[\\s“‘\"'(\\[,.;:!?—–-])";

function mlMeasure(id: string, priority: number, body: string): MeasurementPatternRule {
  return {
    id,
    priority,
    isMalayalam: true,
    regex: new RegExp(`${ML_LEFT}(${body})${ML_RIGHT}`, "gu"),
  };
}

function enMeasure(
  id: string,
  priority: number,
  body: string,
  caseSensitive = false
): MeasurementPatternRule {
  return {
    id,
    priority,
    isMalayalam: false,
    regex: new RegExp(`\\b(?:${body})\\b`, caseSensitive ? "g" : "gi"),
  };
}

const MEASUREMENT_RULES: MeasurementPatternRule[] = [
  // Multi-word compound phrases first (highest priority)
  enMeasure("sabbath-journey", 98, "Sabbath\\s+day['’]s\\s+journey"),
  mlMeasure("sabbath-journey", 98, "ശബ്ബത്തുനാളിലെ\\s+വഴിദൂരം"),

  enMeasure("days-journey", 96, "(?:a|one|three|seven|eleven)\\s+day['’]?s['’]?\\s+journey|day['’]s\\s+journey"),
  mlMeasure("days-journey", 96, "(?:ഒരു|മൂന്നു|ഏഴു)\\s+ദിവസത്തെ\\s+വഴി[\\u0D00-\\u0D7F]*"),

  enMeasure("royal-cubit", 95, "a\\s+cubit\\s+and\\s+a\\s+handbreadth"),
  mlMeasure("royal-cubit", 95, "മുഴവും\\s+കൈപ്പടവും"),

  enMeasure("measuring-reed", 94, "measuring\\s+(?:reed|rod)|golden\\s+measuring\\s+rod"),
  mlMeasure("measuring-reed", 94, "അളവുകോൽ|അളവുകോല[\\u0D00-\\u0D7F]*|അളവു\\s*കോൽ|അളവു\\s*കോല[\\u0D00-\\u0D7F]*"),

  enMeasure("three-seahs-flour", 94, "three\\s+measures\\s+of\\s+(?:fine\\s+)?(?:flour|meal)|choinix\\s+of\\s+wheat"),
  mlMeasure("three-seahs-flour", 94, "മൂന്നു\\s*പടി\\s*മാവ[\\u0D00-\\u0D7F]*|മൂന്നു\\s+സേയ\\s+(?:നേരിയ\\s+)?മാവ[\\u0D00-\\u0D7F]*"),

  enMeasure("biblical-day-hours", 92, "(?:first|third|sixth|ninth|eleventh)\\s+hour(?:\\s+of\\s+the\\s+day)?"),
  mlMeasure("biblical-day-hours", 92, "(?:മൂന്നാം|ആറാം|ഒൻപതാം|ഒമ്പതാം|പതിനൊന്നാം)\\s+മണി[\\u0D00-\\u0D7F]*"),

  enMeasure("night-watches", 92, "(?:first|second|third|fourth|middle|morning)\\s+watch(?:\\s+of\\s+the\\s+night)?|night\\s+watches"),
  mlMeasure("night-watches", 92, "(?:രാത്രി\\s+)?(?:ആദ്യ|മധ്യ|നാലാം|ഉഷഃകാല)\\s*യാമ[\\u0D00-\\u0D7F]*|യാമങ്ങ[\\u0D00-\\u0D7F]*"),

  enMeasure("military-weights-range", 92, "(?:about\\s+)?a\\s+(?:stone['’]s\\s+throw|bowshot)"),
  mlMeasure("military-weights-range", 92, "കല്ലേറു\\s*ദൂര[\\u0D00-\\u0D7F]*|അമ്പെയ്ത്തു\\s*ദൂര[\\u0D00-\\u0D7F]*"),

  enMeasure("city-walls-plumbline", 92, "plumb\\s+line|plummet"),
  mlMeasure("city-walls-plumbline", 92, "തൂക്കുകട്ട[\\u0D00-\\u0D7F]*"),

  enMeasure("constellations-astronomy", 90, "Pleiades|Orion|Mazzaroth"),
  mlMeasure("constellations-astronomy", 90, "കാർത്തിക[\\u0D00-\\u0D7F]*|മകയിര[\\u0D00-\\u0D7F]*"),

  // Core Linear Units
  enMeasure("common-cubit", 82, "cubits?"),
  mlMeasure("common-cubit", 82, "മുഴ[\\u0D00-\\u0D7F]*"),

  enMeasure("handbreadth", 82, "handbreadths?"),
  mlMeasure("handbreadth", 82, "കൈപ്പട[\\u0D00-\\u0D7F]*"),

  enMeasure("fingerbreadth", 82, "fingerbreadths?|four\\s+fingers"),
  mlMeasure("fingerbreadth", 82, "വിരൽവീതി[\\u0D00-\\u0D7F]*"),

  enMeasure("span", 78, "a\\s+span|spans"),
  mlMeasure("span", 80, "ചാൺ|ചാണ[\\u0D00-\\u0D7F]*"),

  enMeasure("fathom", 82, "fathoms?"),
  mlMeasure("fathom", 82, "മാറ്|മാറ[\\u0D00-\\u0D7F]*"),

  enMeasure("stadion", 82, "stadia|stadion|furlongs?"),
  mlMeasure("stadion", 82, "സ്റ്റേഡിയ[\\u0D00-\\u0D7F]*|നാഴിക[\\u0D00-\\u0D7F]*"),

  enMeasure("roman-mile", 82, "one\\s+mile|two\\s+miles|miles"),
  mlMeasure("roman-mile", 82, "മൈൽ|മൈല[\\u0D00-\\u0D7F]*"),

  // Weight & Currency
  enMeasure("shekel-weight", 84, "shekels?(?:\\s+of\\s+(?:silver|gold|bronze|brass|iron))?"),
  mlMeasure("shekel-weight", 84, "ശേക്കെൽ|ശേക്കെല[\\u0D00-\\u0D7F]*"),

  enMeasure("gerah", 84, "gerahs?"),
  mlMeasure("gerah", 84, "ഗേരാ[\\u0D00-\\u0D7F]*"),

  enMeasure("bekah", 84, "bekahs?"),
  mlMeasure("bekah", 84, "ബെക്കാ[\\u0D00-\\u0D7F]*"),

  enMeasure("pim", 84, "pim"),
  mlMeasure("pim", 84, "പീം"),

  enMeasure("mina-weight", 84, "minas?|pounds?\\s+of\\s+gold"),
  mlMeasure("mina-weight", 84, "മനേ[\\u0D00-\\u0D7F]*"),

  enMeasure("talent-money", 85, "(?:ten\\s+thousand|five|two|one)\\s+talents?"),
  enMeasure("talent-weight", 80, "talents?"),
  mlMeasure("talent-weight", 82, "താലന്ത്|താലന്ത[\\u0D00-\\u0D7F]*"),

  enMeasure("roman-pound", 82, "litra(?:i)?|pound(?:s)?\\s+of\\s+(?:ointment|nard|myrrh)"),
  mlMeasure("roman-pound", 80, "ലിത്ര[\\u0D00-\\u0D7F]*|റാത്തൽ|റാത്തല[\\u0D00-\\u0D7F]*"),

  enMeasure("denarius", 84, "denarii|denarius|tribute\\s+money|penny\\s+a\\s+day"),
  mlMeasure("denarius", 84, "ദ[ിീ]നാർ|ദ[ിീ]നാ[രറ][\\u0D00-\\u0D7F]*|പണം\\s+കരം"),

  enMeasure("drachma", 84, "drachmas?|pieces\\s+of\\s+silver"),
  mlMeasure("drachma", 84, "ദ്രഹ്മ[\\u0D00-\\u0D7F]*|വെള്ളിക്കാശ്|വെള്ളിക്കാശ[\\u0D00-\\u0D7F]*"),

  enMeasure("didrachma", 85, "didrachma|two-drachma|temple\\s+tax"),
  mlMeasure("didrachma", 85, "ദ്വിദ്രഹ്മ[\\u0D00-\\u0D7F]*"),

  enMeasure("stater", 85, "stater|tetradrachm(?:a)?"),
  mlMeasure("stater", 85, "സ്റ്റേറ്റർ|സ്റ്റേറ്റ[രറ][\\u0D00-\\u0D7F]*"),

  enMeasure("lepton", 84, "lepta|lepton|two\\s+(?:small\\s+)?(?:copper\\s+)?coins|mites?"),
  mlMeasure("lepton", 84, "ലെപ്റ്റോൺ|രണ്ടു\\s+കാശ്"),

  enMeasure("quadrans", 84, "quadrans|kodrantes"),
  mlMeasure("quadrans", 84, "കൊദ്രാന്തസ്|കൊദ്രാന്തസ[\\u0D00-\\u0D7F]*"),

  enMeasure("assarion", 84, "assari(?:a|on)"),
  mlMeasure("assarion", 84, "അസ്സാര്യോ[\\u0D00-\\u0D7F]*"),

  enMeasure("daric", 84, "darics?|drams?\\s+of\\s+gold"),
  mlMeasure("daric", 84, "ദാരിക്ക[\\u0D00-\\u0D7F]*|പൊൻപണം"),

  // Volume & Capacity
  enMeasure("ephah", 84, "ephahs?"),
  mlMeasure("ephah", 84, "ഏഫാ[\\u0D00-\\u0D7F]*"),

  enMeasure("omer", 84, "omers?"),
  mlMeasure("omer", 84, "ഓമെർ|ഓമെ[രറ][\\u0D00-\\u0D7F]*"),

  enMeasure("seah", 84, "seahs?|sata"),
  mlMeasure("seah", 84, "സേയ[\\u0D00-\\u0D7F]*"),

  enMeasure("cab", 84, "quarter\\s+of\\s+a\\s+cab|cabs?"),
  mlMeasure("cab", 84, "കാബ്|കാബ[\\u0D00-\\u0D7F]*"),

  enMeasure("homer-kor", 84, "homers?|kors?|measures\\s+of\\s+wheat"),
  mlMeasure("homer-kor", 84, "ഹോമെർ|ഹോമെ[രറ][\\u0D00-\\u0D7F]*|കോർ\\s+കോതമ്പ[\\u0D00-\\u0D7F]*"),

  enMeasure("bath", 84, "(?:thousand|hundred|one)\\s+baths?(?:\\s+of\\s+oil)?|the\\s+bath"),
  mlMeasure("bath", 84, "ബത്ത്|ബത്തും|ബത്തി[\\u0D00-\\u0D7F]*|ബത്തുക[\\u0D00-\\u0D7F]*"),

  enMeasure("hin", 84, "hins?(?:\\s+of\\s+(?:oil|water|wine))?"),
  mlMeasure("hin", 84, "ഹീൻ|ഹീന[\\u0D00-\\u0D7F]*"),

  enMeasure("log", 84, "(?:one\\s+)?log\\s+of\\s+oil"),
  mlMeasure("log", 84, "ലോദ്|ലോദ[\\u0D00-\\u0D7F]*"),

  enMeasure("metretes", 85, "metret(?:es|ai)|firkins?|twenty\\s+or\\s+thirty\\s+gallons"),
  mlMeasure("metretes", 85, "മെത്രേതസ്|രണ്ടോ\\s+മൂന്നോ\\s+പറ"),

  // Area, Calendar, Harvest
  enMeasure("yoke-acre", 82, "ten\\s+acres\\s+of\\s+vineyard|half\\s+(?:an\\s+)?acre"),
  mlMeasure("yoke-acre", 82, "(?:പത്ത്|അര)\\s+ഏർ\\s+(?:മുന്തിരി|നില)[\\u0D00-\\u0D7F]*"),

  enMeasure("sabbatical-jubilee", 82, "year\\s+of\\s+jubilee|fiftieth\\s+year|year\\s+of\\s+the\\s+Lord['’]s\\s+favor"),
  mlMeasure("sabbatical-jubilee", 82, "യോബേൽ|അൻപതാം\\s+വർഷ[\\u0D00-\\u0D7F]*|പ്രസാദവർഷ[\\u0D00-\\u0D7F]*"),

  enMeasure("harvest-yields", 80, "hundredfold|sixtyfold|thirtyfold"),
  mlMeasure("harvest-yields", 80, "നൂറുമേനി|അറുപതുമേനി|മുപ്പതുമേനി"),
];

export function findVerseMeasurements(text: string): VerseMeasurementMatch[] {
  if (!text) return [];
  const candidates: VerseMeasurementMatch[] = [];

  for (const rule of MEASUREMENT_RULES) {
    rule.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rule.regex.exec(text)) !== null) {
      if (rule.isMalayalam) {
        const prefix = m[1] || "";
        const entityText = m[2] || "";
        if (!entityText) continue;
        const start = m.index + prefix.length;
        candidates.push({
          id: rule.id,
          start,
          end: start + entityText.length,
          matchedText: entityText,
          priority: rule.priority,
        });
      } else {
        candidates.push({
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

export function extractMeasurementsFromTexts(texts: string[]): MeasurementEntry[] {
  const seen = new Set<string>();
  const results: MeasurementEntry[] = [];
  for (const text of texts) {
    for (const m of findVerseMeasurements(text)) {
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
