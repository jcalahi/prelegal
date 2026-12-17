"use client";

import { useMemo, useState } from "react";
import { downloadPdf } from "@/lib/documents/markdown-to-pdf";
import { buildMarkdown } from "@/lib/documents/render";
import type { DocumentBundle } from "@/lib/documents/types";
import { useDocumentChat } from "@/lib/useDocumentChat";
import { ChatPanel } from "./ChatPanel";
import { DocumentPreview } from "./DocumentPreview";
import { submitButtonClass } from "./styles";

/** The assistant's opening message. It is fixed, so opening the page needs no AI call. */
function greeting(bundles: DocumentBundle[]): string {
  const names = bundles.map(({ def }) => def.name);
  return (
    "Hi! I'll help you draft a legal agreement. I can prepare: " +
    `${names.slice(0, -1).join(", ")} and ${names.at(-1)}. ` +
    "What are you looking to put in place, and with whom?"
  );
}

export function DocumentCreator({ bundles }: { bundles: DocumentBundle[] }) {
  const chat = useDocumentChat({ greeting: greeting(bundles) });
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const bundle = bundles.find(({ def }) => def.id === chat.documentId) ?? null;
  const markdown = useMemo(() => (bundle ? buildMarkdown(bundle, chat.values) : null), [bundle, chat.values]);

  async function handleDownload() {
    if (!bundle || !markdown) return;
    setDownloading(true);
    setPdfError(null);
    try {
      await downloadPdf(markdown, bundle.def.name, `${bundle.def.id}.pdf`);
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
            <h1 className="text-xl font-semibold text-navy">{bundle ? bundle.def.name : "Legal Document Creator"}</h1>
            <p className="text-sm text-zinc-500">
              {bundle
                ? "Chat with the assistant. The agreement on the right fills in as you go."
                : "Tell the assistant what you need, and it will pick the right agreement."}
            </p>
          </header>

          <button type="button" onClick={handleDownload} disabled={downloading || !markdown} className={submitButtonClass}>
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
        {markdown ? (
          <DocumentPreview markdown={markdown} />
        ) : (
          <div className="mx-auto flex max-w-[8.5in] flex-col items-center gap-3 rounded-lg border-2 border-dashed border-zinc-300 bg-white/60 px-8 py-24 text-center">
            <h2 className="text-lg font-semibold text-navy">Your agreement will appear here</h2>
            <p className="max-w-md text-sm text-zinc-500">
              Tell the assistant what you need. Once it knows which agreement fits, a live preview fills in here as
              you chat.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
