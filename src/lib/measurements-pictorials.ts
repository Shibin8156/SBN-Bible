import type { Locale } from "../types/bible";
import type { MeasurementCategoryId } from "../types/measurements";
import type { Measure3DDomain } from "./measures-ai";

import cubitScalesImg from "../assets/images/measurement_scales_cubit_1794939189743.jpg";
import coinsPlateImg from "../assets/images/measure_coins_plate_1795188290349.jpg";
import vesselsPlateImg from "../assets/images/measure_vessels_plate_1795188291570.jpg";
import arkPlateImg from "../assets/images/measure_ark_plate_1795188291252.jpg";
import sundialImg from "../assets/images/timeline_stone_sundial_1794939189623.jpg";
import templeImg from "../assets/images/reconstruction_second_temple_1794744526292.jpg";

export interface MeasurePictorialPlate {
  id: string;
  domain3d: Measure3DDomain;
  imageSrc: string;
  altEn: string;
  altMl: string;
  titleEn: string;
  titleMl: string;
  captionEn: string;
  captionMl: string;
  scaleRuleEn: string;
  scaleRuleMl: string;
}

const PLATES: Record<string, MeasurePictorialPlate> = {
  cubit: {
    id: "cubit",
    domain3d: "length",
    imageSrc: cubitScalesImg,
    altEn: "Ancient carved cubit rod beside balanced stone weights on warm limestone",
    altMl: "പൗരാണിക മുഴം അളവുകോലും കല്ലുതൂക്കക്കട്ടികളും",
    titleEn: "The Human-Body Ruler & Balance Weights",
    titleMl: "ശരീരഭാഗങ്ങളെ ആധാരമാക്കിയ അളവുകോൽ",
    captionEn: "In Bible times, you didn't need a plastic tape measure—your forearm (1 cubit), stretched hand (1 span), and four fingers (1 palm) traveled everywhere with you.",
    captionMl: "ബൈബിൾ കാലത്ത് അളവുകോൽ മനുഷ്യന്റെ കൈത്തണ്ടയായിരുന്നു: കൈമുട്ടു മുതൽ വിരലറ്റം വരെ 1 മുഴം (~45 സെ.മീ), വിടർത്തിയ കൈ 1 ചാൺ.",
    scaleRuleEn: "1 Cubit = 2 Spans = 6 Handbreadths ≈ 44.5 cm (17.5 in)",
    scaleRuleMl: "1 മുഴം = 2 ചാൺ = 6 കൈപ്പടം ≈ 44.5 സെ.മീ",
  },
  arkArchitecture: {
    id: "arkArchitecture",
    domain3d: "length",
    imageSrc: arkPlateImg,
    altEn: "Carved cedar cubit measuring rod next to bronze plumb bob and wooden Noah's Ark model",
    altMl: "ദേവദാരു മുഴം അളവുകോലും നോഹയുടെ പെട്ടകത്തിന്റെ ചെറുമാതൃകയും",
    titleEn: "Building Noah's Ark & Sacred Courtyards by Cubits",
    titleMl: "നോഹയുടെ പെട്ടകവും കൂടാരവും പണിത അളവ്",
    captionEn: "Carpenters laid carved cedar cubit sticks end-to-end with bronze plumb bobs to keep massive three-story timbers and courtyard walls straight.",
    captionMl: "മൂന്നു നിലകളുള്ള പെട്ടകവും തിരുനിവാസത്തിന്റെ മതിലുകളും പണിയാൻ ആശാരിമാർ മുഴക്കോലും തൂക്കുകട്ടയും ഉപയോഗിച്ചു.",
    scaleRuleEn: "Noah's Ark: 300 × 50 × 30 cubits (134 m long — longer than a soccer field)",
    scaleRuleMl: "പെട്ടകം: 300 × 50 × 30 മുഴം (134 മീറ്റർ നീളം)",
  },
  templeScale: {
    id: "templeScale",
    domain3d: "length",
    imageSrc: templeImg,
    altEn: "Architectural courtyard and pillars of Jerusalem's Second Temple",
    altMl: "യെരുശലേം ദൈവാലയത്തിന്റെ പ്രാകാരവും തൂണുകളും",
    titleEn: "Jerusalem Temple & City Distances",
    titleMl: "യെരുശലേം ആലയവും നഗര ദൂരങ്ങളും",
    captionEn: "Huge limestone ashlars, royal gates, and Sabbath walking limits were measured using reeds (6 long cubits) and Roman paces.",
    captionMl: "ആലയ കല്ലുകളും ശബ്ബത്ത് ദൂരവും 6 മുഴമുള്ള അളവുകോലും (റീഡ്) കാൽചുവടുകളും ഉപയോഗിച്ചാണ് അളന്നത്.",
    scaleRuleEn: "1 Measuring Reed ≈ 3.1 m · Sabbath Walk = 2,000 cubits (~900 m)",
    scaleRuleMl: "1 അളവുകോൽ ≈ 3.1 മീ · ശബ്ബത്ത് യാത്ര ≈ 900 മീ",
  },
  weight: {
    id: "weight",
    domain3d: "weight",
    imageSrc: cubitScalesImg,
    altEn: "Ancient Judean stone weights and brass balance pan",
    altMl: "പുരാതന യഹൂദ കല്ലുതൂക്കക്കട്ടികളും തുലാസും",
    titleEn: "Two-Pan Brass Scales & Carved Stone Weights",
    titleMl: "തുലാസും കല്ലുതൂക്കക്കട്ടികളും",
    captionEn: "Before minted coins existed, silver and grain were weighed on a brass balance against inscribed limestone weights kept in a merchant's pouch.",
    captionMl: "നാണയങ്ങൾ ഇല്ലാതിരുന്ന കാലത്ത് സ്വർണ്ണവും വെള്ളിയും ചെറിയ കല്ലുതൂക്കക്കട്ടികളും തുലാസിൽ തൂക്കിയാണ് വില നിശ്ചയിച്ചിരുന്നത്.",
    scaleRuleEn: "1 Shekel = 11.33 g (≈ 2 quarters) · 1 Talent = 34.2 kg (75 lb)",
    scaleRuleMl: "1 ശേക്കെൽ = 11.33 ഗ്രാം · 1 താലന്ത് = 34.2 കി.ഗ്രാം",
  },
  coins: {
    id: "coins",
    domain3d: "currency",
    imageSrc: coinsPlateImg,
    altEn: "Silver Roman denarius, Tyrian shekel stater, and bronze widow's mite lepton beside wheat stalks",
    altMl: "റോമൻ വെള്ളി ദീനാർ, സോര്യൻ ശേക്കെൽ, വിധവയുടെ ചെമ്പ് കാശ് എന്നിവ",
    titleEn: "Coins in Pockets: From Widow's Mite to Day's Pay",
    titleMl: "നാണയങ്ങളുടെ മൂല്യം: കാശുമുതൽ ദിവസക്കൂലി വരെ",
    captionEn: "Don't compare ancient coins to modern cents—compare them to dinner tables and workdays. One silver denarius bought a worker's full day of food and wages.",
    captionMl: "അന്നത്തെ നാണയങ്ങളെ ഇന്നത്തെ തൊഴിൽ കൂലിയുമായി താരതമ്യം ചെയ്യുക: 1 വെള്ളി ദീനാർ = 1 ദിവസത്തെ പണിക്കൂലി.",
    scaleRuleEn: "128 Mites = 1 Denarius (1 day's wages) · 1 Stater = 4 Denarii",
    scaleRuleMl: "128 കാശ് = 1 ദീനാർ (1 ദിവസക്കൂലി) · 1 സ്റ്റേറ്റർ = 4 ദീനാർ",
  },
  vessels: {
    id: "vessels",
    domain3d: "volume",
    imageSrc: vesselsPlateImg,
    altEn: "Stone Cana water jar, clay terracotta ephah amphora, and alabaster flask with grain and olives",
    altMl: "കാനായിലെ കൽഭരണി, കളിമൺ ഏഫാ പാത്രം, തൈലക്കുപ്പി എന്നിവ",
    titleEn: "Kitchen Bowls, Grain Baskets & Stone Water Jars",
    titleMl: "ധാന്യപ്പാത്രങ്ങളും കൽഭരണികളും",
    captionEn: "Dry grain (omer, seah, ephah) and liquids (log, hin, bath) shared everyday kitchen jar sizes—from a coffee-cup oil flask up to a 100-litre stone water jar.",
    captionMl: "ചെറിയ എണ്ണക്കുപ്പി (ലോദ് ≈ 300 mL) മുതൽ കല്യാണ വീട്ടിലെ വലിയ കൽഭരണി (80–120 ലിറ്റർ) വരെയുള്ള പാത്രങ്ങൾ.",
    scaleRuleEn: "1 Omer = 2.2 L soda bottle · 1 Ephah/Bath = 22 L bucket · 1 Cana Jar ≈ 39–118 L",
    scaleRuleMl: "1 ഓമെർ = 2.2 L · 1 ഏഫാ/ബാത്ത് = 22 L · കാനാ ഭരണി ≈ 80–120 L",
  },
  time: {
    id: "time",
    domain3d: "time",
    imageSrc: sundialImg,
    altEn: "Carved ancient limestone sundial casting shadow across daytime hours",
    altMl: "പകൽ മണിക്കൂറുകൾ അളക്കുന്ന പുരാതന ശിലാ സൂര്യഘടികാരം",
    titleEn: "Counting Sunlit Hours & Night Watches",
    titleMl: "സൂര്യോദയം മുതൽ മണിക്കൂറുകളും രാത്രി യാമങ്ങളും",
    captionEn: "Daytime always began at sunrise (~6:00 AM): so the 3rd hour = 9 AM, 6th hour = noon, and 9th hour = 3 PM. Night was split into four guard watches.",
    captionMl: "രാവിലെ 6 മണിക്കാണ് പകൽ 1-ാം മണിക്കൂർ തുടങ്ങുന്നത്. 6-ാം മണിക്കൂർ ഉച്ചയ്ക്ക് 12 മണിയും 9-ാം മണിക്കൂർ ഉച്ചകഴിഞ്ഞ് 3 മണിയുമാണ്.",
    scaleRuleEn: "Sunrise (~6 AM) = 0th hr · 6th hr = 12 Noon · Sunset = 12th hr (~6 PM)",
    scaleRuleMl: "1-ാം മണിക്കൂർ ≈ 7 AM · 6-ാം മണിക്കൂർ ≈ ഉച്ചയ്ക്ക് 12 PM",
  },
};

export function getPictorialPlateForUnit(
  category: MeasurementCategoryId,
  unitId?: string
): MeasurePictorialPlate {
  if (category === "currency") return PLATES.coins;
  if (category === "weight") return PLATES.weight;
  if (category === "volume" || category === "area" || category === "agriculture") {
    return PLATES.vessels;
  }
  if (category === "time" || category === "math" || category === "technical") {
    if (unitId === "molten-sea-geometry") return PLATES.arkArchitecture;
    return PLATES.time;
  }
  if (
    category === "architecture" ||
    unitId === "noahs-ark" ||
    unitId === "ark-of-covenant" ||
    unitId === "tabernacle-dimensions"
  ) {
    return PLATES.arkArchitecture;
  }
  if (
    unitId === "solomons-temple" ||
    unitId === "sabbath-day-journey" ||
    unitId === "mile-roman"
  ) {
    return PLATES.templeScale;
  }
  return PLATES.cubit;
}

export function getPictorialTitle(plate: MeasurePictorialPlate, locale: Locale): string {
  return locale === "ml" ? plate.titleMl : plate.titleEn;
}
