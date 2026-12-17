/*
 * The supported legal documents, as defined in documents.json at the repository root.
 * The backend reads the same file (backend/app/documents/registry.py), so nothing is mirrored.
 */

export interface FieldDef {
  key: string;
  label: string;
  description: string;
  type: "text" | "date" | "int" | "choice";
  advanced: boolean;
}

export interface DocumentDef {
  id: string;
  name: string;
  summary: string;
  renderer: "mutual-nda" | "key-terms";
  /** The two party roles, e.g. ["Provider", "Customer"]. */
  parties: [string, string];
  /** The document's own fields, in order. Party details are not included: see partyValue. */
  fields: FieldDef[];
}

/** A document's definition plus the template text it is built from. */
export interface DocumentBundle {
  def: DocumentDef;
  /** The cover page template, for documents that have one (the Mutual NDA). */
  cover?: string;
  /** The standard terms template. */
  terms: string;
}

/** A document's values, keyed by field key. Every value is a string, as the API sends it. */
export type Values = Record<string, string>;

export type PartyNumber = 1 | 2;
export type PartyDetail = "Name" | "Title" | "Company" | "NoticeAddress";

/** One party's detail, stored under keys like party1Name and party2NoticeAddress. */
export function partyValue(values: Values, party: PartyNumber, detail: PartyDetail): string {
  return values[`party${party}${detail}`] ?? "";
}

export const MIN_YEARS = 1;
export const MAX_YEARS = 99;

/** Limits a number of years to a whole number from MIN_YEARS to MAX_YEARS. */
export function clampYears(years: number): number {
  if (!Number.isFinite(years)) return MIN_YEARS;
  return Math.min(MAX_YEARS, Math.max(MIN_YEARS, Math.floor(years)));
}
