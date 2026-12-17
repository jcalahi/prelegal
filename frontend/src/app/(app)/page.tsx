import type { Metadata } from "next";
import { DocumentCreator } from "@/components/DocumentCreator";
import { loadDocuments } from "@/lib/documents/load";

export const metadata: Metadata = {
  title: "Legal Document Creator | Prelegal",
};

export default function Home() {
  return <DocumentCreator bundles={loadDocuments()} />;
}
