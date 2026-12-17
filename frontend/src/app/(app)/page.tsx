import type { Metadata } from "next";
import { NdaCreator } from "@/components/NdaCreator";
import { loadNdaTemplates } from "@/lib/nda/templates";

export const metadata: Metadata = {
  title: "Mutual NDA Creator | Prelegal",
};

export default function Home() {
  return <NdaCreator templates={loadNdaTemplates()} />;
}
