import type { Metadata } from "next";
import { PhrasesPageContent } from "@/components/PhrasesPageContent";
import { getPhrases } from "@/lib/phrases";

export const metadata: Metadata = {
  title: "Frasi utili",
  description: "Frasi e modi di dire in Shenedaivan, italiano e inglese.",
};

export default function PhrasesPage() {
  return <PhrasesPageContent count={getPhrases().length} />;
}
