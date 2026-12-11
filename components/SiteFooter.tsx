import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-brand">
          <BrandMark compact />
          <span>Shenedaivan</span>
        </div>
        <p>Una lingua nuova, custodita e raccontata con cura.</p>
        <Link href="/grammatica">Scopri la lingua <span aria-hidden="true">↗</span></Link>
      </div>
    </footer>
  );
}
