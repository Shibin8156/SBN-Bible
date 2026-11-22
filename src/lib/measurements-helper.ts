import type {
  MeasurementCategoryId,
  MeasurementEntry,
  MeasurementStandardVariant,
} from "../types/measurements";

export type UnitSystem = "metric" | "imperial";

export type SimpleTopicId =
  | "all"
  | "length"
  | "weight"
  | "money"
  | "containers"
  | "time";

export interface SimpleTopicGroup {
  id: SimpleTopicId;
  labelEn: string;
  labelMl: string;
  shortHintEn: string;
  shortHintMl: string;
  categories: MeasurementCategoryId[];
}

export const SIMPLE_TOPIC_GROUPS: SimpleTopicGroup[] = [
  {
    id: "all",
    labelEn: "All",
    labelMl: "എല്ലാം",
    shortHintEn: "Every biblical measure",
    shortHintMl: "എല്ലാ ബൈബിൾ അളവുകളും",
    categories: [],
  },
  {
    id: "length",
    labelEn: "Length & Size",
    labelMl: "നീളവും വലിപ്പവും",
    shortHintEn: "Cubits, spans, miles & buildings",
    shortHintMl: "മുഴം, ചാൺ, ദൂരം, നിർമ്മിതികൾ",
    categories: ["length", "architecture"],
  },
  {
    id: "weight",
    labelEn: "Weight",
    labelMl: "തൂക്കം",
    shortHintEn: "Shekels, minas & talents",
    shortHintMl: "ശേക്കെൽ, മനേ, താലന്ത്",
    categories: ["weight"],
  },
  {
    id: "money",
    labelEn: "Coins & Money",
    labelMl: "നാണയങ്ങളും പണവും",
    shortHintEn: "Denarii, mites & wages",
    shortHintMl: "ദീനാർ, കാശ്, ദിവസക്കൂലി",
    categories: ["currency"],
  },
  {
    id: "containers",
    labelEn: "Jars & Land",
    labelMl: "പാത്രങ്ങളും ഭൂമിയും",
    shortHintEn: "Baths, ephahs, jars & fields",
    shortHintMl: "ബാത്ത്, ഏഫാ, ഭരണി, കൃഷിയിടം",
    categories: ["volume", "area", "agriculture"],
  },
  {
    id: "time",
    labelEn: "Time & Math",
    labelMl: "സമയവും കണക്കും",
    shortHintEn: "Hours, watches, months & numbers",
    shortHintMl: "മണിക്കൂർ, യാമം, മാസം, സംഖ്യ",
    categories: ["time", "math", "technical"],
  },
];

export function getSimpleTopicForCategory(category: MeasurementCategoryId): SimpleTopicGroup {
  return (
    SIMPLE_TOPIC_GROUPS.find((g) => g.categories.includes(category)) ||
    SIMPLE_TOPIC_GROUPS[1]
  );
}

export function formatMeasureNumber(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (Math.abs(n) >= 10000) return Math.round(n).toLocaleString("en-US");
  if (Math.abs(n) >= 100) return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
  if (Math.abs(n) >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return n.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

export function formatClockTimeFromHour(hourNum: number): string {
  const clamped = Math.min(12, Math.max(0, hourNum));
  const rawHour24 = (6 + clamped) % 24;
  const wholeH = Math.floor(rawHour24);
  const mins = Math.round((rawHour24 - wholeH) * 60);
  const adjustedH = mins === 60 ? (wholeH + 1) % 24 : wholeH;
  const adjustedM = mins === 60 ? 0 : mins;
  const period = adjustedH >= 12 ? "PM" : "AM";
  const h12 = adjustedH % 12 === 0 ? 12 : adjustedH % 12;
  return `${h12}:${adjustedM.toString().padStart(2, "0")} ${period}`;
}

function getEverydayLengthComparison(meters: number): { en: string; ml: string } {
  if (meters <= 0) {
    return { en: "Enter a number above zero", ml: "പൂജ്യത്തേക്കാൾ വലിയ സംഖ്യ നൽകുക" };
  }
  if (meters < 0.03) {
    return {
      en: "About the width of a finger or thumb",
      ml: "ഏകദേശം ഒരു വിരലിന്റെ വീതിക്കു തുല്യം",
    };
  }
  if (meters < 0.14) {
    return {
      en: "About the width of an adult palm",
      ml: "ഒരു കൈപ്പത്തിയുടെ വീതിയോളം",
    };
  }
  if (meters < 0.35) {
    return {
      en: "About the size of a dinner plate or stretched hand",
      ml: "വിടർത്തിയ കൈച്ചാണിന്റെയോ ഒരു പ്ലേറ്റിന്റെയോ വലിപ്പം",
    };
  }
  if (meters < 0.7) {
    return {
      en: "About the length from your elbow to your fingertips",
      ml: "കൈമുട്ടു മുതൽ നടുവിരലിന്റെ അറ്റം വരെയുള്ള നീളം",
    };
  }
  if (meters < 1.3) {
    return {
      en: "About waist height (1 long step)",
      ml: "ഏകദേശം അരക്കെട്ടിന്റെ ഉയരം (ഒരു വലിയ ചുവട്)",
    };
  }
  if (meters < 2.4) {
    return {
      en: "About the height of an adult person",
      ml: "ഏകദേശം ഒരു പ്രായപൂർത്തിയായ മനുഷ്യന്റെ ഉയരം",
    };
  }
  if (meters < 5) {
    return {
      en: "About the height of a 1-story room",
      ml: "ഒരു നില കെട്ടിടത്തിന്റെ ഉയരത്തോളം",
    };
  }
  if (meters < 18) {
    return {
      en: `About ${(meters / 12).toFixed(1)}× the length of a city bus`,
      ml: `ഏകദേശം ഒരു ബസ്സിന്റെ ${(meters / 12).toFixed(1)} മടങ്ങ് നീളം`,
    };
  }
  if (meters < 180) {
    const courts = meters / 28;
    const fields = meters / 105;
    if (fields >= 0.85) {
      return {
        en: `About ${fields.toFixed(1)}× a standard soccer field`,
        ml: `ഏകദേശം ഒരു ഫുട്ബോൾ മൈതാനത്തിന്റെ ${fields.toFixed(1)} മടങ്ങ്`,
      };
    }
    return {
      en: `About ${courts.toFixed(1)}× a basketball court`,
      ml: `ഏകദേശം ഒരു ബാസ്കറ്റ്ബോൾ കോർട്ടിന്റെ ${courts.toFixed(1)} മടങ്ങ്`,
    };
  }
  const km = meters / 1000;
  const walkMins = Math.round((km / 4.8) * 60);
  return {
    en: `About a ${walkMins < 60 ? `${walkMins}-minute` : `${(walkMins / 60).toFixed(1)}-hour`} walk`,
    ml: `നടന്നാൽ ഏകദേശം ${walkMins < 60 ? `${walkMins} മിനിറ്റ്` : `${(walkMins / 60).toFixed(1)} മണിക്കൂർ`} ദൂരം`,
  };
}

function getEverydayWeightComparison(grams: number): { en: string; ml: string } {
  if (grams <= 0) {
    return { en: "Enter a number above zero", ml: "പൂജ്യത്തേക്കാൾ വലിയ സംഖ്യ നൽകുക" };
  }
  if (grams < 6) {
    return {
      en: "About the weight of a modern coin or grape",
      ml: "ഒരു ചെറിയ നാണയത്തിന്റെയോ മുന്തിരിയുടെയോ ഭാരം",
    };
  }
  if (grams < 30) {
    return {
      en: "About the weight of 2–3 coins or a slice of bread",
      ml: "രണ്ടോ മൂന്നോ നാണയങ്ങളുടെയോ ഒരു ബ്രഡ് കഷണത്തിന്റെയോ ഭാരം",
    };
  }
  if (grams < 250) {
    return {
      en: "About the weight of a smartphone or medium apple",
      ml: "ഒരു സ്മാർട്ട്ഫോണിന്റെയോ ആപ്പിളിന്റെയോ ഭാരം",
    };
  }
  if (grams < 1500) {
    return {
      en: `About ${(grams / 1000).toFixed(1)}× a 1 kg bag of sugar or rice`,
      ml: `ഏകദേശം 1 കിലോ അരിയുടെ ${(grams / 1000).toFixed(1)} മടങ്ങ് ഭാരം`,
    };
  }
  const kg = grams / 1000;
  if (kg < 25) {
    return {
      en: "About the weight of a packed travel suitcase",
      ml: "യാത്രയ്ക്കുള്ള ഒരു സ്യൂട്ട്കേസിന്റെ ഭാരത്തോളം",
    };
  }
  if (kg < 80) {
    return {
      en: "About what a strong adult can lift on their shoulders",
      ml: "ഒരു മനുഷ്യന് ചുമലിൽ എടുക്കാവുന്നത്ര ഭാരം",
    };
  }
  return {
    en: `About ${(kg / 70).toFixed(1)}× an adult person’s body weight`,
    ml: `ഏകദേശം ഒരു മനുഷ്യന്റെ ഭാരത്തിന്റെ ${(kg / 70).toFixed(1)} മടങ്ങ്`,
  };
}

function getEverydayVolumeComparison(liters: number): { en: string; ml: string } {
  if (liters <= 0) {
    return { en: "Enter a number above zero", ml: "പൂജ്യത്തേക്കാൾ വലിയ സംഖ്യ നൽകുക" };
  }
  if (liters < 0.75) {
    return {
      en: `About ${(liters * 4.2).toFixed(1)} kitchen measuring cups`,
      ml: `ഏകദേശം ${(liters * 4.2).toFixed(1)} കപ്പ് അളവ്`,
    };
  }
  if (liters < 4) {
    return {
      en: `About ${liters.toFixed(1)} standard 1-Litre water bottles`,
      ml: `ഏകദേശം ${liters.toFixed(1)} ഒരു-ലിറ്റർ വെള്ളക്കുപ്പികൾ`,
    };
  }
  if (liters < 30) {
    return {
      en: `About ${Math.max(1, Math.round(liters / 15))} household bucket(s) or a large tote`,
      ml: `ഏകദേശം ${Math.max(1, Math.round(liters / 15))} വലിയ ബക്കറ്റ് അളവ്`,
    };
  }
  return {
    en: `Fills about ${Math.round(liters)} one-litre bottles (${(liters / 150).toFixed(1)} bathtubs)`,
    ml: `ഏകദേശം ${Math.round(liters)} ലിറ്റർ കുപ്പികൾക്കു തുല്യം`,
  };
}

function getEverydayAreaComparison(sqMeters: number): { en: string; ml: string } {
  if (sqMeters <= 0) {
    return { en: "Enter a number above zero", ml: "പൂജ്യത്തേക്കാൾ വലിയ സംഖ്യ നൽകുക" };
  }
  if (sqMeters < 50) {
    return {
      en: "About the floor size of a bedroom or living room",
      ml: "ഒരു മുറിയുടെ തറവിസ്തീർണ്ണത്തോളം",
    };
  }
  if (sqMeters < 600) {
    return {
      en: `About ${(sqMeters / 260).toFixed(1)}× a doubles tennis court`,
      ml: `ഒരു ടെന്നീസ് കോർട്ടിന്റെ ഏകദേശം ${(sqMeters / 260).toFixed(1)} മടങ്ങ്`,
    };
  }
  const fields = sqMeters / 7140;
  return {
    en:
      fields >= 0.8
        ? `About ${fields.toFixed(1)}× a full soccer field`
        : "About a third of a soccer field (half a football pitch)",
    ml: `ഒരു ഫുട്ബോൾ മൈതാനത്തിന്റെ ഏകദേശം ${fields.toFixed(2)} ഭാഗം`,
  };
}

function getEverydayMoneyComparison(daysOfWages: number): { en: string; ml: string } {
  if (daysOfWages <= 0) {
    return { en: "Enter a number above zero", ml: "പൂജ്യത്തേക്കാൾ വലിയ സംഖ്യ നൽകുക" };
  }
  if (daysOfWages < 0.1) {
    const mins = Math.max(1, Math.round(daysOfWages * 600));
    return {
      en: `Small pocket change — worth roughly ${mins} minutes of a worker's day`,
      ml: `വളരെ ചെറിയ നാണയം — ഏകദേശം ${mins} മിനിറ്റത്തെ കൂലിക്ക് തുല്യം`,
    };
  }
  if (daysOfWages < 2) {
    return {
      en: `Roughly ${formatMeasureNumber(daysOfWages)} full day's pay for an ordinary farm worker`,
      ml: `ഒരു സാധാരണ തൊഴിലാളിയുടെ ഏകദേശം ${formatMeasureNumber(daysOfWages)} ദിവസത്തെ കൂലി`,
    };
  }
  if (daysOfWages < 30) {
    return {
      en: `About ${Math.round(daysOfWages)} days (~${(daysOfWages / 6).toFixed(1)} weeks) of everyday wages`,
      ml: `ഏകദേശം ${Math.round(daysOfWages)} ദിവസത്തെ (~${(daysOfWages / 6).toFixed(1)} ആഴ്ച) കൂലി`,
    };
  }
  if (daysOfWages < 365) {
    return {
      en: `Roughly ${(daysOfWages / 26).toFixed(1)} months of steady income`,
      ml: `ഏകദേശം ${(daysOfWages / 26).toFixed(1)} മാസത്തെ വരുമാനം`,
    };
  }
  const years = daysOfWages / 312;
  return {
    en: `A fortune — roughly ${formatMeasureNumber(years)} full years of a worker's wages`,
    ml: `വലിയ സമ്പത്ത് — ഒരു തൊഴിലാളിയുടെ ഏകദേശം ${formatMeasureNumber(years)} വർഷത്തെ വരുമാനം`,
  };
}

export interface ConvertedMeasurementResult {
  primary: string;
  secondary: string;
  everydayEn: string;
  everydayMl: string;
  breakdown: { labelEn: string; labelMl: string; val: string }[];
  formula: string;
}

export function convertMeasurementValue(
  qty: number,
  unit: MeasurementEntry,
  std: MeasurementStandardVariant,
  unitSystem: UnitSystem
): ConvertedMeasurementResult {
  const safeQty = Math.max(0, Number.isFinite(qty) ? qty : 0);
  const kind = unit.converter?.kind || "length";

  if (kind === "length") {
    const totalCm = safeQty * std.metricValue;
    const totalMm = totalCm * 10;
    const totalM = totalCm / 100;
    const totalKm = totalM / 1000;
    const totalIn = safeQty * (std.imperialValue ?? std.metricValue / 2.54);
    const totalFt = totalIn / 12;
    const totalMi = totalFt / 5280;

    const primaryMetric =
      totalKm >= 1
        ? `${formatMeasureNumber(totalKm)} km`
        : totalM >= 1
        ? `${formatMeasureNumber(totalM)} m`
        : `${formatMeasureNumber(totalCm)} cm`;

    const primaryImperial =
      totalMi >= 0.25
        ? `${formatMeasureNumber(totalMi)} mi (${formatMeasureNumber(totalFt)} ft)`
        : totalFt >= 2
        ? `${formatMeasureNumber(totalFt)} ft (${formatMeasureNumber(totalIn)} in)`
        : `${formatMeasureNumber(totalIn)} in`;

    const everyday = getEverydayLengthComparison(totalM);

    return {
      primary: unitSystem === "metric" ? primaryMetric : primaryImperial,
      secondary: unitSystem === "metric" ? primaryImperial : primaryMetric,
      everydayEn: everyday.en,
      everydayMl: everyday.ml,
      breakdown: [
        { labelEn: "Small (mm / cm)", labelMl: "ചെറുത് (mm / cm)", val: `${formatMeasureNumber(totalMm)} mm · ${formatMeasureNumber(totalCm)} cm` },
        { labelEn: "Standard (m / km)", labelMl: "സാധാരണം (m / km)", val: `${formatMeasureNumber(totalM)} m · ${formatMeasureNumber(totalKm)} km` },
        { labelEn: "Inches / Feet / Miles", labelMl: "ഇഞ്ച് / അടി / മൈൽ", val: `${formatMeasureNumber(totalIn)} in · ${formatMeasureNumber(totalFt)} ft · ${formatMeasureNumber(totalMi)} mi` },
      ],
      formula: `${formatMeasureNumber(safeQty)} × ${std.metricValue} cm (${std.labelEn}) = ${formatMeasureNumber(totalM)} m`,
    };
  }

  if (kind === "weight") {
    const totalG = safeQty * std.metricValue;
    const totalKg = totalG / 1000;
    const totalTonnes = totalKg / 1000;
    const totalOz = totalG / 28.3495;
    const totalLb = totalOz / 16;

    const primaryMetric =
      totalTonnes >= 1
        ? `${formatMeasureNumber(totalTonnes)} tonnes (${formatMeasureNumber(totalKg)} kg)`
        : totalKg >= 1
        ? `${formatMeasureNumber(totalKg)} kg`
        : `${formatMeasureNumber(totalG)} g`;

    const primaryImperial =
      totalLb >= 1 ? `${formatMeasureNumber(totalLb)} lb` : `${formatMeasureNumber(totalOz)} oz`;

    const everyday = getEverydayWeightComparison(totalG);

    return {
      primary: unitSystem === "metric" ? primaryMetric : primaryImperial,
      secondary: unitSystem === "metric" ? primaryImperial : primaryMetric,
      everydayEn: everyday.en,
      everydayMl: everyday.ml,
      breakdown: [
        { labelEn: "Grams", labelMl: "ഗ്രാം", val: `${formatMeasureNumber(totalG)} g` },
        { labelEn: "Kilograms", labelMl: "കിലോഗ്രാം", val: `${formatMeasureNumber(totalKg)} kg` },
        { labelEn: "Ounces / Pounds", labelMl: "ഔൺസ് / പൗണ്ട്", val: `${formatMeasureNumber(totalOz)} oz · ${formatMeasureNumber(totalLb)} lb` },
      ],
      formula: `${formatMeasureNumber(safeQty)} × ${formatMeasureNumber(std.metricValue)} g = ${formatMeasureNumber(totalKg)} kg`,
    };
  }

  if (kind === "volume") {
    const totalL = safeQty * std.metricValue;
    const totalMl = totalL * 1000;
    const totalGal = totalL / 3.78541;
    const totalQt = totalGal * 4;

    const primaryMetric = totalL >= 1 ? `${formatMeasureNumber(totalL)} L` : `${formatMeasureNumber(totalMl)} mL`;
    const primaryImperial = `${formatMeasureNumber(totalGal)} US gal (${formatMeasureNumber(totalQt)} qt)`;
    const everyday = getEverydayVolumeComparison(totalL);

    return {
      primary: unitSystem === "metric" ? primaryMetric : primaryImperial,
      secondary: unitSystem === "metric" ? primaryImperial : primaryMetric,
      everydayEn: everyday.en,
      everydayMl: everyday.ml,
      breakdown: [
        { labelEn: "Litres", labelMl: "ലിറ്റർ", val: `${formatMeasureNumber(totalL)} L (${formatMeasureNumber(totalMl)} mL)` },
        { labelEn: "US Gallons", labelMl: "യുഎസ് ഗാലൻ", val: `${formatMeasureNumber(totalGal)} gal` },
        { labelEn: "Quarts", labelMl: "ക്വാർട്ട്", val: `${formatMeasureNumber(totalQt)} qt` },
      ],
      formula: `${formatMeasureNumber(safeQty)} × ${std.metricValue} L = ${formatMeasureNumber(totalL)} L`,
    };
  }

  if (kind === "area") {
    const totalM2 = safeQty * std.metricValue;
    const totalHa = totalM2 / 10000;
    const totalAcres = totalM2 / 4046.86;
    const totalSqFt = totalM2 * 10.7639;

    const primaryMetric = totalHa >= 0.5 ? `${formatMeasureNumber(totalHa)} ha (${formatMeasureNumber(totalM2)} m²)` : `${formatMeasureNumber(totalM2)} m²`;
    const primaryImperial = `${formatMeasureNumber(totalAcres)} acres (${formatMeasureNumber(totalSqFt)} sq ft)`;
    const everyday = getEverydayAreaComparison(totalM2);

    return {
      primary: unitSystem === "metric" ? primaryMetric : primaryImperial,
      secondary: unitSystem === "metric" ? primaryImperial : primaryMetric,
      everydayEn: everyday.en,
      everydayMl: everyday.ml,
      breakdown: [
        { labelEn: "Square Metres", labelMl: "ചതുരശ്ര മീറ്റർ", val: `${formatMeasureNumber(totalM2)} m²` },
        { labelEn: "Hectares", labelMl: "ഹെക്ടർ", val: `${formatMeasureNumber(totalHa)} ha` },
        { labelEn: "Acres", labelMl: "ഏക്കർ", val: `${formatMeasureNumber(totalAcres)} acres` },
      ],
      formula: `${formatMeasureNumber(safeQty)} × ${formatMeasureNumber(std.metricValue)} m² = ${formatMeasureNumber(totalHa)} ha`,
    };
  }

  if (kind === "time_hours") {
    const clampedHr = Math.min(12, Math.max(0, safeQty));
    const approxClock = formatClockTimeFromHour(clampedHr);
    return {
      primary: `~${approxClock}`,
      secondary: `${formatMeasureNumber(clampedHr)} hrs after ~6:00 AM sunrise`,
      everydayEn: `Daytime hours were counted from sunrise (~6 AM), so the ${Math.round(clampedHr)}th hour is around ${approxClock}.`,
      everydayMl: `സൂര്യോദയം (രാവിലെ ~6) മുതലാണ് പകൽ മണിക്കൂർ എണ്ണിയിരുന്നത്; അതിനാൽ ഏകദേശം ${approxClock}.`,
      breakdown: [
        { labelEn: "Approx. Clock Time", labelMl: "ആധുനിക സമയം", val: approxClock },
        { labelEn: "Seasonal Hour Length", labelMl: "മണിക്കൂർ ദൈർഘ്യം", val: "50 min (winter) – 71 min (summer)" },
        { labelEn: "Next Day Starts", labelMl: "പുതിയ ദിനം", val: "12th hr (~6:00 PM sunset)" },
      ],
      formula: `6:00 AM Sunrise + ${formatMeasureNumber(clampedHr)} hrs ≈ ${approxClock}`,
    };
  }

  // currency_denarii
  const silverG = safeQty * std.metricValue;
  const totalDays = safeQty * (std.imperialValue ?? 1);
  const totalYears = totalDays / 312;
  const kgSilver = silverG / 1000;
  const everyday = getEverydayMoneyComparison(totalDays);

  return {
    primary:
      totalYears >= 1
        ? `${formatMeasureNumber(totalDays)} days' wages (~${formatMeasureNumber(totalYears)} yrs)`
        : totalDays < 0.25
        ? `${formatMeasureNumber(totalDays)} of a day's pay`
        : Math.abs(totalDays - 1) < 0.01
        ? "1 day's wages"
        : `${formatMeasureNumber(totalDays)} days' wages`,
    secondary:
      kgSilver >= 1
        ? `${formatMeasureNumber(kgSilver)} kg silver weight`
        : `${formatMeasureNumber(silverG)} g metal weight`,
    everydayEn: everyday.en,
    everydayMl: everyday.ml,
    breakdown: [
      { labelEn: "Workday Value", labelMl: "ദിവസക്കൂലി മൂല്യം", val: `${formatMeasureNumber(totalDays)} workdays` },
      { labelEn: "Metal Weight", labelMl: "ലോഹ ഭാരം", val: `${formatMeasureNumber(silverG)} g (${formatMeasureNumber(silverG / 31.1035)} troy oz)` },
      { labelEn: "Why Labor?", labelMl: "എന്തുകൊണ്ട് കൂലി?", val: "1 denarius = 1 farm laborer's daily pay" },
    ],
    formula: `${formatMeasureNumber(safeQty)} × ${formatMeasureNumber(std.imperialValue ?? 1)} day's wage = ${formatMeasureNumber(totalDays)} workdays`,
  };
}

export function filterMeasurements(
  entries: MeasurementEntry[],
  topicId: SimpleTopicId,
  searchQuery: string
): MeasurementEntry[] {
  const q = searchQuery.trim().toLowerCase();
  const group = SIMPLE_TOPIC_GROUPS.find((g) => g.id === topicId);
  const allowedCategories = group?.categories ?? [];

  return entries.filter((item) => {
    if (topicId !== "all" && allowedCategories.length > 0) {
      if (!allowedCategories.includes(item.category)) return false;
    }
    if (!q) return true;

    const inRefs = item.verseRefs.some(
      (r) =>
        r.refEn.toLowerCase().includes(q) ||
        r.refMl.includes(searchQuery.trim()) ||
        r.bookSlug.includes(q)
    );
    const inModern = item.modernEquivalents.some(
      (m) =>
        m.metric.toLowerCase().includes(q) ||
        m.imperial.toLowerCase().includes(q) ||
        m.labelEn.toLowerCase().includes(q)
    );

    return (
      item.nameEn.toLowerCase().includes(q) ||
      item.nameMl.includes(searchQuery.trim()) ||
      item.transliteration.toLowerCase().includes(q) ||
      item.originalScript.includes(searchQuery.trim()) ||
      item.category.toLowerCase().includes(q) ||
      item.meaningOriginEn.toLowerCase().includes(q) ||
      item.shortEquivalentEn.toLowerCase().includes(q) ||
      inRefs ||
      inModern
    );
  });
}
