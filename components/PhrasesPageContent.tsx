"use client";

import { useLocale } from "@/components/LocaleProvider";
import { PhraseBrowser } from "@/components/PhraseBrowser";

export function PhrasesPageContent({ count }: { count: number }) {
  const { locale, t } = useLocale();
  return <section className="page-section shell">
    <div className="page-intro"><p className="eyebrow">{t("phraseTalk")}</p><h1>{t("phrasesTitle")}</h1><p>{t("phraseDescription", { count: new Intl.NumberFormat(locale).format(count) })}</p></div>
    <PhraseBrowser />
  </section>;
}
