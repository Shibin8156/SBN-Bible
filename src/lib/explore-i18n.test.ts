import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BOOK_ENCYCLOPEDIA,
  CHARACTERS_DATA,
  PLACES_DATA,
  TIMELINE_EVENTS,
  VISUAL_GALLERY,
} from "../data/encyclopedia";
import {
  formatLocalizedVerseKey,
  localizeBibleReference,
  localizeBookNameList,
  localizeProperTerms,
  translateBookOutlineLine,
  translateClassification,
  translateConfidence,
  translateCountry,
  translateDateDisplay,
  translateElevationDisplay,
  translateEventType,
  translateGalleryProvenance,
  translateOriginalNameDisplay,
  translatePeriodLabel,
  translatePlaceRegion,
  translateQuizCategory,
  translateQuizDifficulty,
  translateRelationType,
  translateTestamentScope,
  translateTimelinePeriod,
  translateXrefRelation,
  translateXrefSource,
  translateXrefStatus,
} from "./explore-i18n";

const hasMl = (s: string) => /[\u0D00-\u0D7F]/.test(s);

describe("explore-i18n Malayalam helpers", () => {
  it("formats verse keys into Malayalam book names", () => {
    const ml = formatLocalizedVerseKey("JHN.4.14", "ml");
    assert.ok(hasMl(ml), `Expected Malayalam in ${ml}`);
    assert.ok(ml.includes("4:14"));
    assert.equal(formatLocalizedVerseKey("JHN.4.14", "en"), "JHN.4.14");
  });

  it("localizes composite Bible references without breaking chapter/verse numbers", () => {
    const ml = localizeBibleReference("Genesis 7:12 & Matthew 4:1–2", "ml");
    assert.ok(ml.includes("ഉല്പത്തി 7:12"));
    assert.ok(ml.includes("മത്തായി 4:1–2"));
    assert.equal(
      localizeBibleReference("Genesis 7:12 & Matthew 4:1–2", "en"),
      "Genesis 7:12 & Matthew 4:1–2"
    );
  });

  it("translates Explore enums, regions, confidences, and event types into Malayalam", () => {
    assert.ok(hasMl(translateTestamentScope("OT & NT", "ml")));
    assert.ok(hasMl(translateClassification("Editorial Illustration", "ml")));
    assert.ok(hasMl(translateConfidence("Scholarly Consensus", "ml")));
    assert.ok(hasMl(translateEventType("covenant", "ml")));
    assert.ok(hasMl(translateTimelinePeriod("life_of_jesus", "ml")));
    assert.ok(hasMl(translatePlaceRegion("mediterranean", "ml")));
    assert.ok(hasMl(translateCountry("Israel / Palestine", "ml")));
    assert.ok(hasMl(translatePeriodLabel("Patriarchal Era", "ml")));
    assert.ok(hasMl(translateXrefRelation("prophecy_fulfillment", "ml")));
    assert.ok(hasMl(translateXrefStatus("established", "ml")));
    assert.ok(hasMl(translateXrefSource("Treasury of Scripture Knowledge (Public Domain)", "ml")));
    assert.ok(hasMl(translateQuizCategory("Geography", "ml")));
    assert.ok(hasMl(translateQuizDifficulty("Introductory", "ml")));
    assert.ok(hasMl(translateRelationType("Husband of", "ml")));
  });

  it("translates 100% of 66-book outline lines, figures, and places into Malayalam", () => {
    for (const book of BOOK_ENCYCLOPEDIA) {
      for (const line of book.outlineEn) {
        const ml = translateBookOutlineLine(line, "ml");
        assert.ok(hasMl(ml), `Missing Malayalam in outline [${book.slug}]: ${line} -> ${ml}`);
        assert.notEqual(ml, line, `Outline unchanged for [${book.slug}]: ${line}`);
        assert.equal(translateBookOutlineLine(line, "en"), line);
      }
      for (const fig of book.keyFiguresEn) {
        const ml = localizeProperTerms(fig, "ml");
        assert.ok(hasMl(ml), `Missing Malayalam in key figure [${book.slug}]: ${fig} -> ${ml}`);
      }
      for (const place of book.keyPlacesEn) {
        const ml = localizeProperTerms(place, "ml");
        assert.ok(hasMl(ml), `Missing Malayalam in key place [${book.slug}]: ${place} -> ${ml}`);
      }
    }
  });

  it("translates 100% of character booksAppearingIn entries into Malayalam", () => {
    for (const ch of CHARACTERS_DATA) {
      const mlList = localizeBookNameList(ch.booksAppearingIn, "ml");
      assert.equal(mlList.length, ch.booksAppearingIn.length);
      for (let i = 0; i < mlList.length; i += 1) {
        const orig = ch.booksAppearingIn[i];
        const ml = mlList[i];
        assert.ok(hasMl(ml), `Missing Malayalam in booksAppearingIn [${ch.id}]: ${orig} -> ${ml}`);
        assert.notEqual(ml, orig, `booksAppearingIn unchanged [${ch.id}]: ${orig}`);
      }
    }
  });

  it("translates all 19 Visual Gallery provenance notes and all 100 Place elevations into Malayalam", () => {
    for (const plate of VISUAL_GALLERY) {
      const ml = translateGalleryProvenance(plate.provenanceNoteEn, "ml");
      assert.ok(hasMl(ml), `Missing Malayalam provenance for ${plate.id}`);
      assert.notEqual(ml, plate.provenanceNoteEn);
      assert.equal(translateGalleryProvenance(plate.provenanceNoteEn, "en"), plate.provenanceNoteEn);
    }
    for (const place of PLACES_DATA) {
      const ml = translateElevationDisplay(place.elevation, "ml");
      assert.ok(hasMl(ml), `Missing Malayalam elevation for [${place.id}]: ${place.elevation} -> ${ml}`);
      assert.notEqual(ml, place.elevation, `Elevation unchanged for [${place.id}]: ${place.elevation}`);
      assert.ok(!/[a-zA-Z]{2,}/.test(ml), `Latin leak in elevation [${place.id}]: ${ml}`);
    }
  });

  it("translates all book dates, character lifespans, timeline dates, and originalName annotations without Latin prose leaks", () => {
    const stripRoman = (s: string) => s.replace(/\b(?:I|II|III|IV|V)\b/g, "");
    for (const book of BOOK_ENCYCLOPEDIA) {
      const ml = translateDateDisplay(book.dateRange, "ml");
      assert.ok(!/[a-zA-Z]{2,}/.test(stripRoman(ml)), `Latin leak in book date [${book.slug}]: ${ml}`);
    }
    for (const ch of CHARACTERS_DATA) {
      const ml = translateDateDisplay(ch.lifespanOrDate, "ml");
      assert.ok(!/[a-zA-Z]{2,}/.test(stripRoman(ml)), `Latin leak in char date [${ch.id}]: ${ml}`);
    }
    for (const ev of TIMELINE_EVENTS) {
      const ml = translateDateDisplay(ev.dateDisplay, "ml");
      assert.ok(!/[a-zA-Z]{2,}/.test(stripRoman(ml)), `Latin leak in timeline date [${ev.id}]: ${ml}`);
    }
    assert.ok(
      hasMl(translateOriginalNameDisplay("Γυνὴ ἐκ τῆς Σαμαρείας (Tradition: Photine)", "ml"))
    );
  });

  it("translates 100% of visual plate classifications across explore-visuals.ts and VISUAL_GALLERY", () => {
    const visualsSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/lib/explore-visuals.ts"),
      "utf8"
    );
    const extracted = [...visualsSrc.matchAll(/classification:\s*"([^"]+)"/g)].map(
      (m) => m[1]
    );
    assert.ok(extracted.length >= 40, `Expected >=40 classifications in explore-visuals.ts, got ${extracted.length}`);
    const allClassifications = [
      ...extracted,
      ...VISUAL_GALLERY.map((plate) => plate.classification),
    ];
    for (const label of allClassifications) {
      const ml = translateClassification(label, "ml");
      assert.ok(hasMl(ml), `Missing Malayalam classification: ${label}`);
      assert.notEqual(ml, label, `Classification unchanged: ${label}`);
      assert.equal(translateClassification(label, "en"), label);
    }
  });
});
