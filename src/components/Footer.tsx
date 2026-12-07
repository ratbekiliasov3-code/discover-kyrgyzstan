"use client";
import Link from "next/link";
import { useApp } from "./Providers";
import { href } from "@/i18n";
import { INV } from "@/i18n/inv";
import { LEGAL, LEGAL_DOCS } from "@/lib/legal";
import type { Category, Region } from "@/lib/types";

export function Footer() {
  const { locale, t } = useApp();
  const cats: Category[] = ["tour", "stay", "guide", "transfer", "rent"];
  const regs: Region[] = ["issyk-kul", "naryn", "jalal-abad", "chuy"];
  return (
    <footer className="site">
      <div className="wrap ft">
        <div>
          <p className="ft-name">Discover Kyrgyzstan</p>
          <p>{t.footer.about}</p>
          <p>{t.footer.support}</p>
        </div>
        <div><h3>{t.footer.travel}</h3><ul>
          {cats.map((c) => <li key={c}><Link href={href(locale, `/explore?cat=${c}`)}>{t.catsPlural[c]}</Link></li>)}
          <li><Link href={href(locale, "/planner")}>{t.nav.planner}</Link></li>
          <li><Link href={href(locale, "/help")}>{t.more.help}</Link></li>
        </ul></div>
        <div><h3>{t.footer.destinations}</h3><ul>
          {regs.map((r) => <li key={r}><Link href={href(locale, `/explore?region=${r}`)}>{t.regions[r]}</Link></li>)}
        </ul></div>
        <div><h3>{t.footer.partners}</h3><ul>
          <li><Link href={href(locale, "/register?role=partner")}>{t.footer.list}</Link></li>
          <li><Link href={href(locale, "/partner")}>{t.home.bizDash}</Link></li>
          <li><Link href={href(locale, "/#trust")}>{t.footer.how}</Link></li>
          <li><Link href={href(locale, "/investors")}>{INV[locale].title}</Link></li>
          <li><Link href={href(locale, "/admin")}>{t.more.admin}</Link></li>
        </ul></div>
      </div>
      <div className="wrap ft-legal">
        {LEGAL_DOCS.map((d) => <Link key={d} href={href(locale, `/legal/${d}`)}>{LEGAL[d].title[locale]}</Link>)}
      </div>
      <div className="wrap fb"><span>© 2026 Discover Kyrgyzstan · {t.footer.proto}</span><span>{t.footer.prices}</span></div>
    </footer>
  );
}
