import { buildKeyTermsMarkdown } from "./renderers/key-terms";
import { buildNdaMarkdown } from "./renderers/mutual-nda";
import type { DocumentBundle, Values } from "./types";

/** The complete document as markdown, built by the renderer its definition names. */
export function buildMarkdown(bundle: DocumentBundle, values: Values): string {
  switch (bundle.def.renderer) {
    case "mutual-nda":
      return buildNdaMarkdown(bundle, values);
    case "key-terms":
      return buildKeyTermsMarkdown(bundle, values);
  }
}
