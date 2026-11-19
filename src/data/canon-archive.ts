import { CANON_66 } from "./canon";
import type { CanonBook } from "../types/bible";

export type CanonCategory = CanonBook["category"];

export type ArchiveMotif =
  | "creation"
  | "burning_bush"
  | "menorah"
  | "pillar_fire"
  | "tablets"
  | "shofar_stones"
  | "pitcher_torch"
  | "wheat_sheaf"
  | "anointing_horn"
  | "david_crown"
  | "temple_pillars"
  | "chariot_fire"
  | "ark_covenant"
  | "altar_fire"
  | "torah_scroll"
  | "city_rampart"
  | "royal_scepter"
  | "whirlwind_dawn"
  | "david_harp"
  | "wisdom_scales"
  | "hourglass"
  | "sharon_lily"
  | "seraph_wings"
  | "potter_jar"
  | "weeping_arch"
  | "vision_wheels"
  | "fiery_arch"
  | "restored_ring"
  | "spirit_outpour"
  | "plumbline"
  | "zion_citadel"
  | "great_fish"
  | "bethlehem_hills"
  | "stronghold_tower"
  | "watchtower_lamp"
  | "remnant_trumpet"
  | "cornerstone_square"
  | "olive_lampstand"
  | "healing_sun"
  | "king_star_cross"
  | "servant_cross"
  | "physician_shepherd"
  | "logos_living_water"
  | "acts_ship"
  | "faith_cathedral"
  | "agape_cup"
  | "clay_treasure"
  | "freedom_chains"
  | "armor_shield"
  | "joy_wreath"
  | "cosmic_christ"
  | "return_trumpet"
  | "steadfast_anchor"
  | "pastor_lamp"
  | "torch_crown"
  | "island_compass"
  | "brother_hands"
  | "high_priest_censer"
  | "rudder_seed"
  | "living_stone"
  | "daystar_lamp"
  | "light_love"
  | "truth_ribbon"
  | "hospitality_lantern"
  | "contend_crest"
  | "apocalypse";

export interface CanonArchiveMeta {
  bookId: string;
  bookNumber: number;
  romanNum: string;
  originalTitle: string;
  eraLabel: string;
  divisionEn: string;
  divisionMl: string;
  authorEn: string;
  authorMl: string;
  synopsisEn: string;
  synopsisMl: string;
  keyVerseRef: string;
  keyVerseEn: string;
  keyVerseMl: string;
  motif: ArchiveMotif;
  spineTint: string;
  plateAccent: string;
}

export interface ArchiveBookEntry extends CanonBook, CanonArchiveMeta {}

const CATEGORY_INFO: Record<
  CanonCategory,
  { divisionEn: string; divisionMl: string; motif: ArchiveMotif; spineTint: string; plateAccent: string }
> = {
  law: {
    divisionEn: "PENTATEUCH · TORAH",
    divisionMl: "പഞ്ചഗ്രന്ഥം · ന്യായപ്രമാണം",
    motif: "tablets",
    spineTint: "#233466",
    plateAccent: "#1F3FB0",
  },
  historical: {
    divisionEn: "HISTORICAL BOOKS",
    divisionMl: "ചരിത്ര പുസ്തകങ്ങൾ",
    motif: "david_crown",
    spineTint: "#4A2D24",
    plateAccent: "#B83A24",
  },
  poetry_wisdom: {
    divisionEn: "POETRY & WISDOM",
    divisionMl: "കാവ്യ-ജ്ഞാന പുസ്തകങ്ങൾ",
    motif: "david_harp",
    spineTint: "#264842",
    plateAccent: "#1E6B5C",
  },
  major_prophets: {
    divisionEn: "MAJOR PROPHETS",
    divisionMl: "വലിയ പ്രവാചകന്മാർ",
    motif: "seraph_wings",
    spineTint: "#592622",
    plateAccent: "#B83A24",
  },
  minor_prophets: {
    divisionEn: "THE TWELVE PROPHETS",
    divisionMl: "ചെറിയ പ്രവാചകന്മാർ",
    motif: "plumbline",
    spineTint: "#3E342A",
    plateAccent: "#9E6E24",
  },
  gospels: {
    divisionEn: "THE FOUR GOSPELS",
    divisionMl: "സുവിശേഷങ്ങൾ",
    motif: "king_star_cross",
    spineTint: "#1C357E",
    plateAccent: "#1F3FB0",
  },
  acts: {
    divisionEn: "APOSTOLIC HISTORY",
    divisionMl: "അപ്പൊസ്തല ചരിത്രം",
    motif: "acts_ship",
    spineTint: "#2D476E",
    plateAccent: "#1F3FB0",
  },
  pauline_epistles: {
    divisionEn: "PAULINE EPISTLES",
    divisionMl: "പൗലോസിന്റെ ലേഖനങ്ങൾ",
    motif: "faith_cathedral",
    spineTint: "#2C2947",
    plateAccent: "#1F3FB0",
  },
  general_epistles: {
    divisionEn: "GENERAL EPISTLES",
    divisionMl: "പൊതുലേഖനങ്ങൾ",
    motif: "high_priest_censer",
    spineTint: "#3B2E3C",
    plateAccent: "#8B3A42",
  },
  revelation: {
    divisionEn: "APOCALYPTIC PROPHECY",
    divisionMl: "വെളിപ്പാടു പുസ്തകം",
    motif: "apocalypse",
    spineTint: "#5B1E1E",
    plateAccent: "#B83A24",
  },
};

const BOOK_MOTIF_MAP: Record<string, ArchiveMotif> = {
  GEN: "creation",
  EXO: "burning_bush",
  LEV: "menorah",
  NUM: "pillar_fire",
  DEU: "tablets",
  JOS: "shofar_stones",
  JDG: "pitcher_torch",
  RUT: "wheat_sheaf",
  "1SA": "anointing_horn",
  "2SA": "david_crown",
  "1KI": "temple_pillars",
  "2KI": "chariot_fire",
  "1CH": "ark_covenant",
  "2CH": "altar_fire",
  EZR: "torah_scroll",
  NEH: "city_rampart",
  EST: "royal_scepter",
  JOB: "whirlwind_dawn",
  PSA: "david_harp",
  PRO: "wisdom_scales",
  ECC: "hourglass",
  SNG: "sharon_lily",
  ISA: "seraph_wings",
  JER: "potter_jar",
  LAM: "weeping_arch",
  EZK: "vision_wheels",
  DAN: "fiery_arch",
  HOS: "restored_ring",
  JOL: "spirit_outpour",
  AMO: "plumbline",
  OBA: "zion_citadel",
  JON: "great_fish",
  MIC: "bethlehem_hills",
  NAM: "stronghold_tower",
  HAB: "watchtower_lamp",
  ZEP: "remnant_trumpet",
  HAG: "cornerstone_square",
  ZEC: "olive_lampstand",
  MAL: "healing_sun",
  MAT: "king_star_cross",
  MRK: "servant_cross",
  LUK: "physician_shepherd",
  JHN: "logos_living_water",
  ACT: "acts_ship",
  ROM: "faith_cathedral",
  "1CO": "agape_cup",
  "2CO": "clay_treasure",
  GAL: "freedom_chains",
  EPH: "armor_shield",
  PHP: "joy_wreath",
  COL: "cosmic_christ",
  "1TH": "return_trumpet",
  "2TH": "steadfast_anchor",
  "1TI": "pastor_lamp",
  "2TI": "torch_crown",
  TIT: "island_compass",
  PHM: "brother_hands",
  HEB: "high_priest_censer",
  JAS: "rudder_seed",
  "1PE": "living_stone",
  "2PE": "daystar_lamp",
  "1JN": "light_love",
  "2JN": "truth_ribbon",
  "3JN": "hospitality_lantern",
  JUD: "contend_crest",
  REV: "apocalypse",
};

function toRoman(num: number): string {
  const map: [number, string][] = [
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let n = num;
  let res = "";
  for (const [val, sym] of map) {
    while (n >= val) {
      res += sym;
      n -= val;
    }
  }
  return res;
}

type BookSeed = Omit<
  CanonArchiveMeta,
  "bookId" | "bookNumber" | "romanNum" | "divisionEn" | "divisionMl" | "motif" | "spineTint" | "plateAccent"
> & {
  motif?: ArchiveMotif;
};

const SEEDS: Record<string, BookSeed> = {
  GEN: {
    originalTitle: "בְּרֵאשִׁית · Bereshit",
    eraLabel: "CREATION – c. 1800 BC",
    authorEn: "Moses (Traditional)",
    authorMl: "മോശെ",
    synopsisEn: "From cosmic creation and Eden’s promise to the patriarchal covenants with Abraham, Isaac, Jacob, and Joseph in Egypt.",
    synopsisMl: "സൃഷ്ടിയും ഏദെൻ വാഗ്ദാനവും മുതൽ അബ്രാഹാം, യിസ്ഹാക്ക്, യാക്കോബ്, യോസേഫ് എന്നിവരിലൂടെയുള്ള ഉടമ്പടിയുടെ ആരംഭം.",
    keyVerseRef: "Genesis 1:1",
    keyVerseEn: "In the beginning God created the heavens and the earth.",
    keyVerseMl: "ആദിയിൽ ദൈവം ആകാശവും ഭൂമിയും സൃഷ്ടിച്ചു.",
    motif: "creation",
  },
  EXO: {
    originalTitle: "שְׁמוֹת · Shemot",
    eraLabel: "c. 1446 BC",
    authorEn: "Moses",
    authorMl: "മോശെ",
    synopsisEn: "Israel’s deliverance through Passover and the Red Sea, culminating in Sinai’s Decalogue and the dwelling of the Tabernacle.",
    synopsisMl: "പെസഹായും ചെങ്കടൽ വിടുതലും സീനായ് ഉടമ്പടിയും സമാഗമനകൂടാരത്തിന്റെ മഹത്വവും.",
    keyVerseRef: "Exodus 15:2",
    keyVerseEn: "The LORD is my strength and my song, and he has become my salvation.",
    keyVerseMl: "യഹോവ എന്റെ ബലവും ഗീതവും; അവൻ എനിക്ക് രക്ഷയായ്തീർന്നു.",
  },
  LEV: {
    originalTitle: "וַיִּקְרָא · Vayikra",
    eraLabel: "c. 1445 BC",
    authorEn: "Moses",
    authorMl: "മോശെ",
    synopsisEn: "Sacred liturgy, atonement sacrifices, Day of Atonement holiness, and Sabbath-Jubilee ethics around a holy God.",
    synopsisMl: "പരിശുദ്ധ ദൈവത്തിന്റെ സന്നിധിയിലുള്ള യാഗങ്ങളും പ്രായശ്ചിത്ത ദിനവും വിശുദ്ധി നിയമങ്ങളും.",
    keyVerseRef: "Leviticus 19:2",
    keyVerseEn: "You shall be holy, for I the LORD your God am holy.",
    keyVerseMl: "നിങ്ങളുടെ ദൈവമായ യഹോവയായ ഞാൻ വിശുദ്ധനാകയാൽ നിങ്ങളും വിശുദ്ധരായിരിപ്പിൻ.",
  },
  NUM: {
    originalTitle: "בְּמִדְבַּר · Bamidbar",
    eraLabel: "c. 1445–1406 BC",
    authorEn: "Moses",
    authorMl: "മോശെ",
    synopsisEn: "Forty years of wilderness censuses, pillar-of-fire guidance, rebellion at Kadesh, and the Aaronic blessing at Moab’s plains.",
    synopsisMl: "നാൽപതു വർഷത്തെ മരുഭൂമി യാത്രയും അഗ്നിസ്തംഭത്തിന്റെ നയിക്കലും അഹരോന്യ ആശീർവാദവും.",
    keyVerseRef: "Numbers 6:24–25",
    keyVerseEn: "The LORD bless you and keep you; the LORD make his face shine upon you.",
    keyVerseMl: "യഹോവ നിന്നെ അനുഗ്രഹിച്ചു കാക്കുമാറാകട്ടെ; യഹോവ തന്റെ മുഖം നിന്റെമേൽ പ്രകാശിപ്പിക്കട്ടെ.",
  },
  DEU: {
    originalTitle: "דְּבָרִים · Devarim",
    eraLabel: "c. 1406 BC",
    authorEn: "Moses",
    authorMl: "മോശെ",
    synopsisEn: "Moses’ final covenant renewal sermons on the east bank of the Jordan, calling Israel to love God with wholehearted devotion.",
    synopsisMl: "യോർദ്ദാൻ കരയിൽ മോശെ നൽകിയ അന്തിമ ഉടമ്പടി പ്രഭാഷണങ്ങളും ‘ശെമാ’ വിശ്വാസപ്രമാണവും.",
    keyVerseRef: "Deuteronomy 6:4–5",
    keyVerseEn: "Hear, O Israel: The LORD our God, the LORD is one. Love the LORD with all your heart.",
    keyVerseMl: "യിസ്രായേലേ, കേൾക്ക; നമ്മുടെ ദൈവമായ യഹോവ ഏക യഹോവ ആകുന്നു.",
  },
  JOS: {
    originalTitle: "יְהוֹשֻׁעַ · Yehoshua",
    eraLabel: "c. 1406–1375 BC",
    authorEn: "Joshua & Elders",
    authorMl: "യോശുവ",
    synopsisEn: "Crossing the Jordan, Jericho’s fall, tribal inheritance allotments across Canaan, and the covenant stone raised at Shechem.",
    synopsisMl: "യോർദ്ദാൻ കടക്കലും യെരീഹോ ജയവും കനാൻ ദേശ വിഭജനവും ശെഖേമിലെ ഉടമ്പടി പുതുക്കലും.",
    keyVerseRef: "Joshua 1:9",
    keyVerseEn: "Be strong and courageous... for the LORD your God is with you wherever you go.",
    keyVerseMl: "ഉറപ്പും ധൈര്യവും ഉള്ളവനായിരിക്ക; നീ പോകുന്നിടത്തൊക്കെയും നിന്റെ ദൈവമായ യഹോവ കൂടെയുണ്ട്.",
  },
  JDG: {
    originalTitle: "שׁוֹפְטִים · Shofetim",
    eraLabel: "c. 1375–1050 BC",
    authorEn: "Prophetic Chroniclers",
    authorMl: "പ്രവാചകന്മാർ",
    synopsisEn: "Tribal cycles of apostasy, oppression, crying out, and deliverance through Deborah, Gideon, Jephthah, and Samson.",
    synopsisMl: "ദെബോരാ, ഗിദെയോൻ, ശിംശോൻ തുടങ്ങിയ ന്യായാധിപന്മാരിലൂടെയുള്ള വിടുതലുകളുടെ ചക്രം.",
    keyVerseRef: "Judges 21:25",
    keyVerseEn: "In those days there was no king in Israel; everyone did what was right in his own eyes.",
    keyVerseMl: "ആ കാലത്ത് യിസ്രായേലിൽ രാജാവു ഇല്ലായിരുന്നു; ഓരോരുത്തൻ തനിക്കു ബോധിച്ചതു ചെയ്തു.",
  },
  RUT: {
    originalTitle: "רוּת · Rut",
    eraLabel: "c. 1150 BC",
    authorEn: "Samuel (Traditional)",
    authorMl: "ശമൂവേൽ",
    synopsisEn: "Moabite loyalty meets Bethlehem’s kinsman-redeemer Boaz, weaving a foreigner into the royal lineage of King David.",
    synopsisMl: "രൂത്തിന്റെ വിശ്വസ്തതയും ബോവസിന്റെ വീണ്ടെടുപ്പും ദാവീദിന്റെ വംശാവലിയിലേക്കുള്ള തിരിവും.",
    keyVerseRef: "Ruth 1:16",
    keyVerseEn: "Where you go I will go, and where you lodge I will lodge. Your people shall be my people.",
    keyVerseMl: "നീ പോകുന്നിടത്തു ഞാനും പോരും; നിന്റെ ജനം എന്റെ ജനം, നിന്റെ ദൈവം എന്റെ ദൈവം.",
  },
  "1SA": {
    originalTitle: "שְׁמוּאֵל א׳ · Shmuel Alef",
    eraLabel: "c. 1100–1010 BC",
    authorEn: "Samuel, Nathan & Gad",
    authorMl: "ശമൂവേൽ, നാഥാൻ",
    synopsisEn: "From Hannah’s prayer and Samuel’s prophetic calling to Saul’s tragic reign and the anointing of shepherd David.",
    synopsisMl: "ഹന്നായുടെ പ്രാർത്ഥനയും ശമൂവേലിന്റെ വിളിയും ശൗലിന്റെ ഭരണം മുതൽ ദാവീദിന്റെ അഭിഷേകവും.",
    keyVerseRef: "1 Samuel 16:7",
    keyVerseEn: "Man looks on the outward appearance, but the LORD looks on the heart.",
    keyVerseMl: "മനുഷ്യൻ കണ്ണിനു കാണുന്നതു നോക്കുന്നു; യഹോവയോ ഹൃദയത്തെ നോക്കുന്നു.",
  },
  "2SA": {
    originalTitle: "שְׁמוּאֵל ב׳ · Shmuel Bet",
    eraLabel: "c. 1010–970 BC",
    authorEn: "Nathan & Gad",
    authorMl: "നാഥാൻ, ഗാദ്",
    synopsisEn: "David unites the twelve tribes in Jerusalem, receives the everlasting dynastic covenant, and wrestles through grace and consequence.",
    synopsisMl: "യെരൂശലേമിലെ ദാവീദിന്റെ രാജ്യഭരണവും നിത്യരാജവംശ ഉടമ്പടിയും അനുതാപത്തിന്റെ ഗാഥയും.",
    keyVerseRef: "2 Samuel 7:16",
    keyVerseEn: "Your house and your kingdom shall be made sure forever before me; your throne shall stand forever.",
    keyVerseMl: "നിന്റെ ഗൃഹവും നിന്റെ രാജത്വവും എന്നേക്കും എന്റെ മുമ്പാകെ സ്ഥിരമായിരിക്കും.",
  },
  "1KI": {
    originalTitle: "מְלָכִים א׳ · Melakhim Alef",
    eraLabel: "c. 970–853 BC",
    authorEn: "Jeremiah (Traditional)",
    authorMl: "യിരെമ്യാവു",
    synopsisEn: "Solomon’s golden Temple architecture, the kingdom’s fracture into Israel and Judah, and Elijah’s showdown on Mount Carmel.",
    synopsisMl: "ശലോമോന്റെ ആലയ നിർമ്മാണവും രാജ്യവിഭജനവും കർമ്മേൽ പർവ്വതത്തിലെ ഏലിയാവിന്റെ അഗ്നിസാക്ഷ്യവും.",
    keyVerseRef: "1 Kings 8:27",
    keyVerseEn: "Behold, heaven and the highest heaven cannot contain you; how much less this house that I have built!",
    keyVerseMl: "സ്വർഗ്ഗവും സ്വർഗ്ഗാധിസ്വർഗ്ഗവും നിന്നെ ഉൾക്കൊള്ളുന്നില്ലല്ലോ; ഞാൻ പണിത ഈ ആലയം എത്രമാത്രം!",
  },
  "2KI": {
    originalTitle: "מְלָכִים ב׳ · Melakhim Bet",
    eraLabel: "c. 853–586 BC",
    authorEn: "Jeremiah (Traditional)",
    authorMl: "യിരെമ്യാവു",
    synopsisEn: "Elisha’s miracles, reforms under Hezekiah and Josiah, and the sobering twin exiles to Assyria and Babylon.",
    synopsisMl: "എലീശായുടെ അത്ഭുതങ്ങളും യോശീയാവിന്റെ നവീകരണവും അശ്ശൂർ-ബാബിലോൺ പ്രവാസ ചരിത്രവും.",
    keyVerseRef: "2 Kings 6:16",
    keyVerseEn: "Do not be afraid, for those who are with us are more than those who are with them.",
    keyVerseMl: "ഭയപ്പെടേണ്ടാ; നമ്മോടുകൂടെ ഉള്ളവർ അവരോടുകൂടെ ഉള്ളവരെക്കാൾ അധികം ആകുന്നു.",
  },
  "1CH": {
    originalTitle: "דִּבְרֵי הַיָּמִים א׳",
    eraLabel: "POST-EXILIC ARCHIVE",
    authorEn: "Ezra (Chronicler)",
    authorMl: "എസ്രാ",
    synopsisEn: "A sacred priestly genealogy from Adam to David, spotlighting temple worship, Levitical music, and Ark preparation.",
    synopsisMl: "ആദാം മുതൽ ദാവീദ് വരെയുള്ള വംശാവലിയും ലേവ്യ ആരാധനാ ക്രമങ്ങളുടെ പുനഃസ്ഥാപനവും.",
    keyVerseRef: "1 Chronicles 29:11",
    keyVerseEn: "Yours, O LORD, is the greatness and the power and the glory and the victory and the majesty.",
    keyVerseMl: "യഹോവേ, മഹത്വവും ശക്തിയും തേജസ്സും വിജയവും മഹിമയും നിനക്കുള്ളതാകുന്നു.",
  },
  "2CH": {
    originalTitle: "דִּבְרֵי הַיָּמִים ב׳",
    eraLabel: "c. 970–538 BC",
    authorEn: "Ezra (Chronicler)",
    authorMl: "എസ്രാ",
    synopsisEn: "Judah’s kings measured by temple faithfulness, revivals under Asa and Jehoshaphat, ending with Cyrus’s decree to return.",
    synopsisMl: "ആലയ സമർപ്പണവും രാജാക്കന്മാരുടെ നവീകരണവും കോരെശിന്റെ മടങ്ങിവരവ് വിളംബരവും.",
    keyVerseRef: "2 Chronicles 7:14",
    keyVerseEn: "If my people who are called by my name humble themselves and pray... I will heal their land.",
    keyVerseMl: "എന്റെ നാമം വിളിക്കപ്പെട്ടിരിക്കുന്ന എന്റെ ജനം തങ്ങളെത്തന്നെ താഴ്ത്തി പ്രാർത്ഥിച്ചാൽ ഞാൻ ദേശത്തിനു സൗഖ്യം നൽകും.",
  },
  EZR: {
    originalTitle: "עֶזְרָא · Ezra",
    eraLabel: "c. 538–457 BC",
    authorEn: "Ezra the Scribe",
    authorMl: "ശാസ്ത്രിയായ എസ്രാ",
    synopsisEn: "Zerubbabel’s rebuilt altar and Second Temple followed by Ezra’s return to teach Torah renewal in post-exilic Jerusalem.",
    synopsisMl: "രണ്ടാം ആലയത്തിന്റെ പുനർനിർമ്മാണവും എസ്രായുടെ വേദപഠിപ്പിക്കൽ നവീകരണവും.",
    keyVerseRef: "Ezra 7:10",
    keyVerseEn: "Ezra had set his heart to study the Law of the LORD, and to do it and to teach his statutes.",
    keyVerseMl: "യഹോവയുടെ ന്യായപ്രമാണം ആരാഞ്ഞു അനുസരിക്കുവാനും പഠിപ്പിക്കുവാനും എസ്രാ മനസ്സുവെച്ചു.",
  },
  NEH: {
    originalTitle: "נְחֶמְיָה · Nechemiah",
    eraLabel: "c. 445–432 BC",
    authorEn: "Nehemiah",
    authorMl: "നെഹെമ്യാവു",
    synopsisEn: "Cupbearer turned governor rebuilds Jerusalem’s shattered walls in fifty-two days while Ezra reads Scripture at the Water Gate.",
    synopsisMl: "അമ്പത്തിരണ്ടു ദിവസങ്ങൾകൊണ്ട് യെരൂശലേം മതിൽ പുതുക്കിപ്പണിതതിന്റെയും ഉണർവ്വിന്റെയും വിവരണം.",
    keyVerseRef: "Nehemiah 8:10",
    keyVerseEn: "Do not be grieved, for the joy of the LORD is your strength.",
    keyVerseMl: "ദുഃഖിക്കരുതു; യഹോവയിലുള്ള സന്തോഷം നിങ്ങളുടെ ബലം ആകുന്നു.",
  },
  EST: {
    originalTitle: "אֶסְתֵּר · Ester",
    eraLabel: "c. 483–473 BC",
    authorEn: "Mordecai / Scribe",
    authorMl: "മൊർദ്ദെഖായി",
    synopsisEn: "Unseen providence in Persia’s royal court of Susa turns Haman’s decree into the joyful deliverance of Purim.",
    synopsisMl: "ശൂശൻ കൊട്ടാരത്തിലെ ദൈവകരുതൽ വഴി എസ്ഥേറിലൂടെ ജനത്തിന് ലഭിച്ച വിടുതലും പൂരീം ഉത്സവവും.",
    keyVerseRef: "Esther 4:14",
    keyVerseEn: "Who knows whether you have not come to the kingdom for such a time as this?",
    keyVerseMl: "ഇതുപോലെയുള്ളൊരു സമയത്തിനായിട്ടോ നീ രാജസ്ഥാനത്തു വന്നിരിക്കുന്നത് എന്നാർക്കറിയാം?",
  },
  JOB: {
    originalTitle: "אִיּוֹב · Iyov",
    eraLabel: "PATRIARCHAL ERA",
    authorEn: "Ancient Sage",
    authorMl: "ജ്ഞാനഗ്രന്ഥം",
    synopsisEn: "Poetic dialogues wrestled from ashes between a suffering righteous man, three friends, and the Creator’s whirlwind reply.",
    synopsisMl: "കഷ്ടതയുടെ ആഴങ്ങളിൽ നിന്ന് ദൈവത്തിന്റെ സൃഷ്ടിവൈഭവത്തിലേക്കുള്ള ഇയ്യോബിന്റെ ചോദ്യോത്തര കാവ്യം.",
    keyVerseRef: "Job 19:25",
    keyVerseEn: "For I know that my Redeemer lives, and at the last he will stand upon the earth.",
    keyVerseMl: "എന്റെ വീണ്ടെടുപ്പുകാരൻ ജീവിച്ചിരിക്കുന്നു എന്നും അവൻ ഒടുവിൽ പൊടിമേൽ നിൽക്കും എന്നും ഞാൻ അറിയുന്നു.",
  },
  PSA: {
    originalTitle: "תְּהִלִּים · Tehillim",
    eraLabel: "c. 1400–450 BC",
    authorEn: "David, Asaph, Korah & Moses",
    authorMl: "ദാവീദ്, ആസാഫ്, മോശെ",
    synopsisEn: "Israel’s 150-poem prayer book spanning royal coronation hymns, raw laments from the pit, and soaring Hallels.",
    synopsisMl: "വിലാപങ്ങളും വിശ്വാസഗീതങ്ങളും രാജകീയ സ്തോത്രങ്ങളും അടങ്ങുന്ന 150 സങ്കീർത്തനങ്ങളുടെ ആരാധനാസഞ്ചിക.",
    keyVerseRef: "Psalm 23:1",
    keyVerseEn: "The LORD is my shepherd; I shall not want.",
    keyVerseMl: "യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല.",
  },
  PRO: {
    originalTitle: "מִשְׁלֵי · Mishlei",
    eraLabel: "c. 950–700 BC",
    authorEn: "Solomon & Sages",
    authorMl: "ശലോമോൻ",
    synopsisEn: "Crafted aphorisms and Lady Wisdom’s invitation training speech, justice, diligence, and reverence before God.",
    synopsisMl: "യഹോവഭക്തിയിൽ അധിഷ്ഠിതമായ പ്രായോഗിക ജ്ഞാനവും സദൃശവാക്യങ്ങളും.",
    keyVerseRef: "Proverbs 3:5–6",
    keyVerseEn: "Trust in the LORD with all your heart, and do not lean on your own understanding.",
    keyVerseMl: "പൂർണ്ണഹൃദയത്തോടെ യഹോവയിൽ ആശ്രയിക്ക; നിന്റെ സ്വന്ത വിവേകത്തിൽ ഊന്നരുതു.",
  },
  ECC: {
    originalTitle: "קֹהֶלֶת · Qohelet",
    eraLabel: "c. 935 BC",
    authorEn: "Qohelet (Solomon)",
    authorMl: "സഭാപ്രസംഗി",
    synopsisEn: "A philosopher-king weighs vapor-fleeting ambitions under the sun, pointing back to gratitude in daily bread and eternal reverence.",
    synopsisMl: "സൂര്യനു കീഴിലുള്ള മനുഷ്യപ്രയത്നങ്ങളുടെ ക്ഷണികതയും ദൈവഭയത്തിന്റെ ശാശ്വത സത്യവും.",
    keyVerseRef: "Ecclesiastes 3:1",
    keyVerseEn: "For everything there is a season, and a time for every matter under heaven.",
    keyVerseMl: "എല്ലാറ്റിനും ഒരു സമയമുണ്ടു; ആകാശത്തിൻ കീഴിലുള്ള സകലകാര്യത്തിനും ഒരു കാലമുണ്ടു.",
  },
  SNG: {
    originalTitle: "שִׁיר הַשִּׁירִים · Shir HaShirim",
    eraLabel: "c. 960 BC",
    authorEn: "Solomon",
    authorMl: "ശലോമോൻ",
    synopsisEn: "Lyrical vineyard antiphons celebrating covenant love stronger than death, burning with unquenchable flame.",
    synopsisMl: "മരണത്തെക്കാൾ ശക്തമായ സ്നേഹത്തെയും ആത്മീയ പ്രണയത്തെയും വർണ്ണിക്കുന്ന ഉത്തമഗീതം.",
    keyVerseRef: "Song 8:6",
    keyVerseEn: "Set me as a seal upon your heart... for love is strong as death.",
    keyVerseMl: "നിന്റെ ഹൃദയത്തിന്മേൽ എന്നെ മുദ്രപോലെ വെക്ക; സ്നേഹം മരണംപോലെ ബലമുള്ളതു.",
  },
  ISA: {
    originalTitle: "יְשַׁעְיָהוּ · Yeshayahu",
    eraLabel: "c. 740–680 BC",
    authorEn: "Isaiah son of Amoz",
    authorMl: "യെശയ്യാവു",
    synopsisEn: "Seraphic holiness, Immanuel’s promise, the Pierced Servant, and new heavens over a redeemed Zion.",
    synopsisMl: "വിശുദ്ധ സിംഹാസന ദർശനവും ഇമ്മാനുവേൽ പ്രവചനവും പീഡിതദാസന്റെ ഗീതവും പുതിയ ആകാശഭൂമിയും.",
    keyVerseRef: "Isaiah 40:31",
    keyVerseEn: "Those who hope in the LORD will renew their strength; they will soar on wings like eagles.",
    keyVerseMl: "യഹോവയെ കാത്തിരിക്കുന്നവർ ശക്തി പുതുക്കും; അവർ കഴുകന്മാരെപ്പോലെ ചിറകടിച്ചു കയറും.",
  },
  JER: {
    originalTitle: "יִרְמְיָהוּ · Yirmeyahu",
    eraLabel: "c. 627–580 BC",
    authorEn: "Jeremiah & Baruch",
    authorMl: "യിരെമ്യാവു, ബാരൂക്ക്",
    synopsisEn: "The weeping prophet announces Babylon’s siege and seventy years’ exile—yet unveils the New Covenant written on the heart.",
    synopsisMl: "ബാബിലോൺ പ്രവാസ മുന്നറിയിപ്പിനൊപ്പം ഹൃദയങ്ങളിൽ എഴുതപ്പെടുന്ന പുതിയ ഉടമ്പടിയുടെ പ്രവചനം.",
    keyVerseRef: "Jeremiah 29:11",
    keyVerseEn: "For I know the plans I have for you, declares the LORD, plans for peace and a future and a hope.",
    keyVerseMl: "നിങ്ങളെക്കുറിച്ചുള്ള നിരൂപണങ്ങൾ ഞാൻ അറിയുന്നു; ശുഭത്തിനും ഭാവിക്കും പ്രത്യാശക്കും ഉള്ള നിരൂപണങ്ങൾ.",
  },
  LAM: {
    originalTitle: "אֵיכָה · Eikhah",
    eraLabel: "c. 586 BC",
    authorEn: "Jeremiah",
    authorMl: "യിരെമ്യാവു",
    synopsisEn: "Five acrostic elegies sung over ruined Jerusalem, anchoring stubborn hope in God’s morning-by-morning steadfast love.",
    synopsisMl: "തകർക്കപ്പെട്ട യെരൂശലേമിനെക്കുറിച്ചുള്ള അക്ഷരമാലാ വിലാപഗീതങ്ങളും പുലരിതോറുമുള്ള കരുണയുടെ പ്രഖ്യാപനവും.",
    keyVerseRef: "Lamentations 3:22–23",
    keyVerseEn: "The steadfast love of the LORD never ceases; his mercies never come to an end; great is your faithfulness.",
    keyVerseMl: "യഹോവയുടെ ദയ ഒരിക്കലും തീർന്നുപോകുന്നില്ല; അവന്റെ കരുണ രാവിലെതോറും പുതിയതു.",
  },
  EZK: {
    originalTitle: "יְחֶזְקֵאל · Yechezkel",
    eraLabel: "c. 593–571 BC",
    authorEn: "Ezekiel the Priest",
    authorMl: "യെഹെസ്കേൽ",
    synopsisEn: "Chariot-throne visions by the Chebar canal, dry bones breathing alive, and a river healing the Dead Sea from the future Temple.",
    synopsisMl: "കെബാർ നദിക്കരയിലെ തേജോദർശനവും ഉണങ്ങിയ അസ്ഥികളുടെ പുനരുജ്ജീവനവും ആലയനദിയും.",
    keyVerseRef: "Ezekiel 36:26",
    keyVerseEn: "I will give you a new heart, and a new spirit I will put within you.",
    keyVerseMl: "ഞാൻ നിങ്ങൾക്കു പുതിയൊരു ഹൃദയം തരികയും പുതിയൊരു ആത്മാവിനെ ഉള്ളിൽ വെക്കുകയും ചെയ്യും.",
  },
  DAN: {
    originalTitle: "דָּנִיֵּאל · Daniyyel",
    eraLabel: "c. 605–536 BC",
    authorEn: "Daniel",
    authorMl: "ദാനീയേൽ",
    synopsisEn: "Fiery furnaces and lion dens test exiles in Babylon, while apocalyptic visions reveal the Son of Man receiving an eternal kingdom.",
    synopsisMl: "തീച്ചൂളയിലും സിംഹക്കുഴിയിലും തെളിഞ്ഞ വിശ്വസ്തതയും മനുഷ്യപുത്രന്റെ നിത്യരാജ്യ ദർശനങ്ങളും.",
    keyVerseRef: "Daniel 7:14",
    keyVerseEn: "His dominion is an everlasting dominion, which shall not pass away, and his kingdom shall not be destroyed.",
    keyVerseMl: "അവന്റെ ആധിപത്യം നീങ്ങിപ്പോകാത്ത നിത്യാധിപത്യവും അവന്റെ രാജ്യം നശിച്ചുപോകാത്തതുമാകുന്നു.",
  },
  HOS: {
    originalTitle: "הוֹשֵׁעַ · Hoshea",
    eraLabel: "c. 755–715 BC",
    authorEn: "Hosea",
    authorMl: "ഹോശേയ",
    synopsisEn: "A prophet’s broken marriage embodies God’s relentless, covenantal pursuit of unfaithful Israel with cords of kindness.",
    synopsisMl: "അവിശ്വസ്തയായ ജനതയെ സ്നേഹത്തിന്റെ കയറുകളാൽ തിരികെ വിളിക്കുന്ന ദൈവഹൃദയത്തിന്റെ പ്രതീകം.",
    keyVerseRef: "Hosea 6:6",
    keyVerseEn: "For I desire steadfast love and not sacrifice, the knowledge of God rather than burnt offerings.",
    keyVerseMl: "ഹോമയാഗങ്ങളെക്കാൾ ദൈവപരിജ്ഞാനവും യാഗത്തിലല്ല ദയയിലും ഞാൻ പ്രസാദിക്കുന്നു.",
  },
  JOL: {
    originalTitle: "יוֹאֵל · Yoel",
    eraLabel: "c. 835 / POST-EXILE",
    authorEn: "Joel",
    authorMl: "യോവേൽ",
    synopsisEn: "A locust plague summons sackcloth repentance and heralds Pentecost’s outpouring of the Spirit upon all flesh.",
    synopsisMl: "വെട്ടുക്കിളി ബാധയിൽ നിന്നുള്ള മാനസാന്തര വിളിയും സർവ്വജഡത്തിന്മേലുമുള്ള ആത്മാവിന്റെ വാഗ്ദാനവും.",
    keyVerseRef: "Joel 2:28",
    keyVerseEn: "And it shall come to pass afterward, that I will pour out my Spirit on all flesh.",
    keyVerseMl: "അതിന്റെ ശേഷം ഞാൻ സകലജഡത്തിന്മേലും എന്റെ ആത്മാവിനെ പകരും.",
  },
  AMO: {
    originalTitle: "עָמוֹס · Amos",
    eraLabel: "c. 760 BC",
    authorEn: "Amos of Tekoa",
    authorMl: "ആമോസ്",
    synopsisEn: "Herdsman from Tekoa confronts prosperity built on crushing the poor, calling justice to roll down like waters.",
    synopsisMl: "ദരിദ്രരെ ചവിട്ടിമെതിക്കുന്ന അനീതിക്കെതിരെ നീതി നദിപോലെ ഒഴുകട്ടെ എന്ന് മുഴങ്ങുന്ന പ്രവചനം.",
    keyVerseRef: "Amos 5:24",
    keyVerseEn: "But let justice roll down like waters, and righteousness like an ever-flowing stream.",
    keyVerseMl: "ന്യായം വെള്ളംപോലെയും നീതി വറ്റാത്ത തോടുപോലെയും ഒഴുകട്ടെ.",
  },
  OBA: {
    originalTitle: "עֹבַדְיָה · Ovadyah",
    eraLabel: "c. 586 BC",
    authorEn: "Obadiah",
    authorMl: "ഓബദ്യാവു",
    synopsisEn: "The shortest Old Testament book pronounces humble reckoning on Edom’s rock-fortress pride and promises Zion’s restoration.",
    synopsisMl: "ഏദോമിന്റെ അഹങ്കാരത്തിന്മേലുള്ള ന്യായവിധിയും സീയോന്റെ വീണ്ടെടുപ്പും.",
    keyVerseRef: "Obadiah 1:21",
    keyVerseEn: "Saviors shall go up to Mount Zion to rule Mount Esau, and the kingdom shall be the LORD’s.",
    keyVerseMl: "രാജത്വം യഹോവയ്ക്കുള്ളതാകും.",
  },
  JON: {
    originalTitle: "יוֹנָה · Yonah",
    eraLabel: "c. 760 BC",
    authorEn: "Jonah Narrative",
    authorMl: "യോനാ",
    synopsisEn: "A reluctant Hebrew prophet swallowed by sea and restored to preach mercy across imperial Nineveh.",
    synopsisMl: "നിനെവേയോട് കരുണ കാണിച്ച ദൈവഹൃദയവും കടലിൽ നിന്നുള്ള മൂന്നു ദിവസത്തെ അടയാളവും.",
    keyVerseRef: "Jonah 2:9",
    keyVerseEn: "Salvation belongs to the LORD!",
    keyVerseMl: "രക്ഷ യഹോവയുടെ പക്കൽനിന്നു വരുന്നു.",
  },
  MIC: {
    originalTitle: "מִיכָה · Mikhah",
    eraLabel: "c. 735–700 BC",
    authorEn: "Micah of Moresheth",
    authorMl: "മീഖാ",
    synopsisEn: "Indicts corrupt elites while naming humble Bethlehem Ephrathah as the birthplace of Israel’s everlasting Shepherd-Ruler.",
    synopsisMl: "ബേത്ലഹേം എഫ്രാത്തയിൽ നിന്ന് ഉദിക്കുന്ന ശാശ്വത ഭരണകർത്താവിനെയും നീതി-കരുണ-താഴ്മയെയും കുറിച്ചുള്ള പ്രവചനം.",
    keyVerseRef: "Micah 6:8",
    keyVerseEn: "He has told you, O man, what is good: to do justice, love kindness, and walk humbly with your God.",
    keyVerseMl: "ന്യായം പ്രവർത്തിപ്പാനും ദയ താല്പര്യപ്പെടുവാനും ദൈവത്തോടുകൂടെ താഴ്മയോടെ നടപ്പാനും അല്ലാതെ വേറെന്തു?",
  },
  NAM: {
    originalTitle: "נַחוּם · Nachum",
    eraLabel: "c. 663–612 BC",
    authorEn: "Nahum",
    authorMl: "നഹൂം",
    synopsisEn: "Announces the swift fall of ruthless Nineveh while sheltering all who take refuge in the LORD’s stronghold.",
    synopsisMl: "നിനെവേയുടെ പതനവും യഹോവയിൽ ആശ്രയിക്കുന്നവർക്കുള്ള കരുതലും.",
    keyVerseRef: "Nahum 1:7",
    keyVerseEn: "The LORD is good, a stronghold in the day of trouble; he knows those who take refuge in him.",
    keyVerseMl: "യഹോവ നല്ലവൻ; കഷ്ടദിവസത്തിൽ അവൻ ഒരു കോട്ടയാകുന്നു.",
  },
  HAB: {
    originalTitle: "חֲבַקּוּק · Chavakuk",
    eraLabel: "c. 609–598 BC",
    authorEn: "Habakkuk",
    authorMl: "ഹബക്കൂക്",
    synopsisEn: "A watchman questions Babylon’s rise and rises from perplexity to radiant praise in empty fields: the righteous shall live by faith.",
    synopsisMl: "നീതിമാൻ തന്റെ വിശ്വാസത്താൽ ജീവിക്കും എന്ന സത്യവും ക്ഷാമത്തിലും പതറാത്ത സ്തുതിഗീതവും.",
    keyVerseRef: "Habakkuk 2:4",
    keyVerseEn: "Behold, his soul is puffed up... but the righteous shall live by his faith.",
    keyVerseMl: "നീതിമാൻ തന്റെ വിശ്വാസത്താൽ ജീവിക്കും.",
  },
  ZEP: {
    originalTitle: "צְפַנְיָה · Tzefanyah",
    eraLabel: "c. 630 BC",
    authorEn: "Zephaniah",
    authorMl: "സെഫന്യാവു",
    synopsisEn: "Through the searching Day of the LORD emerges a purified remnant over whom the Almighty rejoices with singing.",
    synopsisMl: "യഹോവയുടെ ദിവസത്തിന്റെ ശുദ്ധീകരണവും ദൈവം ജനത്തിന്മേൽ പാടി ആനന്ദിക്കുന്നതും.",
    keyVerseRef: "Zephaniah 3:17",
    keyVerseEn: "The LORD your God is in your midst, a mighty one who will save; he will exult over you with loud singing.",
    keyVerseMl: "നിന്റെ ദൈവമായ യഹോവ രക്ഷിപ്പാൻ ശക്തനായി നിന്റെ മദ്ധ്യേ ഇരിക്കുന്നു; അവൻ പാട്ടോടെ നിങ്കൽ ആനന്ദിക്കും.",
  },
  HAG: {
    originalTitle: "חַגַּי · Chaggai",
    eraLabel: "520 BC",
    authorEn: "Haggai",
    authorMl: "ഹഗ്ഗായി",
    synopsisEn: "Four dated prophetic words stir discouraged exiles to raise the Second Temple whose latter glory surpasses the former.",
    synopsisMl: "രണ്ടാം ആലയ നിർമ്മാണത്തിനുള്ള ഉണർവ്വും പിൻവരുന്ന തേജസ്സിന്റെ വാഗ്ദാനവും.",
    keyVerseRef: "Haggai 2:9",
    keyVerseEn: "The latter glory of this house shall be greater than the former, says the LORD of hosts.",
    keyVerseMl: "ഈ ആലയത്തിന്റെ പിൻവരുന്ന തേജസ്സ് മുൻവരുന്നതിനെക്കാൾ വലുതായിരിക്കും.",
  },
  ZEC: {
    originalTitle: "זְכַרְיָה · Zekharyah",
    eraLabel: "520–518 BC",
    authorEn: "Zechariah",
    authorMl: "സെഖര്യാവു",
    synopsisEn: "Eight nocturnal visions of golden lampstands and the humble King riding a donkey, looking to the pierced Messiah.",
    synopsisMl: "കഴുകുതപ്പുറത്തു വരുന്ന താഴ്മയുള്ള രാജാവിനെയും കുത്തപ്പെട്ടവനെ നോക്കുന്നതിനെയും കുറിച്ചുള്ള ദർശനങ്ങൾ.",
    keyVerseRef: "Zechariah 4:6",
    keyVerseEn: "Not by might, nor by power, but by my Spirit, says the LORD of hosts.",
    keyVerseMl: "ബലത്താലല്ല, ശക്തിയാലുമല്ല, എന്റെ ആത്മാവിനാലത്രേ എന്ന് സൈന്യങ്ങളുടെ യഹോവ അരുളിച്ചെയ്യുന്നു.",
  },
  MAL: {
    originalTitle: "מַלְאָכִי · Malakhi",
    eraLabel: "c. 430 BC",
    authorEn: "Malachi",
    authorMl: "മലാഖി",
    synopsisEn: "Disputes over lukewarm worship close the Hebrew canon with the promise of Elijah’s forerunner and the Sun of Righteousness.",
    synopsisMl: "പഴയനിയമത്തിന്റെ സമാപനത്തിൽ നീതിസൂര്യന്റെ ഉദയവും വഴിയൊരുക്കുന്ന ദൂതന്റെ വാഗ്ദാനവും.",
    keyVerseRef: "Malachi 4:2",
    keyVerseEn: "For you who fear my name, the sun of righteousness shall rise with healing in its wings.",
    keyVerseMl: "എന്റെ നാമത്തെ ഭയപ്പെടുന്ന നിങ്ങൾക്കു നീതിസൂര്യൻ തന്റെ ചിറകുകളിൽ രോഗശാന്തിയോടെ ഉദിക്കും.",
  },
  MAT: {
    originalTitle: "ΚΑΤΑ ΜΑΤΘΑΙΟΝ",
    eraLabel: "c. AD 55–65",
    authorEn: "Matthew (Levi)",
    authorMl: "മത്തായി",
    synopsisEn: "Presents Jesus as promised Son of David and Law-fulfilling King through five major discourses, culminating in the Great Commission.",
    synopsisMl: "അഞ്ചു മഹാപ്രസംഗങ്ങളിലൂടെയും ഗിരിപ്രഭാഷണത്തിലൂടെയും മഹാനിയോഗത്തിലൂടെയും രാജാവായ ക്രിസ്തുവിനെ വെളിപ്പെടുത്തുന്നു.",
    keyVerseRef: "Matthew 28:19–20",
    keyVerseEn: "Go therefore and make disciples of all nations... behold, I am with you always, to the end of the age.",
    keyVerseMl: "ആകയാൽ നിങ്ങൾ പുറപ്പെട്ടു സകല ജാതികളെയും ശിഷ്യരാക്കിക്കൊൾവിൻ; ഞാൻ ലോകാവസാനത്തോളം നിങ്ങളോടുകൂടെയുണ്ട്.",
  },
  MRK: {
    originalTitle: "ΚΑΤΑ ΜΑΡΚΟΝ",
    eraLabel: "c. AD 55–60",
    authorEn: "John Mark",
    authorMl: "മർക്കൊസ്",
    synopsisEn: "Urgent eyewitness action portrays the Suffering Servant who commands storms, heals the outcast, and gives His life as ransom.",
    synopsisMl: "വേഗതയേറിയ വിവരണങ്ങളിലൂടെ അനേകർക്കു വേണ്ടി മറുവിലയായി ജീവൻ നൽകുന്ന ദാസനായ ക്രിസ്തു.",
    keyVerseRef: "Mark 10:45",
    keyVerseEn: "For even the Son of Man came not to be served but to serve, and to give his life as a ransom for many.",
    keyVerseMl: "മനുഷ്യപുത്രൻ ശുശ്രൂഷ ചെയ്യിപ്പാനല്ല, ശുശ്രൂഷിപ്പാനും അനേകർക്കു വേണ്ടി ജീവനെ മറുവിലയായി കൊടുപ്പാനും അത്രേ വന്നതു.",
  },
  LUK: {
    originalTitle: "ΚΑΤΑ ΛΟΥΚΑΝ",
    eraLabel: "c. AD 60–62",
    authorEn: "Luke the Physician",
    authorMl: "വൈദ്യനായ ലൂക്കൊസ്",
    synopsisEn: "Carefully researched chronicle highlighting Jesus’ compassion for the poor, Samaritans, women, and lost sinners on the road to Jerusalem.",
    synopsisMl: "ദരിദ്രരോടും സമരിയക്കാരോടും നഷ്ടപ്പെട്ടവരോടുമുള്ള യേശുവിന്റെ കരുണയുടെ ചരിത്രാധിഷ്ഠിത വിവരണം.",
    keyVerseRef: "Luke 19:10",
    keyVerseEn: "For the Son of Man came to seek and to save the lost.",
    keyVerseMl: "കാണാതെപോയതിനെ തിരഞ്ഞു രക്ഷിപ്പാനല്ലോ മനുഷ്യപുത്രൻ വന്നതു.",
  },
  JHN: {
    originalTitle: "ΚΑΤΑ ΙΩΑΝΝΗΝ",
    eraLabel: "c. AD 85–90",
    authorEn: "John the Apostle",
    authorMl: "യോഹന്നാൻ അപ്പൊസ്തലൻ",
    synopsisEn: "Seven luminous signs and seven “I Am” sayings reveal the eternal Logos made flesh so readers may believe and have life.",
    synopsisMl: "ഏഴു അത്ഭുത അടയാളങ്ങളിലൂടെയും ‘ഞാൻ ആകുന്നു’ മൊഴികളിലൂടെയും ജഡമായിത്തീർന്ന വചനത്തിന്റെ മഹത്വം.",
    keyVerseRef: "John 3:16",
    keyVerseEn: "For God so loved the world, that he gave his only Son, that whoever believes in him should not perish.",
    keyVerseMl: "തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിനു ദൈവം ലോകത്തെ ഇത്രത്തോളം സ്നേഹിച്ചു.",
  },
  ACT: {
    originalTitle: "ΠΡΑΞΕΙΣ ΑΠΟΣΤΟΛΩΝ",
    eraLabel: "AD 30–62",
    authorEn: "Luke",
    authorMl: "ലൂക്കൊസ്",
    synopsisEn: "Pentecost fire carries the witness of the risen Christ from Jerusalem through Antioch and Ephesus to Rome itself.",
    synopsisMl: "പെന്തെക്കൊസ്തു മുതൽ യെരൂശലേം, യഹൂദ്യ, ശമര്യ, റോമാ എന്നിവിടങ്ങളിലേക്ക് സുവിശേഷം വ്യാപിച്ച ചരിത്രം.",
    keyVerseRef: "Acts 1:8",
    keyVerseEn: "You will receive power when the Holy Spirit has come upon you, and you will be my witnesses to the ends of the earth.",
    keyVerseMl: "പരിശുദ്ധാത്മാവു നിങ്ങളുടെ മേൽ വരുമ്പോൾ നിങ്ങൾ ശക്തി ലഭിച്ചു ഭൂമിയുടെ അറ്റത്തോളം എന്റെ സാക്ഷികൾ ആകും.",
  },
  ROM: {
    originalTitle: "ΠΡΟΣ ΡΩΜΑΙΟΥΣ",
    eraLabel: "c. AD 57",
    authorEn: "Paul (from Corinth)",
    authorMl: "പൗലോസ്",
    synopsisEn: "Paul’s sweeping cathedral of the Gospel unfolds universal need, justification by faith, Spirit-empowered life, and unbreakable love.",
    synopsisMl: "വിശ്വാസത്താലുള്ള നീതീകരണവും ആത്മാവിലുള്ള ജീവിതവും വേർപിരിക്കാനാവാത്ത ക്രിസ്തുസ്നേഹവും വിവരിക്കുന്ന മഹാലേഖനം.",
    keyVerseRef: "Romans 8:38–39",
    keyVerseEn: "Neither death nor life... will be able to separate us from the love of God in Christ Jesus our Lord.",
    keyVerseMl: "മരണത്തിനോ ജീവനോ നമ്മുടെ കർത്താവായ ക്രിസ്തുയേശുവിലുള്ള ദൈവസ്നേഹത്തിൽ നിന്നു നമ്മെ വേർപിരിപ്പാൻ കഴികയില്ല.",
  },
  "1CO": {
    originalTitle: "ΠΡΟΣ ΚΟΡΙΝΘΙΟΥΣ Α׳",
    eraLabel: "c. AD 55",
    authorEn: "Paul (from Ephesus)",
    authorMl: "പൗലോസ്",
    synopsisEn: "Answers division, ethical compromise, and spiritual-gift pride with the cross of Christ, love’s supremacy, and resurrection hope.",
    synopsisMl: "സഭൈക്യവും 13-ാം അദ്ധ്യായത്തിലെ സ്നേഹഗീതവും പുനരുത്ഥാനത്തിന്റെ വിജയവുമായി പൗലോസ് എഴുതിയ ലേഖനം.",
    keyVerseRef: "1 Corinthians 13:13",
    keyVerseEn: "So now faith, hope, and love abide, these three; but the greatest of these is love.",
    keyVerseMl: "ആകയാൽ വിശ്വാസം, പ്രത്യാശ, സ്നേഹം ഈ മൂന്നും നിലനില്ക്കുന്നു; ഇവയിൽ വലിയതോ സ്നേഹം തന്നേ.",
  },
  "2CO": {
    originalTitle: "ΠΡΟΣ ΚΟΡΙΝΘΙΟΥΣ Β׳",
    eraLabel: "c. AD 55–56",
    authorEn: "Paul (from Macedonia)",
    authorMl: "പൗലോസ്",
    synopsisEn: "Treasure carried in jars of clay reveals apostolic ministry shaped by reconciliation and strength perfected in weakness.",
    synopsisMl: "മൺപാത്രങ്ങളിലെ നിക്ഷേപവും ബലഹീനതയിൽ തികയുന്ന കൃപയും നിരപ്പിന്റെ ശുശ്രൂഷയും.",
    keyVerseRef: "2 Corinthians 12:9",
    keyVerseEn: "My grace is sufficient for you, for my power is made perfect in weakness.",
    keyVerseMl: "എന്റെ കൃപ നിനക്കു മതി; എന്റെ ശക്തി ബലഹീനതയിൽ തികഞ്ഞുവരുന്നു.",
  },
  GAL: {
    originalTitle: "ΠΡΟΣ ΓΑΛΑΤΑΣ",
    eraLabel: "c. AD 48–55",
    authorEn: "Paul",
    authorMl: "പൗലോസ്",
    synopsisEn: "Fierce charter of Christian freedom declaring believers justified by faith alone and bearing the ninefold fruit of the Spirit.",
    synopsisMl: "കൃപയിലുള്ള സ്വാതന്ത്ര്യവും ആത്മാവിന്റെ ഫലവും പ്രഖ്യാപിക്കുന്ന ഗലാത്യ ലേഖനം.",
    keyVerseRef: "Galatians 2:20",
    keyVerseEn: "I have been crucified with Christ. It is no longer I who live, but Christ who lives in me.",
    keyVerseMl: "ഞാൻ ക്രിസ്തുവിനോടുകൂടെ ക്രൂശിക്കപ്പെട്ടിരിക്കുന്നു; ഇനി ജീവിക്കുന്നതു ഞാനല്ല, ക്രിസ്തുവത്രേ എന്നിൽ ജീവിക്കുന്നു.",
  },
  EPH: {
    originalTitle: "ΠΡΟΣ ΕΦΕΣΙΟΥΣ",
    eraLabel: "c. AD 60–62",
    authorEn: "Paul (Prison Epistle)",
    authorMl: "പൗലോസ്",
    synopsisEn: "Unites Jew and Gentile into one body seated in heavenly places, standing firm in the full armor of God.",
    synopsisMl: "യഹൂദനും വിജാതീയനും ഏകശരീരമാകുന്നതും ദൈവത്തിന്റെ സർവ്വായുധവർഗ്ഗവും വിവരിക്കുന്ന സ്വർഗ്ഗീയ ലേഖനം.",
    keyVerseRef: "Ephesians 2:8–9",
    keyVerseEn: "For by grace you have been saved through faith. And this is not your own doing; it is the gift of God.",
    keyVerseMl: "കൃപയാലല്ലോ നിങ്ങൾ വിശ്വാസംമൂലം രക്ഷിക്കപ്പെട്ടിരിക്കുന്നതു; അതിനു നിങ്ങളല്ല, ദൈവത്തിന്റെ ദാനമത്രേ.",
  },
  PHP: {
    originalTitle: "ΠΡΟΣ ΦΙΛΙΠΠΗΣΙΟΥΣ",
    eraLabel: "c. AD 61",
    authorEn: "Paul (Rome)",
    authorMl: "പൗലോസ്",
    synopsisEn: "Written from chains, overflows with joy centered on Christ’s self-emptying humility and peace beyond comprehension.",
    synopsisMl: "കാരാഗൃഹത്തിൽ നിന്നെഴുതിയ ആനന്ദലേഖനവും ക്രിസ്തുവിന്റെ താഴ്മയുടെ കാവ്യവും.",
    keyVerseRef: "Philippians 4:13",
    keyVerseEn: "I can do all things through him who strengthens me.",
    keyVerseMl: "എന്നെ ശക്തനാക്കുന്നവൻ മുഖാന്തരം ഞാൻ സകലത്തിനും മതിയാകുന്നു.",
  },
  COL: {
    originalTitle: "ΠΡΟΣ ΚΟΛΟΣΣΑΕΙΣ",
    eraLabel: "c. AD 60–62",
    authorEn: "Paul",
    authorMl: "പൗലോസ്",
    synopsisEn: "Proclaims the cosmic supremacy of Christ—image of the invisible God, in whom every fullness dwells and reconciles all things.",
    synopsisMl: "അദൃശ്യനായ ദൈവത്തിന്റെ പ്രതിരൂപവും സർവ്വസൃഷ്ടിക്കും മേലായ തലവനുമായ ക്രിസ്തുവിന്റെ മഹത്വം.",
    keyVerseRef: "Colossians 1:15–16",
    keyVerseEn: "He is the image of the invisible God, the firstborn of all creation... all things were created through him and for him.",
    keyVerseMl: "അവൻ അദൃശ്യനായ ദൈവത്തിന്റെ പ്രതിമയും സർവ്വസൃഷ്ടിക്കും ആദ്യജാതനുമാകുന്നു.",
  },
  "1TH": {
    originalTitle: "ΠΡΟΣ ΘΕΣΣΑΛΟΝΙΚΕΙΣ Α׳",
    eraLabel: "c. AD 51",
    authorEn: "Paul, Silvanus & Timothy",
    authorMl: "പൗലോസ്",
    synopsisEn: "Encourages a young Macedonian church amid affliction with faithful labor, sanctification, and the Lord’s returning trumpet.",
    synopsisMl: "പീഡനമദ്ധ്യേ ഉറച്ചുനിന്ന തെസ്സലൊനീക്യ സഭയ്ക്കുള്ള പ്രോത്സാഹനവും കർത്താവിന്റെ പ്രത്യാശാപൂർണ്ണമായ വരവും.",
    keyVerseRef: "1 Thessalonians 5:16–18",
    keyVerseEn: "Rejoice always, pray without ceasing, give thanks in all circumstances.",
    keyVerseMl: "എപ്പോഴും സന്തോഷിപ്പിൻ; ഇടവിടാതെ പ്രാർത്ഥിപ്പിൻ; എല്ലാറ്റിലും സ്തോത്രം ചെയ്വിൻ.",
  },
  "2TH": {
    originalTitle: "ΠΡΟΣ ΘΕΣΣΑΛΟΝΙΚΕΙΣ Β׳",
    eraLabel: "c. AD 51–52",
    authorEn: "Paul",
    authorMl: "പൗലോസ്",
    synopsisEn: "Steadies believers confused about the Day of the Lord, calling for quiet diligence and unshakable endurance.",
    synopsisMl: "കർത്താവിന്റെ ദിവസത്തെക്കുറിച്ചുള്ള വ്യക്തതയും സ്ഥിരതയോടുള്ള പ്രയത്നത്തിനുള്ള ആഹ്വാനവും.",
    keyVerseRef: "2 Thessalonians 3:3",
    keyVerseEn: "But the Lord is faithful. He will establish you and guard you against the evil one.",
    keyVerseMl: "കർത്താവോ വിശ്വസ്തനാകുന്നു; അവൻ നിങ്ങളെ ഉറപ്പിച്ചു ദുഷ്ടന്റെ പക്കൽനിന്നു കാത്തുകൊള്ളും.",
  },
  "1TI": {
    originalTitle: "ΠΡΟΣ ΤΙΜΟΘΕΟΝ Α׳",
    eraLabel: "c. AD 63–65",
    authorEn: "Paul",
    authorMl: "പൗലോസ്",
    synopsisEn: "Pastoral blueprint for Ephesus guiding sound doctrine, orderly worship, elder/deacon character, and contentment with godliness.",
    synopsisMl: "സഭാ നേതൃത്വം, ആരാധനാ ക്രമം, ഭക്തിയുടെ രഹസ്യം എന്നിവയെക്കുറിച്ചുള്ള ഇടയലേഖനം.",
    keyVerseRef: "1 Timothy 4:12",
    keyVerseEn: "Let no one despise you for your youth, but set the believers an example in speech, conduct, love, faith, and purity.",
    keyVerseMl: "നിന്റെ യൗവനം ആരും തുച്ഛീകരിക്കരുതു; വാക്കിലും നടപ്പിലും സ്നേഹത്തിലും വിശ്വാസത്തിലും നിർമ്മലതയിലും മാതൃകയായിരിക്ക.",
  },
  "2TI": {
    originalTitle: "ΠΡΟΣ ΤΙΜΟΘΕΟΝ Β׳",
    eraLabel: "c. AD 66–67",
    authorEn: "Paul (Final Epistle)",
    authorMl: "പൗലോസ്",
    synopsisEn: "Paul’s final torch-passing testament from a Roman dungeon: guard the inspired Scripture and finish the race faithfully.",
    synopsisMl: "റോമൻ കാരാഗൃഹത്തിൽ നിന്നുള്ള പൗലോസിന്റെ അന്ത്യസന്ദേശവും തിരുവെഴുത്തിന്റെ ശ്വാസപ്രചോദനവും.",
    keyVerseRef: "2 Timothy 3:16",
    keyVerseEn: "All Scripture is breathed out by God and profitable for teaching, reproof, correction, and training in righteousness.",
    keyVerseMl: "എല്ലാ തിരുവെഴുത്തും ദൈവശ്വാസീയമാകയാൽ ഉപദേശത്തിനും ശാസനത്തിനും ഗുണീകരണത്തിനും പ്രയോജനമുള്ളതു.",
  },
  TIT: {
    originalTitle: "ΠΡΟΣ ΤΙΤΟΝ",
    eraLabel: "c. AD 63–65",
    authorEn: "Paul",
    authorMl: "പൗലോസ്",
    synopsisEn: "Equips Titus in Crete to appoint elders and model grace that trains households for good works.",
    synopsisMl: "ക്രേത്താ ദ്വീപിൽ സഭാകാര്യങ്ങൾ ക്രമീകരിക്കാനും സൽപ്രവൃത്തികളിൽ തിളങ്ങാനും തിത്തോസിനുള്ള നിർദ്ദേശങ്ങൾ.",
    keyVerseRef: "Titus 2:11",
    keyVerseEn: "For the grace of God has appeared, bringing salvation for all people.",
    keyVerseMl: "സകലമനുഷ്യർക്കും രക്ഷാകരമായ ദൈവകൃപ ഉദിച്ചുവല്ലോ.",
  },
  PHM: {
    originalTitle: "ΠΡΟΣ ΦΙΛΗΜΟΝΑ",
    eraLabel: "c. AD 60–62",
    authorEn: "Paul",
    authorMl: "പൗലോസ്",
    synopsisEn: "Intimate single-page appeal pleading for runaway Onesimus to be received back no longer as a bondservant but a beloved brother.",
    synopsisMl: "ഒനേസിമൊസിനെ ഇനി ദാസനായിട്ടല്ല പ്രിയ സഹോദരനായി കൈക്കൊള്ളാൻ ഫിലേമോനോടുള്ള അപേക്ഷ.",
    keyVerseRef: "Philemon 1:16",
    keyVerseEn: "Receive him back forever, no longer as a bondservant but more than a bondservant, as a beloved brother.",
    keyVerseMl: "ഇനി ദാസനായിട്ടല്ല, ദാസനെക്കാൾ മേലായ പ്രിയ സഹോദരനായിത്തന്നേ അവനെ എന്നേക്കും ലഭിക്കുവാൻ.",
  },
  HEB: {
    originalTitle: "ΠΡΟΣ ΕΒΡΑΙΟΥΣ",
    eraLabel: "c. AD 64–69",
    authorEn: "Apostolic Circle",
    authorMl: "അജ്ഞാത ലേഖകൻ",
    synopsisEn: "Exalts Jesus as superior High Priest after Melchizedek whose once-for-all sacrifice anchors a great cloud of faithful witnesses.",
    synopsisMl: "പഴയനിയമ നിഴലുകളെക്കാൾ ശ്രേഷ്ഠനായ മഹാപുരോഹിതനായ ക്രിസ്തുവിനെയും 11-ാം അദ്ധ്യായത്തിലെ വിശ്വാസവീരന്മാരെയും വാഴ്ത്തുന്നു.",
    keyVerseRef: "Hebrews 11:1",
    keyVerseEn: "Now faith is the assurance of things hoped for, the conviction of things not seen.",
    keyVerseMl: "വിശ്വാസം എന്നതോ, ആശിക്കുന്നതിന്റെ ഉറപ്പും കാണാത്ത കാര്യങ്ങളുടെ നിശ്ചയവും ആകുന്നു.",
  },
  JAS: {
    originalTitle: "ΙΑΚΩΒΟΥ",
    eraLabel: "c. AD 45–49",
    authorEn: "James (Brother of Jesus)",
    authorMl: "യാക്കോബ്",
    synopsisEn: "New Testament wisdom prose joining trials, tamed speech, impartial care for the poor, and faith proven alive through deeds.",
    synopsisMl: "പ്രവൃത്തിയിലൂടെ തെളിയുന്ന സജീവ വിശ്വാസവും നാവിന്റെ നിയന്ത്രണവും ദൈവിക ജ്ഞാനവും.",
    keyVerseRef: "James 1:5",
    keyVerseEn: "If any of you lacks wisdom, let him ask God, who gives generously to all without reproach.",
    keyVerseMl: "നിങ്ങളിൽ ഒരുത്തനു ജ്ഞാനം കുറവാകുന്നു എങ്കിൽ ഭർത്സിക്കാതെ എല്ലാവർക്കും ഔദാര്യമായി കൊടുക്കുന്ന ദൈവത്തോടു യാചിക്കട്ടെ.",
  },
  "1PE": {
    originalTitle: "ΠΕΤΡΟΥ Α׳",
    eraLabel: "c. AD 62–64",
    authorEn: "Peter",
    authorMl: "പത്രൊസ് അപ്പൊസ്തലൻ",
    synopsisEn: "Strengthens scattered exiles across Asia Minor with a living hope, royal priesthood identity, and Christ’s patient example.",
    synopsisMl: "പരദേശികളായ വിശ്വാസികൾക്ക് ജീവനുള്ള പ്രത്യാശയും രാജകീയ പുരോഹിതവർഗ്ഗ വിളിയും നൽകുന്ന ലേഖനം.",
    keyVerseRef: "1 Peter 2:9",
    keyVerseEn: "You are a chosen race, a royal priesthood, a holy nation, a people for his own possession.",
    keyVerseMl: "നിങ്ങളോ തിരഞ്ഞെടുക്കപ്പെട്ട ഒരു ജാതിയും രാജകീയ പുരോഹിതവർഗ്ഗവും വിശുദ്ധ വംശവും സ്വന്തജനവും ആകുന്നു.",
  },
  "2PE": {
    originalTitle: "ΠΕΤΡΟΥ Β׳",
    eraLabel: "c. AD 65–68",
    authorEn: "Peter",
    authorMl: "പത്രൊസ്",
    synopsisEn: "Final charge to grow in knowledge, anchor in prophetic Scripture as a lamp in darkness, and await the new heavens.",
    synopsisMl: "പൂർണ്ണ ജാഗ്രതയോടെ കൃപയിലും പരിജ്ഞാനത്തിലും വളരുവാനും പ്രവചനദീപം ശ്രദ്ധിക്കുവാനുമുള്ള ആഹ്വാനം.",
    keyVerseRef: "2 Peter 3:9",
    keyVerseEn: "The Lord is not slow to fulfill his promise... not wishing that any should perish, but all reach repentance.",
    keyVerseMl: "ആരും നശിച്ചുപോകാതെ എല്ലാവരും മാനസാന്തരപ്പെടുവാൻ ഇച്ഛിച്ചു കർത്താവു നിങ്ങളോടു ദീർഘക്ഷമ കാണിക്കുന്നു.",
  },
  "1JN": {
    originalTitle: "ΙΩΑΝΝΟΥ Α׳",
    eraLabel: "c. AD 85–95",
    authorEn: "John",
    authorMl: "യോഹന്നാൻ",
    synopsisEn: "Fellowship tested by walking in the light, loving one another, and trusting the eternal life found in the Son.",
    synopsisMl: "ദൈവം വെളിച്ചവും സ്നേഹവുമാകുന്നു എന്ന ഉറപ്പും നിത്യജീവന്റെ സാക്ഷ്യവും.",
    keyVerseRef: "1 John 4:8",
    keyVerseEn: "Anyone who does not love does not know God, because God is love.",
    keyVerseMl: "സ്നേഹിക്കാത്തവൻ ദൈവത്തെ അറിഞ്ഞിട്ടില്ല; ദൈവം സ്നേഹം തന്നേ.",
  },
  "2JN": {
    originalTitle: "ΙΩΑΝΝΟΥ Β׳",
    eraLabel: "c. AD 85–95",
    authorEn: "John (The Elder)",
    authorMl: "യോഹന്നാൻ",
    synopsisEn: "Concise pastoral letter to the chosen lady balancing hospitality with discernment in truth and love.",
    synopsisMl: "സത്യത്തിലും സ്നേഹത്തിലും നടക്കുവാനും വ്യാജോപദേശങ്ങളെ വിവേചിക്കുവാനുമുള്ള ഹ്രസ്വലേഖനം.",
    keyVerseRef: "2 John 1:6",
    keyVerseEn: "And this is love, that we walk according to his commandments.",
    keyVerseMl: "അവന്റെ കല്പനപ്രകാരം നടക്കുന്നതു തന്നേ സ്നേഹം ആകുന്നു.",
  },
  "3JN": {
    originalTitle: "ΙΩΑΝΝΟΥ Γ׳",
    eraLabel: "c. AD 85–95",
    authorEn: "John (The Elder)",
    authorMl: "യോഹന്നാൻ",
    synopsisEn: "Honors Gaius’s generous hospitality toward traveling missionaries as coworkers with the truth.",
    synopsisMl: "സഞ്ചരിക്കുന്ന ശുശ്രൂഷകരെ അതിഥിസത്കാരത്തോടെ സഹായിച്ച ഗായൊസിനെ പ്രശംസിക്കുന്ന ലേഖനം.",
    keyVerseRef: "3 John 1:11",
    keyVerseEn: "Beloved, do not imitate evil but imitate good. Whoever does good is from God.",
    keyVerseMl: "പ്രിയനേ, തിന്മയല്ല നന്മയത്രേ അനുകരിക്ക; നന്മ ചെയ്യുന്നവൻ ദൈവത്തിൽനിന്നുള്ളവൻ.",
  },
  JUD: {
    originalTitle: "ΙΟΥΔΑ",
    eraLabel: "c. AD 65–80",
    authorEn: "Jude (Brother of James)",
    authorMl: "യൂദാ",
    synopsisEn: "Urges believers to contend for the faith once delivered to the saints, culminating in one of Scripture’s loftiest doxologies.",
    synopsisMl: "വിശുദ്ധന്മാർക്കു ഒരിക്കലായി ഭരമേല്പിച്ച വിശ്വാസത്തിനു വേണ്ടി പോരാടുവാനുള്ള ആഹ്വാനവും മഹാസ്തുതിയും.",
    keyVerseRef: "Jude 1:24",
    keyVerseEn: "Now to him who is able to keep you from stumbling and to present you blameless before the presence of his glory...",
    keyVerseMl: "വീഴാതെവണ്ണം നിങ്ങളെ സൂക്ഷിച്ചു തന്റെ തേജസ്സിന്റെ മുമ്പാകെ നിർദ്ദോഷികളായി നിറുത്തുവാൻ ശക്തിയുള്ളവന് സ്തുതി.",
  },
  REV: {
    originalTitle: "ΑΠΟΚΑΛΥΨΙΣ ΙΩΑΝΝΟΥ",
    eraLabel: "c. AD 95",
    authorEn: "John (Isle of Patmos)",
    authorMl: "യോഹന്നാൻ (പത്മോസ്)",
    synopsisEn: "Unveils the slain and risen Lamb upon heaven’s throne, seven letters, cosmic judgment, and the New Jerusalem wiping away every tear.",
    synopsisMl: "ഏഴു സഭകൾക്കുള്ള സന്ദേശവും അറുക്കപ്പെട്ട കുഞ്ഞാടിന്റെ സിംഹാസനവും കണ്ണുനീർ തുടയ്ക്കുന്ന പുതിയ യെരൂശലേമും.",
    keyVerseRef: "Revelation 21:4",
    keyVerseEn: "He will wipe away every tear from their eyes, and death shall be no more, neither shall there be mourning, nor crying, nor pain.",
    keyVerseMl: "അവൻ അവരുടെ കണ്ണിൽനിന്നു കണ്ണുനീർ എല്ലാം തുടച്ചുകളയും; ഇനി മരണം ഉണ്ടാകയില്ല; ദുഃഖവും മുറവിളിയും കഷ്ടതയും ഇനി ഉണ്ടാകയില്ല.",
  },
};

export const CANON_ARCHIVE: ArchiveBookEntry[] = CANON_66.map((book, idx) => {
  const cat = CATEGORY_INFO[book.category];
  const seed = SEEDS[book.id];
  const bookNumber = idx + 1;

  return {
    ...book,
    bookId: book.id,
    bookNumber,
    romanNum: toRoman(bookNumber),
    divisionEn: cat.divisionEn,
    divisionMl: cat.divisionMl,
    motif: BOOK_MOTIF_MAP[book.id] ?? seed?.motif ?? cat.motif,
    spineTint: cat.spineTint,
    plateAccent: cat.plateAccent,
    originalTitle: seed?.originalTitle ?? book.nameEn,
    eraLabel: seed?.eraLabel ?? (book.testament === "OT" ? "OLD TESTAMENT" : "NEW TESTAMENT"),
    authorEn: seed?.authorEn ?? "Sacred Scribes",
    authorMl: seed?.authorMl ?? "വിശുദ്ധ എഴുത്തുകാർ",
    synopsisEn: seed?.synopsisEn ?? `${book.nameEn} (${book.chapterCount} chapters).`,
    synopsisMl: seed?.synopsisMl ?? `${book.nameMl} (${book.chapterCount} അദ്ധ്യായങ്ങൾ).`,
    keyVerseRef: seed?.keyVerseRef ?? `${book.nameEn} 1:1`,
    keyVerseEn: seed?.keyVerseEn ?? "The word of the LORD endures forever.",
    keyVerseMl: seed?.keyVerseMl ?? "കർത്താവിന്റെ വചനമോ എന്നേക്കും നിലനില്ക്കുന്നു.",
  };
});
