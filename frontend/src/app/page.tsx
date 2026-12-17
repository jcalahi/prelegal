import { NdaCreator } from "@/components/NdaCreator";
import { loadNdaTemplates } from "@/lib/nda/templates";

export default function Home() {
  return <NdaCreator templates={loadNdaTemplates()} />;
}
