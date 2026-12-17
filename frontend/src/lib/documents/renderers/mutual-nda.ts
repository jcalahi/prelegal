import { blockText, cellText, formatDate, stripTemplateHtml } from "../markdown";
import { clampYears, partyValue, type DocumentBundle, type PartyDetail, type Values } from "../types";

/*
 * Fills the Common Paper Mutual NDA templates with the user's values.
 *
 * Each placeholder is matched by its exact text in templates/Mutual-NDA-coverpage.md.
 * All placeholders are located in the original template before anything is replaced,
 * so text the user types can never be mistaken for a placeholder. If the template
 * changes and a placeholder disappears, filling throws, so the mismatch shows up in
 * tests instead of silently producing an unfilled document.
 */

// Wording of the term options, shared by the template placeholders and the filled text.
const expiresAfter = (years: string) => `Expires ${years} from Effective Date.`;
const UNTIL_TERMINATED = "Continues until terminated in accordance with the terms of the MNDA.";
const confidentialFor = (years: string) =>
  `${years} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`;
const IN_PERPETUITY = "In perpetuity.";

/** A markdown task list with one checked or unchecked line per option. */
function checkboxList(options: [checked: boolean, text: string][], gap = " "): string {
  return options.map(([checked, text]) => `- [${checked ? "x" : " "}]${gap}${text}`).join("\n");
}

// The template's option lists use a wide gap after the checkbox and a "[1 year(s)]" blank.
const TEMPLATE_GAP = "     ";
const TEMPLATE_YEARS = "[1 year(s)]";

const PLACEHOLDERS = {
  purpose: "[Evaluating whether to enter into a business relationship with the other party.]",
  effectiveDate: "[Today’s date]",
  mndaTerm: checkboxList([[true, expiresAfter(TEMPLATE_YEARS)], [false, UNTIL_TERMINATED]], TEMPLATE_GAP),
  confidentialityTerm: checkboxList([[true, confidentialFor(TEMPLATE_YEARS)], [false, IN_PERPETUITY]], TEMPLATE_GAP),
  governingLaw: "[Fill in state]",
  jurisdiction: "[Fill in city or county and state, i.e. “courts located in New Castle, DE”]",
  modifications: "List any modifications to the MNDA",
} as const;

const PARTY_ROWS: { label: string; detail: PartyDetail }[] = [
  { label: "Print Name", detail: "Name" },
  { label: "Title", detail: "Title" },
  { label: "Company", detail: "Company" },
  { label: "Notice Address <label>Use either email or postal address</label>", detail: "NoticeAddress" },
];

export class TemplateMismatchError extends Error {}

/**
 * Replaces each placeholder with its value in a single pass over the original text.
 * Throws if any placeholder is missing or appears more than once.
 */
function replacePlaceholders(text: string, replacements: [placeholder: string, value: string][]): string {
  const located = replacements.map(([placeholder, value]) => {
    const index = text.indexOf(placeholder);
    if (index === -1 || text.indexOf(placeholder, index + 1) !== -1) {
      throw new TemplateMismatchError(`Expected exactly one occurrence of ${JSON.stringify(placeholder)} in the template`);
    }
    return { index, end: index + placeholder.length, value };
  });

  let result = "";
  let position = 0;
  for (const { index, end, value } of located.sort((a, b) => a.index - b.index)) {
    result += text.slice(position, index) + value;
    position = end;
  }
  return result + text.slice(position);
}

/** The value entered for a field, or `fallback` (by default the template's placeholder). */
function orFallback(value: string | undefined, fallback: string): string {
  return value?.trim() ? blockText(value) : fallback;
}

function yearsText(years: string | undefined): string {
  const clamped = clampYears(Number(years ?? 1));
  return clamped === 1 ? "1 year" : `${clamped} years`;
}

export function fillCoverPage(template: string, values: Values): string {
  // The term choices default to the template's own defaults: a 1 year term, 1 year of confidentiality.
  const mndaExpires = values.mndaTermKind !== "until-terminated";
  const confidentialityForYears = values.confidentialityTermKind !== "perpetual";

  const filled = replacePlaceholders(template, [
    [PLACEHOLDERS.purpose, orFallback(values.purpose, PLACEHOLDERS.purpose)],
    [PLACEHOLDERS.effectiveDate, values.effectiveDate ? formatDate(values.effectiveDate) : PLACEHOLDERS.effectiveDate],
    [
      PLACEHOLDERS.mndaTerm,
      checkboxList([
        [mndaExpires, expiresAfter(yearsText(values.mndaTermYears))],
        [!mndaExpires, UNTIL_TERMINATED],
      ]),
    ],
    [
      PLACEHOLDERS.confidentialityTerm,
      checkboxList([
        [confidentialityForYears, confidentialFor(yearsText(values.confidentialityTermYears))],
        [!confidentialityForYears, IN_PERPETUITY],
      ]),
    ],
    [PLACEHOLDERS.governingLaw, orFallback(values.governingLaw, PLACEHOLDERS.governingLaw)],
    [PLACEHOLDERS.jurisdiction, orFallback(values.chosenCourts, PLACEHOLDERS.jurisdiction)],
    [PLACEHOLDERS.modifications, orFallback(values.modifications, "None.")],
    ...PARTY_ROWS.map(({ label, detail }): [string, string] => [
      `| ${label} | | |`,
      `| ${label} | ${cellText(partyValue(values, 1, detail))} | ${cellText(partyValue(values, 2, detail))} |`,
    ]),
  ]);

  // Turn the template's <label> hints into italic text so no raw HTML is left.
  return filled.replace(/<label>(.*?)<\/label>/g, "*$1*");
}

/** The complete Mutual NDA as markdown: the filled Cover Page followed by the Standard Terms. */
export function buildNdaMarkdown(bundle: DocumentBundle, values: Values): string {
  if (!bundle.cover) throw new TemplateMismatchError("The Mutual NDA needs its cover page template");
  return `${fillCoverPage(bundle.cover, values)}\n\n${stripTemplateHtml(bundle.terms)}`;
}
