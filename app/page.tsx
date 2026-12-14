import { HomePageContent } from "@/components/HomePageContent";
import { getArticles } from "@/lib/articles";
import { getPhrases } from "@/lib/phrases";
import { getSeasonalWordSets } from "@/lib/seasonal-words";
import { getVocabulary } from "@/lib/vocabulary";

export default function HomePage() {
  const vocabulary = getVocabulary();
  const grammarCount = getArticles().filter((article) => article.group === "grammatica").length;
  return <HomePageContent vocabularyCount={vocabulary.length} phraseCount={getPhrases().length} grammarCount={grammarCount} seasonalWords={getSeasonalWordSets(vocabulary)} />;
}
