import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renders the filled agreement as a document page, styled by `.nda-document` in globals.css. */
export function NdaPreview({ markdown }: { markdown: string }) {
  return (
    <article className="nda-document mx-auto max-w-[8.5in] bg-white px-12 py-14 shadow-lg ring-1 ring-zinc-200">
      <Markdown remarkPlugins={[remarkGfm]}>{markdown}</Markdown>
    </article>
  );
}
