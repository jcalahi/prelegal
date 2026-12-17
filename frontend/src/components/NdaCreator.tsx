"use client";

import { useMemo, useState } from "react";
import { buildNdaMarkdown } from "@/lib/nda/fill";
import { downloadPdf } from "@/lib/nda/markdown-to-pdf";
import { DEFAULT_NDA_VALUES, type NdaTemplates, type NdaValues } from "@/lib/nda/types";
import { useDocumentChat } from "@/lib/useDocumentChat";
import { ChatPanel } from "./ChatPanel";
import { NdaPreview } from "./NdaPreview";
import { submitButtonClass } from "./styles";

const TITLE = "Mutual Non-Disclosure Agreement";

/** The assistant's opening message. It is fixed, so opening the page needs no AI call. */
const GREETING =
  "Hi! I'll help you draft a Mutual Non-Disclosure Agreement. To start: why will the two parties be " +
  "sharing confidential information, and when should the agreement take effect?";

export function NdaCreator({ templates }: { templates: NdaTemplates }) {
  const chat = useDocumentChat<NdaValues>({ greeting: GREETING, initialValues: DEFAULT_NDA_VALUES });
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const markdown = useMemo(() => buildNdaMarkdown(templates, chat.values), [templates, chat.values]);

  async function handleDownload() {
    setDownloading(true);
    setPdfError(null);
    try {
      await downloadPdf(markdown, TITLE, "Mutual-NDA.pdf");
    } catch (cause) {
      console.error(cause);
      setPdfError("The PDF could not be created. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="h-[75vh] border-b border-zinc-200 bg-white lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:w-[400px] lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex h-full flex-col gap-4 p-6">
          <header className="space-y-1">
            <h1 className="text-xl font-semibold text-navy">Mutual NDA Creator</h1>
            <p className="text-sm text-zinc-500">Chat with the assistant. The agreement on the right fills in as you go.</p>
          </header>

          <button type="button" onClick={handleDownload} disabled={downloading} className={submitButtonClass}>
            {downloading ? "Preparing PDF…" : "Download PDF"}
          </button>
          {pdfError && (
            <p role="alert" className="text-sm text-red-600">
              {pdfError}
            </p>
          )}

          <ChatPanel
            messages={chat.messages}
            pending={chat.pending}
            error={chat.error}
            onSend={chat.send}
            onRetry={chat.retry}
            onReset={chat.reset}
          />
        </div>
      </aside>

      <main className="flex-1 bg-zinc-100 p-4 sm:p-8">
        <NdaPreview markdown={markdown} />
      </main>
    </div>
  );
}
