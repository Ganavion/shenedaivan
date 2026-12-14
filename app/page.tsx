import { HomePageContent } from "@/components/HomePageContent";
import { getPublishedArticles } from "@/lib/articles";
import { getPublishedPhrases } from "@/lib/phrases";
import { getSeasonalWordSets } from "@/lib/seasonal-words";
import { getPublishedVocabulary } from "@/lib/vocabulary";

export default function HomePage() {
  const vocabulary = getPublishedVocabulary();
  const grammarCount = getPublishedArticles().filter((article) => article.group === "grammatica").length;
  return <HomePageContent vocabularyCount={vocabulary.length} phraseCount={getPublishedPhrases().length} grammarCount={grammarCount} seasonalWords={getSeasonalWordSets(vocabulary)} />;
}
