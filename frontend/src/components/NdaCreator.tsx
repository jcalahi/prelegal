"use client";

import { useMemo, useState } from "react";
import { buildNdaMarkdown } from "@/lib/nda/fill";
import { downloadPdf } from "@/lib/nda/markdown-to-pdf";
import { DEFAULT_NDA_VALUES, type NdaTemplates, type NdaValues } from "@/lib/nda/types";
import { NdaForm } from "./NdaForm";
import { NdaPreview } from "./NdaPreview";

const TITLE = "Mutual Non-Disclosure Agreement";

export function NdaCreator({ templates }: { templates: NdaTemplates }) {
  const [values, setValues] = useState<NdaValues>(DEFAULT_NDA_VALUES);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const markdown = useMemo(() => buildNdaMarkdown(templates, values), [templates, values]);

  async function handleDownload() {
    setDownloading(true);
    setError(null);
    try {
      await downloadPdf(markdown, TITLE, "Mutual-NDA.pdf");
    } catch (cause) {
      console.error(cause);
      setError("The PDF could not be created. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="border-b border-zinc-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-[400px] lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="space-y-6 p-6">
          <header className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Prelegal</p>
            <h1 className="text-xl font-semibold text-zinc-900">Mutual NDA Creator</h1>
            <p className="text-sm text-zinc-500">Fill in the details. The agreement on the right updates as you type.</p>
          </header>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:cursor-wait disabled:opacity-60"
          >
            {downloading ? "Preparing PDF…" : "Download PDF"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <NdaForm values={values} onChange={setValues} />
        </div>
      </aside>

      <main className="flex-1 bg-zinc-100 p-4 sm:p-8">
        <NdaPreview markdown={markdown} />
      </main>
    </div>
  );
}
