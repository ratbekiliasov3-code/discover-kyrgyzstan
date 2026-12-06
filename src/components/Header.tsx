"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "./Providers";
import { Logo } from "./Icons";
import { LOCALES, LOCALE_NAMES, href } from "@/i18n";
import type { Locale } from "@/lib/types";

export function Header() {
  const { locale, t, saved, user, ready, signOut } = useApp();
  const path = usePathname() || "/";
  const router = useRouter();
  const rest = path.replace(/^\/(en|ru)(?=\/|$)/, "");
  const is = (p: string) => (rest === p || rest.startsWith(p + "/") ? "page" : undefined);

  const switchTo = (l: Locale) => router.push(href(l, rest || ""));

  return (
    <header className="site">
      <div className="wrap hd">
        <Link className="logo" href={href(locale)} aria-label="Discover Kyrgyzstan">
          <Logo />
          <span>Discover<br />Kyrgyzstan<small>{t.tagline}</small></span>
        </Link>
        <nav className="main" aria-label="Main">
          <Link href={href(locale, "/explore")} aria-current={is("/explore")}>{t.nav.explore}</Link>
          <Link href={href(locale, "/planner")} aria-current={is("/planner")}>{t.nav.planner}</Link>
          <Link href={href(locale, "/partner")} aria-current={is("/partner")}>{t.nav.business}</Link>
          <Link href={href(locale, "/saved")} aria-current={is("/saved")}>
            {t.nav.saved}{ready && <span className="savedn">{saved.size}</span>}
          </Link>
        </nav>
        <div className="hd-end">
          <label className="sr" htmlFor="lang">{t.nav.language}</label>
          <select id="lang" className="lang" value={locale} onChange={(e) => switchTo(e.target.value as Locale)}>
            {LOCALES.map((l) => <option key={l} value={l} title={LOCALE_NAMES[l]}>{l.toUpperCase()}</option>)}
          </select>
          {ready && (user ? (
            <div className="who">
              <span className="ava sm" title={user.email}>{user.name[0]?.toUpperCase()}</span>
              <span className="who-n">{user.business || user.name}</span>
              <button className="btn ghost sm" onClick={() => { signOut(); router.push(href(locale)); }}>{t.nav.logout}</button>
            </div>
          ) : (
            <>
              <Link className="btn ghost sm" href={href(locale, "/login")}>{t.nav.login}</Link>
              <Link className="btn sm hide-sm" href={href(locale, "/register")}>{t.nav.register}</Link>
            </>
          ))}
        </div>
      </div>
    </header>
  );
}
