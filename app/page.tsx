import { HomePageContent } from "@/components/HomePageContent";
import { getArticles } from "@/lib/articles";
import { getPhrases } from "@/lib/phrases";
import { getVocabulary } from "@/lib/vocabulary";

export default function HomePage() {
  const vocabulary = getVocabulary();
  const featured = vocabulary.find((entry) => entry.sh.toLocaleLowerCase("it") === "aburipuna") ?? vocabulary[0];
  const grammarCount = getArticles().filter((article) => article.group === "grammatica").length;
  return <HomePageContent vocabularyCount={vocabulary.length} phraseCount={getPhrases().length} grammarCount={grammarCount} featured={featured} />;
}
