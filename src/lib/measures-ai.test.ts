import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildMeasureExplainPrompt,
  getMeasure3DDomainForUnit,
  getSuggestedQuestionsForUnit,
  normalizeMeasureAiResponse,
  validateMeasureExplainRequest,
} from "./measures-ai.ts";
import { MEASUREMENTS_DATA } from "../data/measurements.ts";

describe("measures-ai helpers", () => {
  it("maps measurement categories accurately to 3D interactive domains", () => {
    assert.equal(getMeasure3DDomainForUnit("length", "common-cubit"), "length");
    assert.equal(getMeasure3DDomainForUnit("architecture", "noahs-ark"), "length");
    assert.equal(getMeasure3DDomainForUnit("weight", "shekel-weight"), "weight");
    assert.equal(getMeasure3DDomainForUnit("currency", "denarius"), "currency");
    assert.equal(getMeasure3DDomainForUnit("volume", "ephah"), "volume");
    assert.equal(getMeasure3DDomainForUnit("area", "yoke-acre"), "volume");
    assert.equal(getMeasure3DDomainForUnit("time", "biblical-hours"), "time");
    assert.equal(getMeasure3DDomainForUnit("time", "sabbath-day-journey"), "length");
  });

  it("validates measure explain request payloads cleanly", () => {
    const badMissingUnit = validateMeasureExplainRequest({ question: "What is a cubit?" });
    assert.equal(badMissingUnit.ok, false);

    const badEmptyQuestion = validateMeasureExplainRequest({
      unitId: "common-cubit",
      unitName: "Common Cubit",
      question: "   ",
    });
    assert.equal(badEmptyQuestion.ok, false);

    const good = validateMeasureExplainRequest({
      unitId: "denarius",
      unitName: "Denarius",
      qty: 300,
      convertedSummary: "300 days' wages",
      question: "What could 300 denarii buy?",
      locale: "ml",
    });
    assert.equal(good.ok, true);
    if (good.ok) {
      assert.equal(good.value.unitId, "denarius");
      assert.equal(good.value.qty, 300);
      assert.equal(good.value.locale, "ml");
    }
  });

  it("generates domain-relevant suggested questions and grounded prompts", () => {
    const denarius = MEASUREMENTS_DATA.find((m) => m.id === "denarius")!;
    const qsEn = getSuggestedQuestionsForUnit(denarius, "300 days' wages", 300, "en");
    assert.equal(qsEn.length, 3);
    assert.match(qsEn[0], /300/);
    assert.match(qsEn[2], /buy/i);

    const promptJson = buildMeasureExplainPrompt(
      {
        unitId: denarius.id,
        unitName: denarius.nameEn,
        qty: 300,
        convertedSummary: "300 days' wages",
        question: "What could it buy?",
        locale: "en",
      },
      denarius
    );
    const parsed = JSON.parse(promptJson);
    assert.equal(parsed.userQuantity, 300);
    assert.equal(parsed.unitNameEn, denarius.nameEn);
  });

  it("normalizes raw AI JSON into safe bounded output", () => {
    const normalized = normalizeMeasureAiResponse(
      {
        simpleAnswer: "One cubit is about your forearm.",
        visualPicture: "Imagine an 18-inch ruler.",
        realLifeAnalogies: ["1 pillow width", " ", "1.5 feet", "Guitar body", "5th extra", "6th trimmed"],
        bibleMeaningNote: "Noah built the Ark with cubits.",
        quickQuizTip: "Ezekiel used a longer royal cubit!",
      },
      "Cubit"
    );
    assert.equal(normalized.realLifeAnalogies.length, 4);
    assert.equal(normalized.simpleAnswer, "One cubit is about your forearm.");
  });
});
