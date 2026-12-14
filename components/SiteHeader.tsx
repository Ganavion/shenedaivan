import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { sitePath } from "@/lib/site-path";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label="Shenedaivan, pagina iniziale">
          <BrandMark />
          <span className="brand-copy">
            <strong>Shenedaivan</strong>
            <small>Una lingua da esplorare</small>
          </span>
        </Link>
        <nav className="main-nav" aria-label="Navigazione principale">
          <Link href="/vocabolario">Vocabolario</Link>
          <Link href="/frasi">Frasi</Link>
          <Link href="/grammatica">Grammatica</Link>
          <a href={sitePath("/gioca/")}>Gioca</a>
        </nav>
      </div>
    </header>
  );
}
