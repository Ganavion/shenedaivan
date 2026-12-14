"use client";

import { locales, type Locale } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";

const names: Record<Locale, string> = {
  it: "Italiano", en: "English", de: "Deutsch", es: "Español", ru: "Русский", ar: "العربية", ja: "日本語",
};

export function LanguageSelect() {
  const { locale, setLocale, t } = useLocale();
  return (
    <label className="language-select">
      <span className="sr-only">{t("languageLabel")}</span>
      <select value={locale} onChange={(event) => setLocale(event.target.value as Locale)} aria-label={t("languageLabel")}>
        {locales.map((value) => <option value={value} key={value}>{names[value]}</option>)}
      </select>
    </label>
  );
}
