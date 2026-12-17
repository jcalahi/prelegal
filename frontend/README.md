# Prelegal frontend

A Next.js app for creating a Common Paper Mutual NDA (HAP-3). The user fills in the
key terms and the parties' details, sees the completed agreement update live, and
downloads it as a PDF.

## Getting started

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # unit tests (Vitest)
npm run lint
npm run build
```

The app reads the agreement text from the repository's `templates/` folder, so run
these commands from `frontend/` inside the full repository. Deploying `frontend/` on
its own (for example as a hosting provider's root directory) will fail with a
"template not found" error.

## How it works

- `src/lib/nda/templates.ts` reads `templates/Mutual-NDA-coverpage.md` and
  `templates/Mutual-NDA.md` from the repository root when the page is prerendered,
  so the templates folder stays the single source of the agreement text.
- `src/lib/nda/fill.ts` fills the Cover Page placeholders with the form values,
  matching each placeholder by its exact text. If a template changes and a
  placeholder is no longer found, it throws and the tests fail.
- `src/components/NdaPreview.tsx` renders the filled markdown in the browser.
- `src/lib/nda/markdown-to-pdf.ts` turns the same markdown into a pdfmake document,
  so the PDF has real, selectable text. pdfmake is only loaded when the user clicks
  **Download PDF**.
