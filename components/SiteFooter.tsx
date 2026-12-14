"use client";

import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { useLocale } from "@/components/LocaleProvider";

export function SiteFooter() {
  const { t } = useLocale();
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-brand">
          <BrandMark compact />
          <span>Shenedaivan</span>
        </div>
        <p>{t("footer")}</p>
        <Link href="/grammatica">{t("discoverLanguage")} <span aria-hidden="true">↗</span></Link>
      </div>
    </footer>
  );
}
