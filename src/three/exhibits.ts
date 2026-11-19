import * as THREE from "three";
import type { SanctuaryMaterialLibrary } from "./materials";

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
    cameraPos: [0.6, 2.1, 4.2],
    cameraTarget: [0, 1.4, 0],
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
    cameraPos: [8.4, 5.4, 9.2],
    cameraTarget: [0, 1.3, 0],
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
    cameraPos: [3.8, 2.5, 4.2],
    cameraTarget: [0, 0.95, 0],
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
    cameraPos: [6.8, 4.4, 7.6],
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
    cameraPos: [2.8, 2.2, 3.6],
    cameraTarget: [0, 1.55, 0],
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
    cameraPos: [4.6, 2.9, 5.8],
    cameraTarget: [0, 0.95, 0],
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

function tagExplodable(obj: THREE.Object3D, offsetX: number, offsetY: number, offsetZ: number) {
  obj.userData.basePos = obj.position.clone();
  obj.userData.explodeOffset = new THREE.Vector3(offsetX, offsetY, offsetZ);
}

function tagInteractivePart(
  obj: THREE.Object3D,
  partId: string,
  partTargets: PartTargetRef[],
  anchorLocal: [number, number, number],
  focusOffset: [number, number, number]
) {
  obj.traverse((child) => {
    child.userData.partId = partId;
  });
  partTargets.push({
    partId,
    object: obj,
    anchorLocal: new THREE.Vector3(...anchorLocal),
    focusOffset: new THREE.Vector3(...focusOffset),
  });
}

/**
 * 1. ARK OF THE COVENANT (10-Part Composite Procedural Model)
 */
function buildArkExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // Ground contact shadow plane
  const shadowGeo = track(new THREE.PlaneGeometry(4.6, 3.4));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Part 1: Stepped Stone Exhibition Plinth (grounded flush at y=0)
  const plinthShape = new THREE.Shape();
  plinthShape.moveTo(-1.35, -0.85);
  plinthShape.lineTo(1.35, -0.85);
  plinthShape.lineTo(1.35, 0.85);
  plinthShape.lineTo(-1.35, 0.85);
  plinthShape.closePath();

  const plinthGeo = track(
    new THREE.ExtrudeGeometry(plinthShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    })
  );
  plinthGeo.rotateX(-Math.PI / 2);
  const plinth = new THREE.Mesh(plinthGeo, mats.darkPlinthStone);
  plinth.position.y = 0.03;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  // Part 2: Four Cast-Gold Foot Brackets
  const footGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 0.14, 16));
  const footOffsets: [number, number][] = [
    [-0.95, -0.52],
    [0.95, -0.52],
    [-0.95, 0.52],
    [0.95, 0.52],
  ];
  footOffsets.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, mats.castGoldTrim);
    foot.position.set(fx, 0.27, fz);
    foot.castShadow = true;
    root.add(foot);
  });

  // Part 3: Inner Acacia Timber Chest
  const woodCoreGeo = track(new THREE.BoxGeometry(1.98, 0.88, 1.12));
  const woodCore = new THREE.Mesh(woodCoreGeo, mats.acaciaWood);
  woodCore.position.y = 0.78;
  woodCore.castShadow = true;
  woodCore.receiveShadow = true;
  root.add(woodCore);

  // Part 4: Outer Hammered-Gold Overlay Frame & Moulded Crown Trim
  const goldChestGroup = new THREE.Group();
  goldChestGroup.position.y = 0.78;

  const frontBackGeo = track(new THREE.BoxGeometry(2.08, 0.92, 0.05));
  const frontPanel = new THREE.Mesh(frontBackGeo, mats.brushedGold);
  frontPanel.position.z = 0.585;
  frontPanel.castShadow = true;
  tagExplodable(frontPanel, 0, 0, 0.65);
  explodables.push(frontPanel);
  goldChestGroup.add(frontPanel);

  const backPanel = new THREE.Mesh(frontBackGeo, mats.brushedGold);
  backPanel.position.z = -0.585;
  backPanel.castShadow = true;
  tagExplodable(backPanel, 0, 0, -0.65);
  explodables.push(backPanel);
  goldChestGroup.add(backPanel);

  const sideGeo = track(new THREE.BoxGeometry(0.05, 0.92, 1.12));
  const leftPanel = new THREE.Mesh(sideGeo, mats.brushedGold);
  leftPanel.position.x = -1.015;
  leftPanel.castShadow = true;
  tagExplodable(leftPanel, -0.55, 0, 0);
  explodables.push(leftPanel);
  goldChestGroup.add(leftPanel);

  const rightPanel = new THREE.Mesh(sideGeo, mats.brushedGold);
  rightPanel.position.x = 1.015;
  rightPanel.castShadow = true;
  tagExplodable(rightPanel, 0.55, 0, 0);
  explodables.push(rightPanel);
  goldChestGroup.add(rightPanel);

  const crownOuterShape = new THREE.Shape();
  crownOuterShape.moveTo(-1.08, -0.64);
  crownOuterShape.lineTo(1.08, -0.64);
  crownOuterShape.lineTo(1.08, 0.64);
  crownOuterShape.lineTo(-1.08, 0.64);
  crownOuterShape.closePath();

  const crownHole = new THREE.Path();
  crownHole.moveTo(-0.96, -0.52);
  crownHole.lineTo(0.96, -0.52);
  crownHole.lineTo(0.96, 0.52);
  crownHole.lineTo(-0.96, 0.52);
  crownHole.closePath();
  crownOuterShape.holes.push(crownHole);

  const crownGeo = track(
    new THREE.ExtrudeGeometry(crownOuterShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    })
  );
  crownGeo.rotateX(-Math.PI / 2);
  const crownRim = new THREE.Mesh(crownGeo, mats.castGoldTrim);
  crownRim.position.y = 0.43;
  crownRim.castShadow = true;
  tagExplodable(crownRim, 0, 0.35, 0);
  explodables.push(crownRim);
  goldChestGroup.add(crownRim);

  tagInteractivePart(goldChestGroup, "gold_shell", partTargets, [0.9, 0.05, 0.62], [2.4, 0.6, 2.5]);
  tagInteractivePart(woodCore, "gold_shell", [], [0, 0, 0], [2.4, 0.6, 2.5]);
  root.add(goldChestGroup);

  // Part 5: Four Cast-Gold Corner Carrying Rings + Two Acacia/Gold Poles
  const polesRoot = new THREE.Group();
  const ringGeo = track(new THREE.TorusGeometry(0.085, 0.022, 12, 24));
  const poleGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 3.6, 16));
  poleGeo.rotateZ(Math.PI / 2);
  const finialGeo = track(new THREE.SphereGeometry(0.052, 16, 12));

  [-0.63, 0.63].forEach((zSide) => {
    const poleGroup = new THREE.Group();
    poleGroup.position.set(0, 0.44, zSide);

    const poleMesh = new THREE.Mesh(poleGeo, mats.brushedGold);
    poleMesh.castShadow = true;
    poleGroup.add(poleMesh);

    const capL = new THREE.Mesh(finialGeo, mats.castGoldTrim);
    capL.position.x = -1.8;
    poleGroup.add(capL);

    const capR = new THREE.Mesh(finialGeo, mats.castGoldTrim);
    capR.position.x = 1.8;
    poleGroup.add(capR);

    [-0.95, 0.95].forEach((rx) => {
      const ring = new THREE.Mesh(ringGeo, mats.castGoldTrim);
      ring.position.set(rx, 0, 0);
      ring.rotation.y = Math.PI / 2;
      poleGroup.add(ring);
    });

    tagExplodable(poleGroup, 0, 0, zSide > 0 ? 0.85 : -0.85);
    explodables.push(poleGroup);
    polesRoot.add(poleGroup);
  });
  tagInteractivePart(polesRoot, "poles", partTargets, [-1.45, 0.45, 0.65], [-1.2, 0.9, 2.4]);
  root.add(polesRoot);

  // Part 6: Sacred Interior Relics
  const relicsGroup = new THREE.Group();
  relicsGroup.position.y = 0.92;

  const tabGeo = track(new THREE.BoxGeometry(0.38, 0.52, 0.06));
  const tab1 = new THREE.Mesh(tabGeo, mats.tabletStone);
  tab1.position.set(-0.52, 0.25, 0);
  tab1.rotation.set(-0.18, 0.14, 0);
  relicsGroup.add(tab1);

  const tab2 = new THREE.Mesh(tabGeo, mats.tabletStone);
  tab2.position.set(-0.08, 0.25, 0.04);
  tab2.rotation.set(-0.14, -0.1, 0);
  relicsGroup.add(tab2);

  const jarPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.16, 0.12),
    new THREE.Vector2(0.15, 0.24),
    new THREE.Vector2(0.07, 0.34),
    new THREE.Vector2(0.1, 0.4),
    new THREE.Vector2(0.0, 0.41),
  ];
  const jarGeo = track(new THREE.LatheGeometry(jarPts, 28));
  const mannaJar = new THREE.Mesh(jarGeo, mats.castGoldTrim);
  mannaJar.position.set(0.36, 0, -0.08);
  relicsGroup.add(mannaJar);

  const staffCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.7, 0.04, 0.32),
    new THREE.Vector3(-0.1, 0.07, 0.34),
    new THREE.Vector3(0.45, 0.05, 0.3),
    new THREE.Vector3(0.78, 0.08, 0.26),
  ]);
  const staffGeo = track(new THREE.TubeGeometry(staffCurve, 24, 0.022, 10, false));
  const staffMesh = new THREE.Mesh(staffGeo, mats.acaciaWood);
  relicsGroup.add(staffMesh);

  tagExplodable(relicsGroup, 0, 0.62, 0);
  explodables.push(relicsGroup);
  tagInteractivePart(relicsGroup, "relics", partTargets, [0, 0.34, 0], [0.8, 1.0, 1.9]);
  root.add(relicsGroup);

  // Part 7: Mercy Seat + Two Sculpted Winged Cherubim
  const mercyGroup = new THREE.Group();
  mercyGroup.position.y = 1.29;

  const lidShape = new THREE.Shape();
  lidShape.moveTo(-1.04, -0.58);
  lidShape.lineTo(1.04, -0.58);
  lidShape.lineTo(1.04, 0.58);
  lidShape.lineTo(-1.04, 0.58);
  lidShape.closePath();

  const lidGeo = track(
    new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    })
  );
  lidGeo.rotateX(-Math.PI / 2);
  const lidMesh = new THREE.Mesh(lidGeo, mats.brushedGold);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  mercyGroup.add(lidMesh);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(-0.1, 0.5, 0.25, 0.72, 0.75, 0.68);
  wingShape.bezierCurveTo(0.45, 0.46, 0.25, 0.3, 0.16, 0.04);
  wingShape.closePath();

  const wingGeo = track(
    new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    })
  );
  const torsoPts = [
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.11, 0.18),
    new THREE.Vector2(0.09, 0.38),
    new THREE.Vector2(0.11, 0.48),
    new THREE.Vector2(0.04, 0.54),
  ];
  const torsoGeo = track(new THREE.LatheGeometry(torsoPts, 20));
  const headGeo = track(new THREE.SphereGeometry(0.078, 18, 14));

  [-1, 1].forEach((dir) => {
    const cherub = new THREE.Group();
    cherub.position.set(dir * 0.74, 0.08, 0);
    if (dir > 0) cherub.rotation.y = Math.PI;

    const torso = new THREE.Mesh(torsoGeo, mats.castGoldTrim);
    torso.castShadow = true;
    cherub.add(torso);

    const head = new THREE.Mesh(headGeo, mats.castGoldTrim);
    head.position.set(0.04, 0.58, 0);
    head.castShadow = true;
    cherub.add(head);

    [-0.12, 0.12].forEach((wz) => {
      const wing = new THREE.Mesh(wingGeo, mats.brushedGold);
      wing.position.set(0.04, 0.36, wz);
      wing.rotation.y = wz > 0 ? -0.22 : 0.22;
      wing.castShadow = true;
      cherub.add(wing);
    });

    mercyGroup.add(cherub);
  });

  tagExplodable(mercyGroup, 0, 1.32, 0);
  explodables.push(mercyGroup);
  tagInteractivePart(mercyGroup, "mercy_seat", partTargets, [0, 0.75, 0], [1.4, 0.6, 2.0]);
  root.add(mercyGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 2. GOLDEN MENORAH (11-Part Turned + Curved Tube Composite Model)
 */
function buildMenorahExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const shadowGeo = track(new THREE.PlaneGeometry(3.8, 3.8));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Part 1 & 2: Stone Plinth + Gold Pedestal Base
  const baseGroup = new THREE.Group();
  const plinthGeo = track(new THREE.CylinderGeometry(0.92, 1.04, 0.14, 8));
  const plinth = new THREE.Mesh(plinthGeo, mats.darkPlinthStone);
  plinth.position.y = 0.07;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  baseGroup.add(plinth);

  const basePts = [
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.66, 0.08),
    new THREE.Vector2(0.52, 0.16),
    new THREE.Vector2(0.46, 0.24),
    new THREE.Vector2(0.28, 0.38),
    new THREE.Vector2(0.16, 0.5),
    new THREE.Vector2(0.12, 0.56),
  ];
  const baseGeo = track(new THREE.LatheGeometry(basePts, 32));
  const basePedestal = new THREE.Mesh(baseGeo, mats.brushedGold);
  basePedestal.position.y = 0.14;
  basePedestal.castShadow = true;
  baseGroup.add(basePedestal);
  tagInteractivePart(baseGroup, "base", partTargets, [0, 0.38, 0.45], [1.6, 0.65, 2.1]);
  root.add(baseGroup);

  // Part 3: Central Turned Stem
  const stemPts = [
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.08, 0.18),
    new THREE.Vector2(0.14, 0.28),
    new THREE.Vector2(0.075, 0.38),
    new THREE.Vector2(0.075, 0.68),
    new THREE.Vector2(0.135, 0.78),
    new THREE.Vector2(0.07, 0.88),
    new THREE.Vector2(0.07, 1.24),
    new THREE.Vector2(0.13, 1.34),
    new THREE.Vector2(0.065, 1.44),
    new THREE.Vector2(0.065, 1.85),
  ];
  const stemGeo = track(new THREE.LatheGeometry(stemPts, 28));
  const stemMesh = new THREE.Mesh(stemGeo, mats.castGoldTrim);
  stemMesh.position.y = 0.7;
  stemMesh.castShadow = true;
  tagExplodable(stemMesh, 0, 0.25, 0);
  explodables.push(stemMesh);
  tagInteractivePart(stemMesh, "stem", partTargets, [0, 0.8, 0.14], [1.3, 0.3, 2.0]);
  root.add(stemMesh);

  // Part 4: Six Sweeping Symmetric Curved Branches
  const branchConfigs = [
    { startY: 1.0, spanX: 1.18, explodeX: -0.55 },
    { startY: 1.0, spanX: -1.18, explodeX: 0.55 },
    { startY: 1.36, spanX: 0.82, explodeX: -0.35 },
    { startY: 1.36, spanX: -0.82, explodeX: 0.35 },
    { startY: 1.72, spanX: 0.44, explodeX: -0.2 },
    { startY: 1.72, spanX: -0.44, explodeX: 0.2 },
  ];

  const topY = 2.55;
  const knopGeo = track(new THREE.SphereGeometry(0.068, 16, 12));
  const cupGeo = track(new THREE.CylinderGeometry(0.095, 0.048, 0.11, 18));
  const flameGeo = track(new THREE.ConeGeometry(0.038, 0.14, 12));
  const lampPositions: number[] = [0];
  let firstBranchRef: THREE.Group | null = null;

  branchConfigs.forEach((cfg, idx) => {
    const branchGroup = new THREE.Group();
    const midX = cfg.spanX * 0.64;
    const midY = cfg.startY + (topY - cfg.startY) * 0.42;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, cfg.startY, 0),
      new THREE.Vector3(midX, midY, 0),
      new THREE.Vector3(cfg.spanX, topY - 0.12, 0),
      new THREE.Vector3(cfg.spanX, topY, 0),
    ]);

    const tubeGeo = track(new THREE.TubeGeometry(curve, 32, 0.038, 14, false));
    const branchMesh = new THREE.Mesh(tubeGeo, mats.brushedGold);
    branchMesh.castShadow = true;
    branchGroup.add(branchMesh);

    [0.35, 0.65, 0.88].forEach((t) => {
      const pt = curve.getPoint(t);
      const knop = new THREE.Mesh(knopGeo, mats.castGoldTrim);
      knop.position.copy(pt);
      knop.scale.set(1, 0.78, 1);
      branchGroup.add(knop);
    });

    tagExplodable(branchGroup, -cfg.explodeX, 0.18, 0);
    explodables.push(branchGroup);
    if (idx === 0) {
      firstBranchRef = branchGroup;
    } else {
      tagInteractivePart(branchGroup, "branches", [], [0, 0, 0], [1.2, 0.4, 2.3]);
    }
    root.add(branchGroup);
    lampPositions.push(cfg.spanX);
  });

  if (firstBranchRef) {
    tagInteractivePart(firstBranchRef, "branches", partTargets, [0.9, 1.9, 0], [0.8, 0.2, 2.3]);
  }

  // Part 5: Seven Oil Cups + Flickering Flames
  const lampsGroup = new THREE.Group();
  lampPositions.forEach((lx, idx) => {
    const cup = new THREE.Mesh(cupGeo, mats.castGoldTrim);
    cup.position.set(lx, topY + 0.055, 0);
    cup.castShadow = true;
    lampsGroup.add(cup);

    const flame = new THREE.Mesh(flameGeo, mats.flameCore);
    flame.position.set(lx, topY + 0.17, 0);
    flame.userData.phase = idx * 1.1;
    flame.userData.baseY = topY + 0.17;
    animatedFlames.push(flame);
    lampsGroup.add(flame);
  });
  tagExplodable(lampsGroup, 0, 0.55, 0);
  explodables.push(lampsGroup);
  tagInteractivePart(lampsGroup, "lamps", partTargets, [0, topY + 0.25, 0], [0.35, 0.35, 2.1]);
  root.add(lampsGroup);

  return {
    root,
    explodables,
    animatedFlames,
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 3. TABERNACLE SANCTUARY & COURTYARD (Composite Diorama + Instanced Perimeter Pillars)
 */
function buildTabernacleExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const floorGeo = track(new THREE.BoxGeometry(11.6, 0.12, 6.8));
  const floor = new THREE.Mesh(floorGeo, mats.courtyardStone);
  floor.position.y = -0.06;
  floor.receiveShadow = true;
  root.add(floor);

  // Part 1: 40 Perimeter Acacia Posts via InstancedMesh
  const courtyardGroup = new THREE.Group();
  const postPositions: [number, number][] = [];
  for (let x = -5.2; x <= 5.21; x += 0.8) {
    postPositions.push([x, -2.9]);
    postPositions.push([x, 2.9]);
  }
  for (let z = -2.1; z <= 2.11; z += 0.84) {
    postPositions.push([-5.2, z]);
    if (Math.abs(z) > 0.9) postPositions.push([5.2, z]);
  }

  const postGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 10));
  const bronzeSocketGeo = track(new THREE.CylinderGeometry(0.08, 0.095, 0.12, 10));
  const silverCapGeo = track(new THREE.SphereGeometry(0.058, 10, 8));

  const postInst = new THREE.InstancedMesh(postGeo, mats.acaciaWood, postPositions.length);
  const socketInst = new THREE.InstancedMesh(bronzeSocketGeo, mats.hammeredBronze, postPositions.length);
  const capInst = new THREE.InstancedMesh(silverCapGeo, mats.silverCap, postPositions.length);

  postInst.castShadow = true;
  const dummy = new THREE.Object3D();
  postPositions.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.525, pz);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 0.06, pz);
    dummy.updateMatrix();
    socketInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 1.08, pz);
    dummy.updateMatrix();
    capInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  socketInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  socketInst.computeBoundingSphere();
  capInst.computeBoundingSphere();
  courtyardGroup.add(postInst, socketInst, capInst);

  const wallNGeo = track(new THREE.BoxGeometry(10.4, 0.94, 0.04));
  const wallN = new THREE.Mesh(wallNGeo, mats.linenWall);
  wallN.position.set(0, 0.5, -2.9);
  const wallS = new THREE.Mesh(wallNGeo, mats.linenWall);
  wallS.position.set(0, 0.5, 2.9);
  const wallWGeo = track(new THREE.BoxGeometry(0.04, 0.94, 5.8));
  const wallW = new THREE.Mesh(wallWGeo, mats.linenWall);
  wallW.position.set(-5.2, 0.5, 0);

  const eastGateGeo = track(new THREE.BoxGeometry(0.05, 0.94, 1.8));
  const eastGate = new THREE.Mesh(eastGateGeo, mats.sacredVeil);
  eastGate.position.set(5.2, 0.5, 0);
  courtyardGroup.add(wallN, wallS, wallW, eastGate);
  tagInteractivePart(courtyardGroup, "courtyard_posts", partTargets, [5.2, 1.05, 0], [3.5, 2.1, 3.6]);
  root.add(courtyardGroup);

  // Part 2: Brazen Altar of Burnt Offering
  const altarGroup = new THREE.Group();
  altarGroup.position.set(2.85, 0, 0);

  const altarBodyGeo = track(new THREE.BoxGeometry(1.15, 0.68, 1.15));
  const altarBody = new THREE.Mesh(altarBodyGeo, mats.hammeredBronze);
  altarBody.position.y = 0.34;
  altarBody.castShadow = true;
  altarBody.receiveShadow = true;
  altarGroup.add(altarBody);

  const hornGeo = track(new THREE.ConeGeometry(0.075, 0.22, 8));
  [
    [-0.52, -0.52],
    [0.52, -0.52],
    [-0.52, 0.52],
    [0.52, 0.52],
  ].forEach(([hx, hz]) => {
    const horn = new THREE.Mesh(hornGeo, mats.hammeredBronze);
    horn.position.set(hx, 0.76, hz);
    horn.castShadow = true;
    altarGroup.add(horn);
  });

  const fireConeGeo = track(new THREE.ConeGeometry(0.16, 0.34, 10));
  const altarFire = new THREE.Mesh(fireConeGeo, mats.flameCore);
  altarFire.position.y = 0.8;
  altarFire.userData.phase = 0.4;
  altarFire.userData.baseY = 0.8;
  animatedFlames.push(altarFire);
  altarGroup.add(altarFire);

  tagExplodable(altarGroup, 0.5, 0.35, 0);
  explodables.push(altarGroup);
  tagInteractivePart(altarGroup, "brazen_altar", partTargets, [0, 0.95, 0], [1.9, 1.5, 2.2]);
  root.add(altarGroup);

  // Part 3: Bronze Laver (Kiyor)
  const laverGroup = new THREE.Group();
  laverGroup.position.set(1.15, 0, 0);
  const laverPts = [
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.26, 0.12),
    new THREE.Vector2(0.12, 0.32),
    new THREE.Vector2(0.42, 0.58),
    new THREE.Vector2(0.44, 0.68),
    new THREE.Vector2(0.38, 0.68),
    new THREE.Vector2(0.34, 0.56),
    new THREE.Vector2(0.0, 0.52),
  ];
  const laverGeo = track(new THREE.LatheGeometry(laverPts, 28));
  const laverMesh = new THREE.Mesh(laverGeo, mats.hammeredBronze);
  laverMesh.castShadow = true;
  laverGroup.add(laverMesh);

  const waterGeo = track(new THREE.CircleGeometry(0.36, 24));
  waterGeo.rotateX(-Math.PI / 2);
  const waterDisk = new THREE.Mesh(waterGeo, mats.waterSurface);
  waterDisk.position.y = 0.62;
  laverGroup.add(waterDisk);

  tagExplodable(laverGroup, 0.2, 0.45, 0);
  explodables.push(laverGroup);
  tagInteractivePart(laverGroup, "bronze_laver", partTargets, [0, 0.72, 0], [1.4, 1.35, 1.8]);
  root.add(laverGroup);

  // Part 4: Main Tabernacle Sanctuary Tent
  const tentBase = new THREE.Group();
  tentBase.position.set(-2.2, 0, 0);

  const tentFloorGeo = track(new THREE.BoxGeometry(3.8, 0.04, 1.55));
  const tentFloor = new THREE.Mesh(tentFloorGeo, mats.darkPlinthStone);
  tentFloor.position.y = 0.02;
  tentFloor.receiveShadow = true;
  tentBase.add(tentFloor);

  const sideBoardGeo = track(new THREE.BoxGeometry(3.75, 1.28, 0.08));
  const nBoard = new THREE.Mesh(sideBoardGeo, mats.brushedGold);
  nBoard.position.set(0, 0.68, -0.74);
  nBoard.castShadow = true;
  const sBoard = new THREE.Mesh(sideBoardGeo, mats.brushedGold);
  sBoard.position.set(0, 0.68, 0.74);
  sBoard.castShadow = true;
  const wBoardGeo = track(new THREE.BoxGeometry(0.08, 1.28, 1.54));
  const wBoard = new THREE.Mesh(wBoardGeo, mats.brushedGold);
  wBoard.position.set(-1.85, 0.68, 0);
  wBoard.castShadow = true;
  tentBase.add(nBoard, sBoard, wBoard);

  const innerVeilGeo = track(new THREE.BoxGeometry(0.04, 1.24, 1.42));
  const innerVeil = new THREE.Mesh(innerVeilGeo, mats.sacredVeil);
  innerVeil.position.set(-0.62, 0.66, 0);
  tentBase.add(innerVeil);

  const miniArkGeo = track(new THREE.BoxGeometry(0.45, 0.3, 0.28));
  const miniArk = new THREE.Mesh(miniArkGeo, mats.castGoldTrim);
  miniArk.position.set(-1.26, 0.19, 0);
  tentBase.add(miniArk);

  const miniMenorahGeo = track(new THREE.CylinderGeometry(0.14, 0.06, 0.42, 12));
  const miniMenorah = new THREE.Mesh(miniMenorahGeo, mats.castGoldTrim);
  miniMenorah.position.set(0.35, 0.25, 0.44);
  tentBase.add(miniMenorah);

  const miniTableGeo = track(new THREE.BoxGeometry(0.38, 0.24, 0.22));
  const miniTable = new THREE.Mesh(miniTableGeo, mats.castGoldTrim);
  miniTable.position.set(0.35, 0.16, -0.44);
  tentBase.add(miniTable);

  const roofGroup = new THREE.Group();
  roofGroup.position.y = 1.33;

  const roofLinenGeo = track(new THREE.BoxGeometry(3.96, 0.08, 1.72));
  const roofLinen = new THREE.Mesh(roofLinenGeo, mats.sacredVeil);
  roofLinen.castShadow = true;
  roofGroup.add(roofLinen);

  const roofHideGeo = track(new THREE.BoxGeometry(4.1, 0.06, 1.88));
  const roofHide = new THREE.Mesh(roofHideGeo, mats.acaciaWood);
  roofHide.position.y = 0.07;
  roofHide.castShadow = true;
  roofGroup.add(roofHide);

  tagExplodable(roofGroup, 0, 1.55, 0);
  explodables.push(roofGroup);
  tagInteractivePart(roofGroup, "tent_roof", partTargets, [0, 0.15, 0], [3.2, 2.2, 3.6]);
  tagInteractivePart(tentBase, "tent_roof", [], [0, 0, 0], [3.2, 2.2, 3.6]);
  tentBase.add(roofGroup);
  root.add(tentBase);

  return {
    root,
    explodables,
    animatedFlames,
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 4. SOLOMON'S TEMPLE (First Temple of Jerusalem — Composite 14-Part Monument)
 */
function buildSolomonTempleExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // Ground shadow
  const shadowGeo = track(new THREE.PlaneGeometry(13.5, 9.2));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.01;
  root.add(shadowMesh);

  // Courtyard Paved Plaza & Grand Temple Platform Steps
  const plazaGeo = track(new THREE.BoxGeometry(11.8, 0.14, 7.6));
  const plaza = new THREE.Mesh(plazaGeo, mats.courtyardStone);
  plaza.position.y = -0.05;
  plaza.receiveShadow = true;
  root.add(plaza);

  const podiumGeo = track(new THREE.BoxGeometry(7.2, 0.36, 4.2));
  const podium = new THREE.Mesh(podiumGeo, mats.jerusalemAshlar);
  podium.position.set(-1.3, 0.18, 0);
  podium.castShadow = true;
  podium.receiveShadow = true;
  root.add(podium);

  // East ceremonial stairs climbing onto Porch
  const stepGeo = track(new THREE.BoxGeometry(0.45, 0.12, 2.6));
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(stepGeo, mats.jerusalemAshlar);
    step.position.set(2.5 + s * 0.38, 0.3 - s * 0.1, 0);
    step.receiveShadow = true;
    root.add(step);
  }

  // Part 1: Molten Sea on 12 Cast-Bronze Oxen (SE Courtyard)
  const moltenSeaGroup = new THREE.Group();
  moltenSeaGroup.position.set(4.1, 0.02, 1.9);

  const seaPlinthGeo = track(new THREE.CylinderGeometry(1.12, 1.24, 0.1, 24));
  const seaPlinth = new THREE.Mesh(seaPlinthGeo, mats.darkPlinthStone);
  seaPlinth.position.y = 0.05;
  moltenSeaGroup.add(seaPlinth);

  // 12 Bronze Oxen arranged in 4 cardinal triads (30 degrees spread)
  const oxBodyGeo = track(new THREE.BoxGeometry(0.32, 0.2, 0.16));
  const oxHeadGeo = track(new THREE.BoxGeometry(0.14, 0.14, 0.14));
  for (let q = 0; q < 4; q++) {
    const baseAngle = (q * Math.PI) / 2;
    for (let t = -1; t <= 1; t++) {
      const ang = baseAngle + t * 0.24;
      const ox = new THREE.Group();
      ox.position.set(Math.cos(ang) * 0.58, 0.2, Math.sin(ang) * 0.58);
      ox.rotation.y = -ang;
      const body = new THREE.Mesh(oxBodyGeo, mats.hammeredBronze);
      body.castShadow = true;
      ox.add(body);
      const head = new THREE.Mesh(oxHeadGeo, mats.hammeredBronze);
      head.position.set(0.2, 0.06, 0);
      ox.add(head);
      moltenSeaGroup.add(ox);
    }
  }

  const basinPts = [
    new THREE.Vector2(0.0, 0.25),
    new THREE.Vector2(0.48, 0.3),
    new THREE.Vector2(0.84, 0.52),
    new THREE.Vector2(0.96, 0.86),
    new THREE.Vector2(1.06, 0.96),
    new THREE.Vector2(0.95, 0.98),
    new THREE.Vector2(0.86, 0.84),
    new THREE.Vector2(0.45, 0.42),
    new THREE.Vector2(0.0, 0.38),
  ];
  const basinGeo = track(new THREE.LatheGeometry(basinPts, 36));
  const basinMesh = new THREE.Mesh(basinGeo, mats.hammeredBronze);
  basinMesh.castShadow = true;
  moltenSeaGroup.add(basinMesh);

  const seaWaterGeo = track(new THREE.CircleGeometry(0.88, 32));
  seaWaterGeo.rotateX(-Math.PI / 2);
  const seaWater = new THREE.Mesh(seaWaterGeo, mats.waterSurface);
  seaWater.position.y = 0.88;
  moltenSeaGroup.add(seaWater);

  tagExplodable(moltenSeaGroup, 0.7, 0.35, 0.4);
  explodables.push(moltenSeaGroup);
  tagInteractivePart(moltenSeaGroup, "molten_sea", partTargets, [0, 1.05, 0], [1.9, 1.6, 2.2]);
  root.add(moltenSeaGroup);

  // Courtyard Brazen Altar (NE Courtyard, opposite Molten Sea)
  const courtAltarGeo = track(new THREE.BoxGeometry(1.5, 0.72, 1.5));
  const courtAltar = new THREE.Mesh(courtAltarGeo, mats.hammeredBronze);
  courtAltar.position.set(4.1, 0.36, -1.7);
  courtAltar.castShadow = true;
  root.add(courtAltar);
  const altarFireGeo = track(new THREE.ConeGeometry(0.2, 0.4, 10));
  const courtFire = new THREE.Mesh(altarFireGeo, mats.flameCore);
  courtFire.position.set(4.1, 0.9, -1.7);
  courtFire.userData.phase = 0.7;
  animatedFlames.push(courtFire);
  root.add(courtFire);

  // Part 2: Twin Free-Standing Bronze Pillars — Jachin & Boaz
  const pillarsGroup = new THREE.Group();
  pillarsGroup.position.set(2.05, 0.36, 0);

  const pillarPts = [
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.22, 0.14),
    new THREE.Vector2(0.16, 0.22),
    new THREE.Vector2(0.15, 1.85),
    new THREE.Vector2(0.24, 2.02),
    new THREE.Vector2(0.27, 2.22),
    new THREE.Vector2(0.19, 2.38),
    new THREE.Vector2(0.32, 2.54),
    new THREE.Vector2(0.18, 2.58),
  ];
  const pillarGeo = track(new THREE.LatheGeometry(pillarPts, 28));
  const ringGarlandGeo = track(new THREE.TorusGeometry(0.26, 0.035, 10, 24));
  ringGarlandGeo.rotateX(Math.PI / 2);

  [-0.95, 0.95].forEach((pz) => {
    const col = new THREE.Mesh(pillarGeo, mats.hammeredBronze);
    col.position.z = pz;
    col.castShadow = true;
    pillarsGroup.add(col);

    const garland = new THREE.Mesh(ringGarlandGeo, mats.castGoldTrim);
    garland.position.set(0, 2.15, pz);
    pillarsGroup.add(garland);
  });

  tagExplodable(pillarsGroup, 0.75, 0.25, 0);
  explodables.push(pillarsGroup);
  tagInteractivePart(pillarsGroup, "jachin_boaz", partTargets, [0, 2.55, 0.95], [2.4, 1.2, 2.5]);
  root.add(pillarsGroup);

  // Part 3: Jerusalem Stone Sanctuary Walls & Flanking 3-Story Side Chambers
  const wallsGroup = new THREE.Group();
  wallsGroup.position.set(-1.3, 0.36, 0);

  // North & South main limestone walls + low side chamber galleries
  const mainWallGeo = track(new THREE.BoxGeometry(6.2, 2.4, 0.28));
  const nWall = new THREE.Mesh(mainWallGeo, mats.jerusalemAshlar);
  nWall.position.set(-0.2, 1.2, -1.25);
  nWall.castShadow = true;
  nWall.receiveShadow = true;

  const sWall = new THREE.Mesh(mainWallGeo, mats.jerusalemAshlar);
  sWall.position.set(-0.2, 1.2, 1.25);
  sWall.castShadow = true;
  sWall.receiveShadow = true;

  const wWallGeo = track(new THREE.BoxGeometry(0.28, 2.4, 2.78));
  const wWall = new THREE.Mesh(wWallGeo, mats.jerusalemAshlar);
  wWall.position.set(-3.2, 1.2, 0);
  wWall.castShadow = true;

  // Porch (Ulam) doorway pillars + Gold Entrance Doors
  const porchFrameGeo = track(new THREE.BoxGeometry(0.26, 2.45, 0.56));
  const porchL = new THREE.Mesh(porchFrameGeo, mats.jerusalemAshlar);
  porchL.position.set(2.85, 1.225, -1.05);
  const porchR = new THREE.Mesh(porchFrameGeo, mats.jerusalemAshlar);
  porchR.position.set(2.85, 1.225, 1.05);

  const goldDoorGeo = track(new THREE.BoxGeometry(0.08, 1.75, 0.65));
  const doorL = new THREE.Mesh(goldDoorGeo, mats.brushedGold);
  doorL.position.set(2.4, 0.88, -0.38);
  doorL.rotation.y = -0.35;
  const doorR = new THREE.Mesh(goldDoorGeo, mats.brushedGold);
  doorR.position.set(2.4, 0.88, 0.38);
  doorR.rotation.y = 0.35;

  // Flanking 3-story side chamber wings
  const wingGeo = track(new THREE.BoxGeometry(5.6, 1.45, 0.45));
  const wingN = new THREE.Mesh(wingGeo, mats.jerusalemAshlar);
  wingN.position.set(-0.45, 0.725, -1.62);
  wingN.castShadow = true;
  const wingS = new THREE.Mesh(wingGeo, mats.jerusalemAshlar);
  wingS.position.set(-0.45, 0.725, 1.62);
  wingS.castShadow = true;

  wallsGroup.add(nWall, sWall, wWall, porchL, porchR, doorL, doorR, wingN, wingS);
  root.add(wallsGroup);

  // Part 4: Interior Holy Place & Most Holy Place (Cedar Flooring + 10 Lampstands + Giant Cherubim!)
  const innerGroup = new THREE.Group();
  innerGroup.position.set(-1.3, 0.36, 0);

  const cedarFloorGeo = track(new THREE.BoxGeometry(5.7, 0.06, 2.2));
  const cedarFloor = new THREE.Mesh(cedarFloorGeo, mats.cedarWood);
  cedarFloor.position.set(-0.2, 0.03, 0);
  cedarFloor.receiveShadow = true;
  innerGroup.add(cedarFloor);

  // Golden divider wall between Hekhal & Debir (with open golden doors)
  const debirPartGeo = track(new THREE.BoxGeometry(0.1, 2.0, 0.68));
  const partN = new THREE.Mesh(debirPartGeo, mats.brushedGold);
  partN.position.set(-1.15, 1.0, -0.78);
  const partS = new THREE.Mesh(debirPartGeo, mats.brushedGold);
  partS.position.set(-1.15, 1.0, 0.78);
  innerGroup.add(partN, partS);

  // 10 Mini Golden Lampstands (5 North + 5 South in Holy Place)
  const miniLampGeo = track(new THREE.CylinderGeometry(0.11, 0.05, 0.46, 10));
  for (let i = 0; i < 5; i++) {
    const lx = -0.7 + i * 0.62;
    const lampN = new THREE.Mesh(miniLampGeo, mats.castGoldTrim);
    lampN.position.set(lx, 0.26, -0.82);
    innerGroup.add(lampN);

    const lampS = new THREE.Mesh(miniLampGeo, mats.castGoldTrim);
    lampS.position.set(lx, 0.26, 0.82);
    innerGroup.add(lampS);
  }

  // Golden Altar of Incense in front of Debir
  const miniIncenseGeo = track(new THREE.BoxGeometry(0.32, 0.56, 0.32));
  const miniIncense = new THREE.Mesh(miniIncenseGeo, mats.castGoldTrim);
  miniIncense.position.set(-0.85, 0.3, 0);
  innerGroup.add(miniIncense);

  // Twin Towering Olivewood-and-Gold Cherubim inside Debir (sheltering mini Ark)
  const giantCherubBodyGeo = track(new THREE.CylinderGeometry(0.12, 0.16, 1.15, 12));
  const giantWingGeo = track(new THREE.BoxGeometry(0.06, 0.26, 0.92));
  [-0.56, 0.56].forEach((cz) => {
    const ch = new THREE.Group();
    ch.position.set(-2.25, 0.6, cz);
    const body = new THREE.Mesh(giantCherubBodyGeo, mats.castGoldTrim);
    ch.add(body);
    const wSpan = new THREE.Mesh(giantWingGeo, mats.brushedGold);
    wSpan.position.set(0, 0.38, 0);
    ch.add(wSpan);
    innerGroup.add(ch);
  });

  const debirArkGeo = track(new THREE.BoxGeometry(0.54, 0.38, 0.36));
  const debirArk = new THREE.Mesh(debirArkGeo, mats.brushedGold);
  debirArk.position.set(-2.25, 0.22, 0);
  innerGroup.add(debirArk);

  tagInteractivePart(innerGroup, "inner_sanctum", partTargets, [-1.2, 1.2, 0], [3.0, 3.6, 2.2]);
  root.add(innerGroup);

  // Part 5: Liftable Cedar & Gold Coffered Roof Assembly
  const roofGroup = new THREE.Group();
  roofGroup.position.set(-1.3, 2.8, 0);

  const roofDeckGeo = track(new THREE.BoxGeometry(6.65, 0.18, 2.95));
  const roofDeck = new THREE.Mesh(roofDeckGeo, mats.cedarWood);
  roofDeck.castShadow = true;
  roofGroup.add(roofDeck);

  const corniceGeo = track(new THREE.BoxGeometry(6.8, 0.1, 3.1));
  const cornice = new THREE.Mesh(corniceGeo, mats.brushedGold);
  cornice.position.y = 0.13;
  roofGroup.add(cornice);

  tagExplodable(roofGroup, 0, 2.15, 0);
  explodables.push(roofGroup);
  tagInteractivePart(roofGroup, "temple_roof", partTargets, [0.4, 0.28, 0], [4.2, 2.3, 4.4]);
  root.add(roofGroup);

  return {
    root,
    explodables,
    animatedFlames,
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 5. NOAH'S ARK VESSEL (Genesis 6 — 300 × 50 × 30 Cubits, Three Decks + Tsohar Skylight)
 */
function buildNoahsArkExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // Floodwater ripple stage disc
  const waterStageGeo = track(new THREE.CylinderGeometry(6.8, 6.8, 0.08, 48));
  const waterStage = new THREE.Mesh(waterStageGeo, mats.waterSurface);
  waterStage.position.y = -0.04;
  waterStage.receiveShadow = true;
  root.add(waterStage);

  const shadowGeo = track(new THREE.PlaneGeometry(11.4, 3.8));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);

  // Part 1: Pitched Gopher-Wood Hull & Structural Ribs + Hinged Side Boarding Door
  const hullGroup = new THREE.Group();

  // Chamfered marine hull footprint (9.6 x 1.85 units -> ~5.5:1 architectural silhouette)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-4.4, -0.92);
  hullShape.lineTo(4.4, -0.92);
  hullShape.lineTo(5.0, -0.45);
  hullShape.lineTo(5.0, 0.45);
  hullShape.lineTo(4.4, 0.92);
  hullShape.lineTo(-4.4, 0.92);
  hullShape.lineTo(-5.0, 0.45);
  hullShape.lineTo(-5.0, -0.45);
  hullShape.closePath();

  const hullKeelGeo = track(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.06,
      bevelSegments: 2,
    })
  );
  hullKeelGeo.rotateX(-Math.PI / 2);
  const hullKeel = new THREE.Mesh(hullKeelGeo, mats.pitchedWood);
  hullKeel.position.y = 0.04;
  hullKeel.castShadow = true;
  hullKeel.receiveShadow = true;
  hullGroup.add(hullKeel);

  // Long outer pitched hull walls (hollow upper interior so 3 decks are visible when exploded)
  const sideWallGeo = track(new THREE.BoxGeometry(8.8, 1.32, 0.08));
  const portWall = new THREE.Mesh(sideWallGeo, mats.pitchedWood);
  portWall.position.set(0, 1.04, -0.94);
  portWall.castShadow = true;
  tagExplodable(portWall, 0, 0, -0.95);
  explodables.push(portWall);

  const stbdWall = new THREE.Mesh(sideWallGeo, mats.pitchedWood);
  stbdWall.position.set(0, 1.04, 0.94);
  stbdWall.castShadow = true;
  tagExplodable(stbdWall, 0, 0, 0.95);
  explodables.push(stbdWall);

  const endCapGeo = track(new THREE.BoxGeometry(0.1, 1.32, 1.8));
  const bowWall = new THREE.Mesh(endCapGeo, mats.pitchedWood);
  bowWall.position.set(4.42, 1.04, 0);
  bowWall.castShadow = true;
  tagExplodable(bowWall, 0.85, 0, 0);
  explodables.push(bowWall);

  const sternWall = new THREE.Mesh(endCapGeo, mats.pitchedWood);
  sternWall.position.set(-4.42, 1.04, 0);
  sternWall.castShadow = true;
  tagExplodable(sternWall, -0.85, 0, 0);
  explodables.push(sternWall);

  // Instanced external timber ribs along starboard & port sides (26 items -> InstancedMesh)
  const ribGeo = track(new THREE.BoxGeometry(0.08, 1.4, 0.05));
  const ribInst = new THREE.InstancedMesh(ribGeo, mats.acaciaWood, 26);
  const dummy = new THREE.Object3D();
  let rIdx = 0;
  for (let i = 0; i < 13; i++) {
    const rx = -3.9 + i * 0.65;
    dummy.position.set(rx, 1.04, 1.0);
    dummy.updateMatrix();
    ribInst.setMatrixAt(rIdx++, dummy.matrix);

    dummy.position.set(rx, 1.04, -1.0);
    dummy.updateMatrix();
    ribInst.setMatrixAt(rIdx++, dummy.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  ribInst.computeBoundingSphere();
  tagExplodable(ribInst, 0, -0.15, 0);
  explodables.push(ribInst);

  // Side Boarding Door / Ramp
  const rampGeo = track(new THREE.BoxGeometry(0.68, 0.06, 0.95));
  const ramp = new THREE.Mesh(rampGeo, mats.cedarWood);
  ramp.position.set(1.5, 0.34, 1.38);
  ramp.rotation.x = 0.42;
  ramp.castShadow = true;
  hullGroup.add(portWall, stbdWall, bowWall, sternWall, ribInst, ramp);

  tagInteractivePart(hullGroup, "ark_hull", partTargets, [1.5, 0.72, 1.05], [3.5, 1.4, 3.6]);
  root.add(hullGroup);

  // Part 2: Three Internal Timber Decks (Explode vertically so all 3 levels separate cleanly)
  const decksRoot = new THREE.Group();
  const deckGeo = track(new THREE.BoxGeometry(8.4, 0.07, 1.72));

  const deckHeights = [0.42, 0.92, 1.42];
  const deckExplodeY = [0.0, 0.65, 1.32];
  const deckMeshes: THREE.Mesh[] = [];

  deckHeights.forEach((dy, idx) => {
    const deck = new THREE.Mesh(deckGeo, mats.cedarWood);
    deck.position.y = dy;
    deck.receiveShadow = true;
    deck.castShadow = true;
    tagExplodable(deck, 0, deckExplodeY[idx], 0);
    explodables.push(deck);
    deckMeshes.push(deck);
    decksRoot.add(deck);
  });
  tagInteractivePart(decksRoot, "three_decks", partTargets, [-2.2, 0.98, 0.65], [-1.2, 2.2, 4.1]);
  root.add(decksRoot);

  // Part 3: Interior Stalls & Provision Bays mounted on Middle & Upper Decks
  const roomsGroup = new THREE.Group();
  roomsGroup.position.y = 0.95;

  const stallWallGeo = track(new THREE.BoxGeometry(0.05, 0.36, 0.56));
  const crateGeo = track(new THREE.BoxGeometry(0.32, 0.24, 0.28));
  for (let i = -3; i <= 3; i++) {
    const sx = i * 1.08;
    const stallL = new THREE.Mesh(stallWallGeo, mats.oliveWood);
    stallL.position.set(sx, 0.18, -0.52);
    roomsGroup.add(stallL);

    const stallR = new THREE.Mesh(stallWallGeo, mats.oliveWood);
    stallR.position.set(sx, 0.18, 0.52);
    roomsGroup.add(stallR);

    if (i % 2 === 0) {
      const crate = new THREE.Mesh(crateGeo, mats.acaciaWood);
      crate.position.set(sx + 0.4, 0.14, 0);
      roomsGroup.add(crate);
    }
  }
  tagExplodable(roomsGroup, 0, 0.65, 0);
  explodables.push(roomsGroup);
  tagInteractivePart(roomsGroup, "interior_rooms", partTargets, [0, 0.32, 0], [2.4, 2.3, 3.2]);
  root.add(roomsGroup);

  // Part 4: 1-Cubit Clerestory Light-Band (Tsohar) & Pitched Timber Roof
  const tsoharGroup = new THREE.Group();
  tsoharGroup.position.y = 1.72;

  // Translucent 1-cubit clerestory skylight band with vertical cedar mullions
  const skyBandGeo = track(new THREE.BoxGeometry(8.5, 0.18, 1.76));
  const skyBand = new THREE.Mesh(skyBandGeo, mats.waterSurface);
  tsoharGroup.add(skyBand);

  const mullionGeo = track(new THREE.BoxGeometry(0.06, 0.2, 1.82));
  for (let mx = -3.8; mx <= 3.81; mx += 0.95) {
    const mullion = new THREE.Mesh(mullionGeo, mats.cedarWood);
    mullion.position.x = mx;
    tsoharGroup.add(mullion);
  }

  // Pitched Gable Roof Wings
  const gableGeo = track(new THREE.BoxGeometry(8.9, 0.08, 1.12));
  const gableN = new THREE.Mesh(gableGeo, mats.pitchedWood);
  gableN.position.set(0, 0.22, -0.48);
  gableN.rotation.x = 0.24;
  gableN.castShadow = true;

  const gableS = new THREE.Mesh(gableGeo, mats.pitchedWood);
  gableS.position.set(0, 0.22, 0.48);
  gableS.rotation.x = -0.24;
  gableS.castShadow = true;

  const ridgeBeamGeo = track(new THREE.BoxGeometry(8.95, 0.09, 0.14));
  const ridgeBeam = new THREE.Mesh(ridgeBeamGeo, mats.castGoldTrim);
  ridgeBeam.position.y = 0.34;

  tsoharGroup.add(gableN, gableS, ridgeBeam);
  tagExplodable(tsoharGroup, 0, 1.95, 0);
  explodables.push(tsoharGroup);
  tagInteractivePart(tsoharGroup, "tsohar_roof", partTargets, [0, 0.38, 0], [3.2, 2.0, 4.2]);
  root.add(tsoharGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 6. TABLE OF SHOWBREAD & GOLDEN ALTAR OF INCENSE (Holy Place Twin Furnishings)
 */
function buildShowbreadIncenseExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const animatedSmoke: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const shadowGeo = track(new THREE.PlaneGeometry(5.6, 3.6));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Shared Sanctuary Plinth
  const plinthGeo = track(new THREE.BoxGeometry(4.4, 0.14, 2.4));
  const plinth = new THREE.Mesh(plinthGeo, mats.darkPlinthStone);
  plinth.position.y = 0.07;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  // LEFT SIDE: TABLE OF SHOWBREAD (SHULCHAN)
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-0.95, 0.14, 0);

  const legGeo = track(new THREE.CylinderGeometry(0.055, 0.042, 0.88, 14));
  [
    [-0.82, -0.44],
    [0.82, -0.44],
    [-0.82, 0.44],
    [0.82, 0.44],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.brushedGold);
    leg.position.set(lx, 0.44, lz);
    leg.castShadow = true;
    tableGroup.add(leg);
  });

  // Lower decorative frame rail
  const railLongGeo = track(new THREE.BoxGeometry(1.72, 0.09, 0.05));
  const railF = new THREE.Mesh(railLongGeo, mats.castGoldTrim);
  railF.position.set(0, 0.52, 0.44);
  const railB = new THREE.Mesh(railLongGeo, mats.castGoldTrim);
  railB.position.set(0, 0.52, -0.44);
  tableGroup.add(railF, railB);

  // Acacia inner tabletop + Golden bevelled top plate
  const woodTopGeo = track(new THREE.BoxGeometry(1.86, 0.09, 1.02));
  const woodTop = new THREE.Mesh(woodTopGeo, mats.acaciaWood);
  woodTop.position.y = 0.9;
  tableGroup.add(woodTop);

  const goldTopGeo = track(new THREE.BoxGeometry(1.94, 0.06, 1.08));
  const goldTop = new THREE.Mesh(goldTopGeo, mats.brushedGold);
  goldTop.position.y = 0.96;
  goldTop.castShadow = true;
  goldTop.receiveShadow = true;
  tagExplodable(goldTop, 0, 0.3, 0);
  explodables.push(goldTop);
  tableGroup.add(goldTop);

  // Gold Crown Rim border (Zer)
  const crownRimGeo = track(new THREE.BoxGeometry(2.0, 0.11, 0.045));
  const rimF = new THREE.Mesh(crownRimGeo, mats.castGoldTrim);
  rimF.position.set(0, 1.01, 0.54);
  const rimB = new THREE.Mesh(crownRimGeo, mats.castGoldTrim);
  rimB.position.set(0, 1.01, -0.54);
  const crownSideGeo = track(new THREE.BoxGeometry(0.045, 0.11, 1.08));
  const rimL = new THREE.Mesh(crownSideGeo, mats.castGoldTrim);
  rimL.position.set(-0.98, 1.01, 0);
  const rimR = new THREE.Mesh(crownSideGeo, mats.castGoldTrim);
  rimR.position.set(0.98, 1.01, 0);
  tableGroup.add(rimF, rimB, rimL, rimR);

  // Carrying rings & poles
  const poleGeo = track(new THREE.CylinderGeometry(0.028, 0.028, 2.75, 12));
  poleGeo.rotateZ(Math.PI / 2);
  [-0.56, 0.56].forEach((pz) => {
    const pole = new THREE.Mesh(poleGeo, mats.brushedGold);
    pole.position.set(0, 0.52, pz);
    tagExplodable(pole, 0, 0, pz > 0 ? 0.55 : -0.55);
    explodables.push(pole);
    tableGroup.add(pole);
  });

  tagInteractivePart(tableGroup, "showbread_table", partTargets, [0, 0.68, 0.56], [-0.4, 1.25, 2.35]);
  root.add(tableGroup);

  // Twelve Stacked Showbread Loaves + 2 Frankincense Gold Bowls + Libation Pitchers
  const loavesGroup = new THREE.Group();
  loavesGroup.position.set(-0.95, 1.15, 0);

  const loafGeo = track(new THREE.CylinderGeometry(0.19, 0.21, 0.065, 20));
  const censerGeo = track(new THREE.CylinderGeometry(0.11, 0.06, 0.09, 16));
  const pitcherPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.045, 0.22),
    new THREE.Vector2(0.075, 0.29),
    new THREE.Vector2(0.0, 0.29),
  ];
  const pitcherGeo = track(new THREE.LatheGeometry(pitcherPts, 20));

  [-0.36, 0.36].forEach((colX) => {
    for (let layer = 0; layer < 6; layer++) {
      const loaf = new THREE.Mesh(loafGeo, mats.bakedBread);
      loaf.position.set(colX, 0.04 + layer * 0.068, 0);
      loaf.castShadow = true;
      loavesGroup.add(loaf);
    }
    const censer = new THREE.Mesh(censerGeo, mats.castGoldTrim);
    censer.position.set(colX, 0.48, 0);
    censer.castShadow = true;
    loavesGroup.add(censer);
  });

  // Two golden libation flagons flanking the loaves
  [-0.76, 0.76].forEach((px) => {
    const jug = new THREE.Mesh(pitcherGeo, mats.castGoldTrim);
    jug.position.set(px, 0, -0.2);
    jug.castShadow = true;
    loavesGroup.add(jug);
  });

  tagExplodable(loavesGroup, 0, 0.75, 0);
  explodables.push(loavesGroup);
  tagInteractivePart(loavesGroup, "twelve_loaves", partTargets, [0, 0.56, 0], [-0.15, 0.95, 1.85]);
  root.add(loavesGroup);

  // RIGHT SIDE: GOLDEN ALTAR OF INCENSE (MIZBEACH HAKETORET)
  const incenseGroup = new THREE.Group();
  incenseGroup.position.set(1.25, 0.14, 0);

  // Inner acacia core
  const altarWoodGeo = track(new THREE.BoxGeometry(0.68, 1.24, 0.68));
  const altarWood = new THREE.Mesh(altarWoodGeo, mats.acaciaWood);
  altarWood.position.y = 0.62;
  altarWood.castShadow = true;
  incenseGroup.add(altarWood);

  // Outer hammered gold sheathing panels (explode outward cleanly!)
  const sheathFBGeo = track(new THREE.BoxGeometry(0.76, 1.26, 0.04));
  const sheathF = new THREE.Mesh(sheathFBGeo, mats.brushedGold);
  sheathF.position.set(0, 0.63, 0.38);
  sheathF.castShadow = true;
  tagExplodable(sheathF, 0, 0, 0.45);
  explodables.push(sheathF);

  const sheathB = new THREE.Mesh(sheathFBGeo, mats.brushedGold);
  sheathB.position.set(0, 0.63, -0.38);
  sheathB.castShadow = true;
  tagExplodable(sheathB, 0, 0, -0.45);
  explodables.push(sheathB);

  const sheathLRGeo = track(new THREE.BoxGeometry(0.04, 1.26, 0.72));
  const sheathL = new THREE.Mesh(sheathLRGeo, mats.brushedGold);
  sheathL.position.set(-0.38, 0.63, 0);
  tagExplodable(sheathL, -0.42, 0, 0);
  explodables.push(sheathL);

  const sheathR = new THREE.Mesh(sheathLRGeo, mats.brushedGold);
  sheathR.position.set(0.38, 0.63, 0);
  tagExplodable(sheathR, 0.42, 0, 0);
  explodables.push(sheathR);

  // Moulded gold top crown & 4 corner horns
  const altarCapGeo = track(new THREE.BoxGeometry(0.84, 0.09, 0.84));
  const altarCap = new THREE.Mesh(altarCapGeo, mats.castGoldTrim);
  altarCap.position.y = 1.28;
  altarCap.castShadow = true;
  tagExplodable(altarCap, 0, 0.45, 0);
  explodables.push(altarCap);

  const iHornGeo = track(new THREE.ConeGeometry(0.055, 0.19, 8));
  [
    [-0.36, -0.36],
    [0.36, -0.36],
    [-0.36, 0.36],
    [0.36, 0.36],
  ].forEach(([hx, hz]) => {
    const h = new THREE.Mesh(iHornGeo, mats.castGoldTrim);
    h.position.set(hx, 1.4, hz);
    tagExplodable(h, hx * 0.6, 0.55, hz * 0.6);
    explodables.push(h);
    incenseGroup.add(h);
  });

  incenseGroup.add(altarWood, sheathF, sheathB, sheathL, sheathR, altarCap);
  tagInteractivePart(incenseGroup, "incense_altar", partTargets, [0, 0.85, 0.4], [0.85, 1.2, 2.0]);
  root.add(incenseGroup);

  // Glowing Embers + Animated Ascending Incense Smoke Plumes
  const plumeGroup = new THREE.Group();
  plumeGroup.position.set(1.25, 1.47, 0);

  const emberBedGeo = track(new THREE.CylinderGeometry(0.24, 0.2, 0.04, 16));
  const emberBed = new THREE.Mesh(emberBedGeo, mats.incenseEmber);
  plumeGroup.add(emberBed);

  const wispGeo = track(new THREE.TorusGeometry(0.085, 0.022, 8, 20));
  wispGeo.rotateX(Math.PI / 2);
  for (let w = 0; w < 6; w++) {
    const wisp = new THREE.Mesh(wispGeo, mats.incenseSmoke);
    wisp.userData.phase = w * 1.05;
    wisp.position.y = 0.12 + w * 0.16;
    animatedSmoke.push(wisp);
    plumeGroup.add(wisp);
  }
  tagExplodable(plumeGroup, 0, 0.5, 0);
  explodables.push(plumeGroup);
  tagInteractivePart(plumeGroup, "incense_plumes", partTargets, [0, 0.45, 0], [0.65, 0.85, 1.8]);
  root.add(plumeGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke,
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 7. HIGH PRIEST'S BREASTPLATE (HOSHEN) & EPHOD (12 Faceted Gemstones + Urim & Thummim)
 */
function buildBreastplateExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const shadowGeo = track(new THREE.PlaneGeometry(3.2, 3.2));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Museum Pedestal Stand & Turned Bust Torso
  const baseGeo = track(new THREE.CylinderGeometry(0.68, 0.78, 0.14, 24));
  const base = new THREE.Mesh(baseGeo, mats.darkPlinthStone);
  base.position.y = 0.07;
  base.receiveShadow = true;
  root.add(base);

  const standPostGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 0.65, 16));
  const standPost = new THREE.Mesh(standPostGeo, mats.castGoldTrim);
  standPost.position.y = 0.45;
  root.add(standPost);

  // Part 1: Woven Ephod Vest & Embroidered Waist Girdle
  const ephodGroup = new THREE.Group();
  ephodGroup.position.set(0, 1.32, 0);

  const torsoGeo = track(new THREE.CylinderGeometry(0.56, 0.46, 1.15, 24));
  torsoGeo.scale(1.18, 1.0, 0.64);
  const torsoMesh = new THREE.Mesh(torsoGeo, mats.ephodFabric);
  torsoMesh.castShadow = true;
  ephodGroup.add(torsoMesh);

  // Shoulder straps
  const strapGeo = track(new THREE.BoxGeometry(0.24, 0.16, 0.56));
  [-0.42, 0.42].forEach((sx) => {
    const strap = new THREE.Mesh(strapGeo, mats.ephodFabric);
    strap.position.set(sx, 0.58, 0);
    ephodGroup.add(strap);
  });

  // Woven Gold Waist Girdle Band
  const beltGeo = track(new THREE.CylinderGeometry(0.49, 0.48, 0.18, 24));
  beltGeo.scale(1.18, 1.0, 0.66);
  const beltMesh = new THREE.Mesh(beltGeo, mats.brushedGold);
  beltMesh.position.y = -0.44;
  ephodGroup.add(beltMesh);

  tagInteractivePart(ephodGroup, "ephod_robe", partTargets, [-0.58, -0.1, 0.25], [-0.95, 0.35, 1.95]);
  root.add(ephodGroup);

  // Part 2: Engraved Onyx Shoulder Stones + Braided Gold Chains
  const shouldersGroup = new THREE.Group();
  shouldersGroup.position.set(0, 1.98, 0);

  const bezelShoulderGeo = track(new THREE.CylinderGeometry(0.115, 0.125, 0.055, 18));
  const onyxCabGeo = track(new THREE.SphereGeometry(0.09, 18, 12));
  onyxCabGeo.scale(1.0, 0.48, 1.25);

  [-0.42, 0.42].forEach((sx) => {
    const bezel = new THREE.Mesh(bezelShoulderGeo, mats.castGoldTrim);
    bezel.position.set(sx, 0, 0);
    shouldersGroup.add(bezel);

    const onyx = new THREE.Mesh(onyxCabGeo, mats.onyxGem);
    onyx.position.set(sx, 0.032, 0);
    shouldersGroup.add(onyx);

    // Twisted Gold Chain down to Breastplate upper corners
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.02, 0.08),
      new THREE.Vector3(sx * 0.92, -0.14, 0.34),
      new THREE.Vector3(sx * 0.85, -0.26, 0.4),
    ]);
    const chainGeo = track(new THREE.TubeGeometry(chainCurve, 18, 0.018, 8, false));
    const chain = new THREE.Mesh(chainGeo, mats.castGoldTrim);
    shouldersGroup.add(chain);
  });

  tagExplodable(shouldersGroup, 0, 0.35, 0);
  explodables.push(shouldersGroup);
  tagInteractivePart(shouldersGroup, "onyx_shoulders", partTargets, [0.44, 0.06, 0.05], [0.8, 0.45, 1.55]);
  root.add(shouldersGroup);

  // Part 3: Urim & Thummim Sacred Pouch Pocket (slides forward on Explode!)
  const urimGroup = new THREE.Group();
  urimGroup.position.set(0, 1.44, 0.32);

  const pouchGeo = track(new THREE.BoxGeometry(0.72, 0.72, 0.04));
  const pouch = new THREE.Mesh(pouchGeo, mats.ephodFabric);
  urimGroup.add(pouch);

  const lotGeo = track(new THREE.DodecahedronGeometry(0.085, 0));
  const urimStone = new THREE.Mesh(lotGeo, mats.whiteQuartz);
  urimStone.position.set(-0.14, 0, 0.055);
  const thummimStone = new THREE.Mesh(lotGeo, mats.onyxGem);
  thummimStone.position.set(0.14, 0, 0.055);
  urimGroup.add(urimStone, thummimStone);

  tagExplodable(urimGroup, 0, 0, 0.38);
  explodables.push(urimGroup);
  tagInteractivePart(urimGroup, "urim_thummim", partTargets, [0, -0.05, 0.1], [-0.45, 0.2, 1.45]);
  root.add(urimGroup);

  // Part 4: Hoshen Breastplate Gold Frame & 12 Faceted Tribal Gemstones (4 Rows × 3 Columns)
  const hoshenGroup = new THREE.Group();
  hoshenGroup.position.set(0, 1.44, 0.41);

  const plateBackGeo = track(new THREE.BoxGeometry(0.78, 0.78, 0.045));
  const plateBack = new THREE.Mesh(plateBackGeo, mats.brushedGold);
  plateBack.castShadow = true;
  hoshenGroup.add(plateBack);

  const bezelCellGeo = track(new THREE.BoxGeometry(0.185, 0.145, 0.045));
  const gemFacetGeo = track(new THREE.OctahedronGeometry(0.068, 0));
  gemFacetGeo.scale(1.15, 0.85, 0.58);

  let gIdx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const gx = (col - 1) * 0.22;
      const gy = (1.5 - row) * 0.17;

      const bezel = new THREE.Mesh(bezelCellGeo, mats.castGoldTrim);
      bezel.position.set(gx, gy, 0.025);
      hoshenGroup.add(bezel);

      const gem = new THREE.Mesh(gemFacetGeo, mats.gemMaterials[gIdx % mats.gemMaterials.length]);
      gem.position.set(gx, gy, 0.055);
      gem.rotation.z = Math.PI * 0.25;
      hoshenGroup.add(gem);
      gIdx++;
    }
  }

  tagExplodable(hoshenGroup, 0, 0, 0.78);
  explodables.push(hoshenGroup);
  tagInteractivePart(hoshenGroup, "gemstones_12", partTargets, [0, 0.08, 0.08], [0.15, 0.1, 1.25]);
  root.add(hoshenGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 8. TOWER OF BABEL (Stepped Mesopotamian Ziggurat — Genesis 11)
 */
function buildBabelExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const shadowGeo = track(new THREE.PlaneGeometry(10.5, 10.5));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Mudbrick Desert Plinth
  const baseApronGeo = track(new THREE.BoxGeometry(7.2, 0.14, 7.2));
  const baseApron = new THREE.Mesh(baseApronGeo, mats.courtyardStone);
  baseApron.position.y = 0.07;
  baseApron.receiveShadow = true;
  root.add(baseApron);

  // Inner Bitumen-Bound Core (Revealed cleanly as outer brick tiers lift/separate)
  const coreGroup = new THREE.Group();
  coreGroup.position.y = 0.14;
  [
    { w: 4.9, h: 0.56, y: 0.28 },
    { w: 4.0, h: 0.54, y: 0.83 },
    { w: 3.1, h: 0.52, y: 1.36 },
    { w: 2.2, h: 0.5, y: 1.87 },
    { w: 1.4, h: 0.48, y: 2.36 },
  ].forEach((c) => {
    const cg = track(new THREE.BoxGeometry(c.w, c.h, c.w));
    const cm = new THREE.Mesh(cg, mats.bitumenCore);
    cm.position.y = c.y;
    cm.castShadow = true;
    coreGroup.add(cm);
  });
  tagInteractivePart(coreGroup, "bitumen_core", partTargets, [-1.4, 1.3, 1.4], [-2.2, 1.4, 2.4]);
  root.add(coreGroup);

  // Part 1: 6 Outer Baked-Brick Stepped Cladding Tiers + 40 Instanced Buttress Pilasters
  const tiersGroup = new THREE.Group();
  tiersGroup.position.y = 0.14;

  const tierConfigs = [
    { w: 5.8, h: 0.54, y: 0.27, ey: 0.08 },
    { w: 4.85, h: 0.52, y: 0.8, ey: 0.28 },
    { w: 3.9, h: 0.5, y: 1.31, ey: 0.52 },
    { w: 2.98, h: 0.48, y: 1.8, ey: 0.78 },
    { w: 2.12, h: 0.45, y: 2.26, ey: 1.05 },
  ];

  tierConfigs.forEach((t) => {
    const shell = new THREE.Group();
    shell.position.y = t.y;
    const thickness = 0.22;

    const fbGeo = track(new THREE.BoxGeometry(t.w, t.h, thickness));
    const f = new THREE.Mesh(fbGeo, mats.bakedBrick);
    f.position.z = t.w / 2 - thickness / 2;
    f.castShadow = true;
    f.receiveShadow = true;

    const b = new THREE.Mesh(fbGeo, mats.bakedBrick);
    b.position.z = -t.w / 2 + thickness / 2;
    b.castShadow = true;

    const lrGeo = track(new THREE.BoxGeometry(thickness, t.h, t.w - thickness * 2));
    const l = new THREE.Mesh(lrGeo, mats.bakedBrick);
    l.position.x = -t.w / 2 + thickness / 2;
    l.castShadow = true;

    const r = new THREE.Mesh(lrGeo, mats.bakedBrick);
    r.position.x = t.w / 2 - thickness / 2;
    r.castShadow = true;

    shell.add(f, b, l, r);
    tagExplodable(shell, 0, t.ey, 0);
    explodables.push(shell);
    tiersGroup.add(shell);
  });

  // 36 Buttress Pilasters around Tier 1 via InstancedMesh
  const pilGeo = track(new THREE.BoxGeometry(0.16, 0.56, 0.12));
  const pilInst = new THREE.InstancedMesh(pilGeo, mats.bakedBrick, 36);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  for (let side = 0; side < 4; side++) {
    for (let k = -4; k <= 4; k++) {
      if (side === 0 && Math.abs(k) <= 1) continue; // front stair gap
      if (pIdx >= 36) break;
      const offset = k * 0.58;
      if (side === 0) {
        dummy.position.set(offset, 0.28, 2.94);
        dummy.rotation.y = 0;
      } else if (side === 1) {
        dummy.position.set(offset, 0.28, -2.94);
        dummy.rotation.y = 0;
      } else if (side === 2) {
        dummy.position.set(2.94, 0.28, offset);
        dummy.rotation.y = Math.PI / 2;
      } else {
        dummy.position.set(-2.94, 0.28, offset);
        dummy.rotation.y = Math.PI / 2;
      }
      dummy.updateMatrix();
      pilInst.setMatrixAt(pIdx++, dummy.matrix);
    }
  }
  pilInst.count = pIdx;
  pilInst.instanceMatrix.needsUpdate = true;
  pilInst.computeBoundingSphere();
  tiersGroup.add(pilInst);
  tagInteractivePart(tiersGroup, "ziggurat_tiers", partTargets, [2.2, 1.35, 1.8], [3.2, 1.6, 3.2]);
  root.add(tiersGroup);

  // Part 2: Triple Monumental Front Stairways
  const stairsGroup = new THREE.Group();
  stairsGroup.position.set(0, 0.14, 2.92);

  // Central stair ramp + stepped treads
  const cRampGeo = track(new THREE.BoxGeometry(0.74, 0.18, 1.6));
  const cRamp = new THREE.Mesh(cRampGeo, mats.bakedBrick);
  cRamp.position.set(0, 0.58, 0.45);
  cRamp.rotation.x = 0.56;
  cRamp.castShadow = true;
  stairsGroup.add(cRamp);

  // Left & Right flanking stairways converging at Gatehouse
  [-1, 1].forEach((dir) => {
    const sRamp = new THREE.Mesh(cRampGeo, mats.bakedBrick);
    sRamp.position.set(dir * 1.15, 0.44, 0.05);
    sRamp.rotation.z = dir * 0.44;
    sRamp.castShadow = true;
    stairsGroup.add(sRamp);
  });

  // Gatehouse Landing Porch
  const gateGeo = track(new THREE.BoxGeometry(1.1, 0.96, 0.52));
  const gate = new THREE.Mesh(gateGeo, mats.bakedBrick);
  gate.position.set(0, 0.88, -0.2);
  gate.castShadow = true;
  stairsGroup.add(gate);

  tagExplodable(stairsGroup, 0, 0, 0.85);
  explodables.push(stairsGroup);
  tagInteractivePart(stairsGroup, "grand_staircase", partTargets, [0, 0.72, 0.42], [1.6, 1.1, 2.5]);
  root.add(stairsGroup);

  // Part 3: Unfinished Summit Crown, Brick Stacks & Cedar Builder Hoists
  const summitGroup = new THREE.Group();
  summitGroup.position.y = 2.65;

  const partialWallGeo = track(new THREE.BoxGeometry(1.45, 0.34, 0.18));
  const w1 = new THREE.Mesh(partialWallGeo, mats.bakedBrick);
  w1.position.set(0, 0.17, -0.64);
  const w2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.24, 0.18)), mats.bakedBrick);
  w2.position.set(-0.28, 0.12, 0.64);
  const w3 = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.42, 1.4)), mats.bakedBrick);
  w3.position.set(-0.64, 0.21, 0);

  // Stacked unlaid bricks
  const palletGeo = track(new THREE.BoxGeometry(0.32, 0.18, 0.32));
  const pallet = new THREE.Mesh(palletGeo, mats.bakedBrick);
  pallet.position.set(0.32, 0.09, 0.12);

  // Twin wooden builder hoist cranes
  const mastGeo = track(new THREE.CylinderGeometry(0.032, 0.04, 0.95, 8));
  const boomGeo = track(new THREE.CylinderGeometry(0.022, 0.026, 0.82, 8));
  [
    [0.52, -0.35],
    [-0.45, 0.42],
  ].forEach(([cx, cz], idx) => {
    const mast = new THREE.Mesh(mastGeo, mats.cedarWood);
    mast.position.set(cx, 0.45, cz);
    mast.castShadow = true;
    summitGroup.add(mast);

    const boom = new THREE.Mesh(boomGeo, mats.acaciaWood);
    boom.position.set(cx + (idx === 0 ? -0.2 : 0.2), 0.95, cz);
    boom.rotation.z = idx === 0 ? 1.05 : -1.05;
    summitGroup.add(boom);
  });

  summitGroup.add(w1, w2, w3, pallet);
  tagExplodable(summitGroup, 0, 1.45, 0);
  explodables.push(summitGroup);
  tagInteractivePart(summitGroup, "unfinished_crown", partTargets, [0, 0.65, 0], [1.9, 1.15, 2.3]);
  root.add(summitGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 9. BRAZEN SERPENT STANDARD (Nehushtan — Helical Sculpted Bronze & Acacia Pole)
 */
function buildNehushtanExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const shadowGeo = track(new THREE.PlaneGeometry(3.4, 3.4));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Part 1: Sinai Desert Stone Outcrop & Bronze Socket
  const outcropGroup = new THREE.Group();
  const rockBaseGeo = track(new THREE.CylinderGeometry(0.88, 1.12, 0.24, 9));
  const rockBase = new THREE.Mesh(rockBaseGeo, mats.courtyardStone);
  rockBase.position.y = 0.12;
  rockBase.receiveShadow = true;
  rockBase.castShadow = true;
  outcropGroup.add(rockBase);

  const rockTierGeo = track(new THREE.CylinderGeometry(0.56, 0.78, 0.2, 8));
  const rockTier = new THREE.Mesh(rockTierGeo, mats.darkPlinthStone);
  rockTier.position.y = 0.34;
  rockTier.castShadow = true;
  outcropGroup.add(rockTier);

  const socketGeo = track(new THREE.CylinderGeometry(0.14, 0.22, 0.26, 16));
  const socket = new THREE.Mesh(socketGeo, mats.hammeredBronze);
  socket.position.y = 0.52;
  socket.castShadow = true;
  outcropGroup.add(socket);

  tagInteractivePart(outcropGroup, "sinai_outcrop", partTargets, [0, 0.38, 0.55], [1.4, 0.8, 1.9]);
  root.add(outcropGroup);

  // Part 2: Tall Acacia Battle Standard Shaft + Bronze Binding Collars
  const shaftGroup = new THREE.Group();
  shaftGroup.position.y = 0.56;

  const poleGeo = track(new THREE.CylinderGeometry(0.052, 0.068, 2.75, 16));
  const pole = new THREE.Mesh(poleGeo, mats.acaciaWood);
  pole.position.y = 1.375;
  pole.castShadow = true;
  shaftGroup.add(pole);

  const collarGeo = track(new THREE.CylinderGeometry(0.072, 0.072, 0.08, 16));
  [0.35, 1.15, 1.95].forEach((cy) => {
    const collar = new THREE.Mesh(collarGeo, mats.hammeredBronze);
    collar.position.y = cy;
    shaftGroup.add(collar);
  });

  tagExplodable(shaftGroup, -0.35, 0.15, 0);
  explodables.push(shaftGroup);
  tagInteractivePart(shaftGroup, "acacia_shaft", partTargets, [0, 1.0, 0.1], [1.4, 0.35, 1.8]);
  root.add(shaftGroup);

  // Part 3: Horizontal Crossbar & Gold Sunburst Finial
  const crossbarGroup = new THREE.Group();
  crossbarGroup.position.y = 2.86;

  const crossGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 1.55, 14));
  crossGeo.rotateZ(Math.PI / 2);
  const crossBeam = new THREE.Mesh(crossGeo, mats.acaciaWood);
  crossBeam.castShadow = true;
  crossbarGroup.add(crossBeam);

  const capGeo = track(new THREE.SphereGeometry(0.055, 14, 12));
  [-0.78, 0.78].forEach((cx) => {
    const cap = new THREE.Mesh(capGeo, mats.castGoldTrim);
    cap.position.x = cx;
    crossbarGroup.add(cap);
  });

  const finialRingGeo = track(new THREE.TorusGeometry(0.14, 0.025, 10, 24));
  const finialRing = new THREE.Mesh(finialRingGeo, mats.castGoldTrim);
  finialRing.position.y = 0.42;
  crossbarGroup.add(finialRing);

  const finialOrbGeo = track(new THREE.SphereGeometry(0.08, 16, 12));
  const finialOrb = new THREE.Mesh(finialOrbGeo, mats.castGoldTrim);
  finialOrb.position.y = 0.42;
  crossbarGroup.add(finialOrb);

  tagExplodable(crossbarGroup, 0, 0.55, 0);
  explodables.push(crossbarGroup);
  tagInteractivePart(crossbarGroup, "standard_crossbar", partTargets, [0.55, 0.08, 0], [1.1, 0.45, 1.75]);
  root.add(crossbarGroup);

  // Part 4: Coiled Helical Bronze Serpent (Nehushtan)
  const serpentGroup = new THREE.Group();
  const serpentPts: THREE.Vector3[] = [];
  const totalSamples = 42;
  for (let i = 0; i <= totalSamples; i++) {
    const t = i / totalSamples;
    const angle = t * Math.PI * 6.2; // >3 helical turns
    const radius = t < 0.78 ? 0.145 : 0.16 + (t - 0.78) * 1.45;
    const y = 1.15 + t * 1.88 + Math.sin(t * Math.PI) * 0.06;
    const x = Math.cos(angle) * radius * (t > 0.85 ? 1.55 : 1.0);
    const z = Math.sin(angle) * radius * (t > 0.85 ? 0.6 : 1.0);
    serpentPts.push(new THREE.Vector3(x, y, z));
  }
  // Curve head forward & downward dramatically above crossbar
  const endPt = serpentPts[serpentPts.length - 1];
  serpentPts.push(new THREE.Vector3(endPt.x * 0.4, 3.02, 0.36));
  serpentPts.push(new THREE.Vector3(0.06, 2.94, 0.52));

  const serpentCurve = new THREE.CatmullRomCurve3(serpentPts);
  const serpentBodyGeo = track(new THREE.TubeGeometry(serpentCurve, 96, 0.044, 12, false));
  const serpentBody = new THREE.Mesh(serpentBodyGeo, mats.serpentBronze);
  serpentBody.castShadow = true;
  serpentGroup.add(serpentBody);

  // Sculpted Serpent Hood Collar & Head
  const headGeo = track(new THREE.ConeGeometry(0.082, 0.22, 10));
  headGeo.rotateX(Math.PI * 0.52);
  const serpentHead = new THREE.Mesh(headGeo, mats.serpentBronze);
  serpentHead.position.set(0.06, 2.92, 0.58);
  serpentHead.castShadow = true;
  serpentGroup.add(serpentHead);

  const hoodGeo = track(new THREE.CylinderGeometry(0.095, 0.055, 0.12, 12));
  hoodGeo.scale(1.3, 1.0, 0.65);
  const hood = new THREE.Mesh(hoodGeo, mats.castGoldTrim);
  hood.position.set(0.06, 2.95, 0.47);
  serpentGroup.add(hood);

  tagExplodable(serpentGroup, 0.45, 0.2, 0.45);
  explodables.push(serpentGroup);
  tagInteractivePart(serpentGroup, "bronze_serpent", partTargets, [0.1, 2.45, 0.32], [1.1, 0.35, 1.7]);
  root.add(serpentGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 10. GARDEN TOMB & ROLLED SEALING STONE (Matthew 27–28 & John 20)
 */
function buildGardenTombExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const shadowGeo = track(new THREE.PlaneGeometry(8.4, 6.2));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Garden Stone Courtyard Floor
  const yardGeo = track(new THREE.BoxGeometry(6.8, 0.14, 4.8));
  const yard = new THREE.Mesh(yardGeo, mats.courtyardStone);
  yard.position.y = -0.05;
  yard.receiveShadow = true;
  root.add(yard);

  // Part 1: Rock-Hewn Tomb Chamber & Liftable Limestone Hillside Facade
  const tombGroup = new THREE.Group();
  tombGroup.position.set(-0.35, 0.02, -0.65);

  // Interior Dark Rock Cave Floor + Back & Side Walls
  const caveFloorGeo = track(new THREE.BoxGeometry(3.4, 0.08, 2.3));
  const caveFloor = new THREE.Mesh(caveFloorGeo, mats.carvedRockDark);
  caveFloor.position.y = 0.04;
  caveFloor.receiveShadow = true;
  tombGroup.add(caveFloor);

  const backRockGeo = track(new THREE.BoxGeometry(3.6, 1.9, 0.42));
  const backRock = new THREE.Mesh(backRockGeo, mats.jerusalemAshlar);
  backRock.position.set(0, 0.95, -1.2);
  backRock.castShadow = true;
  backRock.receiveShadow = true;

  const sideRockGeo = track(new THREE.BoxGeometry(0.42, 1.9, 2.5));
  const leftRock = new THREE.Mesh(sideRockGeo, mats.jerusalemAshlar);
  leftRock.position.set(-1.65, 0.95, -0.05);
  leftRock.castShadow = true;

  const rightRock = new THREE.Mesh(sideRockGeo, mats.jerusalemAshlar);
  rightRock.position.set(1.65, 0.95, -0.05);
  rightRock.castShadow = true;
  tombGroup.add(backRock, leftRock, rightRock);

  // Carved Front Facade Wall with Low Tomb Doorway Arch
  const frontPierGeo = track(new THREE.BoxGeometry(1.15, 1.85, 0.34));
  const frontL = new THREE.Mesh(frontPierGeo, mats.jerusalemAshlar);
  frontL.position.set(-1.05, 0.925, 1.08);
  frontL.castShadow = true;
  const frontR = new THREE.Mesh(frontPierGeo, mats.jerusalemAshlar);
  frontR.position.set(1.05, 0.925, 1.08);
  frontR.castShadow = true;

  const lintelGeo = track(new THREE.BoxGeometry(3.55, 0.56, 0.38));
  const lintel = new THREE.Mesh(lintelGeo, mats.jerusalemAshlar);
  lintel.position.set(0, 1.58, 1.08);
  lintel.castShadow = true;

  // Keep roof solid limestone slab explodable upward!
  const roofRockGeo = track(new THREE.BoxGeometry(3.85, 0.36, 2.85));
  const roofRock = new THREE.Mesh(roofRockGeo, mats.jerusalemAshlar);
  roofRock.position.set(0, 2.04, -0.02);
  roofRock.castShadow = true;
  tagExplodable(roofRock, 0, 1.65, 0);
  explodables.push(roofRock);

  const upperHillGeo = track(new THREE.BoxGeometry(3.2, 0.32, 2.1));
  const upperHill = new THREE.Mesh(upperHillGeo, mats.courtyardStone);
  upperHill.position.set(0, 2.34, -0.2);
  tagExplodable(upperHill, 0, 1.75, 0);
  explodables.push(upperHill);

  // Lift lintel/front slightly on explode so the empty tomb interior reads clearly from front too
  tagExplodable(lintel, 0, 1.4, 0);
  explodables.push(lintel);

  tombGroup.add(frontL, frontR, lintel, roofRock, upperHill);
  tagInteractivePart(tombGroup, "tomb_chamber", partTargets, [-1.05, 1.55, 1.2], [-2.1, 1.35, 3.2]);
  root.add(tombGroup);

  // Part 2: Carved Inner Stone Burial Bench + Folded Burial Cloths & Sudarium
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-0.35, 0.1, -0.95);

  const benchGeo = track(new THREE.BoxGeometry(2.25, 0.42, 0.92));
  const bench = new THREE.Mesh(benchGeo, mats.jerusalemAshlar);
  bench.position.y = 0.21;
  bench.receiveShadow = true;
  benchGroup.add(bench);

  // Folded main linen shroud
  const shroudGeo = track(new THREE.BoxGeometry(0.95, 0.08, 0.46));
  const shroud = new THREE.Mesh(shroudGeo, mats.linenShroud);
  shroud.position.set(-0.22, 0.46, 0.02);
  shroud.rotation.y = 0.08;
  benchGroup.add(shroud);

  // Separately rolled headpiece (Sudarium)
  const sudariumGeo = track(new THREE.CylinderGeometry(0.085, 0.085, 0.28, 14));
  sudariumGeo.rotateZ(Math.PI / 2);
  const sudarium = new THREE.Mesh(sudariumGeo, mats.linenShroud);
  sudarium.position.set(0.68, 0.49, -0.08);
  sudarium.rotation.y = -0.35;
  benchGroup.add(sudarium);

  tagExplodable(benchGroup, 0, 0.35, 0.35);
  explodables.push(benchGroup);
  tagInteractivePart(benchGroup, "burial_linens", partTargets, [0, 0.55, 0], [0.85, 1.45, 2.3]);
  root.add(benchGroup);

  // Part 3: Chiseled Stone Track Groove & Heavy Circular Sealing Stone (Rolled Aside!)
  const stoneGroup = new THREE.Group();
  stoneGroup.position.set(-0.35, 0.02, 0.68);

  const grooveGeo = track(new THREE.BoxGeometry(3.4, 0.1, 0.34));
  const groove = new THREE.Mesh(grooveGeo, mats.darkPlinthStone);
  groove.position.set(0.65, 0.05, 0.12);
  groove.receiveShadow = true;
  stoneGroup.add(groove);

  // Circular Limestone Sealing Millstone positioned cleanly to the right of doorway (rolled open!)
  const millstoneGeo = track(new THREE.CylinderGeometry(0.76, 0.76, 0.22, 32));
  millstoneGeo.rotateX(Math.PI / 2);
  const millstone = new THREE.Mesh(millstoneGeo, mats.jerusalemAshlar);
  millstone.position.set(1.25, 0.82, 0.12);
  millstone.castShadow = true;
  tagExplodable(millstone, 0.75, 0, 0);
  explodables.push(millstone);
  stoneGroup.add(millstone);

  tagInteractivePart(stoneGroup, "rolling_stone", partTargets, [1.25, 0.92, 0.22], [1.4, 1.15, 2.4]);
  root.add(stoneGroup);

  // Part 4: Garden Olive Tree & Limestone Terrace Planter
  const gardenGroup = new THREE.Group();
  gardenGroup.position.set(2.35, 0.02, -0.55);

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, 0.65, 0.06),
    new THREE.Vector3(0.06, 1.35, -0.04),
    new THREE.Vector3(0.18, 1.85, 0.08),
  ]);
  const trunkGeo = track(new THREE.TubeGeometry(trunkCurve, 18, 0.14, 10, false));
  const trunk = new THREE.Mesh(trunkGeo, mats.oliveWood);
  trunk.castShadow = true;
  gardenGroup.add(trunk);

  const canopyGeo = track(new THREE.IcosahedronGeometry(0.58, 1));
  [
    [0.12, 2.05, 0.05, 1.1],
    [-0.36, 1.85, 0.22, 0.82],
    [0.45, 1.82, -0.18, 0.78],
  ].forEach(([cx, cy, cz, cs]) => {
    const leafCluster = new THREE.Mesh(canopyGeo, mats.gardenFoliage);
    leafCluster.position.set(cx, cy, cz);
    leafCluster.scale.set(cs * 1.15, cs * 0.78, cs);
    leafCluster.castShadow = true;
    gardenGroup.add(leafCluster);
  });

  tagInteractivePart(gardenGroup, "garden_olive", partTargets, [0, 1.7, 0.25], [1.9, 1.1, 2.6]);
  root.add(gardenGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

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
