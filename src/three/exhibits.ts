import * as THREE from "three";
import type { SanctuaryMaterialLibrary } from "./materials";
import {
  buildArkExhibit,
  buildBreastplateExhibit,
  buildMenorahExhibit,
  buildShowbreadIncenseExhibit,
} from "./builders/sanctuary-relics";
import {
  buildNoahsArkExhibit,
  buildSolomonTempleExhibit,
  buildTabernacleExhibit,
} from "./builders/sacred-structures";
import {
  buildBabelExhibit,
  buildGardenTombExhibit,
  buildNehushtanExhibit,
} from "./builders/biblical-landmarks";

export type ExhibitId =
  | "ark"
  | "menorah"
  | "tabernacle"
  | "solomon_temple"
  | "noahs_ark"
  | "showbread_incense"
  | "breastplate"
  | "babel"
  | "nehushtan"
  | "garden_tomb";

export interface ExhibitPartDetail {
  id: string;
  number: number;
  titleEn: string;
  titleMl: string;
  specEn: string;
  specMl: string;
  descriptionEn: string;
  descriptionMl: string;
}

export interface ExhibitMetadata {
  id: ExhibitId;
  shortEn: string;
  shortMl: string;
  titleEn: string;
  titleMl: string;
  refEn: string;
  refMl: string;
  bookSlug: string;
  chapter: number;
  dimensionsEn: string;
  dimensionsMl: string;
  summaryEn: string;
  summaryMl: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  detailPos: [number, number, number];
  detailTarget: [number, number, number];
  topPos: [number, number, number];
  topTarget: [number, number, number];
  parts: ExhibitPartDetail[];
}

export interface PartTargetRef {
  partId: string;
  object: THREE.Object3D;
  anchorLocal: THREE.Vector3;
  focusOffset: THREE.Vector3;
}

export interface BuiltExhibit {
  root: THREE.Group;
  explodables: THREE.Object3D[];
  animatedFlames: THREE.Object3D[];
  animatedSmoke: THREE.Object3D[];
  partTargets: PartTargetRef[];
  dispose: () => void;
}

export const EXHIBIT_ORDER: ExhibitId[] = [
  "ark",
  "menorah",
  "tabernacle",
  "solomon_temple",
  "noahs_ark",
  "showbread_incense",
  "breastplate",
  "babel",
  "nehushtan",
  "garden_tomb",
];

export const EXHIBIT_CATALOG: Record<ExhibitId, ExhibitMetadata> = {
  ark: {
    id: "ark",
    shortEn: "Ark",
    shortMl: "നിയമപെട്ടകം",
    titleEn: "Ark of the Covenant",
    titleMl: "നിയമപെട്ടകം",
    refEn: "Exodus 25:10–22 · Gold & Acacia",
    refMl: "പുറപ്പാട് 25:10–22 · തങ്കവും കരിങ്ങാലിയും",
    bookSlug: "exodus",
    chapter: 25,
    dimensionsEn: "2.5 × 1.5 × 1.5 Cubits (114 × 68 × 68 cm)",
    dimensionsMl: "2.5 × 1.5 × 1.5 മുഴം (114 × 68 × 68 സെ.മീ)",
    summaryEn:
      "Throne of the Living God inside the Most Holy Place—built from decay-resistant acacia timber overlaid inside and out with pure beaten gold, housing the Covenant Tablets.",
    summaryMl:
      "അതിവിശുദ്ധ സ്ഥലത്ത് സ്ഥിതി ചെയ്ത ദൈവസാന്നിധ്യത്തിന്റെ സിംഹാസനം. അകവും പുറവും തനിത്തങ്കം പൊതിഞ്ഞ കരിങ്ങാലി മരംകൊണ്ടുള്ള പെട്ടകവും കരുണാസനവും.",
    cameraPos: [3.2, 2.25, 3.6],
    cameraTarget: [0, 0.95, 0],
    detailPos: [1.55, 1.85, 1.75],
    detailTarget: [0, 1.45, 0],
    topPos: [0.01, 4.6, 0.45],
    topTarget: [0, 0.9, 0],
    parts: [
      {
        id: "mercy_seat",
        number: 1,
        titleEn: "Mercy Seat & Twin Cherubim",
        titleMl: "കരുണാസനവും കെരൂബുകളും",
        specEn: "Solid Gold Lid · 2.5 × 1.5 Cubits",
        specMl: "തനിത്തങ്ക മൂടി · 2.5 × 1.5 മുഴം",
        descriptionEn:
          "Hammered from one piece of pure gold with two cherubim facing inward, overshadowing the atonement seat where Yahweh spoke from between their wings (Exod 25:22).",
        descriptionMl:
          "ഒറ്റ തങ്കപ്പണിയിൽ തീർത്ത കരുണാസനവും മുഖാമുഖം നോക്കുന്ന രണ്ട് കെരൂബുകളും; ഇവയുടെ മദ്ധ്യേനിന്ന് ദൈവം സംസാരിച്ചു.",
      },
      {
        id: "relics",
        number: 2,
        titleEn: "Tablets, Golden Manna Jar & Staff",
        titleMl: "കല്പനപ്പലകകൾ, മന്നാഭരണി, വടി",
        specEn: "Hebrews 9:4 · Covenant Relics",
        specMl: "എബ്രായർ 9:4 · ഉടമ്പടി സാക്ഷ്യങ്ങൾ",
        descriptionEn:
          "Use the Explode slider to lift the Mercy Seat and reveal the two engraved Decalogue stone tablets, the turned gold pot of wilderness manna, and Aaron’s budding almond rod.",
        descriptionMl:
          "വേർതിരിക്കൽ സ്ലൈഡർ നീക്കി മൂടി ഉയർത്തുമ്പോൾ പത്തു കല്പനകളുടെ രണ്ട് കല്പലകകളും മന്നാ നിറച്ച പൊൻഭരണിയും തളിർത്ത അഹരോന്റെ വടിയും കാണാം.",
      },
      {
        id: "gold_shell",
        number: 3,
        titleEn: "Acacia Frame & Moulded Gold Rim",
        titleMl: "കരിങ്ങാലി പെട്ടകവും തങ്ക അരികും",
        specEn: "Acacia Timber + Pure Gold Overlay",
        specMl: "കരിങ്ങാലി മരം + തങ്കപ്പൊതിപ്പ്",
        descriptionEn:
          "Acacia resisted desert rot and insects, while the inner-and-outer gold plating and royal crown molding (zer) symbolized incorruptible divine glory.",
        descriptionMl:
          "മരുഭൂമിയിൽ ദ്രവിക്കാത്ത കരിങ്ങാലി മരവും അതിനെ പൊതിഞ്ഞ തങ്കവും രാജകീയ കിരീട വക്കും ദൈവിക തേജസ്സിനെ കുറിക്കുന്നു.",
      },
      {
        id: "poles",
        number: 4,
        titleEn: "Cast-Gold Rings & Carrying Staves",
        titleMl: "തങ്ക വളയങ്ങളും തണ്ടുകളും",
        specEn: "4 Corner Rings · 2 Acacia-Gold Poles",
        specMl: "4 മൂല വളയങ്ങൾ · 2 തണ്ടുകൾ",
        descriptionEn:
          "Fitted permanently through four cast-gold foot rings so Levites bore the Ark on their shoulders without touching the sacred chest (Exod 25:15).",
        descriptionMl:
          "പെട്ടകം നേരിട്ട് തൊടാതെ ലേവ്യർ തോളിൽ ചുമക്കുന്നതിനായി നാല് വളയങ്ങളിൽ സ്ഥിരമായി കടത്തിയിരുന്ന തണ്ടുകൾ.",
      },
    ],
  },

  menorah: {
    id: "menorah",
    shortEn: "Menorah",
    shortMl: "വിളക്കുകാൽ",
    titleEn: "Golden Lampstand (Menorah)",
    titleMl: "സ്വർണ്ണ വിളക്കുകാൽ (മെനോറ)",
    refEn: "Exodus 25:31–40 · Pure Beaten Gold",
    refMl: "പുറപ്പാട് 25:31–40 · അടിച്ച തങ്കം",
    bookSlug: "exodus",
    chapter: 25,
    dimensionsEn: "7 Lamps · 1 Talent of Pure Gold (~34 kg)",
    dimensionsMl: "7 വിളക്കുകൾ · 1 താലന്ത് തങ്കം (~34 കി.ഗ്രാം)",
    summaryEn:
      "Hand-beaten from a single talent of pure gold into a stylized flowering almond tree—casting perpetual warm light across the windowless Holy Place.",
    summaryMl:
      "ഒറ്റ താലന്ത് തനിത്തങ്കം അടിച്ചുണ്ടാക്കിയ ഏഴ് ശാഖകളുള്ള വിളക്കുകാൽ. ബദാം പൂക്കളുടെ രൂപത്തിൽ തീർത്ത ഇത് വിശുദ്ധ സ്ഥലത്തെ പ്രകാശിപ്പിച്ചു.",
    cameraPos: [0.65, 2.05, 5.05],
    cameraTarget: [0, 1.5, 0],
    detailPos: [0.25, 2.55, 1.9],
    detailTarget: [0, 2.25, 0],
    topPos: [0.01, 4.8, 0.5],
    topTarget: [0, 1.5, 0],
    parts: [
      {
        id: "lamps",
        number: 1,
        titleEn: "Seven Pure-Oil Sanctuary Lamps",
        titleMl: "ഏഴ് ഒലിവെണ്ണ വിളക്കുകൾ",
        specEn: "Exod 27:20 · Pure Pressed Olive Oil",
        specMl: "പുറപ്പാട് 27:20 · ശുദ്ധ ഒലിവെണ്ണ",
        descriptionEn:
          "Seven gold oil cups aligned across one level crown, trimmed daily by the High Priest to burn continuously before the Veil as an emblem of perfect divine light.",
        descriptionMl:
          "ശുദ്ധമായ ഒലിവെണ്ണ നിറച്ച് മഹാപുരോഹിതൻ നിത്യവും ഒരുക്കിയിരുന്ന ഏഴ് വിളക്കുകൾ ദൈവത്തിന്റെ പൂർണ്ണ വെളിച്ചത്തെ കുറിക്കുന്നു.",
      },
      {
        id: "branches",
        number: 2,
        titleEn: "Six Curved Floral Branches",
        titleMl: "ആറ് വളഞ്ഞ ശാഖകൾ",
        specEn: "3 Left + 3 Right · Almond Blossom Cups",
        specMl: "ഇരുവശത്തും 3 വീതം ശാഖകൾ",
        descriptionEn:
          "Three pairs of symmetrical tubular branches arc upward from the central shaft, each accented with three almond-blossom calyxes, knops, and petals.",
        descriptionMl:
          "നടുത്തണ്ടിൽ നിന്ന് ഇരുവശത്തേക്കും ഉയരുന്ന മൂന്ന് ജോഡി ശാഖകളിൽ ബദാം പൂക്കളും മുകുളങ്ങളും കൊത്തിവെച്ചിരിക്കുന്നു.",
      },
      {
        id: "stem",
        number: 3,
        titleEn: "Central Fluted Shaft & Calyx Knops",
        titleMl: "നടുത്തണ്ടും മുകുളങ്ങളും",
        specEn: "4 Almond Blossoms Along Main Trunk",
        specMl: "4 ബദാം പൂക്കൾ അടങ്ങിയ നടുത്തണ്ട്",
        descriptionEn:
          "Acts as the central living trunk anchoring all six branches, mirroring the Tree of Life in Eden (Exod 25:34).",
        descriptionMl:
          "എല്ലാ ശാഖകളെയും താങ്ങുന്ന നടുത്തണ്ട് ഏദെൻ തോട്ടത്തിലെ ജീവവൃക്ഷത്തെ ഓർമ്മിപ്പിക്കുന്നു.",
      },
      {
        id: "base",
        number: 4,
        titleEn: "Three-Tier Beaten Gold Foot",
        titleMl: "മൂന്ന് തട്ടുള്ള തങ്ക പീഠം",
        specEn: "Single-Talent Hammered Stability Base",
        specMl: "ഒറ്റ താലന്ത് സ്വർണ്ണ അടിത്തറ",
        descriptionEn:
          "Stepped fluted pedestal engineered to balance a heavy ~34 kg gold candelabrum securely on the sanctuary floor.",
        descriptionMl:
          "ഏകദേശം 34 കിലോഗ്രാം ഭാരമുള്ള സ്വർണ്ണ വിളക്കുകാൽ ഉറപ്പോടെ നിൽക്കാൻ നിർമ്മിച്ച പീഠം.",
      },
    ],
  },

  tabernacle: {
    id: "tabernacle",
    shortEn: "Tabernacle",
    shortMl: "കൂടാരം",
    titleEn: "Tabernacle Sanctuary Courtyard",
    titleMl: "സമാഗമന കൂടാരവും പ്രാകാരവും",
    refEn: "Exodus 26–27 · 100 × 50 Cubits",
    refMl: "പുറപ്പാട് 26–27 · 100 × 50 മുഴം",
    bookSlug: "exodus",
    chapter: 26,
    dimensionsEn: "45.7 × 22.9 m Courtyard · Holy & Most Holy Place",
    dimensionsMl: "45.7 × 22.9 മീ പ്രാകാരം · വിശുദ്ധവും അതിവിശുദ്ധവും",
    summaryEn:
      "Israel’s portable desert sanctuary organized in concentric zones of sacred approach—moving westward from the Brazen Altar through the Laver into the Holy and Most Holy Place.",
    summaryMl:
      "മരുഭൂമിയിലൂടെ കൊണ്ടുനടന്ന ദൈവാലയം. കിഴക്കൻ വാതിലിൽ നിന്ന് യാഗപീഠവും ക്ഷാളനപാത്രവും കടന്ന് വിശുദ്ധവും അതിവിശുദ്ധവുമായ സ്ഥലത്തേക്ക് നീങ്ങുന്ന ഘടന.",
    cameraPos: [7.8, 5.2, 8.6],
    cameraTarget: [0, 0.85, 0],
    detailPos: [2.8, 2.1, 3.6],
    detailTarget: [0, 0.9, -1.2],
    topPos: [0.01, 13.0, 0.6],
    topTarget: [0, 0.5, 0],
    parts: [
      {
        id: "brazen_altar",
        number: 1,
        titleEn: "Brazen Altar of Burnt Offering",
        titleMl: "പിച്ചള യാഗപീഠം",
        specEn: "Exod 27:1–8 · 5 × 5 × 3 Cubits",
        specMl: "പുറപ്പാട് 27:1–8 · 5 × 5 × 3 മുഴം",
        descriptionEn:
          "First station inside the single East Gate. Hollow acacia boards sheathed in bronze with four corner horns where substitutionary atonement sacrifices burned continually.",
        descriptionMl:
          "കിഴക്കൻ പ്രവേശന കവാടത്തിലുള്ള ആദ്യ പീഠം. നാല് കൊമ്പുകളുള്ള ഈ പിച്ചള യാഗപീഠത്തിൽ നിരന്തരം യാഗങ്ങൾ അർപ്പിക്കപ്പെട്ടു.",
      },
      {
        id: "bronze_laver",
        number: 2,
        titleEn: "Purification Bronze Laver",
        titleMl: "പിച്ചള ക്ഷാളനപാത്രം",
        specEn: "Exod 30:18 · Cast from Bronze Mirrors",
        specMl: "പുറപ്പാട് 30:18 · പിച്ചള കണ്ണാടികളിൽ നിന്ന്",
        descriptionEn:
          "Positioned directly between the Altar and Sanctuary Tent, filled with fresh water for priestly hand-and-foot washing before ministering inside.",
        descriptionMl:
          "യാഗപീഠത്തിനും കൂടാരത്തിനും മദ്ധ്യേ പുരോഹിതന്മാർ കൈകാലുകൾ കഴുകി ശുദ്ധീകരിക്കുന്നതിനായി സ്ഥാപിച്ച ജലപാത്രം.",
      },
      {
        id: "tent_roof",
        number: 3,
        titleEn: "Four-Layer Tent & Holy Chambers",
        titleMl: "നാല് ആവരണമുള്ള കൂടാരം",
        specEn: "30 × 10 × 10 Cubits · Liftable Roof",
        specMl: "30 × 10 × 10 മുഴം · വേർതിരിക്കാവുന്ന മേൽക്കൂര",
        descriptionEn:
          "Slide Explode open to lift the embroidered linen & animal-hide roof and inspect the Holy Place (Menorah & Showbread) separated by the Veil from the Ark inside the Most Holy Place.",
        descriptionMl:
          "വേർതിരിക്കൽ സ്ലൈഡർ ഉപയോഗിച്ച് മേൽക്കൂര ഉയർത്തുമ്പോൾ വിശുദ്ധ സ്ഥലത്തെ വിളക്കുകാലും മേശയും അതിവിശുദ്ധ സ്ഥലത്തെ നിയമപെട്ടകവും കാണാം.",
      },
      {
        id: "courtyard_posts",
        number: 4,
        titleEn: "60 Linen Posts & East Gate Veil",
        titleMl: "പ്രാകാര തൂണുകളും കിഴക്കൻ തിരശ്ശീലയും",
        specEn: "Bronze Sockets · Silver Capitals",
        specMl: "പിച്ചള ചുവടുകൾ · വെള്ളി മകുടങ്ങൾ",
        descriptionEn:
          "Fine twisted white linen hangings suspended from silver-capped acacia pillars set in heavy bronze bases, welcoming worshippers only through the single woven East Gate.",
        descriptionMl:
          "പിച്ചള ചുവടുകളിലും വെള്ളി മകുടങ്ങളിലും ഉറപ്പിച്ച തൂണുകളും വെളുത്ത തുണി മറയും കിഴക്കുവശത്തെ ഏക കവാടവും.",
      },
    ],
  },

  solomon_temple: {
    id: "solomon_temple",
    shortEn: "Temple",
    shortMl: "ശലോമോൻ മന്ദിരം",
    titleEn: "Solomon’s Temple (First Temple)",
    titleMl: "ശലോമോന്റെ യെരൂശലേം ദൈവാലയം",
    refEn: "1 Kings 6–7 · Limestone, Cedar & Gold",
    refMl: "1 രാജാക്കന്മാർ 6–7 · ചുണ്ണാമ്പുകല്ല്, ദേവദാരു, തങ്കം",
    bookSlug: "1-kings",
    chapter: 6,
    dimensionsEn: "60 × 20 × 30 Cubits · Doubled Tabernacle Scale",
    dimensionsMl: "60 × 20 × 30 മുഴം · കൂടാരത്തിന്റെ ഇരട്ടി അളവ്",
    summaryEn:
      "Constructed silently on Mount Moriah from pre-dressed Jerusalem ashlar stone and Lebanese cedar—featuring twin bronze pillars Jachin & Boaz, the Molten Sea on twelve oxen, and twin towering olivewood cherubim.",
    summaryMl:
      "മോറിയാ മലയിൽ ചെത്തിയ കല്ലുകളും ദേവദാരുവും സ്വർണ്ണവും കൊണ്ട് പണിത പ്രഥമ ദൈവാലയം. യാഖീൻ-ബോവസ് തൂണുകളും 12 കാളകളുടെ പുറത്തുള്ള ചെമ്പുകടലും ഇതിന്റെ സവിശേഷതകളാണ്.",
    cameraPos: [10.8, 6.6, 12.2],
    cameraTarget: [0.75, 1.15, 0.25],
    detailPos: [3.2, 2.2, 4.6],
    detailTarget: [0.8, 1.1, 0],
    topPos: [0.01, 13.5, 0.7],
    topTarget: [0, 0.8, 0],
    parts: [
      {
        id: "molten_sea",
        number: 1,
        titleEn: "Molten Sea on Twelve Bronze Oxen",
        titleMl: "പന്ത്രണ്ട് കാളകളിന്മേൽ ചെമ്പുകടൽ",
        specEn: "1 Kings 7:23–26 · 10 Cubits Wide (~2,000 Baths)",
        specMl: "1 രാജാക്കന്മാർ 7:23–26 · 10 മുഴം വ്യാസം",
        descriptionEn:
          "Massive cast-bronze purification basin rimmed like a blooming lily, resting on twelve bronze oxen grouped in threes facing north, south, east, and west.",
        descriptionMl:
          "ലില്ലിപ്പൂവിന്റെ വക്ക് പോലെ വാർത്തതും നാല് ദിക്കുകളിലേക്ക് തിരിഞ്ഞുനിൽക്കുന്ന 12 ചെമ്പുകാളകളുടെ പുറത്തുറപ്പിച്ചതുമായ മഹാ ജലസംഭരണി.",
      },
      {
        id: "jachin_boaz",
        number: 2,
        titleEn: "Twin Bronze Pillars: Jachin & Boaz",
        titleMl: "യാഖീൻ, ബോവസ് ചെമ്പുതൂണുകൾ",
        specEn: "1 Kings 7:15–22 · 18 + 5 Cubit Lily Capitals",
        specMl: "1 രാജാക്കന്മാർ 7:15–22 · 18 മുഴം ഉയരം",
        descriptionEn:
          "Free-standing 18-cubit cast-bronze columns flanking the Temple Porch, crowned with sculpted lotus-lily capitals and rings of bronze pomegranates—named ‘He Establishes’ and ‘In Him Is Strength’.",
        descriptionMl:
          "‘അവൻ സ്ഥാപിക്കുന്നു’ (യാഖീൻ), ‘അവനിൽ ബലം’ (ബോവസ്) എന്നിങ്ങനെ പേരുള്ള താമര മകുടങ്ങളോടുകൂടിയ ഇരട്ട ചെമ്പുതൂണുകൾ.",
      },
      {
        id: "temple_roof",
        number: 3,
        titleEn: "Cedar Coffered Roof & Upper Chambers",
        titleMl: "ദേവദാരു മേൽക്കൂരയും അലങ്കാരങ്ങളും",
        specEn: "Liftable Timber Deck · Gold-Overlaid Beams",
        specMl: "വേർതിരിക്കാവുന്ന ദേവദാരു മേൽക്കൂര",
        descriptionEn:
          "Use the Explode slider to raise the Lebanese cedar roof assembly and reveal the golden interior chambers illuminated by splayed clerestory windows.",
        descriptionMl:
          "വേർതിരിക്കൽ സ്ലൈഡർ നീക്കുമ്പോൾ ദേവദാരു മേൽക്കൂര ഉയർന്ന് അകത്തെ സ്വർണ്ണാലങ്കാരങ്ങൾ തെളിയും.",
      },
      {
        id: "inner_sanctum",
        number: 4,
        titleEn: "Holy Place & Olivewood Cherubim (Debir)",
        titleMl: "വിശുദ്ധ സ്ഥലവും ഒലിവുമര കെരൂബുകളും",
        specEn: "10 Lampstands · Incense Altar · 10-Cubit Cherubim",
        specMl: "10 വിളക്കുകാലുകൾ · വലിയ കെരൂബുകൾ",
        descriptionEn:
          "Inside the cedar-and-gold Holy Place stand ten lampstands and the incense altar; behind the golden doors in the inner cube, twin giant olivewood-and-gold cherubim spread their wings above the Ark.",
        descriptionMl:
          "വിശുദ്ധ സ്ഥലത്തെ പത്ത് വിളക്കുകാലുകളും ധൂപപീഠവും, അതിവിശുദ്ധ സ്ഥലത്ത് നിയമപെട്ടകത്തെ തണലേകുന്ന കൂറ്റൻ ഒലിവുമര കെരൂബുകളും.",
      },
    ],
  },

  noahs_ark: {
    id: "noahs_ark",
    shortEn: "Noah’s Ark",
    shortMl: "നോഹയുടെ പെട്ടകം",
    titleEn: "Noah’s Ark Vessel",
    titleMl: "നോഹയുടെ പെട്ടകം (ഗോഫർ മരക്കപ്പൽ)",
    refEn: "Genesis 6:14–16 · 300 × 50 × 30 Cubits",
    refMl: "ഉല്പത്തി 6:14–16 · 300 × 50 × 30 മുഴം",
    bookSlug: "genesis",
    chapter: 6,
    dimensionsEn: "137 × 22.9 × 13.7 m · 6:1 Marine Stability Ratio",
    dimensionsMl: "137 × 22.9 × 13.7 മീ · 3 തട്ടുള്ള ജലയാനം",
    summaryEn:
      "Massive three-decked gopher-wood barge waterproofed inside and out with pitch, engineered at a natural 6:1 length-to-beam naval proportion with a continuous upper skylight band (Tsohar).",
    summaryMl:
      "അകവും പുറവും കീലു തേച്ച് ഉറപ്പിച്ച ഗോഫർ മരത്താലുള്ള 3 തട്ടുള്ള ബൃഹത്തായ പെട്ടകം. കപ്പൽ നിർമ്മാണത്തിൽ മികച്ച സ്ഥിരത നൽകുന്ന 6:1 അനുപാതത്തിൽ നിർമ്മിതം.",
    cameraPos: [7.6, 4.4, 8.2],
    cameraTarget: [0, 1.0, 0],
    detailPos: [2.8, 2.3, 4.2],
    detailTarget: [0, 1.3, 0],
    topPos: [0.01, 11.8, 0.7],
    topTarget: [0, 0.8, 0],
    parts: [
      {
        id: "tsohar_roof",
        number: 1,
        titleEn: "1-Cubit Skylight Band (Tsohar) & Roof",
        titleMl: "ഒരു മുഴം വെളിച്ചപ്പഴുതും (ത്സോഹർ) മേൽക്കൂരയും",
        specEn: "Gen 6:16 · Continuous Upper Ventilation",
        specMl: "ഉല്പത്തി 6:16 · വായുസഞ്ചാരവും പ്രകാശവും",
        descriptionEn:
          "A continuous 1-cubit translucent clerestory opening wrapped beneath the pitched timber roof eaves—allowing light and cross-ventilation while shedding torrential rain.",
        descriptionMl:
          "മേൽക്കൂരയ്ക്ക് താഴെയായി ഒരു മുഴം ഉയരത്തിൽ ചുറ്റും വിട്ടിരുന്ന വെളിച്ചവും വായുസഞ്ചാരവും നൽകുന്ന തുറന്ന ഭാഗം.",
      },
      {
        id: "three_decks",
        number: 2,
        titleEn: "Three Internal Timber Decks",
        titleMl: "മൂന്ന് ആന്തരിക തട്ടുകൾ",
        specEn: "Gen 6:16 · Lower, Middle & Upper Decks",
        specMl: "താഴത്തേതും നടുവിലത്തേതും മേലത്തേതുമായ തട്ടുകൾ",
        descriptionEn:
          "Slide Explode to separate the vessel cleanly into its three structural timber levels—providing nearly 100,000 square feet of deck area reinforced by cedar stanchions.",
        descriptionMl:
          "വേർതിരിക്കൽ സ്ലൈഡർ നീക്കുമ്പോൾ പെട്ടകത്തിന്റെ മൂന്ന് നിലകളും താങ്ങുതൂണുകളും വ്യക്തമായി വേർതിരിഞ്ഞു കാണാം.",
      },
      {
        id: "interior_rooms",
        number: 3,
        titleEn: "Animal Stalls & Food Provision Bays",
        titleMl: "മൃഗശാലകളും ഭക്ഷ്യശേഖരണ അറകളും",
        specEn: "Gen 6:14, 21 · ‘Qinnim’ Compartments",
        specMl: "ഉല്പത്തി 6:14 · ‘കിന്നിം’ അറകൾ",
        descriptionEn:
          "Built-in timber partitions (‘nests’ / rooms) braced the hull structurally while housing living pairs, dry grain granaries, and fresh water stores.",
        descriptionMl:
          "കപ്പലിന്റെ ഉറപ്പിനും ജീവജാലങ്ങളെയും ഭക്ഷ്യധാന്യങ്ങളെയും പാർപ്പിക്കുന്നതിനുമായി നിർമ്മിച്ച തടി അറകൾ.",
      },
      {
        id: "ark_hull",
        number: 4,
        titleEn: "Pitched Gopher-Wood Hull & Side Door",
        titleMl: "കീലു തേച്ച പുറംതൊലിയും വാതിലും",
        specEn: "Gen 6:14, 16 · Waterproof Bitumen Pitch",
        specMl: "വെള്ളം കടക്കാത്ത കീല് തേപ്പ് & പാർശ്വവാതിൽ",
        descriptionEn:
          "Heavy external ribs and pitch-sealed gopher-wood planks formed a resilient flat-bottomed barge hull entered through a single broad lower side door.",
        descriptionMl:
          "പുറമേ കട്ടിയുള്ള മരപ്പാളികളും കീലും (ടാർ) തേച്ച് വെള്ളം കടക്കാത്ത വിധം ബലപ്പെടുത്തിയ ശരീരവും ഒരൊറ്റ പ്രവേശന വാതിലും.",
      },
    ],
  },

  showbread_incense: {
    id: "showbread_incense",
    shortEn: "Holy Place",
    shortMl: "കാഴ്ചയപ്പവും ധൂപവും",
    titleEn: "Table of Showbread & Incense Altar",
    titleMl: "കാഴ്ചയപ്പമേശയും സുവർണ്ണ ധൂപപീഠവും",
    refEn: "Exodus 25:23–30 & 30:1–10 · Holy Place",
    refMl: "പുറപ്പാട് 25:23–30 & 30:1–10 · വിശുദ്ധ സ്ഥലം",
    bookSlug: "exodus",
    chapter: 30,
    dimensionsEn: "Table 2×1×1.5 Cubits · Altar 1×1×2 Cubits",
    dimensionsMl: "മേശ 2×1×1.5 മുഴം · ധൂപപീഠം 1×1×2 മുഴം",
    summaryEn:
      "Twin golden furnishings standing before the Inner Veil in the Holy Place: twelve loaves of Presence renewed every Sabbath and perpetual sweet incense rising before Yahweh.",
    summaryMl:
      "വിശുദ്ധ സ്ഥലത്ത് തിരശ്ശീലയ്ക്ക് മുമ്പിലായി സ്ഥിതി ചെയ്തിരുന്ന ഇരട്ട ഉപകരണങ്ങൾ—ഇസ്രായേലിന്റെ 12 ഗോത്രങ്ങളെ പ്രതിനിധീകരിക്കുന്ന കാഴ്ചയപ്പവും നിത്യപ്രാർത്ഥനയുടെ പ്രതീകമായ ധൂപപീഠവും.",
    cameraPos: [3.35, 2.2, 3.75],
    cameraTarget: [0.1, 0.95, 0],
    detailPos: [1.65, 1.95, 2.05],
    detailTarget: [0.85, 1.25, 0],
    topPos: [0.01, 5.4, 0.55],
    topTarget: [0, 0.8, 0],
    parts: [
      {
        id: "twelve_loaves",
        number: 1,
        titleEn: "12 Showbread Loaves & Frankincense",
        titleMl: "12 കാഴ്ചയപ്പങ്ങളും കുന്തുരുക്ക കലശങ്ങളും",
        specEn: "Lev 24:5–9 · 2 Stacks of 6 Unleavened Loaves",
        specMl: "ലേവ്യർ 24:5–9 · 6 വീതമുള്ള 2 നിര അപ്പം",
        descriptionEn:
          "Twelve freshly baked loaves representing Israel’s twelve tribes arranged weekly on pure gold, crowned with two gold bowls of fragrant frankincense and libation vessels.",
        descriptionMl:
          "ഓരോ ശബ്ബത്തിലും പുതുക്കി വെച്ചിരുന്ന ഇസ്രായേലിന്റെ 12 ഗോത്രങ്ങളെ കുറിക്കുന്ന 12 അപ്പങ്ങളും സ്വർണ്ണ കുന്തുരുക്ക പാത്രങ്ങളും.",
      },
      {
        id: "showbread_table",
        number: 2,
        titleEn: "Acacia & Gold Table of Presence",
        titleMl: "തങ്കം പൊതിഞ്ഞ കാഴ്ചയപ്പ മേശ",
        specEn: "Exod 25:23–28 · Double Gold Crown Rim",
        specMl: "പുറപ്പാട് 25:23–28 · ഇരട്ട തങ്കവക്കുള്ള മേശ",
        descriptionEn:
          "Overlaid in pure brushed gold with a raised protective handbreadth border, moulded crown molding (zer), corner rings, and carrying poles.",
        descriptionMl:
          "അപ്പം വീഴാതെ കാക്കുന്ന ഒരു ചാൺ വീതിയുള്ള വക്കും സ്വർണ്ണ കിരീട അലങ്കാരവും ചുമക്കാനുള്ള തണ്ടുകളുമുള്ള മേശ.",
      },
      {
        id: "incense_altar",
        number: 3,
        titleEn: "Golden Altar of Sweet Incense",
        titleMl: "സുവർണ്ണ ധൂപപീഠം",
        specEn: "Exod 30:1–6 · Acacia Core + Gold Crown",
        specMl: "പുറപ്പാട് 30:1–6 · 4 കൊമ്പുകളുള്ള സ്വർണ്ണ പീഠം",
        descriptionEn:
          "Tall square horned altar standing closest to the Veil. Explode to separate the hammered gold sheathing from its inner acacia timber core.",
        descriptionMl:
          "അതിവിശുദ്ധ സ്ഥലത്തിന്റെ തിരശ്ശീലയ്ക്ക് തൊട്ടുമുന്നിൽ നിന്നിരുന്ന നാല് കൊമ്പുകളോടുകൂടിയ സ്വർണ്ണ ധൂപപീഠം.",
      },
      {
        id: "incense_plumes",
        number: 4,
        titleEn: "Living Coals & Ascending Incense",
        titleMl: "തീക്കനലും ഉയരുന്ന ധൂപപുകയും",
        specEn: "Ps 141:2 · Morning & Evening Intercession",
        specMl: "സങ്കീർത്തനം 141:2 · നിത്യപ്രാർത്ഥനയുടെ പ്രതീകം",
        descriptionEn:
          "Glowing coals carried from the Brazen Altar burned sacred compounded spice morning and evening—a living image of continual prayer ascending to heaven.",
        descriptionMl:
          "യാഗപീഠത്തിലെ തീക്കനലിൽ രാവിലെയും വൈകുന്നേരവും പുകച്ച സുഗന്ധധൂപം പ്രാർത്ഥനയുടെ പ്രതീകമായി മുകളിലേക്കുയരുന്നു.",
      },
    ],
  },

  breastplate: {
    id: "breastplate",
    shortEn: "Breastplate",
    shortMl: "മാറുപതക്കം",
    titleEn: "High Priest’s Breastplate (Hoshen) & Ephod",
    titleMl: "മഹാപുരോഹിതന്റെ മാറുപതക്കവും എഫോദും",
    refEn: "Exodus 28:15–30 · 12 Tribal Gemstones",
    refMl: "പുറപ്പാട് 28:15–30 · 12 ഗോത്ര രത്നങ്ങൾ",
    bookSlug: "exodus",
    chapter: 28,
    dimensionsEn: "1 × 1 Span Square (23 × 23 cm) · 4×3 Gold Bezels",
    dimensionsMl: "ഒരു ചാൺ സമചതുരം · 12 സ്വർണ്ണ കള്ളികൾ",
    summaryEn:
      "The sacred Breastplate of Judgment worn over the High Priest’s heart—embedding twelve precious faceted gemstones engraved with the tribes of Israel into a gold-and-purple ephod.",
    summaryMl:
      "മഹാപുരോഹിതൻ ഹൃദയത്തിന്മേൽ ധരിച്ചിരുന്ന ന്യായവിധിയുടെ മാറുപതക്കം. ഇസ്രായേലിന്റെ 12 ഗോത്രങ്ങളുടെ പേര് കൊത്തിയ 12 വിലയേറിയ രത്നങ്ങൾ ഇതിൽ പതിച്ചിരിക്കുന്നു.",
    cameraPos: [0.3, 1.85, 3.25],
    cameraTarget: [0, 1.32, 0],
    detailPos: [0.1, 1.48, 1.45],
    detailTarget: [0, 1.42, 0.25],
    topPos: [0.01, 3.8, 0.85],
    topTarget: [0, 1.3, 0],
    parts: [
      {
        id: "gemstones_12",
        number: 1,
        titleEn: "Twelve Engraved Tribal Gemstones",
        titleMl: "പന്ത്രണ്ട് ഗോത്ര രത്നക്കല്ലുകൾ",
        specEn: "Exod 28:17–20 · 4 Rows × 3 Gold Filigree Settings",
        specMl: "പുറപ്പാട് 28:17–20 · 4 നിരകളിൽ 12 രത്നങ്ങൾ",
        descriptionEn:
          "Sardius, Topaz, Emerald, Turquoise, Sapphire, Diamond, Jacinth, Agate, Amethyst, Beryl, Onyx, and Jasper—bearing all twelve tribes continually over the priest’s heart.",
        descriptionMl:
          "മാണിക്യം, പുഷ്യരാഗം, മരതകം, നീലക്കല്ല് തുടങ്ങി 4 നിരകളിൽ 3 വീതം പതിച്ച 12 വിശിഷ്ട രത്നക്കല്ലുകൾ.",
      },
      {
        id: "urim_thummim",
        number: 2,
        titleEn: "Urim & Thummim Sacred Pouch",
        titleMl: "ഊരീമും തുമ്മീമും അറ",
        specEn: "Exod 28:30 · ‘Lights & Perfections’",
        specMl: "പുറപ്പാട് 28:30 · ദൈവിക അരുളപ്പാട്",
        descriptionEn:
          "Use the Explode slider to slide the folded double-linen pouch forward, revealing the dark & light consecrated stones used to discern divine guidance.",
        descriptionMl:
          "വേർതിരിക്കൽ സ്ലൈഡർ നീക്കുമ്പോൾ മാറുപതക്കത്തിന്റെ ഇരട്ട അറയ്ക്കുള്ളിൽ സൂക്ഷിച്ചിരുന്ന ഊരീം, തുമ്മീം കല്ലുകൾ കാണാം.",
      },
      {
        id: "onyx_shoulders",
        number: 3,
        titleEn: "Engraved Onyx Stones & Gold Chains",
        titleMl: "തോളിലെ ഗോമേദക കല്ലുകളും തങ്കച്ചങ്ങലകളും",
        specEn: "Exod 28:9–14 · 6 Tribes Per Shoulder",
        specMl: "പുറപ്പാട് 28:9–14 · 6 ഗോത്രങ്ങൾ വീതം",
        descriptionEn:
          "Two engraved black onyx stones mounted in braided gold shoulder sockets, linked by twisted golden cord chains directly to the Breastplate’s upper rings.",
        descriptionMl:
          "ആറ് ഗോത്രങ്ങളുടെ വീതം പേരുകൾ കൊത്തി തോളുകളിൽ വെച്ച ഗോമേദക കല്ലുകളും അവയെ മാറുപതക്കവുമായി ബന്ധിപ്പിക്കുന്ന സ്വർണ്ണച്ചങ്ങലകളും.",
      },
      {
        id: "ephod_robe",
        number: 4,
        titleEn: "Woven Gold, Blue & Scarlet Ephod",
        titleMl: "പൊന്നും നീലയും രക്താംബരവും ചേർത്ത എഫോദ്",
        specEn: "Exod 28:6–8 · Fine Twined Linen + Beaten Gold Thread",
        specMl: "പുറപ്പാട് 28:6–8 · സ്വർണ്ണനൂൽ നെയ്ത്ത്",
        descriptionEn:
          "Hand-loomed from hammered gold threads spun alongside royal blue, Tyrian purple, scarlet wool, and bleached linen, secured by a matching woven girdle.",
        descriptionMl:
          "നേരിയ ചണനൂലും സ്വർണ്ണനൂലും നീല-ധൂമ്ര-ചെമപ്പ് നൂലുകളും ചേർത്തു നെയ്ത വിശുദ്ധ എഫോദും അരപ്പട്ടയും.",
      },
    ],
  },

  babel: {
    id: "babel",
    shortEn: "Babel",
    shortMl: "ബാബേൽ ഗോപുരം",
    titleEn: "Tower of Babel (Shinar Ziggurat)",
    titleMl: "ബാബേൽ ഗോപുരം (ശിനാർ സമഭൂമി)",
    refEn: "Genesis 11:1–9 · Kiln-Fired Brick & Bitumen",
    refMl: "ഉല്പത്തി 11:1–9 · ചുട്ട ഇഷ്ടികയും കീലും",
    bookSlug: "genesis",
    chapter: 11,
    dimensionsEn: "7 Stepped Mesopotamian Tiers · Baked Brick & Asphalt",
    dimensionsMl: "7 തട്ടുകളുള്ള മെസൊപ്പൊട്ടാമിയൻ ഗോപുരം",
    summaryEn:
      "Monumental Mesopotamian stepped ziggurat constructed in the plain of Shinar using kiln-fired bricks bound with waterproof bitumen mortar—halted unfinished when languages were confused.",
    summaryMl:
      "ശിനാർ സമഭൂമിയിൽ കല്ലിനു പകരം ചുട്ട ഇഷ്ടികയും കുമ്മായത്തിനു പകരം കീലും ഉപയോഗിച്ച് പണിതുയർത്തിയതും ഭാഷാഭേദത്താൽ അപൂർണ്ണമായി നിന്നതുമായ ഗോപുരം.",
    cameraPos: [8.6, 5.4, 9.6],
    cameraTarget: [0, 1.35, 0],
    detailPos: [2.4, 2.8, 3.8],
    detailTarget: [0, 2.2, 0],
    topPos: [0.01, 10.2, 0.7],
    topTarget: [0, 1.0, 0],
    parts: [
      {
        id: "ziggurat_tiers",
        number: 1,
        titleEn: "Stepped Baked-Brick Terraces",
        titleMl: "ചുട്ട ഇഷ്ടിക തട്ടുകൾ",
        specEn: "Gen 11:3 · Kiln-Fired Clay & Pilaster Buttresses",
        specMl: "ഉല്പത്തി 11:3 · ചുട്ട ഇഷ്ടിക മതിലുകൾ",
        descriptionEn:
          "Receding concentric brick terraces reinforced with rhythmic vertical buttress pilasters, channeling weight safely inward across seven ascending stages.",
        descriptionMl:
          "ചുട്ടെടുത്ത ഇഷ്ടികകൾ അടുക്കി, ഭാരം താങ്ങുന്നതിനായി തൂണുകളോടെ പണിതുയർത്തിയ തട്ടുകളുള്ള ഗോപുര ഘടന.",
      },
      {
        id: "grand_staircase",
        number: 2,
        titleEn: "Triple Processional Stairways",
        titleMl: "ത്രിമുഖ പടവുകളും പ്രവേശന കവാടവും",
        specEn: "Central Axial Ramp + Flanking Staircases",
        specMl: "മദ്ധ്യ പടവുകളും ഇരുവശത്തെ പാതകളും",
        descriptionEn:
          "Three converging monumental stairways ascend the lower facades to a fortified landing gate leading upward toward the summit platform.",
        descriptionMl:
          "ഗോപുരത്തിന്റെ മുൻവശത്തു നിന്ന് മുകൾത്തട്ടിലേക്ക് കയറുന്ന മൂന്ന് പ്രധാന പടവുകളുടെ സംഗമസ്ഥാനം.",
      },
      {
        id: "unfinished_crown",
        number: 3,
        titleEn: "Unfinished Summit & Timber Cranes",
        titleMl: "അപൂർണ്ണമായ മുകൾത്തട്ടും തടി ക്രെയിനുകളും",
        specEn: "Gen 11:8 · Abrupt Construction Halt",
        specMl: "ഉല്പത്തി 11:8 · നിർമ്മാണം നിലച്ച മുകൾഭാഗം",
        descriptionEn:
          "Half-laid upper shrine masonry, stacked brick pallets, and cedar hoist cranes stand arrested mid-build—marking the dispersion across the earth.",
        descriptionMl:
          "പണിതീരാത്ത മുകളിലത്തെ മതിലുകളും അടുക്കിവെച്ച ഇഷ്ടികകളും നിർമ്മാണം പാതിവഴിയിൽ നിലച്ചതിന്റെ അടയാളങ്ങളാണ്.",
      },
      {
        id: "bitumen_core",
        number: 4,
        titleEn: "Sun-Dried Core & Bitumen Mortar",
        titleMl: "ഉള്ളിലെ കീൽ (ബിറ്റുമെൻ) അകക്കാമ്പ്",
        specEn: "Gen 11:3 · ‘Slime for Mortar’ (Asphalt)",
        specMl: "കുമ്മായത്തിനു പകരം ഉപയോഗിച്ച കീൽ",
        descriptionEn:
          "Slide Explode to separate the baked-brick outer shell and reveal the dark waterproof bitumen-bound core underneath.",
        descriptionMl:
          "വേർതിരിക്കൽ സ്ലൈഡർ നീക്കുമ്പോൾ പുറം ഇഷ്ടികകൾ മാറി ഉള്ളിലെ കീലു ചേർത്ത അകക്കാമ്പ് വ്യക്തമായി കാണാം.",
      },
    ],
  },

  nehushtan: {
    id: "nehushtan",
    shortEn: "Serpent",
    shortMl: "താമ്രസർപ്പം",
    titleEn: "Brazen Serpent Standard (Nehushtan)",
    titleMl: "മോശെയുടെ താമ്രസർപ്പവും കൊടിമരവും",
    refEn: "Numbers 21:4–9 & John 3:14 · Cast Bronze",
    refMl: "സംഖ്യാപുസ്തകം 21:4–9 & യോഹന്നാൻ 3:14",
    bookSlug: "numbers",
    chapter: 21,
    dimensionsEn: "Wilderness Standard Pole · Helical Hammered Bronze",
    dimensionsMl: "മരുഭൂമിയിലെ ഉയർത്തിയ കൊടിമരവും താമ്രസർപ്പവും",
    summaryEn:
      "Elevated in the Sinai wilderness so every bitten Israelite who looked up in faith lived—a bronze serpent coiled around a tall standard pole, later cited by Jesus as a sign of the Cross.",
    summaryMl:
      "മരുഭൂമിയിൽ സർപ്പദംശനമേറ്റവർ വിശ്വാസത്തോടെ നോക്കി സൗഖ്യം പ്രാപിക്കുവാൻ മോശെ കൊടിമരത്തിന്മേൽ ഉയർത്തിയ താമ്രസർപ്പം.",
    cameraPos: [3.2, 2.35, 4.35],
    cameraTarget: [0, 1.65, 0],
    detailPos: [1.1, 2.3, 1.65],
    detailTarget: [0, 2.05, 0],
    topPos: [0.01, 4.8, 0.7],
    topTarget: [0, 1.5, 0],
    parts: [
      {
        id: "bronze_serpent",
        number: 1,
        titleEn: "Coiled Bronze Serpent (Nehushtan)",
        titleMl: "ചുറ്റിവരിഞ്ഞ താമ്രസർപ്പം",
        specEn: "Num 21:9 · Hand-Forged Helical Bronze",
        specMl: "സംഖ്യാ 21:9 · താമ്രത്തിൽ വാർത്ത സർപ്പം",
        descriptionEn:
          "Cast in gleaming hammered bronze coiling gracefully up the upper staff and lifted clearly above the camp so all could look and live.",
        descriptionMl:
          "പാളയത്തിലുള്ള എല്ലാവർക്കും കാണത്തക്കവണ്ണം തൂണിൽ ചുറ്റി ഉയർത്തിവെച്ച മിനുക്കിയ താമ്രസർപ്പം.",
      },
      {
        id: "standard_crossbar",
        number: 2,
        titleEn: "Lifted Crossbar & Gold Finial",
        titleMl: "കുറുകെയുള്ള തണ്ടും സ്വർണ്ണ മകുടവും",
        specEn: "Num 21:8 · ‘Nes’ Battle Signal Pole",
        specMl: "കൊടിമരത്തിന്റെ കുറുകെയുള്ള ദണ്ഡ്",
        descriptionEn:
          "Hebrew ‘nes’ denotes a raised military signal banner pole. Its horizontal crossbar steadied the bronze serpent high against the desert sky.",
        descriptionMl:
          "ഉയർത്തിപ്പിടിച്ച കൊടിമരത്തിന്റെ മുകളിലായി സർപ്പത്തെ താങ്ങിനിർത്തുന്ന കുറുകെയുള്ള തണ്ട്.",
      },
      {
        id: "acacia_shaft",
        number: 3,
        titleEn: "Acacia Standard Shaft & Bronze Rings",
        titleMl: "കരിങ്ങാലി തണ്ടും താമ്ര വളയങ്ങളും",
        specEn: "Reinforced Wilderness Pole",
        specMl: "ഉറപ്പുള്ള കരിങ്ങാലി തണ്ട്",
        descriptionEn:
          "Seasoned desert acacia shaft banded with hammered bronze collars for strength in desert winds.",
        descriptionMl:
          "മരുഭൂമിയിലെ കാറ്റിനെ അതിജീവിക്കാൻ താമ്ര വളയങ്ങളാൽ ബലപ്പെടുത്തിയ കരിങ്ങാലി മരത്തണ്ട്.",
      },
      {
        id: "sinai_outcrop",
        number: 4,
        titleEn: "Sinai Stone Pedestal & Socket",
        titleMl: "സീനായി കൽത്തറയും ചുവടും",
        specEn: "Anchored Bronze Standard Base",
        specMl: "പാറയിൽ ഉറപ്പിച്ച താമ്രച്ചുവട്",
        descriptionEn:
          "Stepped wilderness sandstone outcrop anchoring the bronze pole socket firmly into the desert floor.",
        descriptionMl:
          "കൊടിമരം ഉറപ്പിച്ചു നിർത്തിയിരുന്ന മരുഭൂമിയിലെ പാറക്കൂട്ടവും താമ്ര പീഠവും.",
      },
    ],
  },

  garden_tomb: {
    id: "garden_tomb",
    shortEn: "Tomb",
    shortMl: "കല്ലറ",
    titleEn: "Garden Tomb & Rolled Sealing Stone",
    titleMl: "തോട്ടത്തിലെ കല്ലറയും ഉരുട്ടിയ കല്ലും",
    refEn: "Matthew 27:57–28:6 & John 20:1–8 · Limestone",
    refMl: "മത്തായി 27:57–28:6 & യോഹന്നാൻ 20:1–8",
    bookSlug: "john",
    chapter: 20,
    dimensionsEn: "Rock-Cut Chamber · Chiseled Rolling Stone Track",
    dimensionsMl: "പാറയിൽ വെട്ടിയ കല്ലറയും ഉരുണ്ടുമാറിയ വലിയ കല്ലും",
    summaryEn:
      "First-century Jerusalem rock-hewn garden tomb featuring an inclined stone rolling groove, the heavy circular sealing stone rolled aside, and folded burial linens resting on the empty bench.",
    summaryMl:
      "ഒന്നാം നൂറ്റാണ്ടിലെ യെരൂശലേം ശൈലിയിൽ പാറയിൽ വെട്ടിയെടുത്ത കല്ലറ. കവാടത്തിൽ നിന്ന് ഉരുണ്ടുമാറിയ വലിയ കല്ലും ഉള്ളിൽ മടക്കിവെച്ച ശീലകളും കാണാം.",
    cameraPos: [3.6, 2.5, 6.2],
    cameraTarget: [0.15, 0.98, -0.15],
    detailPos: [1.6, 1.5, 3.2],
    detailTarget: [-0.15, 0.75, 0.3],
    topPos: [0.01, 7.6, 0.8],
    topTarget: [0, 0.6, 0],
    parts: [
      {
        id: "rolling_stone",
        number: 1,
        titleEn: "Circular Sealing Stone & Track",
        titleMl: "ഉരുട്ടിയ വലിയ കല്ലും പാതയും",
        specEn: "Matt 28:2 · Carved Millstone Disc in Groove",
        specMl: "മത്തായി 28:2 · ചാലിൽ ഉരുട്ടുന്ന വലിയ കല്ല്",
        descriptionEn:
          "A massive wheel-shaped limestone disc set in a sloped chiseled track beside the doorway—rolled clear of the threshold on Resurrection morning.",
        descriptionMl:
          "കല്ലറയുടെ വാതിൽ അടയ്ക്കാൻ കൽച്ചാലിൽ വെച്ചിരുന്ന വലിയ ചക്രക്കല്ല് ഉയർത്തെഴുന്നേല്പിന്റെ പ്രഭാതത്തിൽ ഉരുട്ടി മാറ്റിയിരിക്കുന്നു.",
      },
      {
        id: "burial_linens",
        number: 2,
        titleEn: "Empty Bench & Folded Burial Cloths",
        titleMl: "ഒഴിഞ്ഞ കല്ലറയും മടക്കിവെച്ച ശീലകളും",
        specEn: "John 20:6–7 · Shroud & Rolled Headcloth",
        specMl: "യോഹന്നാൻ 20:6–7 · ശീലകളും തൂവാലയും",
        descriptionEn:
          "Slide Explode to lift the limestone hillside roof and inspect the carved inner bench holding the neatly folded burial linen and separate headcloth (sudarium).",
        descriptionMl:
          "വേർതിരിക്കൽ സ്ലൈഡർ നീക്കി മുകൾഭാഗം ഉയർത്തുമ്പോൾ കല്ലറയ്ക്കുള്ളിലെ കൽബെഞ്ചിൽ മടക്കിവെച്ച ശീലകൾ കാണാം.",
      },
      {
        id: "tomb_chamber",
        number: 3,
        titleEn: "Rock-Hewn Limestone Facade & Roof",
        titleMl: "പാറയിൽ വെട്ടിയ കല്ലറ കവാടം",
        specEn: "Low Entrance Threshold · Jerusalem Ashlar",
        specMl: "താഴ്ന്ന പ്രവേശന കവാടം",
        descriptionEn:
          "Cut directly into solid Jerusalem bedrock with a low doorway requiring visitors (like Peter and John) to stoop down to look inside.",
        descriptionMl:
          "കുനിഞ്ഞു നോക്കേണ്ട വിധത്തിൽ താഴ്ന്ന കവാടത്തോടെ പാറയിൽ വെട്ടിയുണ്ടാക്കിയ കല്ലറ.",
      },
      {
        id: "garden_olive",
        number: 4,
        titleEn: "Garden Olive Tree & Terrace",
        titleMl: "തോട്ടത്തിലെ ഒലിവുമരവും മുറ്റവും",
        specEn: "John 19:41 · ‘In the Place Where He Was Crucified Was a Garden’",
        specMl: "യോഹന്നാൻ 19:41 · സമീപത്തുള്ള പൂന്തോട്ടം",
        descriptionEn:
          "A gnarled Mediterranean olive tree and stepped stone garden terrace framing the quiet tomb outside the city wall.",
        descriptionMl:
          "കല്ലറയ്ക്ക് സമീപത്തുള്ള പൂന്തോട്ടത്തെ ഓർമ്മിപ്പിക്കുന്ന ഒലിവുമരവും കൽത്തറയും.",
      },
    ],
  },
};

export function buildExhibitById(id: ExhibitId, mats: SanctuaryMaterialLibrary): BuiltExhibit {
  if (id === "menorah") return buildMenorahExhibit(mats);
  if (id === "tabernacle") return buildTabernacleExhibit(mats);
  if (id === "solomon_temple") return buildSolomonTempleExhibit(mats);
  if (id === "noahs_ark") return buildNoahsArkExhibit(mats);
  if (id === "showbread_incense") return buildShowbreadIncenseExhibit(mats);
  if (id === "breastplate") return buildBreastplateExhibit(mats);
  if (id === "babel") return buildBabelExhibit(mats);
  if (id === "nehushtan") return buildNehushtanExhibit(mats);
  if (id === "garden_tomb") return buildGardenTombExhibit(mats);
  return buildArkExhibit(mats);
}
