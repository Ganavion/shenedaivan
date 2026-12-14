import type { Metadata } from "next";
import { VocabularyPageContent } from "@/components/VocabularyPageContent";
import { getGrammarTypes, getPublishedVocabulary } from "@/lib/vocabulary";

export const metadata: Metadata = {
  title: "Vocabulary",
  description: "Search Shenedaivan words and their translations.",
};

export default function VocabularyPage() {
  const letters = [...new Set(getPublishedVocabulary().map((entry) => entry.lemma.text.trim().charAt(0).toLocaleUpperCase("it")))].filter(Boolean).sort();
  return <VocabularyPageContent letters={letters} grammarTypes={getGrammarTypes()} />;
}
