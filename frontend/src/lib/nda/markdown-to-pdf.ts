import type { ListItem, PhrasingContent, Root, RootContent, Table } from "mdast";
import type { Content, ContentText, StyleDictionary, TDocumentDefinitions } from "pdfmake/interfaces";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

/*
 * Converts the agreement's markdown into a pdfmake document definition, so the
 * downloaded PDF has real, selectable text. Only the markdown features used by
 * the Common Paper templates are supported: headings, paragraphs, emphasis,
 * links, ordered/bulleted/task lists and tables.
 */

type Inline = string | ContentText;

const STYLES: StyleDictionary = {
  h1: { fontSize: 18, bold: true, alignment: "center", margin: [0, 0, 0, 12] },
  h2: { fontSize: 13, bold: true, margin: [0, 14, 0, 6] },
  h3: { fontSize: 11, bold: true, margin: [0, 10, 0, 4] },
  paragraph: { margin: [0, 0, 0, 8] },
  link: { color: "#1d4ed8", decoration: "underline" },
  tableHeader: { bold: true },
};

export function parseMarkdown(markdown: string): Root {
  return unified().use(remarkParse).use(remarkGfm).parse(markdown);
}

/** Formatting applied to a run of text: bold, italics, link target and so on. */
type Marks = Omit<ContentText, "text">;

/**
 * Converts inline markdown to a flat list of text runs. pdfmake ignores formatting
 * on nested inline arrays, so each run carries all the formatting of its ancestors.
 */
function inlines(nodes: PhrasingContent[], marks: Marks = {}): Inline[] {
  const run = (text: string): Inline => (Object.keys(marks).length ? { text, ...marks } : text);
  return nodes.flatMap((node): Inline[] => {
    switch (node.type) {
      case "text":
      case "inlineCode":
        return [run(node.value)];
      case "break":
        return [run("\n")];
      case "strong":
        return inlines(node.children, { ...marks, bold: true });
      case "emphasis":
        return inlines(node.children, { ...marks, italics: true });
      case "delete":
        return inlines(node.children, { ...marks, decoration: "lineThrough" });
      case "link":
        return inlines(node.children, { ...marks, link: node.url, style: "link" });
      default:
        return [];
    }
  });
}

function listItem(item: ListItem): Content {
  if (typeof item.checked !== "boolean") return item.children.map(block);
  // Task list item: draw the checkbox as text in front of its first paragraph.
  const [first, ...rest] = item.children;
  const label = first?.type === "paragraph" ? inlines(first.children) : [];
  return [{ text: [item.checked ? "[X]  " : "[   ]  ", ...label], style: "paragraph" }, ...rest.map(block)];
}

function table(node: Table): Content {
  const [header, ...rows] = node.children.map((row, rowIndex) =>
    row.children.map((cell, column): ContentText => ({
      text: inlines(cell.children),
      style: rowIndex === 0 ? "tableHeader" : undefined,
      alignment: node.align?.[column] ?? undefined,
    })),
  );
  return {
    table: { headerRows: 1, widths: ["auto", ...header.slice(1).map(() => "*")], body: [header, ...rows] },
    layout: { paddingTop: () => 6, paddingBottom: () => 6 },
    margin: [0, 4, 0, 12],
  };
}

function block(node: RootContent): Content {
  switch (node.type) {
    case "heading":
      return { text: inlines(node.children), style: `h${Math.min(node.depth, 3)}` };
    case "paragraph":
      return { text: inlines(node.children), style: "paragraph" };
    case "list": {
      const isTaskList = node.children.some((item) => typeof item.checked === "boolean");
      const items = node.children.map(listItem);
      if (isTaskList) return { ul: items, type: "none", margin: [0, 0, 0, 8] };
      return node.ordered
        ? { ol: items, start: node.start ?? 1, margin: [0, 0, 0, 8] }
        : { ul: items, margin: [0, 0, 0, 8] };
    }
    case "table":
      return table(node);
    case "blockquote":
      return { stack: node.children.map(block), margin: [16, 0, 0, 8] };
    case "code":
      return { text: node.value, style: "paragraph" };
    default:
      return "";
  }
}

export function markdownToPdfContent(markdown: string): Content[] {
  return parseMarkdown(markdown).children.map((node, index) => {
    const content = block(node);
    // Each top-level section after the first (e.g. the Standard Terms) starts on a new page.
    const startsSection = index > 0 && node.type === "heading" && node.depth === 1;
    return startsSection ? { stack: [content], pageBreak: "before" } : content;
  });
}

export function buildPdfDocument(markdown: string, title: string): TDocumentDefinitions {
  return {
    info: { title },
    pageSize: "LETTER",
    pageMargins: [60, 60, 60, 60],
    content: markdownToPdfContent(markdown),
    defaultStyle: { fontSize: 10, lineHeight: 1.25 },
    styles: STYLES,
    footer: (currentPage, pageCount) => ({
      text: `Page ${currentPage} of ${pageCount}`,
      alignment: "center",
      fontSize: 8,
      color: "#6b7280",
    }),
  };
}

/** Builds the PDF in the browser and saves it. pdfmake is only loaded when this runs. */
export async function downloadPdf(markdown: string, title: string, filename: string): Promise<void> {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(vfs);
  await pdfMake.createPdf(buildPdfDocument(markdown, title)).download(filename);
}
