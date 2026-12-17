import type { NdaTemplates, NdaValues, PartyValues } from "./types";

/*
 * Fills the Common Paper Mutual NDA templates with the user's values.
 *
 * Each placeholder is matched by its exact text in templates/Mutual-NDA-coverpage.md.
 * If the template changes and a placeholder disappears, replaceOnce throws, so the
 * mismatch shows up in tests instead of silently producing an unfilled document.
 */

const PLACEHOLDERS = {
  purpose: "[Evaluating whether to enter into a business relationship with the other party.]",
  effectiveDate: "[Today’s date]",
  mndaTerm:
    "- [x]     Expires [1 year(s)] from Effective Date.\n" +
    "- [ ]     Continues until terminated in accordance with the terms of the MNDA.",
  confidentialityTerm:
    "- [x]     [1 year(s)] from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.\n" +
    "- [ ]     In perpetuity.",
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

/** Replaces the single occurrence of `search` in `text`; throws if it is missing or repeated. */
function replaceOnce(text: string, search: string, replacement: string): string {
  const index = text.indexOf(search);
  if (index === -1 || text.indexOf(search, index + 1) !== -1) {
    throw new TemplateMismatchError(`Expected exactly one occurrence of ${JSON.stringify(search)} in the template`);
  }
  return text.slice(0, index) + replacement + text.slice(index + search.length);
}

/** Escapes user input so it renders as literal text, not markdown. */
export function escapeMarkdown(value: string): string {
  return value
    .replace(/[\\`*_[\]<>#|~+\-!&]/g, "\\$&")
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

/** Uses the value if one was entered, otherwise leaves the template's placeholder in place. */
function orPlaceholder(value: string, placeholder: string): string {
  return value.trim() ? blockText(value) : placeholder;
}

function yearsText(years: number): string {
  return years === 1 ? "1 year" : `${years} years`;
}

function checkbox(checked: boolean): string {
  return checked ? "- [x]" : "- [ ]";
}

/** Formats an ISO date (YYYY-MM-DD) as e.g. "December 17, 2026", independent of time zone. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

export function fillCoverPage(template: string, values: NdaValues): string {
  const { mndaTerm, confidentialityTerm } = values;
  let text = template;

  text = replaceOnce(text, PLACEHOLDERS.purpose, orPlaceholder(values.purpose, PLACEHOLDERS.purpose));
  text = replaceOnce(
    text,
    PLACEHOLDERS.effectiveDate,
    values.effectiveDate ? formatDate(values.effectiveDate) : PLACEHOLDERS.effectiveDate,
  );
  text = replaceOnce(
    text,
    PLACEHOLDERS.mndaTerm,
    `${checkbox(mndaTerm.type === "expires")} Expires ${yearsText(mndaTerm.type === "expires" ? mndaTerm.years : 1)} from Effective Date.\n` +
      `${checkbox(mndaTerm.type === "until-terminated")} Continues until terminated in accordance with the terms of the MNDA.`,
  );
  text = replaceOnce(
    text,
    PLACEHOLDERS.confidentialityTerm,
    `${checkbox(confidentialityTerm.type === "years")} ${yearsText(confidentialityTerm.type === "years" ? confidentialityTerm.years : 1)} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.\n` +
      `${checkbox(confidentialityTerm.type === "perpetual")} In perpetuity.`,
  );
  text = replaceOnce(text, PLACEHOLDERS.governingLaw, orPlaceholder(values.governingLaw, PLACEHOLDERS.governingLaw));
  text = replaceOnce(text, PLACEHOLDERS.jurisdiction, orPlaceholder(values.jurisdiction, PLACEHOLDERS.jurisdiction));
  text = replaceOnce(
    text,
    PLACEHOLDERS.modifications,
    values.modifications.trim() ? blockText(values.modifications) : "None.",
  );

  for (const { label, field } of PARTY_ROWS) {
    const [first, second] = values.parties;
    text = replaceOnce(text, `| ${label} | | |`, `| ${label} | ${cellText(first[field])} | ${cellText(second[field])} |`);
  }

  return renderHints(text);
}

/** The Standard Terms have no blanks; their cover page references just become plain text. */
export function fillStandardTerms(template: string): string {
  return template.replace(/<span class="coverpage_link">(.*?)<\/span>/g, "$1");
}

/** Turns the template's `<label>` hints into italic text so no raw HTML is left. */
function renderHints(markdown: string): string {
  return markdown.replace(/<label>(.*?)<\/label>/g, "*$1*");
}

/** The complete agreement as markdown: the filled Cover Page followed by the Standard Terms. */
export function buildNdaMarkdown(templates: NdaTemplates, values: NdaValues): string {
  return `${fillCoverPage(templates.coverPage, values)}\n\n${fillStandardTerms(templates.standardTerms)}`;
}
