"use client";

import { VocabularyBrowser } from "@/components/VocabularyBrowser";
import { useLocale } from "@/components/LocaleProvider";

export function VocabularyPageContent({ letters, grammarTypes }: { letters: string[]; grammarTypes: string[] }) {
  const { locale, t } = useLocale();
  const language = locale === "it" ? t("it") : t("en");
  return <section className="page-section shell">
    <div className="page-intro"><p className="eyebrow">{t("searchWords")}</p><h1>{t("vocabularyTitle")}</h1><p>{t("vocabularyDescription", { language })}</p></div>
    <VocabularyBrowser letters={letters} grammarTypes={grammarTypes} />
  </section>;
}
