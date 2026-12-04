import type { MeasurementEntry } from "../types/measurements";
import {
  HEBREW_CALENDAR_MONTHS,
  MEASUREMENT_CATEGORIES,
  MEASUREMENTS_PART1,
} from "./measurements-part1.ts";
import { MEASUREMENTS_PART2 } from "./measurements-part2.ts";

export { MEASUREMENT_CATEGORIES, HEBREW_CALENDAR_MONTHS };

export const MEASUREMENTS_DATA: MeasurementEntry[] = [
  ...MEASUREMENTS_PART1,
  ...MEASUREMENTS_PART2,
];

const MEASUREMENT_MAP = new Map<string, MeasurementEntry>(
  MEASUREMENTS_DATA.map((m) => [m.id, m])
);

export function getMeasurementById(id: string): MeasurementEntry | undefined {
  return MEASUREMENT_MAP.get(id);
}

export interface CalculatorPreset {
  id: string;
  unitId: string;
  qty: number;
  labelEn: string;
  labelMl: string;
  scriptureHintEn: string;
  scriptureHintMl: string;
}

export const CALCULATOR_PRESETS: CalculatorPreset[] = [
  {
    id: "preset-50-cubits",
    unitId: "common-cubit",
    qty: 50,
    labelEn: "50 Cubits",
    labelMl: "50 മുഴം",
    scriptureHintEn: "Ark Beam / Tabernacle Court Width (Gen 6:15)",
    scriptureHintMl: "പെട്ടകത്തിന്റെ വീതി / കൂടാര പ്രാകാരം",
  },
  {
    id: "preset-5-talents",
    unitId: "talent-weight",
    qty: 5,
    labelEn: "5 Talents",
    labelMl: "5 താലന്ത്",
    scriptureHintEn: "Massive Weight & Parable Comparison",
    scriptureHintMl: "5 താലന്ത് ഭാരക്കണക്ക്",
  },
  {
    id: "preset-10-ephahs",
    unitId: "ephah",
    qty: 10,
    labelEn: "10 Ephahs (= 1 Homer)",
    labelMl: "10 ഏഫാ (= 1 ഹോമെർ)",
    scriptureHintEn: "Dry Grain Bulk Standard (Ezek 45:11)",
    scriptureHintMl: "1 ഹോമെർ ധാന്യ അളവ്",
  },
  {
    id: "preset-1-biblical-hr",
    unitId: "biblical-day-hours",
    qty: 3,
    labelEn: "3rd Biblical Hour",
    labelMl: "മൂന്നാം മണിനേരം",
    scriptureHintEn: "Pentecost Sermon Time (Acts 2:15)",
    scriptureHintMl: "പെന്തെക്കൊസ്ത് പ്രസംഗ സമയം (~9 AM)",
  },
  {
    id: "preset-300-denarii",
    unitId: "denarius",
    qty: 300,
    labelEn: "300 Denarii",
    labelMl: "300 ദീനാർ",
    scriptureHintEn: "Year's Wages / Bethany Nard (John 12:5)",
    scriptureHintMl: "ഒരു വർഷത്തെ വേതനം (യോഹ. 12:5)",
  },
  {
    id: "preset-60-stadia",
    unitId: "stadion",
    qty: 60,
    labelEn: "60 Stadia",
    labelMl: "60 സ്റ്റേഡിയൻ",
    scriptureHintEn: "Road to Emmaus (Luke 24:13)",
    scriptureHintMl: "എമ്മാവൂസ് യാത്രാദൂരം",
  },
];

export interface ClockWatchRow {
  periodEn: string;
  periodMl: string;
  modernTime: string;
  jewishDaytimeOrOt: string;
  romanOrNt: string;
  scriptureEventsEn: string;
  scriptureEventsMl: string;
}

export const BIBLICAL_CLOCK_COMPARISON: ClockWatchRow[] = [
  {
    periodEn: "1st–2nd Hour (Morning)",
    periodMl: "പ്രഭാതം (1–2 മണി)",
    modernTime: "~6:00 AM – 8:00 AM",
    jewishDaytimeOrOt: "Sunrise / Morning Sacrifice",
    romanOrNt: "1st–2nd Hour",
    scriptureEventsEn: "Trial before Pilate early morning (John 18:28)",
    scriptureEventsMl: "പീലാത്തൊസിനു മുന്നിലെ വിചാരണ (യോഹ. 18:28)",
  },
  {
    periodEn: "3rd Hour",
    periodMl: "മൂന്നാം മണിനേരം",
    modernTime: "~9:00 AM",
    jewishDaytimeOrOt: "Mid-morning Prayer",
    romanOrNt: "3rd Hour",
    scriptureEventsEn: "Crucifixion begins (Mark 15:25); Pentecost Spirit poured (Acts 2:15)",
    scriptureEventsMl: "ക്രൂശീകരണം (മർക്കൊ. 15:25); പെന്തെക്കൊസ്ത് (പ്രവൃ. 2:15)",
  },
  {
    periodEn: "6th Hour",
    periodMl: "ആറാം മണിനേരം",
    modernTime: "~12:00 Noon",
    jewishDaytimeOrOt: "Midday Zenith",
    romanOrNt: "6th Hour",
    scriptureEventsEn: "Samaritan woman at Sychar well (John 4:6); Cross darkness begins (Matt 27:45)",
    scriptureEventsMl: "ശമര്യാസ്ത്രീയുമായുള്ള സംഭാഷണം; ഉച്ചയ്ക്കുള്ള അന്ധകാരം",
  },
  {
    periodEn: "9th Hour",
    periodMl: "ഒൻപതാം മണിനേരം",
    modernTime: "~3:00 PM",
    jewishDaytimeOrOt: "Evening Temple Tamid",
    romanOrNt: "9th Hour",
    scriptureEventsEn: "Jesus dies (Matt 27:46); Peter & John heal lame man (Acts 3:1)",
    scriptureEventsMl: "യേശു പ്രാണനെ വിട്ടു; പത്രൊസ്-യോഹന്നാൻ പ്രാർത്ഥനാ സമയം",
  },
  {
    periodEn: "11th–12th Hour (Sunset)",
    periodMl: "സന്ധ്യാരംഭം (11–12 മണി)",
    modernTime: "~5:00 PM – 6:00 PM",
    jewishDaytimeOrOt: "Evening New Day Starts",
    romanOrNt: "1st Roman Watch starts ~6 PM",
    scriptureEventsEn: "Last laborers hired (Matt 20:6); Joseph buries Jesus before Sabbath",
    scriptureEventsMl: "പതിനൊന്നാം മണിയിലെ വേലക്കാർ; ശബ്ബത്തിനു മുൻപ് അടക്കം",
  },
  {
    periodEn: "Evening Watch",
    periodMl: "രാത്രി ഒന്നാം യാമം",
    modernTime: "~6:00 PM – 9:00 PM",
    jewishDaytimeOrOt: "OT 1st Watch (6–10 PM)",
    romanOrNt: "1st Roman Watch (Opsē)",
    scriptureEventsEn: "Passover Supper; Paul escorted from Jerusalem at 9 PM (Acts 23:23)",
    scriptureEventsMl: "അന്ത്യഅത്താഴം; പൗലോസിനെ 9 മണിക്ക് കൈസര്യയിലേക്കു നയിച്ചു",
  },
  {
    periodEn: "Midnight Watch",
    periodMl: "അർദ്ധരാത്രി യാമം",
    modernTime: "~9:00 PM – 12:00 AM",
    jewishDaytimeOrOt: "OT Middle Watch (10 PM–2 AM)",
    romanOrNt: "2nd Roman Watch (Mesonyktion)",
    scriptureEventsEn: "Gideon's 300 attack (Judg 7:19); Paul & Silas sing at midnight (Acts 16:25)",
    scriptureEventsMl: "ഗിദെയോന്റെ രാത്രി ആക്രമണം; പൗലോസും ശീലാസും പാടി സ്തുതിച്ചു",
  },
  {
    periodEn: "Rooster Crow Watch",
    periodMl: "കോഴികൂകുന്ന യാമം",
    modernTime: "~12:00 AM – 3:00 AM",
    jewishDaytimeOrOt: "OT Middle/Morning transition",
    romanOrNt: "3rd Roman Watch (Alektorophōnia)",
    scriptureEventsEn: "Peter's denial before cockcrow (Mark 14:30, 72)",
    scriptureEventsMl: "കോഴി കൂകുന്നതിനു മുൻപ് പത്രൊസിന്റെ തള്ളിപ്പറച്ചിൽ",
  },
  {
    periodEn: "Morning Watch",
    periodMl: "ഉഷഃകാല (നാലാം) യാമം",
    modernTime: "~3:00 AM – 6:00 AM",
    jewishDaytimeOrOt: "OT 3rd Watch (2–6 AM)",
    romanOrNt: "4th Roman Watch (Prōi)",
    scriptureEventsEn: "Red Sea parting victory (Exod 14:24); Jesus walks on water (Matt 14:25)",
    scriptureEventsMl: "ചെങ്കടൽ വിഭജനം; യേശു രാത്രി നാലാം യാമത്തിൽ കടലിന്മേൽ നടന്നു",
  },
];
