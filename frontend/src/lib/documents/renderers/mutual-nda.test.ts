import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { escapeMarkdown, formatDate, stripTemplateHtml } from "../markdown";
import { parseMarkdown } from "../markdown-to-pdf";
import type { DocumentBundle, Values } from "../types";
import { buildNdaMarkdown, fillCoverPage, TemplateMismatchError } from "./mutual-nda";

const templatesDir = path.join(__dirname, "..", "..", "..", "..", "..", "templates");
const coverPage = readFileSync(path.join(templatesDir, "Mutual-NDA-coverpage.md"), "utf-8");
const standardTerms = readFileSync(path.join(templatesDir, "Mutual-NDA.md"), "utf-8");

const defaultValues: Values = {
  purpose: "",
  effectiveDate: "",
  mndaTermKind: "expires",
  mndaTermYears: "1",
  confidentialityTermKind: "years",
  confidentialityTermYears: "1",
};

const filledValues: Values = {
  purpose: "Exploring a joint venture.",
  effectiveDate: "2026-12-17",
  mndaTermKind: "expires",
  mndaTermYears: "2",
  confidentialityTermKind: "perpetual",
  confidentialityTermYears: "1",
  governingLaw: "Delaware",
  chosenCourts: "New Castle, DE",
  modifications: "",
  party1Name: "Ada Lovelace",
  party1Title: "CEO",
  party1Company: "Acme Inc.",
  party1NoticeAddress: "ada@acme.test",
  party2Name: "Alan Turing",
  party2Title: "CTO",
  party2Company: "Globex LLC",
  party2NoticeAddress: "1 Main St\nSpringfield",
};

describe("fillCoverPage", () => {
  const filled = fillCoverPage(coverPage, filledValues);

  it("fills in the agreement terms", () => {
    expect(filled).toContain("Exploring a joint venture.");
    expect(filled).toContain("December 17, 2026");
    expect(filled).toContain("Governing Law: Delaware");
    expect(filled).toContain("Jurisdiction: New Castle, DE");
    expect(filled).toContain("None.");
  });

  it("checks the chosen term options", () => {
    expect(filled).toContain("- [x] Expires 2 years from Effective Date.");
    expect(filled).toContain("- [ ] Continues until terminated");
    expect(filled).toMatch(/- \[ \] 1 year from Effective Date, but in the case of trade secrets/);
    expect(filled).toContain("- [x] In perpetuity.");
  });

  it("puts each party's details in the signature table", () => {
    expect(filled).toContain("| Print Name | Ada Lovelace | Alan Turing |");
    expect(filled).toContain("| Company | Acme Inc. | Globex LLC |");
    expect(filled).toContain("| Notice Address *Use either email or postal address* | ada@acme.test | 1 Main St, Springfield |");
    expect(filled).toContain("| Signature | | |");
  });

  it("leaves no raw HTML behind", () => {
    expect(filled).not.toMatch(/<\/?label>/);
  });

  it("keeps the template's placeholders for fields left blank", () => {
    const blank = fillCoverPage(coverPage, defaultValues);
    expect(blank).toContain("[Today’s date]");
    expect(blank).toContain("[Fill in state]");
    expect(blank).toContain("- [x] Expires 1 year from Effective Date.");
  });

  it("escapes markdown in user input", () => {
    const filled = fillCoverPage(coverPage, { ...filledValues, governingLaw: "**New** | York" });
    expect(filled).toContain("Governing Law: \\*\\*New\\*\\* \\| York");
  });

  it("does not crash when a value contains another placeholder's wording", () => {
    const values = { ...filledValues, purpose: "List any modifications to the MNDA", governingLaw: "[Today’s date]" };
    const filled = fillCoverPage(coverPage, values);
    expect(filled).toContain("### Purpose\n\n*How Confidential Information may be used*\n\nList any modifications to the MNDA");
    expect(filled).toContain("None.\n\nBy signing");
    expect(filled).toContain("December 17, 2026");
  });

  it("limits the number of years to 1-99", () => {
    const filled = fillCoverPage(coverPage, {
      ...filledValues,
      mndaTermYears: "1000000",
      confidentialityTermKind: "years",
      confidentialityTermYears: "0",
    });
    expect(filled).toContain("- [x] Expires 99 years from Effective Date.");
    expect(filled).toContain("- [x] 1 year from Effective Date");
  });

  it("throws when the template no longer has an expected placeholder", () => {
    const changed = coverPage.replace("[Fill in state]", "[State]");
    expect(() => fillCoverPage(changed, filledValues)).toThrow(TemplateMismatchError);
  });
});

describe("stripTemplateHtml", () => {
  it("turns cover page links into plain text", () => {
    const filled = stripTemplateHtml(standardTerms);
    expect(filled).not.toContain("<span");
    expect(filled).toContain("solely for the Purpose;");
  });
});

describe("buildNdaMarkdown", () => {
  it("joins the cover page and the standard terms", () => {
    const bundle = { cover: coverPage, terms: standardTerms } as DocumentBundle;
    const markdown = buildNdaMarkdown(bundle, filledValues);
    expect(markdown.indexOf("# Mutual Non-Disclosure Agreement")).toBe(0);
    expect(markdown).toContain("# Standard Terms");
  });
});

describe("escapeMarkdown", () => {
  it("escapes characters that would start markdown syntax", () => {
    expect(escapeMarkdown("# Title")).toBe("\\# Title");
    expect(escapeMarkdown("1. First")).toBe("1\\. First");
    expect(escapeMarkdown("a_b [c]")).toBe("a\\_b \\[c\\]");
    expect(escapeMarkdown("1) First")).toBe("1\\) First");
    expect(escapeMarkdown("===")).toBe("\\=\\=\\=");
  });
});

describe("typed formatting characters", () => {
  it("keeps typed text as plain text in the parsed document", () => {
    const markdown = fillCoverPage(coverPage, { ...filledValues, purpose: "Scope\n===\n1) Foo", modifications: "- item\n# Title" });
    // The cover page itself has h1-h3 headings, lists and one table; typed text must add no
    // new headings (setext or ATX) or lists beyond the two term option lists.
    const root = parseMarkdown(markdown);
    const headings = root.children.filter((node) => node.type === "heading");
    const lists = root.children.filter((node) => node.type === "list");
    expect(headings.map((node) => "depth" in node && node.depth)).toEqual([1, 2, 3, 3, 3, 3, 3, 3]);
    expect(lists).toHaveLength(2);
  });
});

describe("formatDate", () => {
  it("formats an ISO date without shifting time zones", () => {
    expect(formatDate("2026-01-01")).toBe("January 1, 2026");
  });
});
