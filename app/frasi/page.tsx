import type { Metadata } from "next";
import { PhraseBrowser } from "@/components/PhraseBrowser";
import { getPhrases } from "@/lib/phrases";

export const metadata: Metadata = {
  title: "Frasi utili",
  description: "Frasi e modi di dire in Shenedaivan, italiano e inglese.",
};

export default function PhrasesPage() {
  const count = getPhrases().length;
  return (
    <section className="page-section shell">
      <div className="page-intro">
        <p className="eyebrow">Espressioni e conversazione</p>
        <h1>Le frasi dello <em>Shenedaivan.</em></h1>
        <p>{count.toLocaleString("it-IT")} frasi con traduzioni ed esempi, raccolte per aiutarti a passare dalle parole all’uso.</p>
      </div>
      <PhraseBrowser />
    </section>
  );
}
