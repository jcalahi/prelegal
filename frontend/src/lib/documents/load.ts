import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { DocumentBundle, DocumentDef, FieldDef } from "./types";

/** The repository root, which holds documents.json and the templates/ folder next to frontend/. */
const REPO_ROOT = path.join(process.cwd(), "..");

function readRepoFile(...parts: string[]): string {
  const file = path.join(REPO_ROOT, ...parts);
  if (!existsSync(file)) {
    throw new Error(
      `${file} not found. Run the app from the frontend/ folder of the full repository, so that ` +
        "the repository's documents.json and templates/ folder sit next to it.",
    );
  }
  return readFileSync(file, "utf-8");
}

/** The shape of documents.json. */
interface RawDefinitions {
  fields: Record<string, Partial<FieldDef> & { label: string; description: string }>;
  documents: (Omit<DocumentDef, "fields"> & {
    files: { cover?: string; terms: string };
    /** Field keys from the library, or {key, ...overrides}. */
    fields: (string | ({ key: string } & Partial<FieldDef>))[];
  })[];
}

/** Turns a defined term as the template writes it ("Customer’s") into its base form ("customer"). */
const normalizeTerm = (term: string) => term.trim().replace(/['’]s$/, "").toLowerCase();

/**
 * Checks that every term a template defines elsewhere (<span class="..._link">Term</span>) is
 * one of the document's fields, a party role, or a notice address. This keeps documents.json in
 * step with the templates: a mismatch fails the build instead of leaving a term unasked.
 */
function checkTermsAreDefined(def: DocumentDef, template: string) {
  const known = new Set([...def.fields.map((f) => f.label), ...def.parties, "Notice Address"].map(normalizeTerm));
  const isKnown = (term: string) =>
    known.has(term) || known.has(`${term}s`) || (term.endsWith("s") && known.has(term.slice(0, -1)));

  for (const [, term] of template.matchAll(/<span class="[a-z]+_link"[^>]*>([^<]+)<\/span>/g)) {
    if (!isKnown(normalizeTerm(term))) {
      throw new Error(`documents.json: "${def.id}" has no field for the template term "${term}"`);
    }
  }
}

/**
 * Reads the document definitions and their templates. Synchronous reads complete during
 * prerendering, so all of it is baked into the page at build time.
 */
export function loadDocuments(): DocumentBundle[] {
  const raw: RawDefinitions = JSON.parse(readRepoFile("documents.json"));

  return raw.documents.map(({ files, fields, ...rest }) => {
    const def: DocumentDef = {
      ...rest,
      fields: fields.map((ref) => {
        const overrides = typeof ref === "string" ? { key: ref } : ref;
        const base = raw.fields[overrides.key];
        if (!base) throw new Error(`documents.json: "${rest.id}" uses the undefined field "${overrides.key}"`);
        const { label, description, type = "text", advanced = false } = { ...base, ...overrides };
        return { key: overrides.key, label, description, type, advanced };
      }),
    };
    const bundle: DocumentBundle = {
      def,
      cover: files.cover && readRepoFile("templates", files.cover),
      terms: readRepoFile("templates", files.terms),
    };
    checkTermsAreDefined(def, bundle.terms);
    return bundle;
  });
}
