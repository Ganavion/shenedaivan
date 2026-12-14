import type { Metadata } from "next";
import { getArticles } from "@/lib/articles";
import { GrammarPageContent } from "@/components/GrammarPageContent";

export const metadata: Metadata = {
  title: "Grammatica e testi",
  description: "Regole, approfondimenti e racconti dello Shenedaivan.",
};

export default function GrammarPage() {
  return <GrammarPageContent articles={getArticles()} />;
}
