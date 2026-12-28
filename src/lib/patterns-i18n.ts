import { DEEP_PATTERNS_ML_A } from "../data/patterns-ml-deep-a";
import { DEEP_PATTERNS_ML_B } from "../data/patterns-ml-deep-b";
import { DEEP_PATTERNS_ML_C } from "../data/patterns-ml-deep-c";
import { SEED_PATTERNS_ML } from "../data/patterns-ml-seeds";
import type { Locale } from "../types/bible";
import type { PatternStudy } from "../types/patterns";
import {
  localizeBibleReference,
  translateBridgeLabel,
  translatePatternEra,
} from "./explore-i18n";
import type { PatternStudyMlOverlay } from "./patterns-i18n-types";

const DEEP_PATTERNS_ML: Record<string, PatternStudyMlOverlay> = {
  ...DEEP_PATTERNS_ML_A,
  ...DEEP_PATTERNS_ML_B,
  ...DEEP_PATTERNS_ML_C,
};

function translateOriginalLanguageName(lang: string, locale: Locale): string {
  if (locale !== "ml") return lang;
  if (lang === "Hebrew") return "എബ്രായം";
  if (lang === "Aramaic") return "അരാമിക്";
  if (lang === "Greek") return "ഗ്രീക്ക്";
  return lang;
}

/**
 * Returns a localized copy of a PatternStudy with every prose section, label,
 * bible reference, and visual diagram caption translated into Malayalam when locale === "ml".
 * Leaves English studies unchanged when locale !== "ml".
 */
export function getLocalizedPatternStudy(
  study: PatternStudy,
  locale: Locale
): PatternStudy {
  if (locale !== "ml") return study;

  const deep = DEEP_PATTERNS_ML[study.id];
  if (deep) {
    return {
      ...study,
      introduction: {
        ...study.introduction,
        whyImportant: deep.whyImportant,
        mainPassageRef: localizeBibleReference(study.introduction.mainPassageRef, locale),
      },
      bibleReferences: study.bibleReferences.map((ref, idx) => ({
        ...ref,
        referenceLabel: localizeBibleReference(ref.referenceLabel, locale),
        chronologicalStage:
          deep.chronologicalStages[idx] ??
          translatePatternEra(ref.chronologicalStage, locale),
      })),
      individualEventStudies: study.individualEventStudies.map((ev, idx) => {
        const ov = deep.individualEventStudies[idx];
        return {
          ...ev,
          reference: localizeBibleReference(ev.reference, locale),
          ...(ov ?? {}),
        };
      }),
      passageConnections: study.passageConnections.map((conn, idx) => {
        const ov = deep.passageConnections[idx];
        return {
          ...conn,
          reference: localizeBibleReference(conn.reference, locale),
          ...(ov ?? {}),
        };
      }),
      originalLanguageStudy: study.originalLanguageStudy.map((lex, idx) => {
        const ov = deep.originalLanguageStudy[idx];
        return {
          ...lex,
          language: translateOriginalLanguageName(lex.language, locale) as typeof lex.language,
          ...(ov ?? {}),
        };
      }),
      historicalCulturalBackground: deep.historicalCulturalBackground,
      theologicalSignificance: deep.theologicalSignificance,
      importantConnections: deep.importantConnections,
      differentInterpretations: study.differentInterpretations.map((d, idx) => {
        const ov = deep.differentInterpretations[idx];
        return {
          ...d,
          ...(ov ?? {}),
        };
      }),
      practicalApplication: {
        ...study.practicalApplication,
        ...deep.practicalApplication,
        keyVerseForMeditationRef: localizeBibleReference(
          study.practicalApplication.keyVerseForMeditationRef,
          locale
        ),
      },
      summary: {
        ...study.summary,
        ...deep.summary,
        keyReferences: study.summary.keyReferences.map((r) =>
          localizeBibleReference(r, locale)
        ),
      },
      visualData: {
        ...study.visualData,
        visualCaption: deep.visualData.visualCaption,
        timelineNodes: study.visualData.timelineNodes.map((tn, idx) => {
          const ov = deep.visualData.timelineNodes[idx];
          return {
            ...tn,
            reference: localizeBibleReference(tn.reference, locale),
            ...(ov ?? {}),
          };
        }),
        diagramSteps: study.visualData.diagramSteps.map((ds, idx) => {
          const ov = deep.visualData.diagramSteps[idx];
          return {
            ...ds,
            ...(ov ?? {}),
          };
        }),
        mapPins: study.visualData.mapPins?.map((pin, idx) => {
          const ov = deep.visualData.mapPins?.[idx];
          return {
            ...pin,
            ...(ov ?? {}),
          };
        }),
      },
    };
  }

  const seed = SEED_PATTERNS_ML[study.id];
  if (seed) {
    const titleMl = study.introduction.titleMl;
    const summaryMl = study.introduction.shortIntroMl;
    const otRef = study.bibleReferences[0];
    const ntRef = study.bibleReferences[1] ?? study.bibleReferences[0];
    const otRefMl = localizeBibleReference(otRef?.referenceLabel ?? "", locale);
    const ntRefMl = localizeBibleReference(ntRef?.referenceLabel ?? "", locale);
    const otEraMl = translatePatternEra(otRef?.chronologicalStage ?? "", locale);
    const ntEraMl = translatePatternEra(ntRef?.chronologicalStage ?? "", locale);
    const lex = study.originalLanguageStudy[0];
    const lexLangMl = translateOriginalLanguageName(lex?.language ?? "", locale);
    const interpNoteMl =
      seed.interpretationNoteMl ??
      "നേരിട്ടുള്ള അപ്പൊസ്തലിക ഉദ്ധരണികളും വിശാലമായ കാനോനിക പ്രതിധ്വനികളും തമ്മിലുള്ള വ്യത്യാസം ആദരിക്കുക.";

    return {
      ...study,
      introduction: {
        ...study.introduction,
        whyImportant: `${summaryMl} ${otRefMl}, ${ntRefMl} എന്നിവ ഒരുമിച്ച് വായിക്കുമ്പോൾ ചരിത്രസംഭവങ്ങളും സാഹിത്യ പ്രതിധ്വനികളും ഉടമ്പടി വാഗ്ദാനങ്ങളും ഒരൊറ്റ അർത്ഥപൂർണ്ണമായ കഥയായി തിരുവെഴുത്ത് എങ്ങനെ നെയ്യുന്നുവെന്ന് വ്യക്തമാകുന്നു.`,
        mainPassageRef: localizeBibleReference(study.introduction.mainPassageRef, locale),
      },
      bibleReferences: study.bibleReferences.map((ref) => ({
        ...ref,
        referenceLabel: localizeBibleReference(ref.referenceLabel, locale),
        chronologicalStage: translatePatternEra(ref.chronologicalStage, locale),
      })),
      individualEventStudies: study.individualEventStudies.map((ev, idx) => {
        const isOt = idx === 0;
        const refObj = isOt ? otRef : ntRef;
        const refLabelMl = isOt ? otRefMl : ntRefMl;
        const eraMl = isOt ? otEraMl : ntEraMl;
        return {
          ...ev,
          reference: refLabelMl,
          whatHappened: refObj?.explanationMl || summaryMl,
          whoInvolved: isOt
            ? "ദൈവം, ഉടമ്പടി നേതാക്കൾ, തിരുവെഴുത്ത് ശ്രവിക്കുന്ന സമൂഹം."
            : "യേശുക്രിസ്തു, അപ്പൊസ്തലന്മാർ, ആദിമ സഭാസമൂഹം.",
          whenAndWhere: eraMl,
          historicalSituation: isOt
            ? seed.historicalContextMl
            : "ഇസ്രായേലിന്റെ തിരുവെഴുത്തുകളിൽ ആഴമായി വേരൂന്നിയ ഒന്നാം നൂറ്റാണ്ടിലെ മെഡിറ്ററേനിയൻ, യഹൂദ്യ വായനക്കാർ.",
          whyItHappened: isOt
            ? `"${titleMl}" എന്ന പഠനത്തിലെ ദൈവശാസ്ത്ര അടിത്തറ സ്ഥാപിക്കാൻ.`
            : seed.christConnectionMl,
          aftermath: isOt
            ? `ദൈവത്തിന്റെ വിശ്വസ്തത വ്യാഖ്യാനിക്കാനുള്ള മാതൃകയായി പിൽക്കാല ബൈബിൾ എഴുത്തുകാർ ${refLabelMl}-ലേക്ക് തിരിഞ്ഞുനോക്കി.`
            : "യഹൂദ, വിജാതീയ സഭകളിലുടനീളം ക്രിസ്തീയ ആരാധനയെയും ധാർമ്മികതയെയും പ്രത്യാശയെയും ഇത് രൂപപ്പെടുത്തി.",
          originalAudienceUnderstood: refObj?.explanationMl || summaryMl,
          immediateContextTeaching: isOt ? summaryMl : seed.christConnectionMl,
        };
      }),
      passageConnections: study.passageConnections.map((conn, idx) => {
        const isOt = idx === 0;
        const refObj = isOt ? otRef : ntRef;
        return {
          ...conn,
          eventOrOccurrence: isOt ? otEraMl : ntEraMl,
          reference: localizeBibleReference(conn.reference, locale),
          sharedThemeOrPattern: titleMl,
          importantDifferences: isOt
            ? "മനുഷ്യാവതാരത്തിന് മുമ്പുള്ള ഇസ്രായേലിന്റെ ചരിത്ര ഉടമ്പടി ഘട്ടത്തിൽ ആദ്യമായി സംസാരിക്കുന്നു."
            : "യേശുക്രിസ്തുവിന്റെയും ആത്മാവിന്റെയും വെളിച്ചത്തിൽ മുൻ മാതൃകയെ പൂർത്തിയാക്കുകയോ ആഴപ്പെടുത്തുകയോ വികസിപ്പിക്കുകയോ ചെയ്യുന്നു.",
          connectionToCentralTopic: refObj?.explanationMl || summaryMl,
          broaderNarrativeSignificance: isOt
            ? "പിൽക്കാല പ്രവാചകന്മാരും അപ്പൊസ്തലന്മാരും ഏറ്റെടുത്ത ഉടമ്പടി മാതൃകയും പദാവലിയും ഇവിടെ നടപ്പെടുന്നു."
            : seed.christConnectionMl,
        };
      }),
      originalLanguageStudy: study.originalLanguageStudy.map((item) => ({
        ...item,
        language: lexLangMl as typeof item.language,
        meaning: seed.lexMeaningMl,
        usageInPassage: `${otRefMl}, ${ntRefMl} എന്നിവയിൽ "${titleMl}" എന്നതിന്റെ അർത്ഥം ഉറപ്പിക്കുന്ന കേന്ദ്ര പദം.`,
        otherOccurrences: `ഇരുനിയമങ്ങളെയും ബന്ധിപ്പിക്കുന്ന കാനോനിക രേഖയിലുടനീളം ഈ ആശയം പ്രതിധ്വനിക്കുന്നു.`,
        lexicalSource: "പ്രമാണ ബൈബിൾ നിഘണ്ടുക്കൾ (BDB / HALOT / BDAG)",
      })),
      historicalCulturalBackground: {
        historicalPeriod: `${otEraMl} → ${ntEraMl}`,
        culturalCustoms: seed.historicalContextMl,
        religiousPractices:
          "ഇസ്രായേലിന്റെ ആരാധനാ കലണ്ടറിലും ഉടമ്പടി വായനകളിലും ആദിമ സഭാപ്രബോധനത്തിലും വായിക്കപ്പെട്ടു.",
        politicalSituation:
          "പ്രാചീന കിഴക്കൻ സാമ്രാജ്യങ്ങൾ മുതൽ ഒന്നാം നൂറ്റാണ്ടിലെ റോമൻ യഹൂദ്യയും മെഡിറ്ററേനിയൻ ലോകവും വരെ വ്യാപിക്കുന്നു.",
        geography:
          "മെസൊപ്പൊട്ടാമിയ, ഈജിപ്ത്, സീനായി മുതൽ ഗലീല, യെരൂശലേം, ജനതകൾ വരെ തിരുവെഴുത്ത് ദേശങ്ങളിലൂടെ സഞ്ചരിക്കുന്നു.",
        originalAudience:
          "ആദ്യകാല എബ്രായ സംസാരിക്കുന്ന ഉടമ്പടി കുടുംബങ്ങളും പിന്നീട് ഗ്രീക്ക് സംസാരിക്കുന്ന ആദിമ സഭകളും.",
        archaeologicalEvidence:
          "പ്രാചീന കിഴക്കൻ ലിഖിതങ്ങൾ, രണ്ടാം ദേവാലയ രേഖകൾ, യഹൂദ്യ പുരാവസ്തു തെളിവുകൾ എന്നിവ പൊതുവായി പിന്തുണയ്ക്കുന്നു.",
      },
      theologicalSignificance: {
        godsCharacter:
          "തലമുറകളിലൂടെയുള്ള ദൈവത്തിന്റെ സ്ഥിരതയും ജ്ഞാനവും ഉടമ്പടി വിശ്വസ്തതയും വെളിപ്പെടുത്തുന്നു.",
        godsPromises: summaryMl,
        humanNature:
          "താഴ്മയ്ക്കും ആശ്രയത്തിനും ദൈവത്തിന്റെ നിലനിർത്തുന്ന കൃപയ്ക്കുമുള്ള മനുഷ്യന്റെ ആവശ്യം കാണിക്കുന്നു.",
        sinAndObedience:
          "സ്വയാശ്രയത്തെയും മറവിയെയും വിശ്വസ്തമായ കേൾവിയോടും അനുസരണത്തോടും താരതമ്യം ചെയ്യുന്നു.",
        faithAndSalvation: seed.christConnectionMl,
        jesusChrist: seed.christConnectionMl,
        holySpirit:
          "തിരുവെഴുത്തിന്റെ ഐക്യം പ്രകാശിപ്പിക്കുകയും ഈ ഉടമ്പടി സത്യങ്ങൾ വിശ്വാസികളുടെ ഹൃദയത്തിൽ എഴുതുകയും ചെയ്യുന്ന ആത്മാവ്.",
        redemptivePlan: `ഉല്പത്തി മുതൽ വെളിപ്പാട് വരെയുള്ള ദൈവത്തിന്റെ ഏകീകൃത കഥയിൽ "${titleMl}" എങ്ങനെ ചേരുന്നുവെന്ന് കാണിക്കുന്നു.`,
        oldAndNewTestaments: `ഏതു വേദഭാഗത്തിന്റെയും ചരിത്രപശ്ചാത്തലം മായ്ക്കാതെ ${otRefMl}-നെയും ${ntRefMl}-നെയും ബന്ധിപ്പിക്കുന്നു.`,
      },
      importantConnections: {
        originalLanguageSays: `${lexLangMl} പദം "${lex?.originalWord ?? ""}" (${lex?.transliteration ?? ""}, ${lex?.strongsId ?? ""}) എന്നാൽ: ${seed.lexMeaningMl}.`,
        originalAudienceUnderstood: otRef?.explanationMl || summaryMl,
        connectsToOldTestament: `${otEraMl} കാലഘട്ടത്തിൽ ${otRefMl}-ൽ വേരൂന്നിയിരിക്കുന്നു.`,
        revealsAboutJesus: seed.christConnectionMl,
        howShouldThisChangeMe: seed.applicationMl,
      },
      differentInterpretations: study.differentInterpretations.map((d, idx) =>
        idx === 0
          ? {
              ...d,
              viewpointName: "കാനോനികവും രക്ഷാകര-ചരിത്രപരവുമായ വായന",
              traditionOrSchool: "മുഖ്യധാരാ ക്രിസ്തീയ ബൈബിൾ ദൈവശാസ്ത്രം",
              biblicalReasoning: seed.christConnectionMl,
            }
          : {
              ...d,
              viewpointName: "ചരിത്ര-സാഹിത്യ സംരക്ഷണ അതിര്",
              traditionOrSchool: "വ്യാകരണ-ചരിത്ര വ്യാഖ്യാന രീതി",
              biblicalReasoning:
                seed.interpretationNoteMl ??
                `${ntRefMl}-ലേക്കുള്ള വിശാല ബന്ധങ്ങൾ പിന്തുടരുന്നതിനു മുമ്പ് ${otRefMl} അതിന്റെ നേരിട്ടുള്ള പശ്ചാത്തലത്തിൽ ആദ്യം വായിക്കുന്നു.`,
            }
      ),
      practicalApplication: {
        personalSpiritualLessons: seed.applicationMl,
        faithAndChristianLiving: `"${titleMl}" ദൈനംദിന ശീലങ്ങളെയും ആരാധനയെയും ബന്ധങ്ങളെയും എങ്ങനെ പുതുക്കുന്നുവെന്ന് ശ്രദ്ധിക്കുക.`,
        practicalApplications: [
          `ഈ ആഴ്ച ${otRefMl}-ഉം ${ntRefMl}-ഉം ഒരുമിച്ച് വായിച്ച് പൊതുവായ പദങ്ങളും വ്യത്യാസങ്ങളും കുറിക്കുക.`,
          seed.applicationMl,
        ],
        reflectionQuestions: [
          seed.reflectionQuestionMl,
          `${otRefMl}-ഉം ${ntRefMl}-ഉം ഒരുമിച്ച് വായിക്കുന്നത് ദൈവത്തിന്റെ വിശ്വസ്തതയിലുള്ള നിങ്ങളുടെ ആശ്രയം എങ്ങനെ ആഴമുള്ളതാക്കുന്നു?`,
        ],
        prayerPoints: [
          "ഇരുനിയമങ്ങളിലൂടെയും വെളിപ്പെട്ട ദൈവത്തിന്റെ മാറ്റമില്ലാത്ത ഉദ്ദേശത്തിന് നന്ദി പറയുക.",
          `"${titleMl}" വിനയത്തോടും സ്നേഹത്തോടും പ്രാവർത്തികമാക്കാൻ പരിശുദ്ധാത്മാവിനോട് ജ്ഞാനം ചോദിക്കുക.`,
        ],
        keyVerseForMeditationRef: ntRefMl,
        keyVerseForMeditationText: ntRef?.malayalamText || ntRef?.explanationMl || summaryMl,
      },
      summary: {
        mainDiscovery: summaryMl,
        mostImportantConnections: [`${otRefMl} → ${ntRefMl}`, seed.christConnectionMl],
        keyReferences: study.summary.keyReferences.map((r) =>
          localizeBibleReference(r, locale)
        ),
        clearlyTaughtByScripture: `${otRef?.explanationMl ?? ""} ${ntRef?.explanationMl ?? ""}`.trim(),
        interpretiveOrUncertain: interpNoteMl,
      },
      visualData: {
        ...study.visualData,
        visualCaption: `${otRefMl} → ${ntRefMl}`,
        timelineNodes: study.visualData.timelineNodes.map((node) => ({
          ...node,
          label: translatePatternEra(node.label, locale),
          era: translatePatternEra(node.era, locale),
          reference: localizeBibleReference(node.reference, locale),
          note:
            study.bibleReferences.find(
              (r) =>
                r.bookSlug === node.bookSlug &&
                r.chapter === node.chapter &&
                r.verseStart === node.verse
            )?.explanationMl || summaryMl,
        })),
        diagramSteps: study.visualData.diagramSteps.map((step) => ({
          ...step,
          stage: /^\d+$/.test(step.stage.trim())
            ? `ഘട്ടം ${step.stage.trim()}`
            : translatePatternEra(step.stage, locale),
          otAnchor: localizeBibleReference(step.otAnchor, locale),
          bridgeLabel: translateBridgeLabel(step.bridgeLabel, locale),
          ntAnchor: localizeBibleReference(step.ntAnchor, locale),
        })),
      },
    };
  }

  // Fallback for dynamic/AI studies or unknown IDs: localize references and eras
  return {
    ...study,
    introduction: {
      ...study.introduction,
      mainPassageRef: localizeBibleReference(study.introduction.mainPassageRef, locale),
    },
    bibleReferences: study.bibleReferences.map((ref) => ({
      ...ref,
      referenceLabel: localizeBibleReference(ref.referenceLabel, locale),
      chronologicalStage: translatePatternEra(ref.chronologicalStage, locale),
    })),
    visualData: {
      ...study.visualData,
      timelineNodes: study.visualData.timelineNodes.map((node) => ({
        ...node,
        reference: localizeBibleReference(node.reference, locale),
        era: translatePatternEra(node.era, locale),
      })),
      diagramSteps: study.visualData.diagramSteps.map((step) => ({
        ...step,
        otAnchor: localizeBibleReference(step.otAnchor, locale),
        bridgeLabel: translateBridgeLabel(step.bridgeLabel, locale),
        ntAnchor: localizeBibleReference(step.ntAnchor, locale),
      })),
    },
  };
}
