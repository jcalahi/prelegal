import { cellText, escapeMarkdown, formatDate, stripTemplateHtml } from "../markdown";
import { partyValue, type DocumentBundle, type FieldDef, type PartyDetail, type Values } from "../types";

/*
 * Builds a document whose template is standard terms only. The terms refer to values set
 * elsewhere (the Customer, the Subscription Period, the General Cap Amount ...), so a Key Terms
 * cover page is generated in front of them: a table with every term's value, and a signature
 * block for the two parties.
 */

/** A blank value, shown as its label in brackets so it is visibly still to be filled in. */
const placeholder = (label: string) => `*\\[${escapeMarkdown(label)}\\]*`;

function fieldValue(field: FieldDef, value: string | undefined): string {
  if (!value?.trim()) return placeholder(field.label);
  return field.type === "date" ? formatDate(value) : cellText(value);
}

const SIGNATURE_ROWS: [label: string, detail: PartyDetail | null][] = [
  ["Signature", null],
  ["Print Name", "Name"],
  ["Title", "Title"],
  ["Company", "Company"],
  ["Notice Address", "NoticeAddress"],
  ["Date", null],
];

export function buildKeyTermsMarkdown({ def, terms }: DocumentBundle, values: Values): string {
  const [role1, role2] = def.parties.map(escapeMarkdown);
  const company = (party: 1 | 2, role: string) => cellText(partyValue(values, party, "Company")) || placeholder(role);

  const termRows = [
    `| ${role1} | ${company(1, def.parties[0])} |`,
    `| ${role2} | ${company(2, def.parties[1])} |`,
    ...def.fields.map((field) => `| ${escapeMarkdown(field.label)} | ${fieldValue(field, values[field.key])} |`),
  ];

  const signatureRows = SIGNATURE_ROWS.map(([label, detail]) => {
    const cell = (party: 1 | 2) => (detail ? cellText(partyValue(values, party, detail)) : "");
    return `| ${label} | ${cell(1)} | ${cell(2)} |`;
  });

  return [
    `# ${escapeMarkdown(def.name)}`,
    "## Key Terms",
    `These Key Terms and the ${escapeMarkdown(def.name)} Standard Terms that follow form the agreement between the parties. Capitalized terms in the Standard Terms have the values set out below.`,
    ["| Term | Value |", "| --- | --- |", ...termRows].join("\n"),
    "## Signatures",
    "By signing below, each party agrees to the Key Terms and the Standard Terms.",
    [`| | ${role1} | ${role2} |`, "| --- | --- | --- |", ...signatureRows].join("\n"),
    stripTemplateHtml(terms),
  ].join("\n\n");
}
