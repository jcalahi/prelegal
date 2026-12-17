import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { NdaTemplates } from "./types";

/** The repository's templates/ folder, which sits next to frontend/. */
const TEMPLATES_DIR = path.join(process.cwd(), "..", "templates");

function readTemplate(filename: string): string {
  return readFileSync(path.join(TEMPLATES_DIR, filename), "utf-8");
}

/**
 * Reads the Mutual NDA templates. Synchronous reads complete during prerendering,
 * so the text is baked into the page at build time.
 */
export function loadNdaTemplates(): NdaTemplates {
  return {
    coverPage: readTemplate("Mutual-NDA-coverpage.md"),
    standardTerms: readTemplate("Mutual-NDA.md"),
  };
}
