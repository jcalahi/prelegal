/** Details of one party, shown in the Cover Page signature table. */
export interface PartyValues {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
}

/** Everything the user enters to complete the Mutual NDA Cover Page. */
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

const emptyParty: PartyValues = { name: "", title: "", company: "", noticeAddress: "" };

export const DEFAULT_NDA_VALUES: NdaValues = {
  purpose: "Evaluating whether to enter into a business relationship with the other party.",
  effectiveDate: "",
  mndaTerm: { type: "expires", years: 1 },
  confidentialityTerm: { type: "years", years: 1 },
  governingLaw: "",
  jurisdiction: "",
  modifications: "",
  parties: [emptyParty, emptyParty],
};
