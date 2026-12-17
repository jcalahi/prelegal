import { clampYears, termYears, type NdaTemplates, type NdaValues, type PartyValues } from "./types";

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

const PARTY_ROWS: { label: string; field: keyof PartyValues }[] = [
  { label: "Print Name", field: "name" },
  { label: "Title", field: "title" },
  { label: "Company", field: "company" },
  { label: "Notice Address <label>Use either email or postal address</label>", field: "noticeAddress" },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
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

/** Escapes user input so it renders as literal text, not markdown. */
export function escapeMarkdown(value: string): string {
  return value
    .replace(/[\\`*_[\]<>#|~+\-!&=()]/g, "\\$&")
    .replace(/^(\s*\d+)\./gm, "$1\\.");
}

/** Escaped text for a paragraph; line breaks the user typed are kept. */
function blockText(value: string): string {
  return escapeMarkdown(value.trim()).split(/\r?\n/).join("  \n");
}

/** Escaped text for a table cell, which must stay on one line. */
function cellText(value: string): string {
  return escapeMarkdown(value.trim().split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join(", "));
}

/** Uses the value if one was entered, otherwise `fallback` (by default the template's placeholder). */
function orFallback(value: string, fallback: string): string {
  return value.trim() ? blockText(value) : fallback;
}

function yearsText(years: number): string {
  const clamped = clampYears(years);
  return clamped === 1 ? "1 year" : `${clamped} years`;
}

/** Formats an ISO date (YYYY-MM-DD) as e.g. "December 17, 2026", independent of time zone. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function fillCoverPage(template: string, values: NdaValues): string {
  const { mndaTerm, confidentialityTerm } = values;
  const [first, second] = values.parties;

  const filled = replacePlaceholders(template, [
    [PLACEHOLDERS.purpose, orFallback(values.purpose, PLACEHOLDERS.purpose)],
    [PLACEHOLDERS.effectiveDate, values.effectiveDate ? formatDate(values.effectiveDate) : PLACEHOLDERS.effectiveDate],
    [
      PLACEHOLDERS.mndaTerm,
      checkboxList([
        [mndaTerm.type === "expires", expiresAfter(yearsText(termYears(mndaTerm)))],
        [mndaTerm.type === "until-terminated", UNTIL_TERMINATED],
      ]),
    ],
    [
      PLACEHOLDERS.confidentialityTerm,
      checkboxList([
        [confidentialityTerm.type === "years", confidentialFor(yearsText(termYears(confidentialityTerm)))],
        [confidentialityTerm.type === "perpetual", IN_PERPETUITY],
      ]),
    ],
    [PLACEHOLDERS.governingLaw, orFallback(values.governingLaw, PLACEHOLDERS.governingLaw)],
    [PLACEHOLDERS.jurisdiction, orFallback(values.jurisdiction, PLACEHOLDERS.jurisdiction)],
    [PLACEHOLDERS.modifications, orFallback(values.modifications, "None.")],
    ...PARTY_ROWS.map(({ label, field }): [string, string] => [
      `| ${label} | | |`,
      `| ${label} | ${cellText(first[field])} | ${cellText(second[field])} |`,
    ]),
  ]);

  // Turn the template's <label> hints into italic text so no raw HTML is left.
  return filled.replace(/<label>(.*?)<\/label>/g, "*$1*");
}

/** The Standard Terms have no blanks; their cover page references just become plain text. */
export function fillStandardTerms(template: string): string {
  return template.replace(/<span class="coverpage_link">(.*?)<\/span>/g, "$1");
}

/** The complete agreement as markdown: the filled Cover Page followed by the Standard Terms. */
export function buildNdaMarkdown(templates: NdaTemplates, values: NdaValues): string {
  return `${fillCoverPage(templates.coverPage, values)}\n\n${fillStandardTerms(templates.standardTerms)}`;
}
