import { describe, expect, it } from "vitest";
import { buildPdfDocument, markdownToPdfContent } from "./markdown-to-pdf";

describe("markdownToPdfContent", () => {
  it("converts headings and inline formatting", () => {
    const [heading, paragraph] = markdownToPdfContent("## Purpose\n\nSee **bold**, *hint* and [link](https://example.com).");
    expect(heading).toEqual({ text: ["Purpose"], style: "h2" });
    expect(paragraph).toEqual({
      style: "paragraph",
      text: [
        "See ",
        { text: "bold", bold: true },
        ", ",
        { text: "hint", italics: true },
        " and ",
        { text: "link", link: "https://example.com", style: "link" },
        ".",
      ],
    });
  });

  it("carries formatting down to nested text", () => {
    const [paragraph] = markdownToPdfContent("***both*** and **bold *and italic***");
    expect(paragraph).toMatchObject({
      text: [
        { text: "both", italics: true, bold: true },
        " and ",
        { text: "bold ", bold: true },
        { text: "and italic", bold: true, italics: true },
      ],
    });
  });

  it("converts numbered lists, keeping the start number", () => {
    const [list] = markdownToPdfContent("3. Third\n4. Fourth");
    expect(list).toMatchObject({ ol: [[{ text: ["Third"] }], [{ text: ["Fourth"] }]], start: 3 });
  });

  it("draws task list checkboxes as text", () => {
    const [list] = markdownToPdfContent("- [x] Expires\n- [ ] Continues");
    expect(list).toMatchObject({
      type: "none",
      ul: [[{ text: ["[X]  ", "Expires"] }], [{ text: ["[   ]  ", "Continues"] }]],
    });
  });

  it("converts tables with a header row", () => {
    const [table] = markdownToPdfContent("| | A | B |\n| :--- | :---: | :---: |\n| Name | x | y |");
    expect(table).toMatchObject({
      table: {
        headerRows: 1,
        widths: ["auto", "*", "*"],
        body: [
          [{ text: [] }, { text: ["A"], style: "tableHeader", alignment: "center" }, { text: ["B"] }],
          [{ text: ["Name"], alignment: "left" }, { text: ["x"] }, { text: ["y"] }],
        ],
      },
    });
  });
});

describe("page breaks", () => {
  it("starts each top-level section after the first on a new page", () => {
    const [first, , second] = markdownToPdfContent("# Cover Page\n\nText\n\n# Standard Terms");
    expect(first).toEqual({ text: ["Cover Page"], style: "h1" });
    expect(second).toEqual({ stack: [{ text: ["Standard Terms"], style: "h1" }], pageBreak: "before" });
  });
});

describe("buildPdfDocument", () => {
  it("sets the title and content", () => {
    const doc = buildPdfDocument("# Title", "My NDA");
    expect(doc.info?.title).toBe("My NDA");
    expect(doc.content).toEqual([{ text: ["Title"], style: "h1" }]);
  });
});
