import type { Metadata } from "next";
import { VocabularyBrowser } from "@/components/VocabularyBrowser";
import { getGrammarTypes, getVocabulary } from "@/lib/vocabulary";

export const metadata: Metadata = {
  title: "Vocabolario",
  description: "Cerca le parole dello Shenedaivan in lingua originale, italiano e inglese.",
};

export default async function VocabularyPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const letters = [...new Set(getVocabulary().map((entry) => entry.sh.trim().charAt(0).toLocaleUpperCase("it")))].filter(Boolean).sort();

  return (
    <section className="page-section shell">
      <div className="page-intro">
        <p className="eyebrow">Esplora le parole</p>
        <h1>Il <em>vocabolario.</em></h1>
        <p>Cerca in Shenedaivan, italiano o inglese. Ogni voce conserva esempi, varianti e riferimenti originali.</p>
      </div>
      <VocabularyBrowser initialQuery={q} letters={letters} grammarTypes={getGrammarTypes()} />
    </section>
  );
}
