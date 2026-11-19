export type MeasurementCategoryId =
  | "length"
  | "weight"
  | "currency"
  | "time"
  | "volume"
  | "area"
  | "math"
  | "architecture"
  | "agriculture"
  | "technical";

export type CertaintyStatus =
  | "Established Standard"
  | "Archaeological Evidence"
  | "Scholarly Consensus"
  | "Approximate / Variable"
  | "Symbolic / Context-Dependent";

export interface MeasurementStandardVariant {
  id: string;
  labelEn: string;
  labelMl: string;
  /** Factor converting 1 ancient unit -> base metric unit (cm, g, ml, m2, hours, etc.) */
  metricValue: number;
  metricUnit: string;
  imperialValue?: number;
  imperialUnit?: string;
  noteEn: string;
  noteMl: string;
  eraOrRegion: string;
}

export interface MeasurementVerseRef {
  refEn: string;
  refMl: string;
  bookSlug: string;
  chapter: number;
  verse: number;
  contextEn: string;
  contextMl: string;
}

export interface WorkedCalculationStep {
  titleEn: string;
  titleMl: string;
  originalExpression: string;
  conversionFormula: string;
  modernMetricResult: string;
  modernImperialResult?: string;
  notesEn: string;
  notesMl: string;
}

export interface AncientRelationLink {
  targetId?: string;
  labelEn: string;
  labelMl: string;
  ratioText: string;
}

export interface MeasurementEntry {
  id: string;
  category: MeasurementCategoryId;
  nameEn: string;
  nameMl: string;
  originalScript: string;
  originalLanguage:
    | "Hebrew"
    | "Aramaic"
    | "Greek"
    | "Hebrew & Aramaic"
    | "Hebrew & Greek"
    | "Latin / Greek";
  transliteration: string;
  pronunciation: string;
  meaningOriginEn: string;
  meaningOriginMl: string;
  frequentlyUsed?: boolean;
  certainty: CertaintyStatus;
  approximateNoticeEn?: string;
  approximateNoticeMl?: string;
  /** Primary short display equivalent for quick glance cards & popups */
  shortEquivalentEn: string;
  shortEquivalentMl: string;
  /** Metric and Imperial primary equivalents list */
  modernEquivalents: Array<{
    labelEn: string;
    labelMl: string;
    metric: string;
    imperial: string;
  }>;
  /** Converter settings (null for purely conceptual/calendrical entries that use custom diagrams) */
  converter?: {
    kind: "length" | "weight" | "volume" | "area" | "time_hours" | "currency_denarii";
    baseMetricUnitLabel: string;
    /** Multipliers to convert from baseMetricUnit (cm, g, ml, m2, min, days_wage) to displayed units */
    standards: MeasurementStandardVariant[];
    defaultQty: number;
  };
  /** Relative links to other ancient units */
  ancientRelations: AncientRelationLink[];
  regionalVariationsEn: string;
  regionalVariationsMl: string;
  historicalUsageEn: string;
  historicalUsageMl: string;
  /** Specialized economic/purchasing notes (especially for Category C Currency) */
  economicPurchasingPowerEn?: string;
  economicPurchasingPowerMl?: string;
  practicalExamplesEn: string[];
  practicalExamplesMl: string[];
  archaeologyAndHistoryEn: string;
  archaeologyAndHistoryMl: string;
  workedCalculations?: WorkedCalculationStep[];
  relatedIds: string[];
  verseRefs: MeasurementVerseRef[];
  sources: Array<{
    title: string;
    detail: string;
  }>;
  diagramType?: "length_ruler" | "coin_ladder" | "clock_watches" | "vessels" | "calendar_months" | "ark_tabernacle" | "molten_sea" | "ship_sounding";
}

export interface MeasurementCategoryMeta {
  id: MeasurementCategoryId;
  code: string;
  titleEn: string;
  titleMl: string;
  subtitleEn: string;
  subtitleMl: string;
  summaryEn: string;
  summaryMl: string;
}

export interface ReturnPassageContext {
  bookSlug: string;
  chapter: number;
  verse?: number;
  label: string;
}
