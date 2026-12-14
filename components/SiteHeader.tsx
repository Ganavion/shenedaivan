"use client";

import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { sitePath } from "@/lib/site-path";
import { useLocale } from "@/components/LocaleProvider";
import { LanguageSelect } from "@/components/LanguageSelect";

export function SiteHeader() {
  const { locale, t } = useLocale();
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label={`Shenedaivan — ${t("home")}`}>
          <BrandMark />
          <span className="brand-copy">
            <strong>Shenedaivan</strong>
            <small>{t("tagline")}</small>
          </span>
        </Link>
        <nav className="main-nav" aria-label={[t("vocabulary"), t("phrases"), t("grammar")].join(", ")}>
          <Link href="/vocabolario">{t("vocabulary")}</Link>
          <Link href="/frasi">{t("phrases")}</Link>
          <Link href="/grammatica">{t("grammar")}</Link>
          <a href={`${sitePath("/gioca/")}?lang=${locale}`}>{t("play")}</a>
        </nav>
        <LanguageSelect />
      </div>
    </header>
  );
}
