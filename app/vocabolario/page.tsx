import type { Metadata } from "next";
import { VocabularyBrowser } from "@/components/VocabularyBrowser";
import { getGrammarTypes, getVocabulary } from "@/lib/vocabulary";

export const metadata: Metadata = {
  title: "Vocabolario",
  description: "Cerca le parole dello Shenedaivan in lingua originale, italiano e inglese.",
};

export default function VocabularyPage() {
  const letters = [...new Set(getVocabulary().map((entry) => entry.sh.trim().charAt(0).toLocaleUpperCase("it")))].filter(Boolean).sort();

  return (
    <section className="page-section shell">
      <div className="page-intro">
        <p className="eyebrow">Esplora le parole</p>
        <h1>Il <em>vocabolario.</em></h1>
        <p>Parti dalla lingua che conosci e trova la parola corrispondente in Shenedaivan. Puoi cercare in italiano, inglese o Shenedaivan.</p>
      </div>
      <VocabularyBrowser letters={letters} grammarTypes={getGrammarTypes()} />
    </section>
  );
}
