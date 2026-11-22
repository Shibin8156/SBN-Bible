import type { Locale } from "../types/bible";
import type { MeasurementCategoryId, MeasurementEntry } from "../types/measurements";

export type Measure3DDomain = "length" | "weight" | "currency" | "volume" | "time";

export interface MeasureAiExplainRequest {
  unitId: string;
  unitName: string;
  unitCategory?: string;
  qty?: number;
  convertedSummary?: string;
  question: string;
  locale: Locale;
}

export interface MeasureAiExplainResponse {
  simpleAnswer: string;
  visualPicture: string;
  realLifeAnalogies: string[];
  bibleMeaningNote: string;
  quickQuizTip: string;
}

export function getMeasure3DDomainForUnit(
  category: MeasurementCategoryId,
  unitId?: string
): Measure3DDomain {
  if (
    unitId === "sabbath-day-journey" ||
    unitId === "sabbath-journey" ||
    unitId === "mile-roman" ||
    unitId === "molten-sea-geometry" ||
    unitId === "measuring-reed"
  ) {
    return "length";
  }
  if (category === "currency") return "currency";
  if (category === "weight") return "weight";
  if (category === "volume" || category === "area" || category === "agriculture") {
    return "volume";
  }
  if (category === "time" || category === "math" || category === "technical") {
    return "time";
  }
  return "length";
}

export function getSuggestedQuestionsForUnit(
  unit: MeasurementEntry,
  convertedSummary: string,
  qty: number,
  locale: Locale
): string[] {
  const unitName = locale === "ml" ? unit.nameMl : unit.nameEn;
  const domain = getMeasure3DDomainForUnit(unit.category, unit.id);

  if (locale === "ml") {
    const common = [
      `${qty} ${unitName} (${convertedSummary}) ഒരു സാധാരണ വീടുമായി താരതമ്യം ചെയ്തു ലളിതമായി വിശദീകരിക്കൂ.`,
      `ബൈബിളിലെ ${unitName} ഒരു കുട്ടിക്ക് മനസ്സിലാകുന്ന വിധത്തിൽ ഉദാഹരണത്തോടെ പറയൂ.`,
    ];
    if (domain === "currency") {
      common.push(`യേശുവിന്റെ കാലത്ത് ${qty} ${unitName} കൊണ്ട് എന്തൊക്കെ വാങ്ങാമായിരുന്നു?`);
    } else if (domain === "volume") {
      common.push(`${unitName} എത്ര കുപ്പി വെള്ളത്തിനോ അരിക്കോ തുല്യമാണെന്ന് ചിത്രീകരിക്കൂ.`);
    } else if (domain === "time") {
      common.push(`ഇന്നത്തെ ക്ലോക്കും ബൈബിളിലെ ${unitName} സമയവും തമ്മിൽ എങ്ങനെ വ്യത്യാസപ്പെട്ടിരിക്കുന്നു?`);
    } else {
      common.push(`ബൈബിൾ കഥയിൽ ${unitName} ഇത്ര പ്രധാനമാകുന്നത് എന്തുകൊണ്ട്?`);
    }
    return common;
  }

  const common = [
    `Help me picture ${qty} ${unitName} (${convertedSummary}) using everyday objects around my home.`,
    `Explain ${unitName} simply like I'm 12 years old.`,
  ];

  if (domain === "currency") {
    common.push(`What could ${qty} ${unitName} actually buy for a family in Jesus' day?`);
  } else if (domain === "volume") {
    common.push(`How many grocery bags, cups, or water bottles is ${unitName}?`);
  } else if (domain === "time") {
    common.push(`How did people tell ${unitName} without wristwatches, and why does it matter in Scripture?`);
  } else if (domain === "weight") {
    common.push(`What modern item weighs about the same as ${unitName}, and how was it weighed?`);
  } else {
    common.push(`Why does knowing the size of ${unitName} change how we read that Bible story?`);
  }

  return common;
}

export function validateMeasureExplainRequest(
  rawBody: unknown
):
  | { ok: true; value: MeasureAiExplainRequest }
  | { ok: false; error: string } {
  if (!rawBody || typeof rawBody !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const body = rawBody as Record<string, unknown>;
  const unitId = typeof body.unitId === "string" ? body.unitId.trim() : "";
  const unitName = typeof body.unitName === "string" ? body.unitName.trim() : "";
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const locale: Locale = body.locale === "ml" ? "ml" : "en";

  if (!unitId && !unitName) {
    return { ok: false, error: "Please select a biblical measurement unit first." };
  }
  if (!question) {
    return { ok: false, error: "Please enter or choose a question about this measure." };
  }
  if (question.length > 420) {
    return { ok: false, error: "Question must be 420 characters or fewer." };
  }

  const rawQty = Number(body.qty);
  const qty = Number.isFinite(rawQty) && rawQty > 0 ? Math.min(rawQty, 1_000_000) : 1;

  return {
    ok: true,
    value: {
      unitId: unitId || "common-cubit",
      unitName: unitName || unitId || "Cubit",
      unitCategory:
        typeof body.unitCategory === "string" ? body.unitCategory.trim().slice(0, 40) : undefined,
      qty,
      convertedSummary:
        typeof body.convertedSummary === "string"
          ? body.convertedSummary.trim().slice(0, 160)
          : undefined,
      question,
      locale,
    },
  };
}

export function buildMeasureExplainPrompt(
  req: MeasureAiExplainRequest,
  unit?: MeasurementEntry
): string {
  const refs = unit
    ? unit.verseRefs.map((r) => `${r.refEn}: ${r.contextEn}`).join(" | ")
    : "";
  const equivs = unit
    ? unit.modernEquivalents.map((m) => `${m.labelEn}: ${m.metric} (${m.imperial})`).join("; ")
    : "";

  return JSON.stringify({
    targetLanguage: req.locale === "ml" ? "Malayalam (simple everyday Malayalam)" : "English (plain everyday English)",
    unitNameEn: unit?.nameEn || req.unitName,
    unitNameMl: unit?.nameMl || req.unitName,
    category: unit?.category || req.unitCategory || "length",
    userQuantity: req.qty ?? 1,
    userConvertedSummary: req.convertedSummary || unit?.shortEquivalentEn || "",
    shortMeaning: unit?.meaningOriginEn || "",
    equivalents: equivs,
    purchasingPower: unit?.economicPurchasingPowerEn || "",
    scriptureExamples: unit?.practicalExamplesEn || [],
    verseContexts: refs,
    userQuestion: req.question,
  });
}

export function normalizeMeasureAiResponse(
  raw: Record<string, unknown>,
  fallbackUnitName: string
): MeasureAiExplainResponse {
  const analogiesRaw = Array.isArray(raw.realLifeAnalogies) ? raw.realLifeAnalogies : [];
  const analogies = analogiesRaw
    .map((item) => String(item ?? "").trim())
    .filter(Boolean)
    .slice(0, 4);

  return {
    simpleAnswer:
      String(raw.simpleAnswer ?? "").trim() ||
      `Here is a simple everyday picture of ${fallbackUnitName}.`,
    visualPicture: String(raw.visualPicture ?? "").trim(),
    realLifeAnalogies: analogies,
    bibleMeaningNote: String(raw.bibleMeaningNote ?? "").trim(),
    quickQuizTip: String(raw.quickQuizTip ?? "").trim(),
  };
}
