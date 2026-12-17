# Prelegal frontend

A Next.js app for drafting Common Paper legal agreements by chatting with an AI assistant.
The assistant picks the agreement and fills it in; the user sees the completed agreement
update live and downloads it as a PDF.

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # unit tests (Vitest)
npm run lint
npm run build
```

The app reads the document definitions (`documents.json`) and the agreement text
(`templates/`) from the repository root, so run these commands from `frontend/` inside the
full repository. Deploying `frontend/` on its own will fail with a "not found" error.

## How it works

- `src/lib/documents/load.ts` reads `documents.json` and every document's templates when the
  page is prerendered, so they are baked into the static page. It fails the build if a
  template refers to a term (e.g. "Subscription Period") that has no field in `documents.json`.
- `src/lib/useDocumentChat.ts` holds the conversation, the chosen document and its values,
  and sends them to `POST /api/chat` each turn.
- `src/lib/documents/render.ts` builds the document's markdown with its renderer:
  - `renderers/mutual-nda.ts` fills the Mutual NDA Cover Page placeholders, matching each
    placeholder by its exact text. If the template changes and a placeholder is no longer
    found, it throws and the tests fail.
  - `renderers/key-terms.ts` builds a Key Terms cover page (every term's value and a
    signature block) in front of the standard terms, for the other documents.
- `src/components/DocumentPreview.tsx` renders the markdown in the browser.
- `src/lib/documents/markdown-to-pdf.ts` turns the same markdown into a pdfmake document,
  so the PDF has real, selectable text. pdfmake is only loaded when the user clicks
  **Download PDF**.
