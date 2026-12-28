import { CANON_66 } from "../data/canon";
import {
  BOOK_FIGURES_PLACES_ML,
  BOOK_OUTLINE_LINE_ML,
  GALLERY_PROVENANCE_ML,
} from "../data/explore-outlines-ml";
import {
  CHARACTER_ORIG_NAME_ML,
  DATE_DISPLAY_EXACT_ML,
} from "../data/explore-dates-ml";
import type { Locale } from "../types/bible";

/**
 * Formats a verseKey like "JHN.4.14" or "1CH.16.34" into a localized book+chapter:verse label.
 */
export function formatLocalizedVerseKey(verseKey: string, locale: Locale): string {
  if (locale !== "ml") return verseKey;
  const parts = verseKey.split(".");
  if (parts.length < 2) return verseKey;
  const [bookId, chStr, vStr] = parts;
  const book = CANON_66.find((b) => b.id === bookId.toUpperCase());
  if (!book) return verseKey;
  return vStr ? `${book.nameMl} ${chStr}:${vStr}` : `${book.nameMl} ${chStr}`;
}

/**
 * Replaces English Bible book names inside reference strings such as
 * "Genesis 7:12 (cf. 7:4, 17; 8:6)" or "Deuteronomy 8:2 & Matthew 4:1–2" with Malayalam book names.
 */
const BOOK_NAME_REPLACEMENTS: Array<[RegExp, string]> = (() => {
  const entries: Array<[string, string]> = [];
  for (const b of CANON_66) {
    entries.push([b.nameEn, b.nameMl]);
  }
  // Common abbreviations used in references
  const abbrevs: Array<[string, string]> = [
    ["Gen", "ഉല്പത്തി"],
    ["Exod", "പുറപ്പാട്"],
    ["Ex", "പുറ."],
    ["Lev", "ലേവ്യപുസ്തകം"],
    ["Num", "സംഖ്യാപുസ്തകം"],
    ["Deut", "ആവർത്തനം"],
    ["Josh", "യോശുവ"],
    ["Judg", "ന്യായാധിപന്മാർ"],
    ["1 Sam", "1 ശമൂവേൽ"],
    ["2 Sam", "2 ശമൂവേൽ"],
    ["1 Kgs", "1 രാജാക്കന്മാർ"],
    ["2 Kgs", "2 രാജാക്കന്മാർ"],
    ["1 Chr", "1 ദിനവൃത്താന്തം"],
    ["2 Chr", "2 ദിനവൃത്താന്തം"],
    ["Neh", "നെഹെമ്യാവ്"],
    ["Esth", "എസ്ഥേർ"],
    ["Psalms", "സങ്കീർത്തനങ്ങൾ"],
    ["Psalm", "സങ്കീർത്തനം"],
    ["Psa", "സങ്കീ."],
    ["Ps", "സങ്കീ."],
    ["Prov", "സദൃശവാക്യങ്ങൾ"],
    ["Eccl", "സഭാപ്രസംഗി"],
    ["Song of Solomon", "ഉത്തമഗീതം"],
    ["Song", "ഉത്തമഗീതം"],
    ["Isa", "യെശയ്യാവ്"],
    ["Jer", "യിരെമ്യാവ്"],
    ["Lam", "വിലാപങ്ങൾ"],
    ["Ezek", "യെഹെസ്കേൽ"],
    ["Dan", "ദാനിയേൽ"],
    ["Hos", "ഹോശേയ"],
    ["Obad", "ഓബദ്യാവ്"],
    ["Mic", "മീഖാ"],
    ["Nah", "നഹൂം"],
    ["Hab", "ഹബക്കൂക്ക്"],
    ["Zeph", "സെഫന്യാവ്"],
    ["Hag", "ഹഗ്ഗായി"],
    ["Zech", "സെഖര്യാവ്"],
    ["Mal", "മലാഖി"],
    ["Matt", "മത്തായി"],
    ["Mt", "മത്താ."],
    ["Mk", "മർക്കൊ."],
    ["Lk", "ലൂക്കൊ."],
    ["Jn", "യോഹ."],
    ["Rom", "റോമർ"],
    ["1 Cor", "1 കൊരിന്ത്യർ"],
    ["2 Cor", "2 കൊരിന്ത്യർ"],
    ["Gal", "ഗലാത്യർ"],
    ["Eph", "എഫെസ്യർ"],
    ["Phil", "ഫിലിപ്പിയർ"],
    ["Col", "കൊലൊസ്സ്യർ"],
    ["1 Thess", "1 തെസ്സലൊനീക്യർ"],
    ["2 Thess", "2 തെസ്സലൊനീക്യർ"],
    ["1 Tim", "1 തിമൊഥെയൊസ്"],
    ["2 Tim", "2 തിമൊഥെയൊസ്"],
    ["Phlm", "ഫിലേമോൻ"],
    ["Heb", "എബ്രായർ"],
    ["Jas", "യാക്കോബ്"],
    ["1 Pet", "1 പത്രൊസ്"],
    ["2 Pet", "2 പത്രൊസ്"],
    ["1 Jn", "1 യോഹന്നാൻ"],
    ["2 Jn", "2 യോഹന്നാൻ"],
    ["3 Jn", "3 യോഹന്നാൻ"],
    ["Rev", "വെളിപ്പാട്"],
  ];
  for (const [k, v] of abbrevs) entries.push([k, v]);
  // Sort longest first so "1 Corinthians" matches before "Corinthians", "Genesis" before "Gen"
  entries.sort((a, b) => b[0].length - a[0].length);
  return entries.map(([en, ml]) => [
    new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g"),
    ml,
  ]);
})();

export function localizeBibleReference(ref: string, locale: Locale): string {
  if (locale !== "ml" || !ref) return ref;
  let out = ref;
  // Handle pure verse key like "JHN.4.14"
  if (/^[1-3A-Z]{3}\.\d+(?:\.\d+)?$/.test(out.trim())) {
    return formatLocalizedVerseKey(out.trim(), locale);
  }
  out = out.replace(/\bcf\./g, "താരതമ്യം:");
  out = out.replace(/\bvv\./g, "വാ.");
  out = out.replace(/\bv\./g, "വാ.");
  for (const [rx, ml] of BOOK_NAME_REPLACEMENTS) {
    out = out.replace(rx, ml);
  }
  return out;
}

export function translateTestamentScope(scope: string, locale: Locale): string {
  if (locale !== "ml") return scope;
  const s = scope.trim().toUpperCase();
  if (s === "OT") return "പഴയനിയമം";
  if (s === "NT") return "പുതിയനിയമം";
  if (s === "OT & NT" || s === "OT/NT") return "പഴയ & പുതിയ നിയമം";
  if (s === "ALL") return "എല്ലാം";
  return scope;
}

const IMAGE_CLASS_ML: Record<string, string> = {
  "Editorial Illustration": "കലാപരമായ ചിത്രീകരണം",
  "Historical Context Study": "ചരിത്ര പശ്ചാത്തല പഠനം",
  "Site & Artifact Study": "സ്ഥലവും പുരാവസ്തു പഠനവും",
  "Modern Site Study": "ആധുനിക സ്ഥല പഠനം",
  "Modern Site Photo": "ആധുനിക സ്ഥല ചിത്രം",
  "Archaeological Study": "പുരാവസ്തു പഠനം",
  "Artistic Reconstruction": "ചരിത്ര പുനർനിർമ്മാണ ചിത്രം",
  "Museum Artefact": "മ്യൂസിയം പുരാവസ്തു",
  "Historical Archive": "ചരിത്ര ശേഖരം",
  // Feature plates
  "Hebrew & Greek Word Roots": "ഹീബ്രു & ഗ്രീക്ക് മൂലപദങ്ങൾ",
  "Editorial Research Plate": "ഗവേഷണ പഠന ചിത്രം",
  "Chronological Reference": "കാലഗണനാ സൂചിക",
  "Research Archive": "ഗവേഷണ ശേഖരം",
  // Book plates
  "Museum Artefact · Torah Scrolls": "മ്യൂസിയം പുരാവസ്തു · തോറ ചുരുളുകൾ",
  "Covenant Wilderness · Sinai & Tabernacle": "ഉടമ്പടി മരുഭൂമി · സീനായിയും കൂടാരവും",
  "Sanctuary Liturgy · Holiness Code": "വിശുദ്ധമന്ദിര ആരാധന · വിശുദ്ധി നിയമം",
  "Editorial Illustration · Royal Psalter": "ചിത്രീകരണം · രാജകീയ സങ്കീർത്തന പുസ്തകം",
  "Qumran Cave 1 · Great Isaiah Scroll": "കുംറാൻ ഗുഹ 1 · വലിയ യെശയ്യാവ് ചുരുൾ",
  "Mesopotamian Exile · Babylon & Susa": "മെസൊപ്പൊട്ടാമിയ പ്രവാസം · ബാബിലോണും ശൂശനും",
  "Galilean Kingdom Teaching · First Gospel": "ഗലീല രാജ്യോപദേശം · ആദ്യ സുവിശേഷം",
  "Galilean Ministry · Earliest Gospel": "ഗലീല ശുശ്രൂഷ · ആദ്യകാല സുവിശേഷം",
  "Hellenistic Historiography · Luke–Acts": "ഗ്രീക്ക്-റോമൻ ചരിത്രരചന · ലൂക്കൊസ്–പ്രവൃത്തികൾ",
  "Heritage Site Study · Sychar": "ചരിത്രസ്ഥല പഠനം · സുഖാർ",
  "Mediterranean Apostolic Mission · Luke–Acts Vol. II": "മെഡിറ്ററേനിയൻ അപ്പൊസ്തലിക ദൗത്യം · ലൂക്കൊസ്–പ്രവൃത്തികൾ II",
  "Historical Study · Apostolic Epistle": "ചരിത്ര പഠനം · അപ്പൊസ്തലിക ലേഖനം",
  "Mediterranean Civic Study · Corinth & Ephesus": "മെഡിറ്ററേനിയൻ നഗര പഠനം · കൊരിന്തും എഫെസൊസും",
  "Apocalyptic Vision · Patmos & New Jerusalem": "വെളിപ്പാട് ദർശനം · പത്മോസും പുതിയ യെരൂശലേമും",
  "Scripture Archive Plate": "തിരുവെഴുത്ത് ശേഖര ചിത്രം",
  // Category book plates
  "Torah · Pentateuch Scroll": "തോറ · പഞ്ചഗ്രന്ഥ ചുരുൾ",
  "Historical Books · Canaan & Kingdom": "ചരിത്ര പുസ്തകങ്ങൾ · കനാനും രാജ്യവും",
  "Ketuvim · Poetry & Wisdom Literature": "കെതുവിം · കാവ്യ-ജ്ഞാന സാഹിത്യം",
  "Nevi'im · Major Prophetic Scrolls": "നെവീഇം · വലിയ പ്രവാചക ചുരുളുകൾ",
  "The Book of the Twelve · Minor Prophets": "പന്ത്രണ്ട് ചെറിയ പ്രവാചകന്മാരുടെ പുസ്തകം",
  "Canonical Gospel Witness · Galilee & Judea": "കാനോനിക സുവിശേഷ സാക്ഷ്യം · ഗലീലയും യഹൂദ്യയും",
  "Early Church Historiography · Mediterranean": "ആദിമ സഭാ ചരിത്രം · മെഡിറ്ററേനിയൻ",
  "Apostolic Correspondence · Pauline Corpus": "അപ്പൊസ്തലിക ലേഖനങ്ങൾ · പൗലോസിന്റെ കൃതികൾ",
  "Catholic Epistles · Universal Church": "സാർവ്വത്രിക ലേഖനങ്ങൾ · ആദിമ സഭ",
  "Apocalyptic Prophecy · Alpha & Omega": "വെളിപ്പാട് പ്രവചനം · അല്ഫയും ഒമേഗയും",
  // Timeline plates
  "Mesopotamian Era · c. 2000–1800 BCE": "മെസൊപ്പൊട്ടാമിയൻ കാലഘട്ടം · ഏകദേശം ക്രി.മു. 2000–1800",
  "Wilderness & Law · Sinai Peninsula": "മരുഭൂമിയും ന്യായപ്രമാണവും · സീനായി ഉപദ്വീപ്",
  "United Monarchy · c. 1010–970 BCE": "ഐക്യരാജവാഴ്ച · ഏകദേശം ക്രി.മു. 1010–970",
  "Exile & Preservation · 586–538 BCE": "പ്രവാസവും സംരക്ഷണവും · ക്രി.മു. 586–538",
  "Galilean Ministry · c. 27–30 CE": "ഗലീല ശുശ്രൂഷ · ഏകദേശം ക്രി.പി. 27–30",
  "Passion & Resurrection · c. 30–33 CE": "കഷ്ടാനുഭവവും ഉയിർത്തെഴുന്നേല്പും · ഏകദേശം ക്രി.പി. 30–33",
  "Apostolic Mission · c. 53–57 CE": "അപ്പൊസ്തലിക ദൗത്യം · ഏകദേശം ക്രി.പി. 53–57",
  // Topic plates
  "Theological Theme · Hesed / Charis": "ദൈവശാസ്ത്ര പ്രമേയം · ഹെസെദ് / ഖാരിസ്",
  "Biblical Theology · Berit / Diatheke": "വേദപുസ്തക ദൈവശാസ്ത്രം · ബെരീത്ത് / ദിയാഥെക്കെ",
  "Biblical Festival · Exodus 12 & Luke 22": "വേദപുസ്തക പെരുന്നാൾ · പുറപ്പാട് 12 & ലൂക്കൊസ് 22",
  "First-Century Worship · Magdala & Capernaum": "ഒന്നാം നൂറ്റാണ്ടിലെ ആരാധന · മഗ്ദലയും കഫർന്നഹൂമും",
  "Sacred Rhythm · Exodus 20 & Mark 2": "വിശുദ്ധ ക്രമം · പുറപ്പാട് 20 & മർക്കൊസ് 2",
  "Pastoral Theology · Psalm 23 & John 10": "ഇടയ ദൈവശാസ്ത്രം · സങ്കീർത്തനം 23 & യോഹന്നാൻ 10",
  "Sanctuary Liturgy · Leviticus 16 & Hebrews 9": "വിശുദ്ധമന്ദിര ശുശ്രൂഷ · ലേവ്യ. 16 & എബ്രായർ 9",
  "Gospel Proclamation · Matthew 5 & Luke 17": "സുവിശേഷ പ്രഖ്യാപനം · മത്തായി 5 & ലൂക്കൊസ് 17",
  "Ancient Household Custom · Genesis 18 & John 13": "പുരാതന ആതിഥ്യ മര്യാദ · ഉല്പത്തി 18 & യോഹന്നാൻ 13",
  "Marriage Custom · Matthew 25 & John 2": "വിവാഹ ആചാരം · മത്തായി 25 & യോഹന്നാൻ 2",
  "Pilgrimage Festival · Leviticus 23 & John 7": "തീർത്ഥാടന പെരുന്നാൾ · ലേവ്യ. 23 & യോഹന്നാൻ 7",
  "Ritual Purification · Matthew 3 & Romans 6": "ആചാരപരമായ ശുദ്ധീകരണം · മത്തായി 3 & റോമർ 6",
  "Economic Justice · Leviticus 25 & Luke 4": "സാമ്പത്തിക നീതി · ലേവ്യ. 25 & ലൂക്കൊസ് 4",
  "New Creation Hope · 1 Corinthians 15 & Revelation 21": "പുതിയ സൃഷ്ടിയുടെ പ്രത്യാശ · 1 കൊരി. 15 & വെളി. 21",
  // Quiz plates
  "Geography Clue": "ഭൂമിശാസ്ത്ര സൂചന",
  "Sanctuary & Language Clue": "വിശുദ്ധമന്ദിരവും ഭാഷാ സൂചനയും",
  "Epistle Clue": "ലേഖന സൂചന",
  "Manuscript Discovery Clue": "കൈയെഴുത്തുപ്രതി കണ്ടെത്തൽ സൂചന",
};

export function translateClassification(label: string, locale: Locale): string {
  if (locale !== "ml") return label;
  return IMAGE_CLASS_ML[label] || label;
}

const CONFIDENCE_ML: Record<string, string> = {
  "Historical Fact": "ചരിത്ര വസ്തുത",
  "Scholarly Consensus": "പണ്ഡിതരുടെ പൊതുഅഭിപ്രായം",
  "Archaeological Evidence": "പുരാവസ്തു തെളിവ്",
  "Uncertain Identification": "ഉറപ്പില്ലാത്ത തിരിച്ചറിയൽ",
  "Scholarly Disagreement": "പണ്ഡിതർക്കിടയിലെ വ്യത്യസ്താഭിപ്രായം",
  "Biblical Text": "വേദപുസ്തക വാക്യം",
  "Traditional View": "പാരമ്പര്യ വീക്ഷണം",
};

export function translateConfidence(label: string, locale: Locale): string {
  if (locale !== "ml") return label;
  return CONFIDENCE_ML[label] || label;
}

const EVENT_TYPE_ML: Record<string, string> = {
  covenant: "ഉടമ്പടി",
  prophecy: "പ്രവചനം",
  exodus: "പുറപ്പാട്",
  kingdom: "രാജ്യഭരണം",
  mission: "മിഷൻ യാത്ര",
  ministry: "ശുശ്രൂഷ",
};

export function translateEventType(type: string, locale: Locale): string {
  if (locale !== "ml") return type;
  return EVENT_TYPE_ML[type.toLowerCase()] || type;
}

const TIMELINE_PERIOD_ML: Record<string, string> = {
  all: "എല്ലാ കാലഘട്ടങ്ങളും",
  patriarchs: "പിതാക്കന്മാർ",
  exodus: "പുറപ്പാട്",
  monarchy: "രാജവാഴ്ച",
  exile: "പ്രവാസവും മടങ്ങിവരവും",
  life_of_jesus: "യേശുവിന്റെ ജീവിതം",
  early_church: "ആദിമ സഭ",
};

export function translateTimelinePeriod(period: string, locale: Locale): string {
  if (locale !== "ml") return period;
  return TIMELINE_PERIOD_ML[period.toLowerCase()] || period;
}

const PLACE_REGION_ML: Record<string, string> = {
  all: "എല്ലാ പ്രദേശങ്ങളും",
  judea: "യഹൂദ്യയും ചാവുകടലും",
  samaria: "ശമര്യ",
  galilee: "ഗലീല",
  mediterranean: "മെഡിറ്ററേനിയൻ / അപ്പൊസ്തലികം",
  sinai: "സീനായി ഉപദ്വീപ്",
  mesopotamia: "മെസൊപ്പൊട്ടാമിയ (ഊർ, ബാബിലോൺ, നിനവെ, ശൂശൻ)",
};

export function translatePlaceRegion(region: string, locale: Locale): string {
  if (locale !== "ml") return region;
  return PLACE_REGION_ML[region.toLowerCase()] || region;
}

const COUNTRY_ML: Record<string, string> = {
  "Israel / Palestine": "ഇസ്രായേൽ / പലസ്തീൻ",
  "West Bank": "വെസ്റ്റ് ബാങ്ക്",
  Israel: "ഇസ്രായേൽ",
  Turkey: "തുർക്കി",
  Greece: "ഗ്രീസ്",
  Italy: "ഇറ്റലി",
  Egypt: "ഈജിപ്ത്",
  Iraq: "ഇറാഖ്",
  Syria: "സിറിയ",
  Iran: "ഇറാൻ",
  "Israel / Golan Heights": "ഇസ്രായേൽ / ഗോലാൻ കുന്നുകൾ",
  "Southeastern Turkey": "തെക്കുകിഴക്കൻ തുർക്കി",
  "West Bank / Historic Israel": "വെസ്റ്റ് ബാങ്ക് / ചരിത്രപരമായ ഇസ്രായേൽ",
  "Israel / Jordan border": "ഇസ്രായേൽ / ജോർദ്ദാൻ അതിർത്തി",
  Lebanon: "ലെബനൻ",
  "Israel / West Bank": "ഇസ്രായേൽ / വെസ്റ്റ് ബാങ്ക്",
  "Southern Jordan": "തെക്കൻ ജോർദ്ദാൻ",
  Palestine: "പലസ്തീൻ",
  "Israel / Lebanon / Syria": "ഇസ്രായേൽ / ലെബനൻ / സിറിയ",
  "Israel / Jordan": "ഇസ്രായേൽ / ജോർദ്ദാൻ",
  "Egypt (Sinai)": "ഈജിപ്ത് (സീനായി)",
  Jordan: "ജോർദ്ദാൻ",
  Cyprus: "സൈപ്രസ്",
  Malta: "മാൾട്ട",
};

export function translateCountry(country: string, locale: Locale): string {
  if (locale !== "ml") return country;
  return COUNTRY_ML[country] || country;
}

const CHAR_PERIOD_ML: Record<string, string> = {
  "Patriarchal Era": "പിതാക്കന്മാരുടെ കാലം",
  "1st Century CE": "ക്രി.പി. 1-ാം നൂറ്റാണ്ട്",
  "Patriarchal / Sojourn Era": "പിതാക്കന്മാരുടെയും പ്രവാസത്തിന്റെയും കാലം",
  "Exodus & Wilderness Era": "പുറപ്പാടും മരുഭൂമികാലവും",
  "Conquest & Settlement Era": "കനാൻ ജയവും വാസകാലവും",
  "Period of the Judges": "ന്യായാധിപന്മാരുടെ കാലം",
  "United Monarchy": "ഐക്യരാജവാഴ്ച",
  "Divided Kingdom (9th c. BCE)": "വിഭജിത രാജ്യം (ക്രി.മു. 9-ാം നൂറ്റാണ്ട്)",
  "Assyrian Crisis (8th c. BCE)": "അശ്ശൂർ പ്രതിസന്ധി (ക്രി.മു. 8-ാം നൂറ്റാണ്ട്)",
  "Babylonian Exile & Persian Era": "ബാബിലോൺ പ്രവാസവും പേർഷ്യൻ കാലവും",
  "Primeval History": "ആദിമ ചരിത്രം",
  "Judges to United Monarchy": "ന്യായാധിപന്മാർ മുതൽ ഐക്യരാജവാഴ്ച വരെ",
  "Late Monarchy & Fall of Jerusalem": "പിൽക്കാല രാജവാഴ്ചയും യെരൂശലേം പതനവും",
  "Post-Exilic Persian Period": "പ്രവാസാനന്തര പേർഷ്യൻ കാലം",
  "Post-Exilic Restoration": "പ്രവാസാനന്തര പുനഃസ്ഥാപനം",
  "1st Century CE (Early Church)": "ക്രി.പി. 1-ാം നൂറ്റാണ്ട് (ആദിമ സഭ)",
  "1st Century CE (Apostolic Era)": "ക്രി.പി. 1-ാം നൂറ്റാണ്ട് (അപ്പൊസ്തലിക കാലം)",
  "Patriarchal / Wisdom Era": "പിതാക്കന്മാരുടെ / ജ്ഞാന കാലം",
  "Late Judges / Early Monarchy": "അന്ത്യ ന്യായാധിപ / ആദിമ രാജവാഴ്ച",
  "8th Century BCE (Reign of Jeroboam II)": "ക്രി.മു. 8-ാം നൂറ്റാണ്ട് (യൊരോബെയാം II-ന്റെ ഭരണകാലം)",
  "Babylonian Exile": "ബാബിലോൺ പ്രവാസം",
  "1st Century CE (Apostolic Church)": "ക്രി.പി. 1-ാം നൂറ്റാണ്ട് (അപ്പൊസ്തലിക സഭ)",
  "1st Century CE (Ministry of Jesus)": "ക്രി.പി. 1-ാം നൂറ്റാണ്ട് (യേശുവിന്റെ ശുശ്രൂഷ)",
  "1st Century CE (Apostolic Mission)": "ക്രി.പി. 1-ാം നൂറ്റാണ്ട് (അപ്പൊസ്തലിക മിഷൻ)",
  "Exodus & Wilderness": "പുറപ്പാടും മരുഭൂമിയും",
  "Divided Kingdom (Late Monarchy)": "വിഭജിത രാജ്യം (പിൽക്കാല രാജവാഴ്ച)",
  "8th Century Prophets": "ക്രി.മു. 8-ാം നൂറ്റാണ്ടിലെ പ്രവാചകന്മാർ",
  "Divided Monarchy": "വിഭജിത രാജവാഴ്ച",
  "Exodus & Conquest": "പുറപ്പാടും കനാൻ ജയവും",
  Judges: "ന്യായാധിപന്മാർ",
  "Conquest of Canaan": "കനാൻ ജയം",
  "Late Monarchy": "പിൽക്കാല രാജവാഴ്ച",
  "Life of Jesus": "യേശുവിന്റെ ജീവിതം",
  "Early Church": "ആദിമ സഭ",
  "Judges Era": "ന്യായാധിപ കാലം",
  "Exodus Era": "പുറപ്പാട് കാലം",
  "Conquest Era": "കനാൻ ജയ കാലം",
};

export function translatePeriodLabel(period: string, locale: Locale): string {
  if (locale !== "ml") return period;
  if (CHAR_PERIOD_ML[period]) return CHAR_PERIOD_ML[period];
  return translateDateDisplay(period, locale);
}

export function translateDateDisplay(dateStr: string, locale: Locale): string {
  if (locale !== "ml" || !dateStr) return dateStr;
  const trimmed = dateStr.trim();
  if (DATE_DISPLAY_EXACT_ML[trimmed]) return DATE_DISPLAY_EXACT_ML[trimmed];

  return dateStr
    .replace(/(\d+)(?:st|nd|rd|th)[–-](\d+)(?:st|nd|rd|th)\s+(?:c\.|century)/gi, "$1–$2 നൂറ്റാണ്ടുകൾ")
    .replace(/(\d+)(?:st|nd|rd|th)\s+(?:c\.|century)/gi, "$1-ാം നൂറ്റാണ്ട്")
    .replace(/\bcentury\b/gi, "നൂറ്റാണ്ട്")
    .replace(/\bc\.\s*(?=\d|early|mid|late|first)/gi, "ഏകദേശം ")
    .replace(/\bBCE\b/g, "ക്രി.മു.")
    .replace(/\bCE\b/g, "ക്രി.പി.")
    .replace(/\bch\.\s*/gi, "അദ്ധ്യാ. ")
    .replace(/\bor\b/gi, "അല്ലെങ്കിൽ")
    .replace(/\bearly\b/gi, "ആരംഭ")
    .replace(/\blate\b/gi, "അന്ത്യ")
    .replace(/\bmid-/gi, "മദ്ധ്യ ");
}

export function translateOriginalNameDisplay(origName: string, locale: Locale): string {
  if (locale !== "ml" || !origName) return origName;
  return CHARACTER_ORIG_NAME_ML[origName] || origName;
}

const XREF_REL_ML: Record<string, string> = {
  parallel: "സമാന്തര ഭാഗം",
  thematic: "പ്രമേയ ബന്ധം",
  word_link: "പദബന്ധം",
  quotation: "നേരിട്ടുള്ള ഉദ്ധരണി",
  prophecy_fulfillment: "പ്രവചന നിവൃത്തി",
};

export function translateXrefRelation(rel: string, locale: Locale): string {
  if (locale !== "ml") return rel.replace(/_/g, " ");
  return XREF_REL_ML[rel] || rel.replace(/_/g, " ");
}

const XREF_STATUS_ML: Record<string, string> = {
  established: "സ്ഥിരീകരിച്ചത്",
  suggested: "നിർദ്ദേശിതം",
};

export function translateXrefStatus(status: string, locale: Locale): string {
  if (locale !== "ml") return status;
  return XREF_STATUS_ML[status] || status;
}

const XREF_SOURCE_ML: Record<string, string> = {
  "OpenBible.info Cross-References (CC BY) / Gospel Thematic Matrix":
    "OpenBible.info സമാന്തര വാക്യങ്ങൾ / സുവിശേഷ പ്രമേയ പട്ടിക",
  "Treasury of Scripture Knowledge (Public Domain)":
    "ട്രെഷറി ഓഫ് സ്ക്രിപ്ച്ചർ നോളജ് (സാർവ്വജനിക ശേഖരം)",
  "OpenBible.info Cross-References (CC BY)":
    "OpenBible.info സമാന്തര വാക്യങ്ങൾ (CC BY)",
  "SBLGNT / Septuagint Intertextual Index":
    "SBLGNT / സെപ്റ്റ്വജിന്റ് അന്തർ-വാക്യ സൂചിക",
  "Treasury of Scripture Knowledge / Gospels Parallel":
    "ട്രെഷറി ഓഫ് സ്ക്രിപ്ച്ചർ നോളജ് / സുവിശേഷ സമാന്തരങ്ങൾ",
  "Historical Canon Cross-Reference":
    "ചരിത്ര കാനോൻ സമാന്തര വാക്യ സൂചിക",
  "SBLGNT Septuagint Quotation Index":
    "SBLGNT സെപ്റ്റ്വജിന്റ് ഉദ്ധരണി സൂചിക",
  "NA28 / SBLGNT Citation Register":
    "NA28 / SBLGNT ഉദ്ധരണി രേഖ",
  "Biblical Typology & Cross-Reference Companion":
    "വേദപുസ്തക പ്രതീക-സമാന്തര പഠനസഹായി",
  "SBLGNT Citation Index": "SBLGNT ഉദ്ധരണി സൂചിക",
  "Biblical Theology Intertextual Matrix":
    "വേദപുസ്തക ദൈവശാസ്ത്ര അന്തർ-വാക്യ പട്ടിക",
  "Canonical Typology Register": "കാനോനിക പ്രതീകാത്മക രേഖ",
  "Canonical Arc Cross-Reference": "കാനോനിക ബന്ധരേഖ സമാന്തരങ്ങൾ",
  "Canonical Theme Matrix": "കാനോനിക പ്രമേയ പട്ടിക",
};

export function translateXrefSource(source: string, locale: Locale): string {
  if (locale !== "ml") return source;
  return XREF_SOURCE_ML[source] || source;
}

const QUIZ_CAT_ML: Record<string, string> = {
  Geography: "ഭൂമിശാസ്ത്രം",
  "Original Language": "മൂലഭാഷ",
  Scripture: "തിരുവെഴുത്ത്",
};

const QUIZ_DIFF_ML: Record<string, string> = {
  Introductory: "പ്രാരംഭം",
  Intermediate: "ഇടത്തരം",
  Advanced: "ഉന്നതം",
};

export function translateQuizCategory(cat: string, locale: Locale): string {
  if (locale !== "ml") return cat;
  return QUIZ_CAT_ML[cat] || cat;
}

export function translateQuizDifficulty(diff: string, locale: Locale): string {
  if (locale !== "ml") return diff;
  return QUIZ_DIFF_ML[diff] || diff;
}

const RELATION_TYPE_ML: Record<string, string> = {
  "Husband of": "ഭർത്താവ്:",
  "Father of": "പിതാവ്:",
  "Grandfather of": "പിതാമഹൻ:",
  "Son of": "മകൻ:",
  "Grandson of": "ചെറുമകൻ:",
  "Encountered & testified of": "കണ്ടുമുട്ടി സാക്ഷ്യം വഹിച്ച ആൾ:",
  "Account preserved by": "വിവരണം രേഖപ്പെടുത്തിയത്:",
  "Drank from well dug by": "കിണറിൽ നിന്ന് വെള്ളം കുടിച്ചത്:",
  "Lord & Teacher of": "കർത്താവും ഗുരുവും:",
  "Rabbi & Lord of": "ഗുരുവും കർത്താവും:",
  "Called & commissioned": "വിളിച്ച് നിയോഗിച്ചത്:",
  "Revealed Messiahship to": "മശിഹാത്വം വെളിപ്പെടുത്തിയത്:",
  "Commissioned by": "നിയോഗിച്ചത്:",
  "Fellow apostle (Gal 2)": "സഹ-അപ്പൊസ്തലൻ (ഗലാ. 2)",
  "Extended right hand of fellowship (Gal 2:9)": "കൂട്ടായ്മയുടെ വലങ്കൈ നൽകി (ഗലാ. 2:9)",
  "Beloved disciple of": "പ്രിയ ശിഷ്യൻ:",
  "Cared for at Calvary": "കാൽവരിയിൽ പരിചരിച്ചു:",
  "Close co-apostle": "അടുത്ത സഹ-അപ്പൊസ്തലൻ",
  "Fellow pillar apostle": "സഭയുടെ തൂണായ സഹ-അപ്പൊസ്തലൻ",
  "Wife of": "ഭാര്യ:",
  "Mother of": "മാതാവ്:",
  "Ancestor of Ephraimite leader": "എഫ്രയീം നേതാവിന്റെ പൂർവ്വികൻ",
  "Mentored & commissioned": "പരിശീലിപ്പിച്ച് നിയോഗിച്ചു:",
  "Stood with at Transfiguration": "രൂപാന്തരീകരണത്തിൽ കൂടെ നിന്നു:",
  Prefigured: "മുൻനിഴലായത്:",
  "Aide & successor to": "സഹായിയും പിൻഗാമിയും:",
  "Buried bones of (Josh 24:32)": "അസ്ഥികൾ അടക്കം ചെയ്തു (യോശു. 24:32):",
  "Great-grandmother of": "മുതുമുത്തശ്ശി:",
  "Ancestress in Matt 1:5": "മത്താ. 1:5-ലെ പൂർവ്വമാതാവ്",
  "Great-grandson of": "മുതുമുതുമകൻ:",
  "Royal forefather of": "രാജകീയ പൂർവ്വികൻ:",
  "Son & successor of": "മകനും പിൻഗാമിയും:",
  "Spoke with in Luke 9:31": "ലൂക്കൊ. 9:31-ൽ സംസാരിച്ചു:",
  "Prophesied Servant & Messiah": "ദാസനെയും മശിഹായെയും പ്രവചിച്ചു",
  "Preceded exilic ministry": "പ്രവാസകാല ശുശ്രൂഷയ്ക്ക് മുമ്പ്",
  "Preserved prophetic hope after": "പ്രവാചക പ്രത്യാശ കാത്തുസൂക്ഷിച്ചു:",
  "Foresaw 'Son of Man' title": "'മനുഷ്യപുത്രൻ' പദവി മുൻകണ്ടു",
  "Entrusted into care of": "സംരക്ഷണത്തിന് ഏല്പിക്കപ്പെട്ടു:",
  "Restored disciple of": "പുനഃസ്ഥാപിക്കപ്പെട്ട ശിഷ്യൻ:",
  "Fellow apostle": "സഹ-അപ്പൊസ്തലൻ",
  "First resurrection witness of": "ആദ്യ ഉയിർത്തെഴുന്നേല്പ് സാക്ഷി:",
  "Stood together at cross": "ക്രൂശിനരികിൽ ഒരുമിച്ചു നിന്നു",
  "Delivered Easter news to": "ഉയിർത്തെഴുന്നേല്പ് വാർത്ത അറിയിച്ചു:",
  "Ancestor via Shem of": "ശേമിലൂടെയുള്ള പൂർവ്വികൻ:",
  "Successor in Israel's leadership": "ഇസ്രായേൽ നേതൃത്വത്തിലെ പിൻഗാമി",
  "Anointed & mentored": "അഭിഷേകം ചെയ്ത് നയിച്ചു:",
  "70-year prophecy studied by": "70 വർഷത്തെ പ്രവചനം പഠിച്ചത്:",
  "Fellow major prophet": "സഹ പ്രധാന പ്രവാചകൻ",
  "Fellow diaspora court official": "പ്രവാസത്തിലെ സഹ രാജസദസ്യൻ",
  "Served later in Susa": "പിന്നീട് ശൂശനിൽ സേവിച്ചു",
  "Served earlier in Susa": "മുമ്പ് ശൂശനിൽ സേവിച്ചു",
  "Kinsman & forerunner of": "ബന്ധുവും മുന്നോടിയും:",
  "Leaped in womb at greeting of": "വന്ദനത്തിൽ ഗർഭത്തിൽ കുതിച്ചു:",
  "Martyrdom witnessed by Saul (Paul)": "രക്തസാക്ഷിത്വത്തിന് ശൗൽ സാക്ഷിയായി",
  "Appointed by the Twelve including": "പന്ത്രണ്ടുപേരാൽ നിയമിക്കപ്പെട്ടു:",
  "Apostle & confessor of": "അപ്പൊസ്തലനും ഏറ്റുപറഞ്ഞവനും:",
  "Spiritual son & co-worker of": "ആത്മീയ പുത്രനും സഹപ്രവർത്തകനും:",
  "Later ministered in Ephesus with": "പിന്നീട് എഫെസൊസിൽ ശുശ്രൂഷിച്ചു:",
  "Linked in righteousness in Ezek 14:14": "യെഹെ. 14:14-ൽ നീതിയിൽ ചേർത്തുവച്ചു",
  "Successor judge in Jezreel region": "യിസ്രെയേൽ മേഖലയിലെ പിൻഗാമി ന്യായാധിപൻ",
  "Remembered together in 1 Sam 12:11": "1 ശമൂ. 12:11-ൽ ഒരുമിച്ച് ഓർമ്മിക്കുന്നു",
  "Song echoed in Magnificat by": "സ്തോത്രഗീതം മഗ്നിഫിക്കേറ്റിൽ പ്രതിധ്വനിച്ചു:",
  "Typified burial & resurrection of": "അടക്കത്തിനും ഉയിർപ്പിനും പ്രതീകമായി:",
  "Preceding northern prophet in Israel": "വടക്കൻ ഇസ്രായേലിലെ മുൻ പ്രവാചകൻ",
  "Contemporary prophet during fall of Jerusalem": "യെരൂശലേം പതനകാലത്തെ സമകാലിക പ്രവാചകൻ",
  "Mentioned thrice in Ezek 14 & 28": "യെഹെ. 14, 28-ൽ മൂന്നുതവണ പരാമർശിച്ചു",
  "Partner in Jerusalem's spiritual & civic renewal": "യെരൂശലേം നവീകരണത്തിലെ പങ്കാളി",
  "Preserved & taught Torah of": "ന്യായപ്രമാണം സൂക്ഷിച്ച് പഠിപ്പിച്ചു:",
  "Mentor & first-journey partner of": "ഗുരുവും ആദ്യയാത്രാ പങ്കാളിയും:",
  "Fellow church leader in Antioch & Jerusalem": "അന്ത്യോക്യയിലും യെരൂശലേമിലുമുള്ള സഹനേതാവ്",
  "Beloved physician & loyal companion of": "പ്രിയ വൈദ്യനും വിശ്വസ്ത സഹയാത്രികനും:",
  "First Philippi host recorded by": "ഫിലിപ്പിയിലെ ആദ്യ ആതിഥേയ:",
  "Beloved friend raised from the dead by": "മരണത്തിൽ നിന്ന് ഉയിർപ്പിച്ച പ്രിയ സ്നേഹിതൻ:",
  "Inspired loyal journey to Bethany (John 11:16)": "ബേഥാന്യ യാത്രയ്ക്ക് പ്രേരണയായി (യോഹ. 11:16)",
  "Converted under ministry & hosted": "വിശ്വസിച്ച് ആതിഥ്യമരുളി:",
  "Narrated conversion in Acts 16": "പ്രവൃ. 16-ൽ മാനസാന്തരം വിവരിച്ചു",
  "Typological 'Last Adam' contrast (Rom 5)": "'ഒടുക്കത്തെ ആദാം' താരതമ്യം (റോമ. 5)",
  "Ancestor through Seth": "ശേത്തിലൂടെയുള്ള പൂർവ്വികൻ",
  "Blessed & received tithes from": "അനുഗ്രഹിച്ച് ദശാംശം സ്വീകരിച്ചു:",
  "Typological pattern of eternal priesthood": "നിത്യ പൗരോഹിത്യത്തിന്റെ പ്രതീകം",
  "Beloved wife of": "പ്രിയ ഭാര്യ:",
  "Daughter-in-law of": "മരുമകൾ:",
  "Older sister & co-leader": "മൂത്ത സഹോദരിയും സഹനേതാവും",
  "Predecessor prophetess-singer": "മുൻ പ്രവാചകയും ഗായികയും",
  "Fellow Judge of Israel": "ഇസ്രായേലിലെ സഹ-ന്യായാധിപൻ",
  "Fellow Judge & Hebrews 11 witness": "ന്യായാധിപനും എബ്രാ. 11 സാക്ഷിയും",
  "Kinsman-redeemer & husband of": "വീണ്ടെടുപ്പുകാരനും ഭർത്താവും:",
  "Great-grandfather of": "മുതുമുത്തച്ഛൻ:",
  "Contemporary & mourned by (2 Chr 35:25)": "സമകാലികനും വിലപിക്കപ്പെട്ടവനും (2 ദിന. 35:25)",
  "Followed wholehearted devotion of": "പൂർണ്ണഹൃദയ ഭക്തി പിന്തുടർന്നു:",
  "8th-century prophetic contemporary": "ക്രി.മു. 8-ാം നൂറ്റാണ്ടിലെ സമകാലിക പ്രവാചകൻ",
  "Prophesied restoration of David's booth": "ദാവീദിന്റെ കൂടാര പുനഃസ്ഥാപനം പ്രവചിച്ചു",
  "Nighttime student & burial caregiver of": "രാത്രിയിലെ ശിഷ്യനും അടക്കപരിപാലകനും:",
  "Three-scene narrative preserved by": "മൂന്നു ഘട്ട വിവരണം രേഖപ്പെടുത്തിയത്:",
  "Sister of": "സഹോദരി:",
  "Older sister of": "മൂത്ത സഹോദരി:",
  "Confessed Messiah & close friend of": "മശിഹായെ ഏറ്റുപറഞ്ഞ അടുത്ത സ്നേഹിതൻ:",
  "Younger sister of": "ഇളയ സഹോദരി:",
  "Disciple & anointer of": "ശിഷ്യയും അഭിഷേകം ചെയ്തവളും:",
  "Coworker & life-risking patron of": "സഹപ്രവർത്തകയും ജീവൻ പണയം വെച്ച സഹായിയും:",
  "Fellow pioneer house-church patron": "ഗൃഹസഭയുടെ സഹ-സഹായി",
  "Successor & disciple of": "പിൻഗാമിയും ശിഷ്യനും:",
  "Royal confidant & adviser of": "രാജാവിന്റെ വിശ്വസ്ത ഉപദേശകൻ:",
  "Fellow faithful scout with": "വിശ്വസ്ത സഹ-ഒറ്റുകാരൻ:",
  "Served under": "സേവിച്ചത്:",
  "Brother & spokesman of": "സഹോദരനും വക്താവും:",
  "Brother of": "സഹോദരൻ:",
  "Mother-in-law of": "അമ്മായിയമ്മ:",
  "Kinsman of": "ബന്ധു:",
  "Aided spies of": "ഒറ്റുകാരെ സഹായിച്ചു:",
  "Wife & wise counselor of": "ഭാര്യയും ജ്ഞാനിയായ ഉപദേശകയും:",
  "Prophetic mentor & confronter of": "പ്രവാചക ഗുരുവും ശാസകനും:",
  "Anointed & guided": "അഭിഷേകം ചെയ്ത് നയിച്ചു:",
  "Contemporary northern prophet with": "വടക്കൻ മേഖലയിലെ സമകാലിക പ്രവാചകൻ:",
  "Contemporary prophet with": "സമകാലിക പ്രവാചകൻ:",
  "Influenced reform under": "നവീകരണത്തിന് പ്രേരണയായി:",
  "Relative & encourager of": "ബന്ധുവും പ്രോത്സാഹകനും:",
  "Guardian & legal father of": "രക്ഷകർത്താവും നിയമപിതാവും:",
  "Baptized by": "സ്നാനം സ്വീകരിച്ചത്:",
  "Coworker & friend of": "സഹപ്രവർത്തകനും സ്നേഹിതനും:",
  "Wife & co-steward of": "ഭാര്യയും സഹപരിപാലകയും:",
  "Descendant of": "പിൻതലമുറ:",
  "Nephew of": "സഹോദരപുത്രൻ:",
  "Nephew-in-law of": "സഹോദരപുത്രന്റെ ഭർത്താവ്:",
  "Member of household of": "കുടുംബാംഗം:",
  "Servant of": "ദാസൻ:",
  "Chief artisan under": "പ്രധാന ശില്പി:",
  "Crafted vestments for": "തിരുവസ്ത്രങ്ങൾ നിർമ്മിച്ചത്:",
  "Father-in-law & mentor of": "അമ്മായിയപ്പനും ഉപദേശകനും:",
  "Ally & commander under": "സഹായിയും സൈന്യാധിപനും:",
  "Covenant friend of": "ഉടമ്പടി സ്നേഹിതൻ:",
  "Eldest son of": "മൂത്ത മകൻ:",
  "Anointed & confronted by": "അഭിഷേകവും ശാസനയും നൽകിയത്:",
  "Predecessor & rival of": "മുൻഗാമിയും എതിരാളിയും:",
  "Adopted table guest of": "രാജമേശയിൽ സ്വീകരിച്ചത്:",
  "Reforming royal ancestor of": "നവീകരണ രാജപൂർവ്വികൻ:",
  "Cousin & adoptive father of": "ബന്ധുവും വളർത്തുപിതാവും:",
  "Predecessor in restoration to": "പുനഃസ്ഥാപനത്തിലെ മുൻഗാമി:",
  "Predecessor in rebuilding to": "പുനർനിർമ്മാണത്തിലെ മുൻഗാമി:",
  "Prophecy proclaimed by": "പ്രവചനം പ്രഖ്യാപിച്ചത്:",
  "Prophetically anticipated": "പ്രവാചകമായി മുൻകണ്ടു",
  "Likely contemporary reformer of": "സമകാലിക നവീകർത്താവ്:",
  "Former disciple of": "മുൻ ശിഷ്യൻ:",
  "Older brother of": "മൂത്ത സഹോദരൻ:",
  "Fellow inner-circle apostle": "അടുത്ത വലയത്തിലെ സഹ-അപ്പൊസ്തലൻ",
  "Called directly by": "നേരിട്ട് വിളിക്കപ്പെട്ടത്:",
  "Fellow apostle from Bethsaida": "ബേത്‌സയിദയിലെ സഹ-അപ്പൊസ്തലൻ",
  "Disciple of": "ശിഷ്യൻ:",
  "Welcomed as guest": "അതിഥിയായി സ്വീകരിച്ചു:",
  "Carried the cross for": "ക്രൂശ് ചുമന്നത്:",
  "Partner in burying Jesus": "യേശുവിന്റെ അടക്കത്തിലെ പങ്കാളി",
  "Gave his tomb for": "തന്റെ കല്ലറ നൽകിയത്:",
  "Blessed & counseled": "അനുഗ്രഹിച്ച് ഉപദേശിച്ചു:",
  "Fellow Temple witness": "ദേവാലയത്തിലെ സഹ-സാക്ഷി",
  "Brother & servant of": "സഹോദരനും ദാസനും:",
  "Partner in council unity": "സഭാകൗൺസിൽ ഐക്യത്തിലെ പങ്കാളി",
  "Husband & ministry partner of": "ഭർത്താവും ശുശ്രൂഷാ പങ്കാളിയും:",
  "Coworker & host of": "സഹപ്രവർത്തകനും ആതിഥേയനും:",
  "Spiritual child of": "ആത്മീയ മകൻ:",
  "Reconciled brother of": "നിരപ്പായ സഹോദരൻ:",
};

export function translateRelationType(relType: string, locale: Locale): string {
  if (locale !== "ml") return relType;
  return RELATION_TYPE_ML[relType] || relType;
}

export function translatePatternDuration(duration: string, locale: Locale): string {
  if (locale !== "ml") return duration;
  return duration.replace(/\bStudies\b/gi, "പഠനങ്ങൾ").replace(/\bStudy\b/gi, "പഠനം");
}

const BOOK_OUTLINE_TERM_ML: Record<string, string> = {
  "Primeval History": "ആദിമ ചരിത്രം",
  "Creation": "സൃഷ്ടി",
  "Fall": "പതനം",
  "Flood": "പ്രളയം",
  "Babel": "ബാബേൽ",
  "Abraham": "അബ്രാഹാം",
  "Isaac": "യിസ്ഹാക്ക്",
  "Jacob": "യാക്കോബ്",
  "Joseph": "യോസേഫ്",
  "Moses": "മോശെ",
  "Egypt": "ഈജിപ്ത്",
  "Sinai": "സീനായി",
  "Tabernacle": "സമാഗമനകൂടാരം",
  "Wilderness": "മരുഭൂമി",
  "Covenant": "ഉടമ്പടി",
  "Promise": "വാഗ്ദാനം",
  "Exodus": "പുറപ്പാട്",
  "Plagues": "ബാധകൾ",
  "Passover": "പെസഹ",
  "Sacrifices": "യാഗങ്ങൾ",
  "Priesthood": "പൗരോഹിത്യം",
  "Purity": "ശുദ്ധി",
  "Holiness": "വിശുദ്ധി",
  "Feasts": "പെരുന്നാളുകൾ",
  "Sermon on the Mount": "മലയിലെ പ്രസംഗം",
  "Parables": "ഉപമകൾ",
  "Miracles": "അത്ഭുതങ്ങൾ",
  "Passion": "കഷ്ടാനുഭവം",
  "Resurrection": "ഉയിർത്തെഴുന്നേല്പ്",
  "Ascension": "സ്വർഗ്ഗാരോഹണം",
  "Pentecost": "പെന്തെക്കൊസ്ത്",
  "Kingdom": "ദൈവരാജ്യം",
  "Gospel": "സുവിശേഷം",
  "Jerusalem": "യെരൂശലേം",
  "Rome": "റോം",
  "Israel": "ഇസ്രായേൽ",
  "Judah": "യഹൂദ്യ",
  "Babylon": "ബാബിലോൺ",
  "Exile": "പ്രവാസം",
  "Restoration": "പുനഃസ്ഥാപനം",
  "Temple": "ദേവാലയം",
  "David": "ദാവീദ്",
  "Solomon": "ശലോമോൻ",
  "Saul": "ശൗൽ",
  "Jesus": "യേശു",
  "Christ": "ക്രിസ്തു",
  "Paul": "പൗലോസ്",
  "Peter": "പത്രൊസ്",
  "John": "യോഹന്നാൻ",
  "Holy Spirit": "പരിശുദ്ധാത്മാവ്",
  "Spirit": "ആത്മാവ്",
  "Grace": "കൃപ",
  "Faith": "വിശ്വാസം",
  "Love": "സ്നേഹം",
  "Hope": "പ്രത്യാശ",
  "Wisdom": "ജ്ഞാനം",
  "Prayer": "പ്രാർത്ഥന",
  "Praise": "സ്തുതി",
  "Judgment": "ന്യായവിധി",
  "Mercy": "കരുണ",
  "Salvation": "രക്ഷ",
  "Redemption": "വീണ്ടെടുപ്പ്",
  "Church": "സഭ",
  "Cross": "ക്രൂശ്",
  "New Creation": "പുതിയ സൃഷ്ടി",
  "New Jerusalem": "പുതിയ യെരൂശലേം",
  "Prophecies": "പ്രവചനങ്ങൾ",
  "Prophecy": "പ്രവചനം",
  "Visions": "ദർശനങ്ങൾ",
  "Songs": "ഗീതങ്ങൾ",
  "Psalms": "സങ്കീർത്തനങ്ങൾ",
  "Proverbs": "സദൃശവാക്യങ്ങൾ",
  "Laws": "നിയമങ്ങൾ",
  "Law": "ന്യായപ്രമാണം",
  "Genealogies": "വംശാവലികൾ",
  "Conquest": "കനാൻ ജയം",
  "Judges": "ന്യായാധിപന്മാർ",
  "Letters": "ലേഖനങ്ങൾ",
  "Conclusion": "ഉപസംഹാരം",
  "Introduction": "ആമുഖം",
  "Epilogue": "ഉപസംഹാരം",
  "Prologue": "ആമുഖം",
  "Part": "ഭാഗം",
  "and": "&",
};

/**
 * Translates common English proper names & theological terms in book outline lines
 * or key figure/place lists when locale is Malayalam.
 */
const PROPER_NAME_ML: Record<string, string> = {
  ...BOOK_OUTLINE_TERM_ML,
  "Adam": "ആദാം",
  "Eve": "ഹവ്വാ",
  "Noah": "നോഹ",
  "Sarah": "സാറാ",
  "Rebekah": "റിബെക്കാ",
  "Rachel": "റാഹേൽ",
  "Aaron": "അഹരോൻ",
  "Miriam": "മിര്യാം",
  "Joshua": "യോശുവ",
  "Caleb": "കാലേബ്",
  "Deborah": "ദെബോരാ",
  "Gideon": "ഗിദെയോൻ",
  "Samson": "ശിംശോൻ",
  "Ruth": "രൂത്ത്",
  "Boaz": "ബോവസ്",
  "Naomi": "നയൊമി",
  "Hannah": "ഹന്ന",
  "Samuel": "ശമൂവേൽ",
  "Jonathan": "യോനാഥാൻ",
  "Elijah": "ഏലിയാവ്",
  "Elisha": "എലീശാ",
  "Isaiah": "യെശയ്യാവ്",
  "Jeremiah": "യിരെമ്യാവ്",
  "Ezekiel": "യെഹെസ്കേൽ",
  "Daniel": "ദാനിയേൽ",
  "Ezra": "എസ്രാ",
  "Nehemiah": "നെഹെമ്യാവ്",
  "Esther": "എസ്ഥേർ",
  "Mordecai": "മൊർദ്ദെഖായി",
  "Job": "ഇയ്യോബ്",
  "Mary": "മറിയ",
  "Elizabeth": "എലീശബെത്ത്",
  "Matthew": "മത്തായി",
  "Mark": "മർക്കൊസ്",
  "Luke": "ലൂക്കൊസ്",
  "Barnabas": "ബർന്നബാസ്",
  "Timothy": "തിമൊഥെയൊസ്",
  "Titus": "തീത്തൊസ്",
  "Silas": "ശീലാസ്",
  "Stephen": "സ്തെഫാനൊസ്",
  "Philip": "ഫിലിപ്പൊസ്",
  "Andrew": "അന്ത്രെയാസ്",
  "James": "യാക്കോബ്",
  "Thomas": "തോമസ്",
  "Judas": "യൂദാ",
  "Lazarus": "ലാസർ",
  "Martha": "മാർത്ത",
  "Nicodemus": "നിക്കോദേമൊസ്",
  "Pilate": "പീലാത്തൊസ്",
  "Herod": "ഹെരോദാവ്",
  "Bethlehem": "ബെത്ലഹേം",
  "Nazareth": "നസറെത്ത്",
  "Capernaum": "കഫർന്നഹൂം",
  "Galilee": "ഗലീല",
  "Judea": "യഹൂദ്യ",
  "Samaria": "ശമര്യ",
  "Jordan": "യോർദ്ദാൻ",
  "Jericho": "യെരീഹോ",
  "Hebron": "ഹെബ്രോൻ",
  "Bethel": "ബേഥേൽ",
  "Shechem": "ശെഖേം",
  "Shiloh": "ശീലോവ്",
  "Nineveh": "നിനവെ",
  "Ur": "ഊർ",
  "Haran": "ഹാരാൻ",
  "Canaan": "കനാൻ",
  "Goshen": "ഗോശെൻ",
  "Horeb": "ഹോരേബ്",
  "Red Sea": "ചെങ്കടൽ",
  "Dead Sea": "ചാവുകടൽ",
  "Mount Sinai": "സീനായി പർവ്വതം",
  "Mount Zion": "സീയോൻ പർവ്വതം",
  "Mount Carmel": "കർമ്മേൽ പർവ്വതം",
  "Mount of Olives": "ഒലിവുമല",
  "Antioch": "അന്ത്യോക്യ",
  "Ephesus": "എഫെസൊസ്",
  "Corinth": "കൊരിന്ത്",
  "Philippi": "ഫിലിപ്പി",
  "Thessalonica": "തെസ്സലൊനീക്യ",
  "Damascus": "ദമസ്കസ്",
  "Caesarea": "കൈസര്യ",
  "Patmos": "പത്മോസ്",
  "Eden": "ഏദെൻ",
  "Golgotha": "ഗൊല്ഗൊഥാ",
  "Gethsemane": "ഗെത്‌ശെമനി",
  "Bethany": "ബേഥാന്യ",
  "Susa": "ശൂശൻ",
  "Persia": "പേർഷ്യ",
  "Assyria": "അശ്ശൂർ",
  "Syria": "സിറിയ",
  "Cyprus": "സൈപ്രസ്",
  "Crete": "ക്രേത്ത",
  "Athens": "അഥേന",
  "Galatia": "ഗലാത്യ",
  "Colossae": "കൊലൊസ്സ്യ",
  "Sardis": "സർദ്ദിസ്",
  "Smyrna": "സ്മ്യർണ്ണ",
  "Pergamum": "പെർഗ്ഗമൊസ്",
  "Laodicea": "ലവൊദിക്ക്യ",
  "Pharaoh": "ഫറവോൻ",
  "Cyrus": "കോരെശ്",
  "Nebuchadnezzar": "നെബൂഖദ്നെസ്സർ",
  "Hezekiah": "ഹിസ്കീയാവ്",
  "Josiah": "യോശീയാവ്",
  "Rahab": "രാഹാബ്",
  "Jabez": "യാബേസ്",
  "Zacchaeus": "സക്കായി",
  "Cornelius": "കൊർന്നേല്യൊസ്",
  "Lydia": "ലുദിയ",
  "Priscilla": "പ്രിസ്കില്ല",
  "Aquila": "അക്വിലാ",
  "Philemon": "ഫിലേമോൻ",
  "Onesimus": "ഒനേസിമൊസ്",
  "Melchizedek": "മൽക്കീസേദെക്ക്",
  "Cain": "കയീൻ",
  "Abel": "ഹാബേൽ",
  "Lamech": "ലാമെക്",
  "Hagar": "ഹാഗാർ",
  "Lot": "ലോത്ത്",
  "Esau": "ഏശാവ്",
  "Leah": "ലേയാ",
  "Balaam": "ബിലെയാം",
  "Goliath": "ഗോല്യാത്ത്",
  "Bathsheba": "ബത്ത്ശേബ",
  "Absalom": "അബ്ശാലോം",
  "Rehoboam": "രഹബെയാം",
  "Jeroboam": "യൊരോബെയാം",
  "Ahab": "ആഹാബ്",
  "Jezebel": "ഈസേബെൽ",
  "Hosea": "ഹോശേയ",
  "Joel": "യോവേൽ",
  "Amos": "ആമോസ്",
  "Obadiah": "ഓബദ്യാവ്",
  "Jonah": "യോനാ",
  "Micah": "മീഖാ",
  "Nahum": "നഹൂം",
  "Habakkuk": "ഹബക്കൂക്ക്",
  "Zephaniah": "സെഫന്യാവ്",
  "Haggai": "ഹഗ്ഗായി",
  "Zechariah": "സെഖര്യാവ്",
  "Malachi": "മലാഖി",
  "Simeon": "ശിമെയോൻ",
  "Anna": "ഹന്ന",
  "Apollos": "അപൊല്ലോസ്",
  "Euodia": "യുവോദ്യ",
  "Syntyche": "സുന്തുഖെ",
  "Epaphroditus": "എപ്പഫ്രൊദീതൊസ്",
  "Gaius": "ഗായൊസ്",
  "Diotrephes": "ദിയൊത്രെഫേസ്",
  "Jude": "യൂദാ",
  ...BOOK_FIGURES_PLACES_ML,
};

const PROPER_NAME_REGEXES: Array<[RegExp, string]> = Object.entries(PROPER_NAME_ML)
  .sort((a, b) => b[0].length - a[0].length)
  .map(([en, ml]) => [
    new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g"),
    ml,
  ]);

export function localizeProperTerms(text: string, locale: Locale): string {
  if (locale !== "ml" || !text) return text;
  const trimmed = text.trim();
  if (PROPER_NAME_ML[trimmed]) return PROPER_NAME_ML[trimmed];
  let out = text;
  for (const [rx, ml] of PROPER_NAME_REGEXES) {
    out = out.replace(rx, ml);
  }
  return out;
}

const MULTI_BOOK_SPAN_ML: Record<string, string> = {
  "All NT Epistles": "എല്ലാ പുതിയനിയമ ലേഖനങ്ങളും",
  "Gospels": "സുവിശേഷങ്ങൾ",
  "1–2 Samuel": "1–2 ശമൂവേൽ",
  "1–2 Kings": "1–2 രാജാക്കന്മാർ",
  "1–2 Chronicles": "1–2 ദിനവൃത്താന്തം",
  "1–2 Corinthians": "1–2 കൊരിന്ത്യർ",
  "1–2 Thessalonians": "1–2 തെസ്സലൊനീക്യർ",
  "1–2 Timothy": "1–2 തിമൊഥെയൊസ്",
  "1–2 Peter": "1–2 പത്രൊസ്",
  "1–3 John": "1–3 യോഹന്നാൻ",
};

export function localizeBookNameList(names: string[], locale: Locale): string[] {
  if (locale !== "ml") return names;
  return names.map((name) => {
    const trimmed = name.trim();
    const exact = CANON_66.find(
      (b) => b.nameEn.toLowerCase() === trimmed.toLowerCase()
    );
    if (exact) return exact.nameMl;
    if (MULTI_BOOK_SPAN_ML[trimmed]) return MULTI_BOOK_SPAN_ML[trimmed];

    let out = trimmed;
    for (const [enSpan, mlSpan] of Object.entries(MULTI_BOOK_SPAN_ML)) {
      if (out.includes(enSpan)) {
        out = out.replace(enSpan, mlSpan);
      }
    }
    out = out
      .replace(/\(Chapter\s+(\d+)\)/gi, "(അദ്ധ്യാ. $1)")
      .replace(/\(Ch\.\s*([^)]+)\)/gi, "(അദ്ധ്യാ. $1)")
      .replace(/\(73 attributed\)/gi, "(73 സങ്കീർത്തനങ്ങൾ)")
      .replace(/\(Genealogy of Jesus\)/gi, "(യേശുവിന്റെ വംശാവലി)")
      .replace(/\(quoted by Stephen & James\)/gi, "(സ്തെഫാനൊസും യാക്കോബും ഉദ്ധരിച്ചത്)")
      .replace(/\(author\)/gi, "(രചയിതാവ്)");

    out = localizeBibleReference(out, locale);
    return localizeProperTerms(out, locale);
  });
}

export function translateBookOutlineLine(line: string, locale: Locale): string {
  if (locale !== "ml" || !line) return line;
  if (BOOK_OUTLINE_LINE_ML[line]) return BOOK_OUTLINE_LINE_ML[line];
  return localizeProperTerms(line, locale);
}

export function translateGalleryProvenance(note: string, locale: Locale): string {
  if (locale !== "ml" || !note) return note;
  return GALLERY_PROVENANCE_ML[note] || note;
}

export function translateElevationDisplay(elevation: string, locale: Locale): string {
  if (locale !== "ml" || !elevation) return elevation;
  const exactMap: Record<string, string> = {
    "Sea level": "സമുദ്രനിരപ്പ്",
    "Sea level Roman deep-water harbor": "സമുദ്രനിരപ്പ് (റോമൻ ആഴക്കടൽ തുറമുഖം)",
    "Sea level Aegean port along Via Egnatia": "സമുദ്രനിരപ്പ് (വിയ എഗ്നാഷ്യയിലെ ഏജിയൻ തുറമുഖം)",
    "Coastal cliffside Mediterranean harbor": "മെഡിറ്ററേനിയൻ തീരദേശ പാറക്കെട്ട് തുറമുഖം",
    "Coastal & former island Phoenician port": "തീരദേശവും മുൻകാല ദ്വീപുമായ ഫിനീഷ്യൻ തുറമുഖം",
    "Aegean harbor & Mount Pagos": "ഏജിയൻ തുറമുഖവും പാഗോസ് പർവ്വതവും",
  };
  if (exactMap[elevation]) return exactMap[elevation];

  return elevation
    .replace(/\bm\b/g, "മീ.")
    .replace(/\bft\b/g, "അടി")
    .replace(/\babove sea level\b/gi, "സമുദ്രനിരപ്പിന് മുകളിൽ")
    .replace(/\bbelow sea level\b/gi, "സമുദ്രനിരപ്പിന് താഴെ")
    .replace(/\bin pass between Ebal & Gerizim\b/gi, "ഏബാലിനും ഗെരിസീമിനും ഇടയിലുള്ള ചുരത്തിൽ")
    .replace(/\bhighest city in Judean hills\b/gi, "യഹൂദ്യ കുന്നുകളിലെ ഏറ്റവും ഉയർന്ന നഗരം")
    .replace(/\bin Judean hills\b/gi, "യഹൂദ്യ കുന്നുകളിൽ")
    .replace(/\bin Lower Galilee hills\b/gi, "താഴ്ന്ന ഗലീല കുന്നുകളിൽ")
    .replace(/\bLower Galilee valley\b/gi, "താഴ്ന്ന ഗലീല താഴ്വര")
    .replace(/\bcoastal plain\b/gi, "തീരദേശ സമഭൂമി")
    .replace(/\bcoastal mountain ridge\b/gi, "തീരദേശ മലനിര")
    .replace(/\bbeneath Acrocorinth\b/gi, "അക്രോകൊരിന്തിനു താഴെ")
    .replace(/\balong the Tiber\b/gi, "ടൈബർ നദിക്കരയിൽ")
    .replace(/\bsummit of Jebel Musa\b/gi, "ജബൽ മൂസ കൊടുമുടി")
    .replace(/\bEuphrates alluvial plain\b/gi, "യൂഫ്രട്ടീസ് എക്കൽ സമഭൂമി")
    .replace(/\bEuphrates plain\b/gi, "യൂഫ്രട്ടീസ് സമഭൂമി")
    .replace(/\bcentral ridge\b/gi, "മദ്ധ്യ മലനിര")
    .replace(/\bHighest peak\b/gi, "ഏറ്റവും ഉയർന്ന കൊടുമുടി")
    .replace(/\bvolcanic Aegean island\b/gi, "അഗ്നിപർവ്വത ഏജിയൻ ദ്വീപ്")
    .replace(/\bon eastern slope of Mount of Olives\b/gi, "ഒലിവുമലയുടെ കിഴക്കൻ ചെരിവിൽ")
    .replace(/\boasis plain east of Anti-Lebanon\b/gi, "ആന്റി-ലെബനന് കിഴക്കുള്ള മരുപ്പച്ച സമഭൂമി")
    .replace(/\bAreopagus outcrop\b/gi, "അരയോപ്പഗസ് പാറക്കെട്ട്")
    .replace(/\bbeside Via Egnatia\b/gi, "വിയ എഗ്നാഷ്യ പാതയ്ക്കരികെ")
    .replace(/\beast bank of Tigris River\b/gi, "ടൈഗ്രിസ് നദിയുടെ കിഴക്കൻ തീരം")
    .replace(/\bSusiana plain\b/gi, "സൂസിയാന സമഭൂമി")
    .replace(/\bNegev desert basin\b/gi, "നെഗേവ് മരുഭൂമി തടം")
    .replace(/\bcentral Samaritan hill\b/gi, "മദ്ധ്യ ശമര്യ കുന്നു്")
    .replace(/\bbase of Mount Hermon\b/gi, "ഹെർമ്മോൻ പർവ്വത അടിവാരം")
    .replace(/\bCilician plain near Cydnus River\b/gi, "സിഡ്നസ് നദിക്കടുത്തുള്ള കിലിക്യൻ സമഭൂമി")
    .replace(/\bBalikh River plain\b/gi, "ബാലിഖ് നദീ സമഭൂമി")
    .replace(/\bEphraim hill country\b/gi, "എഫ്രയീം മലമ്പ്രദേശം")
    .replace(/\brising sharply above Jezreel Valley\b/gi, "യിസ്രെയേൽ താഴ്വരയ്ക്ക് മുകളിൽ കുത്തനെ ഉയർന്നുനിൽക്കുന്നത്")
    .replace(/\boverlooking Jezreel Valley\b/gi, "യിസ്രെയേൽ താഴ്വരയ്ക്ക് അഭിമുഖമായി")
    .replace(/\bJudean ascent candidates\b/gi, "യഹൂദ്യ കയറ്റ പാതകൾ")
    .replace(/\bsandstone plateau\b/gi, "മണൽക്കല്ല് പീഠഭൂമി")
    .replace(/\bMount Vermio foothills\b/gi, "വെർമിയോ പർവ്വത അടിവാരം")
    .replace(/\bLycus River Valley\b/gi, "ലൈക്കസ് നദീ താഴ്വര")
    .replace(/\bacropolis\b/gi, "അക്രോപോളിസ്");
}

const DOT_GRID_MOTIF_ML: Record<string, string> = {
  number_forty: "40 എന്ന സംഖ്യ",
  number_seven: "7 എന്ന സംഖ്യ",
  number_twelve: "12 എന്ന സംഖ്യ",
  wilderness: "മരുഭൂമി",
  creation: "സൃഷ്ടി",
  water: "വെള്ളം",
  lamb: "കുഞ്ഞാട്",
  crossing: "നദീതരണം",
  servant: "ദാസൻ",
  covenant_bridge: "ഉടമ്പടി ബന്ധം",
  sanctuary: "വിശുദ്ധമന്ദിരം",
  three_days: "മൂന്നു ദിവസം",
  contrast_scales: "താരതമ്യ തുലാസ്",
  eden_city: "ഏദെനും നഗരവും",
  scroll_pattern: "ചുരുൾ മാതൃക",
};

export function translateDotGridMotif(motif: string, locale: Locale): string {
  if (locale !== "ml") return motif.replace(/_/g, " ");
  return DOT_GRID_MOTIF_ML[motif] || motif.replace(/_/g, " ");
}

const BRIDGE_LABEL_ML: Record<string, string> = {
  "Covenant Structure": "ഉടമ്പടി ഘടന",
  "Unfolding Theme": "വികസിക്കുന്ന പ്രമേയം",
  "Symbolic Echo": "പ്രതീകാത്മക പ്രതിധ്വനി",
  "Repeated Event": "ആവർത്തിക്കുന്ന സംഭവം",
  "Promise & Fulfilment": "വാഗ്ദാനവും നിവൃത്തിയും",
  "Typological Link": "പ്രതീകാത്മക ബന്ധം",
  "Sacred Geography": "വിശുദ്ധ ഭൂമിശാസ്ത്രം",
  "Redemptive Timing": "രക്ഷാകര സമയം",
  "Deliberate Contrast": "ബോധപൂർവ്വ താരതമ്യം",
  "Canonical Echo": "കാനോനിക പ്രതിധ്വനി",
};

export function translateBridgeLabel(label: string, locale: Locale): string {
  if (locale !== "ml") return label;
  return BRIDGE_LABEL_ML[label] || label;
}

const PATTERN_ERA_ML: Record<string, string> = {
  "Sinai & Plains of Moab": "സീനായിയും മോവാബ് സമഭൂമിയും",
  "Apostolic Church": "അപ്പൊസ്തലിക സഭ",
  "Torah Case Law": "തോറ നിയമ വ്യവസ്ഥ",
  "Galilean Mission": "ഗലീല മിഷൻ",
  "Apocalyptic Vision": "വെളിപ്പാട് ദർശനം",
  "Primeval Eden": "ആദിമ ഏദെൻ",
  "Olivet Discourse": "ഒലിവുമല പ്രഭാഷണം",
  "Mount Sinai": "സീനായി പർവ്വതം",
  "Jerusalem Ministry": "യെരൂശലേം ശുശ്രൂഷ",
  "Wilderness Tabernacle": "മരുഭൂമിയിലെ സമാഗമനകൂടാരം",
  "Baptism & Ministry Launch": "സ്നാനവും ശുശ്രൂഷാരംഭവും",
  "Primeval Table of Nations": "ആദിമ ജനതാപട്ടിക",
  "Judean Mission": "യഹൂദ്യ മിഷൻ",
  "Galilean Discourse": "ഗലീല പ്രഭാഷണം",
  "Patriarchal Promise": "പിതാക്കന്മാർക്കുള്ള വാഗ്ദാനം",
  "Last Supper": "അന്ത്യഅത്താഴം",
  "Persian Restoration": "പേർഷ്യൻ പുനഃസ്ഥാപനം",
  "Parable of the Father": "പിതാവിന്റെ ഉപമ",
  "Exilic Vision": "പ്രവാസകാല ദർശനം",
  "Galilean Proclamation": "ഗലീല പ്രഖ്യാപനം",
  "Exilic Renewal Promise": "പ്രവാസകാല നവീകരണ വാഗ്ദാനം",
  "Pentecost Outpouring": "പെന്തെക്കൊസ്ത് ആത്മവർഷം",
  "Davidic Worship": "ദാവീദിന്റെ ആരാധന",
  "Infancy of Jesus": "യേശുവിന്റെ ബാല്യം",
  "Sinai Sanctuary": "സീനായി വിശുദ്ധമന്ദിരം",
  Incarnation: "മനുഷ്യാവതാരം",
  "Sinai Covenant Meal": "സീനായി ഉടമ്പടി വിരുന്ന്",
  "Road to Emmaus": "എമ്മാവൂസ് വഴി",
  "Wilderness March": "മരുഭൂയാത്ര",
  Pentecost: "പെന്തെക്കൊസ്ത്",
  "Post-Exilic Temple": "പ്രവാസാനന്തര ദേവാലയം",
  "Sermon on the Mount": "മലയിലെ പ്രസംഗം",
  "Song of Moses": "മോശെയുടെ ഗീതം",
  "Epistle to Corinth": "കൊരിന്ത്യ ലേഖനം",
  "8th-Century Judah": "ക്രി.മു. 8-ാം നൂറ്റാണ്ടിലെ യഹൂദ്യ",
  "Upper Room Discourse": "മാളികമുറി പ്രഭാഷണം",
  "Tabernacle Offerings": "സമാഗമനകൂടാര യാഗങ്ങൾ",
  "Restoration Hope": "പുനഃസ്ഥാപന പ്രത്യാശ",
  "Epistle to Galatia": "ഗലാത്യ ലേഖനം",
  "Pilgrim Processional": "തീർത്ഥാടന ഗീതം",
  "Judges Transition": "ന്യായാധിപ മാറ്റഘട്ടം",
  "Nativity Announcements": "തിരുപ്പിറവി അറിയിപ്പുകൾ",
  "Sinai Covenant": "സീനായി ഉടമ്പടി",
  "Patriarchal Journey": "പിതാക്കന്മാരുടെ യാത്ര",
  "Sychar, Samaria": "ശമര്യയിലെ സുഖാർ",
  "Period of Judges": "ന്യായാധിപ കാലം",
  "Corinthian Church": "കൊരിന്ത്യ സഭ",
  "Jacob at Bethel": "ബേഥേലിലെ യാക്കോബ്",
  "Flight to Egypt": "ഈജിപ്തിലേക്കുള്ള പലായനം",
  "Pilgrim Thanksgiving": "തീർത്ഥാടന സ്തോത്രഗീതം",
  "Sea of Galilee": "ഗലീലക്കടൽ",
  "House of Cornelius": "കൊർന്നേല്യൊസിന്റെ ഭവനം",
  "Hannah's Prayer": "ഹന്നയുടെ പ്രാർത്ഥന",
  "Mary's Magnificat": "മറിയയുടെ സ്തോത്രഗീതം",
  "Eden Judgment": "ഏദെൻ ന്യായവിധി",
  "Syro-Ephraimite Crisis": "സിറിയ-എഫ്രയീം പ്രതിസന്ധി",
  "Birth of Jesus": "യേശുവിന്റെ ജനനം",
  "Magi Visit": "വിദ്വാന്മാരുടെ സന്ദർശനം",
  "United Monarchy": "ഐക്യരാജവാഴ്ച",
  Annunciation: "മംഗളവാർത്ത",
  "Post-Exilic Prophecy": "പ്രവാസാനന്തര പ്രവചനം",
  Crucifixion: "ക്രൂശീകരണം",
  "Post-Exilic Zion Hope": "പ്രവാസാനന്തര സീയോൻ പ്രത്യാശ",
  "Triumphal Entry": "ജയപ്രദമായ പ്രവേശനം",
  "Davidic Lament": "ദാവീദിന്റെ വിലാപം",
  Golgotha: "ഗൊല്ഗൊഥാ",
  "Babylonian Exile": "ബാബിലോൺ പ്രവാസം",
  "Jerusalem Teaching": "യെരൂശലേം ഉപദേശം",
  "Joseph in Egypt": "ഈജിപ്തിലെ യോസേഫ്",
  "Stephen's Speech": "സ്തെഫാനൊസിന്റെ പ്രസംഗം",
  "Royal Messianic Psalm": "രാജകീയ മശിഹാ സങ്കീർത്തനം",
  "Apostolic Teaching": "അപ്പൊസ്തലിക ഉപദേശം",
  "Exilic Promise": "പ്രവാസകാല വാഗ്ദാനം",
  "Jericho Healing": "യെരീഹോയിലെ സൗഖ്യം",
  "8th-Century Mission": "ക്രി.മു. 8-ാം നൂറ്റാണ്ടിലെ ദൗത്യം",
  "Galilean Controversy": "ഗലീല തർക്കം",
  "Conquest Crossing": "കനാൻ പ്രവേശന തരണം",
  "Epistle to Hebrews": "എബ്രായ ലേഖനം",
  "Anointing of David": "ദാവീദിന്റെ അഭിഷേകം",
  "Pisidian Antioch": "പിസിദ്യയിലെ അന്ത്യോക്യ",
  "Servant Light to Nations": "ജനതകൾക്കുള്ള ദാസപ്രകാശം",
  "Jerusalem Fellowship": "യെരൂശലേം കൂട്ടായ്മ",
  "Judges Harvest": "ന്യായാധിപ കാല കൊയ്ത്ത്",
  "Apostolic Letter": "അപ്പൊസ്തലിക ലേഖനം",
  "8th-Century Israel": "ക്രി.മു. 8-ാം നൂറ്റാണ്ടിലെ ഇസ്രായേൽ",
  "Infancy Narrative": "ബാല്യകാല വിവരണം",
  "Entry into Canaan": "കനാൻ പ്രവേശനം",
  "Baptism of Jesus": "യേശുവിന്റെ സ്നാനം",
  "Galilee Light Promise": "ഗലീല പ്രകാശ വാഗ്ദാനം",
  "Galilean Ministry": "ഗലീല ശുശ്രൂഷ",
  "Elijah at Horeb": "ഹോരേബിലെ ഏലിയാവ്",
  "Zion vs. Sinai": "സീയോനും സീനായിയും",
  "Way of the Sea": "കടൽവഴി",
  "Post-Resurrection Galilee": "ഉയിർപ്പിനു ശേഷമുള്ള ഗലീല",
  "Universal Call": "സർവ്വലോക വിളി",
  "Early Church Hub": "ആദിമ സഭാ കേന്ദ്രം",
  "Day of the Lord": "കർത്താവിന്റെ ദിവസം",
  Ascension: "സ്വർഗ്ഗാരോഹണം",
  "Chebar Canal Exile": "ഖേബാർ നദീതീര പ്രവാസം",
  "Late 1st-Century Church": "ക്രി.പി. 1-ാം നൂറ്റാണ്ടിന്റെ അന്ത്യസഭ",
  "Genealogy Summary": "വംശാവലി സംഗ്രഹം",
  "Fullness of Time": "കാലത്തിന്റെ സമ്പൂർണ്ണത",
  "Song of Ascents": "ആരോഹണ ഗീതം",
  "Babylonian Court": "ബാബിലോൺ രാജസദസ്സ്",
  "Plain of Shinar": "ശിനാർ സമഭൂമി",
  "Day of Atonement": "പ്രായശ്ചിത്ത ദിവസം",
  "Apostolic Exposition": "അപ്പൊസ്തലിക വ്യാഖ്യാനം",
  "Corinthian Teaching": "കൊരിന്ത്യ ഉപദേശം",
  "Calling Nathanael": "നഥനയേലിന്റെ വിളി",
  Calvary: "കാൽവരി",
  "Letter to Exiles": "പ്രവാസികൾക്കുള്ള ലേഖനം",
  "Feast of Booths": "കൂടാരപ്പെരുന്നാൾ",
};

export function translatePatternEra(era: string, locale: Locale): string {
  if (locale !== "ml" || !era) return era;
  if (PATTERN_ERA_ML[era]) return PATTERN_ERA_ML[era];
  // Check numbered prefix like "1. Primeval Flood Judgment"
  const match = era.match(/^(\d+[a-z]?\.\s*)(.+)$/);
  if (match && PATTERN_ERA_ML[match[2]]) {
    return `${match[1]}${PATTERN_ERA_ML[match[2]]}`;
  }
  return translateDateDisplay(localizeProperTerms(era, locale), locale);
}
