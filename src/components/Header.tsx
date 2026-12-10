"use client";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useApp } from "./Providers";
import { AccountMenu } from "./AccountMenu";
import { CART } from "@/i18n/cart";
import { track } from "@/lib/analytics";
import { getCustomCats, loadSettings, type CustomCat } from "@/lib/admin";
import { AllI, BizI, CartI, CatIcon, FilterI, GlobeI, HeartI, PinI, RouteI, SearchI, TripI, UserI } from "./Icons";
import { LOCALES, LOCALE_NAMES, href } from "@/i18n";
import type { Category, Locale } from "@/lib/types";

const CATS: Category[] = ["tour", "stay", "guide", "transfer", "exp", "rent"];

type Sync = (q: string, region: string) => void;

/** Phone only: the main sections stay within thumb reach. */
function BottomNav({ rest }: { rest: string }) {
  const { locale, t, saved, ready } = useApp();
  const items: [string, string, React.ReactNode][] = [
    ["/explore", t.nav.explore, <AllI key="i" />],
    ["/planner", t.nav.planner, <RouteI key="i" />],
    ["/bookings", t.nav.tripsShort, <TripI key="i" />],
    ["/saved", t.nav.saved, <HeartI key="i" />],
    ["/partner", t.nav.business, <BizI key="i" />],
  ];
  return (
    <nav className="bnav" aria-label="Main">
      {items.map(([to, label, icon]) => (
        <Link key={to} href={href(locale, to)} aria-current={rest === to || rest.startsWith(to + "/") ? "page" : undefined}>
          {icon}<span>{label}</span>
          {to === "/saved" && ready && saved.size > 0 && <i className="savedn">{saved.size}</i>}
        </Link>
      ))}
    </nav>
  );
}

function Tabs({ rest, onParams }: { rest: string; onParams: Sync }) {
  const { locale, t } = useApp();
  const sp = useSearchParams();
  const onExplore = rest === "/explore";
  const cat = sp.get("cat");
  // Categories the admin added get their own tab after the built-in ones.
  const [customs, setCustoms] = useState<CustomCat[]>([]);
  useEffect(() => { loadSettings().then(() => setCustoms(getCustomCats())); }, [rest]);
  // The header search and region show what the catalogue is filtered by.
  useEffect(() => { onParams(sp.get("q") || "", sp.get("region") || "all"); }, [sp, onParams]);
  const is = (p: string) => (rest === p || rest.startsWith(p + "/") ? "page" : undefined);
  const tab = (key: string, label: string, to: string, icon: React.ReactNode, on: boolean) => (
    <Link key={key} href={href(locale, to)} className={key === "plan" || key === "trips" || key === "biz" ? "tab sec" : "tab"} aria-current={on ? "page" : undefined}>{icon}<span>{label}</span></Link>
  );
  return (
    <nav className={customs.length ? "tabs more" : "tabs"} aria-label="Main">
      {tab("all", t.home.everything, "/explore", <AllI />, onExplore && !cat)}
      {CATS.map((c) => tab(c, t.catsPlural[c], `/explore?cat=${c}`, <CatIcon cat={c} />, onExplore && cat === c))}
      {customs.map((c) => tab(c.id, c.name[locale], `/explore?cat=c:${c.id}`, <CatIcon cat={c.base} />, onExplore && cat === `c:${c.id}`))}
      <span className="tabs-sep sec" aria-hidden="true" />
      {tab("plan", t.nav.planner, "/planner", <RouteI />, !!is("/planner"))}
      {tab("trips", t.nav.bookings, "/bookings", <TripI />, !!is("/bookings"))}
      {tab("biz", t.nav.business, "/partner", <BizI />, !!is("/partner"))}
      <Link className="filt" href={href(locale, "/explore")}><FilterI />{t.explore.filters}</Link>
    </nav>
  );
}

export function Header() {
  const { locale, t, saved, user, ready, currency, setCurrency, cart } = useApp();
  const path = usePathname() || "/";
  const router = useRouter();
  const rest = path.replace(/^\/(en|ru|ky|ar|zh)(?=\/|$)/, "");
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("all");

  const sync = useCallback<Sync>((nextQ, nextRegion) => { setQ(nextQ); setRegion(nextRegion); }, []);

  const switchTo = (l: Locale) => router.push(href(l, rest || ""));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) track("search", { term: q.trim() });
    router.push(href(locale, `/explore${q.trim() ? "?q=" + encodeURIComponent(q.trim()) : ""}`));
  };

  return (
    <>
    <header className="site">
      <div className="wrap hd">
        <Link className="logo" href={href(locale)} aria-label="Discover Kyrgyzstan">
          <span>discover</span><i className="dot" /><span>kyrgyzstan</span>
        </Link>
        <label className="sr" htmlFor="hreg">{t.home.where}</label>
        <span className="regw">
          <PinI />
          <select id="hreg" value={region} onChange={(e) => { setRegion(e.target.value); router.push(href(locale, e.target.value === "all" ? "/explore" : `/explore?region=${e.target.value}`)); }}>
            {(["all", "issyk-kul", "naryn", "jalal-abad", "chuy"] as const).map((r) => <option key={r} value={r}>{r === "all" ? t.regions.all : t.regionShort[r]}</option>)}
          </select>
        </span>
        <form className="hsearch" role="search" onSubmit={submit}>
          <SearchI />
          <label className="sr" htmlFor="hq">{t.explore.search}</label>
          <input id="hq" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.explore.searchPh} />
        </form>
        <div className="hd-end">
          <label className="sr" htmlFor="lang">{t.nav.language}</label>
          <span className="langw">
            <GlobeI />
            <select id="lang" className="lang" value={locale} onChange={(e) => switchTo(e.target.value as Locale)}>
              {LOCALES.map((l) => <option key={l} value={l} title={LOCALE_NAMES[l]}>{l.toUpperCase()}</option>)}
            </select>
          </span>
          <label className="sr" htmlFor="cur">{t.extra.currency}</label>
          <select id="cur" className="cur" value={currency} onChange={(e) => setCurrency(e.target.value as "USD" | "KGS")}>
            <option value="USD">USD</option><option value="KGS">KGS</option>
          </select>
          <Link className="ibtn" href={href(locale, "/saved")} aria-label={t.nav.saved}>
            <HeartI />{ready && saved.size > 0 && <span className="savedn">{saved.size}</span>}
          </Link>
          {ready && cart.length > 0 && (
            <Link className="ibtn" href={href(locale, "/cart")} aria-label={CART[locale].title}><CartI /><span className="savedn">{cart.length}</span></Link>
          )}
          {ready && (user ? (
            <AccountMenu />
          ) : (
            <Link className="btn sm" href={href(locale, "/login")}><UserI /><span className="login-t">{t.nav.login}</span></Link>
          ))}
        </div>
      </div>
      <div className="wrap tabs-w"><Suspense fallback={null}><Tabs rest={rest} onParams={sync} /></Suspense></div>
    </header>
    <BottomNav rest={rest} />
    </>
  );
}
