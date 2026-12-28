import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ALL_PATTERN_STUDIES } from "../data/patterns-data";
import { getLocalizedPatternStudy } from "./patterns-i18n";

const HAS_ML = /[\u0D00-\u0D7F]/;

describe("patterns-i18n Malayalam coverage", () => {
  it("contains all 100 pattern studies", () => {
    assert.equal(ALL_PATTERN_STUDIES.length, 100);
  });

  it("returns original English study unchanged when locale is en", () => {
    const sample = ALL_PATTERN_STUDIES[0];
    const localized = getLocalizedPatternStudy(sample, "en");
    assert.equal(localized, sample);
  });

  it("translates every section of all 100 pattern studies into Malayalam", () => {
    const failures: string[] = [];

    for (const study of ALL_PATTERN_STUDIES) {
      const ml = getLocalizedPatternStudy(study, "ml");
      const check = (label: string, val: string | undefined) => {
        if (!val || !HAS_ML.test(val)) {
          failures.push(`${study.id}.${label} => ${JSON.stringify(val)}`);
        }
      };

      check("introduction.whyImportant", ml.introduction.whyImportant);
      check("introduction.titleMl", ml.introduction.titleMl);
      check("introduction.mainPassageRef", ml.introduction.mainPassageRef);

      ml.bibleReferences.forEach((r, i) => {
        check(`bibleReferences[${i}].chronologicalStage`, r.chronologicalStage);
        check(`bibleReferences[${i}].malayalamText`, r.malayalamText);
        check(`bibleReferences[${i}].explanationMl`, r.explanationMl);
      });

      ml.individualEventStudies.forEach((ev, i) => {
        check(`event[${i}].whatHappened`, ev.whatHappened);
        check(`event[${i}].whoInvolved`, ev.whoInvolved);
        check(`event[${i}].whenAndWhere`, ev.whenAndWhere);
        check(`event[${i}].historicalSituation`, ev.historicalSituation);
        check(`event[${i}].whyItHappened`, ev.whyItHappened);
        check(`event[${i}].aftermath`, ev.aftermath);
        check(`event[${i}].originalAudienceUnderstood`, ev.originalAudienceUnderstood);
        check(`event[${i}].immediateContextTeaching`, ev.immediateContextTeaching);
      });

      ml.passageConnections.forEach((c, i) => {
        check(`conn[${i}].eventOrOccurrence`, c.eventOrOccurrence);
        check(`conn[${i}].sharedThemeOrPattern`, c.sharedThemeOrPattern);
        check(`conn[${i}].importantDifferences`, c.importantDifferences);
        check(`conn[${i}].connectionToCentralTopic`, c.connectionToCentralTopic);
        check(`conn[${i}].broaderNarrativeSignificance`, c.broaderNarrativeSignificance);
      });

      ml.originalLanguageStudy.forEach((l, i) => {
        check(`lex[${i}].language`, l.language);
        check(`lex[${i}].meaning`, l.meaning);
        check(`lex[${i}].usageInPassage`, l.usageInPassage);
        check(`lex[${i}].otherOccurrences`, l.otherOccurrences);
        check(`lex[${i}].lexicalSource`, l.lexicalSource);
      });

      check("hist.historicalPeriod", ml.historicalCulturalBackground.historicalPeriod);
      check("hist.culturalCustoms", ml.historicalCulturalBackground.culturalCustoms);
      check("hist.religiousPractices", ml.historicalCulturalBackground.religiousPractices);
      check("hist.politicalSituation", ml.historicalCulturalBackground.politicalSituation);
      check("hist.geography", ml.historicalCulturalBackground.geography);
      check("hist.originalAudience", ml.historicalCulturalBackground.originalAudience);
      check("hist.archaeologicalEvidence", ml.historicalCulturalBackground.archaeologicalEvidence);

      check("theo.godsCharacter", ml.theologicalSignificance.godsCharacter);
      check("theo.godsPromises", ml.theologicalSignificance.godsPromises);
      check("theo.humanNature", ml.theologicalSignificance.humanNature);
      check("theo.sinAndObedience", ml.theologicalSignificance.sinAndObedience);
      check("theo.faithAndSalvation", ml.theologicalSignificance.faithAndSalvation);
      check("theo.jesusChrist", ml.theologicalSignificance.jesusChrist);
      check("theo.holySpirit", ml.theologicalSignificance.holySpirit);
      check("theo.redemptivePlan", ml.theologicalSignificance.redemptivePlan);
      check("theo.oldAndNewTestaments", ml.theologicalSignificance.oldAndNewTestaments);

      check("imp.originalLanguageSays", ml.importantConnections.originalLanguageSays);
      check("imp.originalAudienceUnderstood", ml.importantConnections.originalAudienceUnderstood);
      check("imp.connectsToOldTestament", ml.importantConnections.connectsToOldTestament);
      check("imp.revealsAboutJesus", ml.importantConnections.revealsAboutJesus);
      check("imp.howShouldThisChangeMe", ml.importantConnections.howShouldThisChangeMe);

      ml.differentInterpretations.forEach((d, i) => {
        check(`interp[${i}].viewpointName`, d.viewpointName);
        check(`interp[${i}].traditionOrSchool`, d.traditionOrSchool);
        check(`interp[${i}].biblicalReasoning`, d.biblicalReasoning);
      });

      check("app.personalSpiritualLessons", ml.practicalApplication.personalSpiritualLessons);
      check("app.faithAndChristianLiving", ml.practicalApplication.faithAndChristianLiving);
      check("app.keyVerseForMeditationText", ml.practicalApplication.keyVerseForMeditationText);
      ml.practicalApplication.practicalApplications.forEach((p, i) =>
        check(`app.practicalApplications[${i}]`, p)
      );
      ml.practicalApplication.reflectionQuestions.forEach((p, i) =>
        check(`app.reflectionQuestions[${i}]`, p)
      );
      ml.practicalApplication.prayerPoints.forEach((p, i) =>
        check(`app.prayerPoints[${i}]`, p)
      );

      check("sum.mainDiscovery", ml.summary.mainDiscovery);
      check("sum.clearlyTaughtByScripture", ml.summary.clearlyTaughtByScripture);
      check("sum.interpretiveOrUncertain", ml.summary.interpretiveOrUncertain);
      ml.summary.mostImportantConnections.forEach((c, i) =>
        check(`sum.mostImportantConnections[${i}]`, c)
      );

      check("vis.visualCaption", ml.visualData.visualCaption);
      ml.visualData.timelineNodes.forEach((n, i) => {
        check(`vis.timelineNodes[${i}].label`, n.label);
        check(`vis.timelineNodes[${i}].era`, n.era);
        check(`vis.timelineNodes[${i}].note`, n.note);
      });
      ml.visualData.diagramSteps.forEach((s, i) => {
        check(`vis.diagramSteps[${i}].stage`, s.stage);
        check(`vis.diagramSteps[${i}].otAnchor`, s.otAnchor);
        check(`vis.diagramSteps[${i}].bridgeLabel`, s.bridgeLabel);
        check(`vis.diagramSteps[${i}].ntAnchor`, s.ntAnchor);
      });
      ml.visualData.mapPins?.forEach((p, i) => {
        check(`vis.mapPins[${i}].name`, p.name);
        check(`vis.mapPins[${i}].reference`, p.reference);
        check(`vis.mapPins[${i}].significance`, p.significance);
      });
    }

    assert.equal(
      failures.length,
      0,
      `Missing Malayalam fields (${failures.length}):\n${failures.slice(0, 20).join("\n")}`
    );
  });
});
