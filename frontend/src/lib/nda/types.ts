/** Details of one party, shown in the Cover Page signature table. */
export interface PartyValues {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
}

/**
 * Everything the user enters to complete the Mutual NDA Cover Page.
 * The AI chat backend mirrors this shape in backend/app/documents/nda.py; keep the two in sync.
 */
export interface NdaValues {
  purpose: string;
  /** ISO date (YYYY-MM-DD) from a date input, or "" when not chosen yet. */
  effectiveDate: string;
  mndaTerm: { type: "expires"; years: number } | { type: "until-terminated" };
  confidentialityTerm: { type: "years"; years: number } | { type: "perpetual" };
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  parties: [PartyValues, PartyValues];
}

/** The raw Common Paper markdown templates the document is built from. */
export interface NdaTemplates {
  coverPage: string;
  standardTerms: string;
}

export const MIN_YEARS = 1;
export const MAX_YEARS = 99;

/** Limits a number of years to a whole number from MIN_YEARS to MAX_YEARS. */
export function clampYears(years: number): number {
  if (!Number.isFinite(years)) return MIN_YEARS;
  return Math.min(MAX_YEARS, Math.max(MIN_YEARS, Math.floor(years)));
}

/** The years of a fixed-length term, or the default of 1 for an open-ended one. */
export function termYears(term: NdaValues["mndaTerm"] | NdaValues["confidentialityTerm"]): number {
  return "years" in term ? term.years : MIN_YEARS;
}

const emptyParty = (): PartyValues => ({ name: "", title: "", company: "", noticeAddress: "" });

export const DEFAULT_NDA_VALUES: NdaValues = {
  purpose: "Evaluating whether to enter into a business relationship with the other party.",
  effectiveDate: "",
  mndaTerm: { type: "expires", years: 1 },
  confidentialityTerm: { type: "years", years: 1 },
  governingLaw: "",
  jurisdiction: "",
  modifications: "",
  parties: [emptyParty(), emptyParty()],
};
