import languagesLexiconImg from "../assets/images/explore_languages_lexicon_1795367767810.jpg";
import romanEpistleImg from "../assets/images/explore_roman_epistle_1795367767822.jpg";
import synagogueBimahImg from "../assets/images/explore_synagogue_bimah_1795367767739.jpg";
import graceChaliceImg from "../assets/images/explore_grace_chalice_light_1795367767310.jpg";
import deadSeaJarImg from "../assets/images/artifact_dead_sea_jar_1794744526341.jpg";
import kingDavidHarpImg from "../assets/images/char_king_david_harp_1794761048316.jpg";
import samaritanWellImg from "../assets/images/gallery_samaritan_well_jar_1794945020216.jpg";
import ephesusPlazaImg from "../assets/images/place_ephesus_mediterranean_1794761050834.jpg";
import heroScrollImg from "../assets/images/hero_scroll_manuscript_1794744524575.jpg";
import babelZigguratImg from "../assets/images/gallery_babel_ziggurat_1794945021791.jpg";
import sinaiWildernessImg from "../assets/images/place_sinai_wilderness_1794761051278.jpg";
import qumranCavesImg from "../assets/images/gallery_dead_sea_qumran_1794945019031.jpg";
import seaGalileeImg from "../assets/images/place_sea_galilee_1794761050377.jpg";
import gardenTombImg from "../assets/images/gallery_garden_tomb_stone_1794945019992.jpg";
import covenantScrollImg from "../assets/images/pattern_covenant_scroll_1794939188746.jpg";
import passoverTableImg from "../assets/images/topic_passover_table_1794939188635.jpg";
import sundialImg from "../assets/images/timeline_stone_sundial_1794939189623.jpg";
import secondTempleImg from "../assets/images/reconstruction_second_temple_1794744526292.jpg";
import studyCourtyardImg from "../assets/images/editorial_study_courtyard_1795017538699.jpg";
import sabbathLampsImg from "../assets/images/topic_sabbath_lamps_1795368634194.jpg";
import ancientHospitalityImg from "../assets/images/topic_ancient_hospitality_1795368635239.jpg";
import galileanWeddingImg from "../assets/images/topic_galilean_wedding_1795368636457.jpg";
import sukkotBoothImg from "../assets/images/topic_sukkot_booth_1795368636702.jpg";
import mikvehStepsImg from "../assets/images/topic_mikveh_steps_1795368636451.jpg";
import shepherdValleyImg from "../assets/images/verse_wallpaper_shepherd_valley_1794939190073.jpg";
import jerusalemLightImg from "../assets/images/verse_wallpaper_jerusalem_light_1794923876350.jpg";
import measureCoinsImg from "../assets/images/measure_coins_plate_1795188290349.jpg";
import sanctuaryPavilionImg from "../assets/images/hero_sanctuary_pavilion_1795017538054.jpg";
import jerusalemCourtyardImg from "../assets/images/place_jerusalem_courtyard_1794744525484.jpg";
import patriarchDesertImg from "../assets/images/char_patriarch_desert_1794761048526.jpg";
import type { BookCategory } from "../types/bible";

export interface ExploreVisualPlate {
  imageUrl: string;
  classification: string;
  altEn: string;
  captionEn: string;
  captionMl: string;
}

export const EXPLORE_FEATURE_PLATES = {
  languages: {
    imageUrl: languagesLexiconImg,
    classification: "Lexical Manuscript Study",
    altEn: "Ancient Hebrew parchment scroll beside a Koine Greek papyrus codex leaf with brass loupe",
    captionEn:
      "Hebrew Old Testament parchment traditions paired with Koine Greek New Testament papyrus manuscripts.",
    captionMl:
      "പഴയനിയമ ഹീബ്രു തുകൽച്ചുരുളുകളും പുതിയനിയമ കൊയ്‌നെ ഗ്രീക്ക് പാപ്പിറസ് കൈയെഴുത്തുപ്രതികളും.",
  },
  patterns: {
    imageUrl: covenantScrollImg,
    classification: "Editorial Research Plate",
    altEn: "Covenant parchment scrolls and brass dividers on limestone table",
    captionEn:
      "Tracing recurring motifs, types, and prophetic fulfilments from Genesis to Revelation.",
    captionMl:
      "ഉല്പത്തി മുതൽ വെളിപ്പാട് വരെയുള്ള ആവർത്തിക്കപ്പെടുന്ന വേദപുസ്തക മാതൃകകളും പ്രവചന പൂർത്തീകരണങ്ങളും.",
  },
  timelineHeader: {
    imageUrl: sundialImg,
    classification: "Chronological Reference",
    altEn: "Carved ancient Jerusalem limestone sundial",
    captionEn:
      "Ancient Jerusalem limestone dial anchoring biblical seasons, feasts, and chronological eras.",
    captionMl:
      "വേദപുസ്തക കാലഘട്ടങ്ങളെയും ചരിത്രപരമായ സംഭവങ്ങളെയും ക്രമപ്പെടുത്തുന്ന പുരാതന സമയസൂചകം.",
  },
  archiveHero: {
    imageUrl: studyCourtyardImg,
    classification: "Research Archive",
    altEn: "Sunlit travertine biblical study courtyard with olive trees",
    captionEn: "Curated manuscripts, archaeological sites, and historical timelines.",
    captionMl: "കൈയെഴുത്തുപ്രതികൾ, ചരിത്രസ്ഥലങ്ങൾ, കാലരേഖകൾ എന്നിവയുടെ ഗവേഷണ ശേഖരം.",
  },
} as const;

export const BOOK_PLATE_MAP: Record<string, ExploreVisualPlate> = {
  GEN: {
    imageUrl: deadSeaJarImg,
    classification: "Museum Artefact · Torah Scrolls",
    altEn: "Judean cylindrical manuscript jar and Herodian oil lamp",
    captionEn:
      "Cylindrical clay scroll jar modeled after Qumran vessels that preserved the oldest Genesis fragments.",
    captionMl:
      "ഉല്പത്തി പുസ്തകത്തിന്റെ പുരാതന കൈയെഴുത്തുചുരുളുകൾ സംരക്ഷിച്ച മൺഭരണിയുടെ മ്യൂസിയം മാതൃക.",
  },
  EXO: {
    imageUrl: sinaiWildernessImg,
    classification: "Covenant Wilderness · Sinai & Tabernacle",
    altEn: "Granite peaks of Sinai wilderness illuminating the Exodus covenant",
    captionEn: "Granite peaks of Mount Sinai where Israel received the Covenant Torah and Tabernacle pattern.",
    captionMl: "ഇസ്രായേലിന് ന്യായപ്രമാണവും സമാഗമന കൂടാര മാതൃകയും ലഭിച്ച സീനായി പർവ്വതനിരകൾ.",
  },
  LEV: {
    imageUrl: sanctuaryPavilionImg,
    classification: "Sanctuary Liturgy · Holiness Code",
    altEn: "Wilderness Tabernacle sanctuary court and altar light",
    captionEn: "Wilderness Tabernacle courtyard framing Levitical priesthood, atonement, and holiness.",
    captionMl: "ലേവ്യ പൗരോഹിത്യവും പ്രായശ്ചിത്ത ശുശ്രൂഷയും നടന്ന സമാഗമന കൂടാരത്തിന്റെ ദൃശ്യം.",
  },
  PSA: {
    imageUrl: kingDavidHarpImg,
    classification: "Editorial Illustration · Royal Psalter",
    altEn: "Royal cedar lyre, liturgical parchment scroll, and olive branch",
    captionEn:
      "Cedar lyre and Hebrew liturgical parchment evoking Davidic Temple hymnody and Israel's songbook.",
    captionMl:
      "ദാവീദ് രാജാവിന്റെ വീണയും യെരൂശലേം ആലയ ആരാധനാ ഗീതങ്ങളുടെ ചുരുളും.",
  },
  ISA: {
    imageUrl: qumranCavesImg,
    classification: "Qumran Cave 1 · Great Isaiah Scroll",
    altEn: "Limestone cliff caves overlooking the Dead Sea near Qumran",
    captionEn: "Judean desert caves where the complete 7.3-meter Great Isaiah Scroll (1QIsa^a) survived two millennia.",
    captionMl: "സമ്പൂർണ്ണ യെശയ്യാവു ചുരുൾ (1QIsa^a) സംരക്ഷിക്കപ്പെട്ട ചാവുകടൽ തീരത്തെ കുംറാൻ ഗുഹകൾ.",
  },
  DAN: {
    imageUrl: babelZigguratImg,
    classification: "Mesopotamian Exile · Babylon & Susa",
    altEn: "Ancient Mesopotamian baked-brick ziggurat",
    captionEn: "Babylonian imperial architecture framing Daniel's royal court service and apocalyptic visions.",
    captionMl: "ദാനീയേലിന്റെ പ്രവാസ ശുശ്രൂഷയുടെ പശ്ചാത്തലമായ പുരാതന ബാബിലോൺ വാസ്തുവിദ്യ.",
  },
  MAT: {
    imageUrl: synagogueBimahImg,
    classification: "Galilean Kingdom Teaching · First Gospel",
    altEn: "First-century Galilean limestone synagogue hall",
    captionEn: "First-century Galilean limestone synagogue framing Matthew's five Messianic teaching discourses.",
    captionMl: "മത്തായിയുടെ സുവിശേഷത്തിലെ ഗലീല ഉപദേശ പശ്ചാത്തലമായ ഒന്നാം നൂറ്റാണ്ടിലെ സിനഗോഗ്.",
  },
  MRK: {
    imageUrl: seaGalileeImg,
    classification: "Galilean Ministry · Earliest Gospel",
    altEn: "Dawn over volcanic basalt shoreline of the Sea of Galilee",
    captionEn: "Dawn over Lake Kinneret where Jesus called fishermen and began Mark's urgent Kingdom proclamation.",
    captionMl: "മർക്കൊസ് സുവിശേഷത്തിലെ ഗലീല ശുശ്രൂഷയുടെ വേദിയായ ഗലീല കടൽത്തീരം.",
  },
  LUK: {
    imageUrl: jerusalemCourtyardImg,
    classification: "Hellenistic Historiography · Luke–Acts",
    altEn: "First-century Jerusalem limestone courtyard and arches",
    captionEn: "Temple and Jerusalem courtyard settings opening and closing Luke's orderly historical Gospel.",
    captionMl: "ലൂക്കൊസ് സുവിശേഷത്തിന്റെ ആരംഭവും സമാപ്തിയും അടയാളപ്പെടുത്തുന്ന യെരൂശലേം അങ്കണം.",
  },
  JHN: {
    imageUrl: samaritanWellImg,
    classification: "Heritage Site Study · Sychar",
    altEn: "Limestone well curb and ribbed terracotta water jar",
    captionEn:
      "Rope-worn Samarian wellhead and terracotta water jar framing John 4's Living Water discourse.",
    captionMl:
      "യോഹന്നാൻ 4-ലെ ജീവജല സംഭാഷണം നടന്ന ശമര്യയിലെ കൽക്കിണറും മൺകുടവും.",
  },
  ACT: {
    imageUrl: ephesusPlazaImg,
    classification: "Mediterranean Apostolic Mission · Luke–Acts Vol. II",
    altEn: "Greco-Roman colonnaded marble plaza and amphitheatre",
    captionEn: "Greco-Roman civic plazas from Antioch to Ephesus and Rome traced across the Book of Acts.",
    captionMl: "അന്ത്യോഖ്യ മുതൽ എഫെസൊസ് വഴി റോം വരെ സുവിശേഷം വ്യാപിച്ച റോമൻ നഗരവീഥികൾ.",
  },
  ROM: {
    imageUrl: romanEpistleImg,
    classification: "Historical Study · Apostolic Epistle",
    altEn: "Wax-sealed rolled parchment epistle beside a Roman terracotta oil lamp",
    captionEn:
      "First-century wax-sealed parchment epistle sent from Corinth to the house churches of Rome (Rom 16:22).",
    captionMl:
      "കൊരിന്തിൽ നിന്ന് റോമിലെ സഭകൾക്കായി പൗലോസ് അയച്ച മുദ്രവെച്ച ചുരുൾ ലേഖനത്തിന്റെ ദൃശ്യം.",
  },
  "1CO": {
    imageUrl: ephesusPlazaImg,
    classification: "Mediterranean Civic Study · Corinth & Ephesus",
    altEn: "Greco-Roman colonnaded marble plaza and amphitheatre",
    captionEn:
      "Cosmopolitan Aegean port architecture where Paul wrote 1 Corinthians (c. 54 CE) during his Ephesus ministry.",
    captionMl:
      "പൗലോസ് 1 കൊരിന്ത്യർ എഴുതിയ എഫെസൊസ്, കൊരിന്ത് തുറമുഖ നഗരങ്ങളുടെ റോമൻ വാസ്തുവിദ്യ.",
  },
  REV: {
    imageUrl: jerusalemLightImg,
    classification: "Apocalyptic Vision · Patmos & New Jerusalem",
    altEn: "Radiant sunbeams piercing ancient stone arches",
    captionEn: "Morning radiance through limestone arches evoking the triumphant Lamb and New Jerusalem dawn.",
    captionMl: "ജയാളിയായ കുഞ്ഞാടിനെയും പുതിയ യെരൂശലേമിന്റെ പ്രഭാതത്തെയും സൂചിപ്പിക്കുന്ന പ്രകാശകിരണങ്ങൾ.",
  },
  DEFAULT: {
    imageUrl: heroScrollImg,
    classification: "Scripture Archive Plate",
    altEn: "Ancient parchment scroll and bound codex",
    captionEn: "Biblical manuscript tradition preserving the 66 books across covenants.",
    captionMl: "പഴയ-പുതിയ നിയമങ്ങളിലെ 66 പുസ്തകങ്ങളുടെ ചരിത്രപരമായ കൈയെഴുത്തു പാരമ്പര്യം.",
  },
};

export const CATEGORY_BOOK_PLATE_MAP: Record<BookCategory, ExploreVisualPlate> = {
  law: {
    imageUrl: patriarchDesertImg,
    classification: "Torah · Pentateuch Scroll",
    altEn: "Nomadic desert horizon and Mosaic covenant scroll heritage",
    captionEn: "Sinai and patriarchal horizons framing Israel's five foundational books of Torah.",
    captionMl: "മോശെയുടെ പഞ്ചഗ്രന്ഥങ്ങളുടെ ഗോത്ര-മരുഭൂമി ഉടമ്പടി പശ്ചാത്തലം.",
  },
  historical: {
    imageUrl: secondTempleImg,
    classification: "Historical Books · Canaan & Kingdom",
    altEn: "Architectural reconstruction of the ancient Jerusalem Temple complex",
    captionEn: "From Canaan conquest and united monarchy through exile and Second Temple restoration.",
    captionMl: "കനാൻ പ്രവേശം, ദാവീദ്-ശലോമോൻ രാജ്യം, രണ്ടാം ആലയ പുനർനിർമ്മാണം എന്നിവയുടെ ചരിത്രപശ്ചാത്തലം.",
  },
  poetry_wisdom: {
    imageUrl: shepherdValleyImg,
    classification: "Ketuvim · Poetry & Wisdom Literature",
    altEn: "Serene terraced Judean hillside valley and flowing stream",
    captionEn: "Contemplative Judean valleys framing Hebrew poetry, wisdom proverbs, and temple worship.",
    captionMl: "ഹീബ്രു കാവ്യ-ജ്ഞാന സാഹിത്യങ്ങളുടെയും ആരാധനാ ഗീതങ്ങളുടെയും പ്രകൃതിപശ്ചാത്തലം.",
  },
  major_prophets: {
    imageUrl: covenantScrollImg,
    classification: "Nevi'im · Major Prophetic Scrolls",
    altEn: "Covenant prophetic scrolls on stone table with brass dividers",
    captionEn: "Monumental prophetic scrolls declaring covenant lawsuit, exile, and New Covenant restoration.",
    captionMl: "ഉടമ്പടി മുന്നറിയിപ്പുകളും പ്രത്യാശയും മശീഹാ പ്രവചനങ്ങളും രേഖപ്പെടുത്തിയ വലിയ പ്രവചന ചുരുളുകൾ.",
  },
  minor_prophets: {
    imageUrl: qumranCavesImg,
    classification: "The Book of the Twelve · Minor Prophets",
    altEn: "Dead Sea cliffs where the Twelve Minor Prophets scrolls survived",
    captionEn: "Preserved as a single 'Book of the Twelve' scroll among Judea and Murabba'at desert caves.",
    captionMl: "ചാവുകടൽ ഗുഹകളിൽ ഒരൊറ്റ 'പന്ത്രണ്ട് പ്രവാചകന്മാരുടെ ചുരുളായി' സൂക്ഷിക്കപ്പെട്ട പ്രവചനങ്ങൾ.",
  },
  gospels: {
    imageUrl: seaGalileeImg,
    classification: "Canonical Gospel Witness · Galilee & Judea",
    altEn: "Shoreline of the Sea of Galilee at dawn",
    captionEn: "Eyewitness testimonies announcing the life, teachings, cross, and resurrection of Jesus.",
    captionMl: "യേശുക്രിസ്തുവിന്റെ ജീവിതം, ഉപദേശങ്ങൾ, ക്രൂശ്, പുനരുത്ഥാനം എന്നിവയുടെ ദൃക്സാക്ഷി സുവിശേഷങ്ങൾ.",
  },
  acts: {
    imageUrl: ephesusPlazaImg,
    classification: "Early Church Historiography · Mediterranean",
    altEn: "Colonnaded Greco-Roman civic plaza",
    captionEn: "Spirit-led apostolic expansion along Roman roads from Jerusalem to Rome.",
    captionMl: "യെരൂശലേമിൽ നിന്ന് റോം വരെ വ്യാപിച്ച ആദിമ സഭയുടെ പ്രേഷിത യാത്രകൾ.",
  },
  pauline_epistles: {
    imageUrl: romanEpistleImg,
    classification: "Apostolic Correspondence · Pauline Corpus",
    altEn: "Wax-sealed parchment epistle and terracotta oil lamp",
    captionEn: "Pastoral and theological letters written across Roman provinces to nurture young churches.",
    captionMl: "റോമൻ സാമ്രാജ്യത്തിലെ സഭകളെ ഉറപ്പിക്കാൻ പൗലോസ് അയച്ച അപ്പൊസ്തലിക ലേഖനങ്ങൾ.",
  },
  general_epistles: {
    imageUrl: languagesLexiconImg,
    classification: "Catholic Epistles · Universal Church",
    altEn: "Ancient Greek manuscript codex beside study loupe",
    captionEn: "Circular letters from James, Peter, John, Jude, and Hebrews strengthening scattered believers.",
    captionMl: "സാർവ്വത്രിക സഭയ്ക്കായി യാക്കോബ്, പത്രൊസ്, യോഹന്നാൻ, യൂദാ എന്നിവർ എഴുതിയ ലേഖനങ്ങൾ.",
  },
  revelation: {
    imageUrl: jerusalemLightImg,
    classification: "Apocalyptic Prophecy · Alpha & Omega",
    altEn: "Sunbeams streaming through limestone arches",
    captionEn: "Patmos vision unveiling cosmic victory of the Lamb and the New Heaven and New Earth.",
    captionMl: "അറുക്കപ്പെട്ട കുഞ്ഞാടിന്റെ വിജയവും പുതിയ യെരൂശലേമും വെളിപ്പെടുത്തുന്ന ദർശനം.",
  },
};

export function getBookVisualPlate(
  bookId: string,
  category?: BookCategory
): ExploreVisualPlate {
  if (BOOK_PLATE_MAP[bookId]) return BOOK_PLATE_MAP[bookId];
  if (category && CATEGORY_BOOK_PLATE_MAP[category]) {
    return CATEGORY_BOOK_PLATE_MAP[category];
  }
  return BOOK_PLATE_MAP.DEFAULT;
}

export const TIMELINE_PLATE_MAP: Record<string, ExploreVisualPlate> = {
  "tl-1": {
    imageUrl: babelZigguratImg,
    classification: "Mesopotamian Era · c. 2000–1800 BCE",
    altEn: "Ancient Mesopotamian baked-brick ziggurat rising above the Euphrates plain",
    captionEn: "Mesopotamian temple-tower civilization framing Abraham's departure from Ur and Haran.",
    captionMl: "ഊർ, ഹാരാൻ പ്രദേശങ്ങളിലെ പുരാതന മെസൊപ്പൊട്ടേമിയൻ സംസ്കാരത്തിന്റെ ദൃശ്യം.",
  },
  "tl-2": {
    imageUrl: sinaiWildernessImg,
    classification: "Wilderness & Law · Sinai Peninsula",
    altEn: "Granite mountain peaks of the Sinai desert wilderness",
    captionEn: "Rugged granite ridges of the Sinai wilderness surrounding Israel's covenant assembly.",
    captionMl: "സീനായി ഉടമ്പടിയുടെ പശ്ചാത്തലമായ മരുഭൂമിയിലെ കരിങ്കൽ പർവ്വതനിരകൾ.",
  },
  "tl-3": {
    imageUrl: kingDavidHarpImg,
    classification: "United Monarchy · c. 1010–970 BCE",
    altEn: "Royal cedar lyre and Jerusalem liturgical scroll",
    captionEn: "Jerusalem royal court and Psalter worship traditions under King David.",
    captionMl: "ദാവീദ് രാജാവിന്റെ ഭരണവും യെരൂശലേം ആരാധനാ പാരമ്പര്യവും.",
  },
  "tl-4": {
    imageUrl: qumranCavesImg,
    classification: "Exile & Preservation · 586–538 BCE",
    altEn: "Judean desert limestone caves overlooking the Dead Sea",
    captionEn: "Judean cliff caves where exilic and Second Temple prophetic scrolls were faithfully copied.",
    captionMl: "പ്രവാസകാലത്തെയും രണ്ടാം ആലയ കാലത്തെയും പ്രവചന ചുരുളുകൾ സൂക്ഷിച്ച യെഹൂദ്യ ഗുഹകൾ.",
  },
  "tl-5": {
    imageUrl: seaGalileeImg,
    classification: "Galilean Ministry · c. 27–30 CE",
    altEn: "Calm waters and volcanic basalt stones along the Sea of Galilee at dawn",
    captionEn: "Northern shoreline of Lake Kinneret near Capernaum where Jesus taught and called fishermen.",
    captionMl: "യേശു പ്രസംഗിക്കുകയും ശിഷ്യന്മാരെ വിളിക്കുകയും ചെയ്ത ഗലീല കടൽത്തീരം.",
  },
  "tl-6": {
    imageUrl: gardenTombImg,
    classification: "Passion & Resurrection · c. 30–33 CE",
    altEn: "First-century rock-hewn limestone tomb with circular rolling stone",
    captionEn: "Herodian-period rock-hewn tomb and rolled sealing stone outside Jerusalem.",
    captionMl: "യെരൂശലേമിന് പുറത്തുള്ള ഒന്നാം നൂറ്റാണ്ടിലെ പാറക്കല്ലറയും ഉരുട്ടിനീക്കിയ കല്ലും.",
  },
  "tl-7": {
    imageUrl: romanEpistleImg,
    classification: "Apostolic Mission · c. 53–57 CE",
    altEn: "Sealed first-century parchment epistle and terracotta Roman lamp",
    captionEn: "Apostolic correspondence carried along Roman imperial roads to Corinth, Ephesus, and Rome.",
    captionMl: "കൊരിന്ത്, എഫെസൊസ്, റോം സഭകളിലേക്ക് അയച്ച അപ്പൊസ്തലിക ലേഖനങ്ങളുടെ മാതൃക.",
  },
};

export const TOPIC_PLATE_MAP: Record<string, ExploreVisualPlate> = {
  grace: {
    imageUrl: graceChaliceImg,
    classification: "Theological Theme · Hesed / Charis",
    altEn: "Terracotta oil vessel and olive branch bathed in morning light on limestone",
    captionEn: "Morning light over Jerusalem limestone, olive branch, and oil vessel—symbols of steadfast grace.",
    captionMl: "ദൈവകൃപയുടെയും സമാധാനത്തിന്റെയും പ്രതീകമായ ഒലിവ് ചില്ലയും തൈലപാത്രവും.",
  },
  covenant: {
    imageUrl: covenantScrollImg,
    classification: "Biblical Theology · Berit / Diatheke",
    altEn: "Twin parchment scrolls with brass dividers",
    captionEn: "Old and New Covenant scrolls aligned side by side with brass dividers.",
    captionMl: "പഴയതും പുതിയതുമായ ഉടമ്പടി ചുരുളുകളുടെ താരതമ്യ പഠന ദൃശ്യം.",
  },
  passover: {
    imageUrl: passoverTableImg,
    classification: "Biblical Festival · Exodus 12 & Luke 22",
    altEn: "Unleavened flatbread, terracotta cup, bitter herbs, and olive branches",
    captionEn: "Unleavened bread, cup, and bitter herbs linking Exodus 12 with the Upper Room.",
    captionMl: "പുറപ്പാട് 12-നെയും അന്ത്യഅത്താഴത്തെയും ബന്ധിപ്പിക്കുന്ന പെസഹാ മേശ.",
  },
  synagogue: {
    imageUrl: synagogueBimahImg,
    classification: "First-Century Worship · Magdala & Capernaum",
    altEn: "Interior of a first-century Galilean limestone synagogue with stone benches and reading lectern",
    captionEn: "Galilean limestone synagogue hall with stepped benches and central Torah reading lectern.",
    captionMl: "കല്ലുകൊണ്ടുള്ള ഇരിപ്പിടങ്ങളും വചനപീഠവുമുള്ള ഒന്നാം നൂറ്റാണ്ടിലെ ഗലീല സിനഗോഗ്.",
  },
  sabbath: {
    imageUrl: sabbathLampsImg,
    classification: "Sacred Rhythm · Exodus 20 & Mark 2",
    altEn: "Two lit terracotta Sabbath oil lamps beside braided loaves under linen cloth on limestone",
    captionEn: "Warm clay Sabbath oil lamps, braided loaves, and olive oil beside a dusk-lit window.",
    captionMl: "ശബ്ബത്ത് സന്ധ്യയിലെ കത്തിച്ച മൺവിളക്കുകളും ലിനൻ തുണിയിൽ പൊതിഞ്ഞ അപ്പവും.",
  },
  shepherd: {
    imageUrl: shepherdValleyImg,
    classification: "Pastoral Theology · Psalm 23 & John 10",
    altEn: "Emerald Judean hillside pastures beside a still stream at golden sunrise",
    captionEn: "Morning light over terraced Judean pastures and quiet waters of Psalm 23.",
    captionMl: "സങ്കീർത്തനം 23-ലെ പച്ചയായ പുൽപ്പുറങ്ങളും സ്വസ്ഥജലവും.",
  },
  atonement: {
    imageUrl: secondTempleImg,
    classification: "Sanctuary Liturgy · Leviticus 16 & Hebrews 9",
    altEn: "Architectural reconstruction of the Second Temple complex and Inner Sanctuary",
    captionEn: "Herodian Temple sanctuary courts framing Day of Atonement atonement theology.",
    captionMl: "പ്രായശ്ചിത്ത ദിന ശുശ്രൂഷയുടെ പശ്ചാത്തലമായ യെരൂശലേം ആലയ സമുച്ചയം.",
  },
  kingdom: {
    imageUrl: jerusalemLightImg,
    classification: "Gospel Proclamation · Matthew 5 & Luke 17",
    altEn: "Slanted morning sunbeams shining through ancient limestone arches in Jerusalem",
    captionEn: "Morning light piercing stone arches—emblem of God's breaking-in Kingdom reign.",
    captionMl: "കൽക്കമാനങ്ങളിലൂടെ കടന്നുവരുന്ന പ്രഭാതകിരണങ്ങൾ—ദൈവരാജ്യത്തിന്റെ പ്രകാശം.",
  },
  hospitality: {
    imageUrl: ancientHospitalityImg,
    classification: "Ancient Household Custom · Genesis 18 & John 13",
    altEn: "Terracotta water pitcher, bronze foot-washing basin, figs, olives, and flatbread on stone steps",
    captionEn: "Courtyard water pitcher, bronze foot-washing basin, and simple bread offered to travelers.",
    captionMl: "യാത്രക്കാരെ വരവേൽക്കാനുള്ള മൺകുടവും വെങ്കല പാത്രവും അപ്പവും.",
  },
  wedding: {
    imageUrl: galileanWeddingImg,
    classification: "Marriage Custom · Matthew 25 & John 2",
    altEn: "Galilean stone courtyard at dusk with tall chalk-stone water jars, linen canopy, and oil lamps",
    captionEn: "Chalk-stone water jars, woven linen canopy, and evening clay lamps in a Galilean courtyard.",
    captionMl: "കല്യാണവിരുന്നിനായി ഒരുക്കിയ കൽഭരണികളും വിളക്കുകളും പന്തലും.",
  },
  tabernacles: {
    imageUrl: sukkotBoothImg,
    classification: "Pilgrimage Festival · Leviticus 23 & John 7",
    altEn: "Sukkot booth framed in timber and palm boughs overlooking Jerusalem hills",
    captionEn: "Roof-top sukkah booth woven from palm and willow boughs with golden citron.",
    captionMl: "ഈന്തപ്പന ഓലകളും മരച്ചില്ലകളും കൊണ്ട് നിർമ്മിച്ച കൂടാരപ്പെരുന്നാൾ പന്തൽ.",
  },
  baptism: {
    imageUrl: mikvehStepsImg,
    classification: "Ritual Purification · Matthew 3 & Romans 6",
    altEn: "First-century stepped limestone mikveh ritual immersion pool filled with clear water",
    captionEn: "Stepped Judean limestone immersion pool (mikveh) fed by living water.",
    captionMl: "പടികളുള്ള പുരാതന യഹൂദ ശുദ്ധീകരണ കൽക്കുളം (മിക്വെ).",
  },
  jubilee: {
    imageUrl: measureCoinsImg,
    classification: "Economic Justice · Leviticus 25 & Luke 4",
    altEn: "Ancient silver coinage and bronze balance scales on warm parchment",
    captionEn: "First-century silver weights and balance scales symbolizing debt release and Jubilee equity.",
    captionMl: "ജൂബിലി വർഷത്തിലെ കടം ഇളച്ചുകൊടുക്കലും നീതിയുടെ തുലാസും.",
  },
  resurrection: {
    imageUrl: gardenTombImg,
    classification: "New Creation Hope · 1 Corinthians 15 & Revelation 21",
    altEn: "First-century rock-hewn limestone tomb with circular rolling stone in dawn light",
    captionEn: "Rock-hewn Jerusalem tomb with rolled stone opening onto morning garden light.",
    captionMl: "ഉരുട്ടിനീക്കിയ കല്ലും പ്രഭാതവെളിച്ചവും—പുനരുത്ഥാന പ്രത്യാശയുടെ അടയാളം.",
  },
};

export const QUIZ_PLATE_MAP: Record<string, ExploreVisualPlate> = {
  "q-1": {
    imageUrl: samaritanWellImg,
    classification: "Geography Clue",
    altEn: "Limestone well curb and terracotta jar",
    captionEn: "Samaritan roadside wellhead",
    captionMl: "ശമര്യയിലെ കൽക്കിണർ",
  },
  "q-2": {
    imageUrl: secondTempleImg,
    classification: "Sanctuary & Language Clue",
    altEn: "Herodian Second Temple complex reconstruction",
    captionEn: "Tabernacle & Temple dwelling imagery",
    captionMl: "ദൈവതേജസ്സ് വസിച്ച വിശുദ്ധ മന്ദിര ദൃശ്യം",
  },
  "q-3": {
    imageUrl: romanEpistleImg,
    classification: "Epistle Clue",
    altEn: "Rolled parchment letter with crimson wax seal",
    captionEn: "Paul's letter to the Corinthians",
    captionMl: "പൗലോസിന്റെ ലേഖന ചുരുൾ",
  },
  "q-4": {
    imageUrl: qumranCavesImg,
    classification: "Manuscript Discovery Clue",
    altEn: "Desert limestone caves overlooking the Dead Sea",
    captionEn: "Judean caves along the Dead Sea",
    captionMl: "ചാവുകടൽ തീരത്തെ ഗുഹകൾ",
  },
};

/**
 * Extracts a starting chapter number from an outline string like
 * "Ch. 12–25: Abraham & Covenant Promise" or "1:19–12:50: Book of Signs".
 */
export function parseOutlineStartChapter(outlineLine: string): number {
  const match = outlineLine.match(/(?:Ch\.?\s*|Book\s+[IVX]+\s*\()?(\d+)/i);
  if (!match) return 1;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Parses numeric elevation in meters from strings like "+760 m", "-430 m (lowest on Earth)", "+2,285 m".
 */
export function parseElevationMeters(elevationStr: string): number | null {
  const cleaned = elevationStr.replace(/,/g, "");
  const match = cleaned.match(/([+-]?\d+(?:\.\d+)?)\s*m/i);
  if (!match) return null;
  const val = parseFloat(match[1]);
  return Number.isFinite(val) ? val : null;
}
