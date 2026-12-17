import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { NdaTemplates } from "./types";

/** The repository's templates/ folder, which sits next to frontend/. */
const TEMPLATES_DIR = path.join(process.cwd(), "..", "templates");

function readTemplate(filename: string): string {
  const file = path.join(TEMPLATES_DIR, filename);
  if (!existsSync(file)) {
    throw new Error(
      `NDA template not found at ${file}. Run the app from the frontend/ folder of the full ` +
        "repository, so that the repository's templates/ folder sits next to it.",
    );
  }
  return readFileSync(file, "utf-8");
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
