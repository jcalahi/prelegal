/* Helpers for turning templates and user values into safe markdown. */

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Escapes user input so it renders as literal text, not markdown. */
export function escapeMarkdown(value: string): string {
  return value
    .replace(/[\\`*_[\]<>#|~+\-!&=()]/g, "\\$&")
    .replace(/^(\s*\d+)\./gm, "$1\\.");
}

/** Escaped text for a paragraph; line breaks the user typed are kept. */
export function blockText(value: string): string {
  return escapeMarkdown(value.trim()).split(/\r?\n/).join("  \n");
}

/** Escaped text for a table cell, which must stay on one line. */
export function cellText(value: string): string {
  return escapeMarkdown(value.trim().split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join(", "));
}

/** Formats an ISO date (YYYY-MM-DD) as e.g. "December 17, 2026", independent of time zone. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/**
 * Turns the templates' HTML into plain markdown, since neither the preview nor the PDF renders
 * raw HTML. Section headings (<span class="header_2">Fees</span>) become bold, and every other
 * <span> (section anchors, links to defined terms such as <span class="coverpage_link">Customer
 * </span>) is removed, keeping its text.
 */
export function stripTemplateHtml(template: string): string {
  return template
    .replace(/<span class="header_[23]"[^>]*>([^<]*)<\/span>/g, (_, heading: string) =>
      heading.trim() ? `**${heading.trim()}**` : "",
    )
    .replace(/<span\b[^>]*>|<\/span>/g, "");
}
