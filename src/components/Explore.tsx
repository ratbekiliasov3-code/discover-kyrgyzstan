"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "./Providers";
import { ListingCard } from "./ListingCard";
import { fill, href, money, plural } from "@/i18n";
import { FLT } from "@/i18n/flt";
import { getCustomCats, loadSettings, type CustomCat } from "@/lib/admin";
import { availableOn, isPackage, speaks } from "@/lib/availability";
import { getListings, loadAvailability, loadPublished } from "@/lib/api";
import type { Category, Listing, Region } from "@/lib/types";

const CATS: ("all" | Category)[] = ["all", "tour", "stay", "guide", "transfer", "exp", "rent"];
const REGS: ("all" | Region)[] = ["all", "issyk-kul", "naryn", "jalal-abad", "chuy"];
type Sort = "rec" | "rate" | "low" | "high";
const DEFAULT = { cat: "all", kind: "all", region: "all", max: 400, rating: 0, verified: false, month: -1, q: "", sort: "rec" as Sort, date: "", people: 0, lang: "", format: "all" };

export function Explore({ savedOnly = false }: { savedOnly?: boolean }) {
  const { locale, t, saved, ready } = useApp();
  const x2 = FLT[locale];
  const [customs, setCustoms] = useState<CustomCat[]>([]);
  useEffect(() => { loadSettings().then(() => setCustoms(getCustomCats())); }, []);
  const sp = useSearchParams();
  const router = useRouter();
  const [f, setF] = useState(DEFAULT);
  const [open, setOpen] = useState(false);
  const [published, setPublished] = useState<Listing[]>([]);
  useEffect(() => { Promise.all([loadPublished(), loadAvailability()]).then(([p]) => setPublished([...p])); }, []);

  // Filters arrive in the URL from the home search, footer and destination tiles.
  useEffect(() => {
    setF((p) => ({ ...p, cat: sp.get("cat") || "all", kind: sp.get("kind") || "all", region: sp.get("region") || "all", q: sp.get("q") || "" }));
  }, [sp]);

  const set = <K extends keyof typeof DEFAULT>(k: K, v: (typeof DEFAULT)[K]) => setF((p) => ({ ...p, [k]: v }));

  // In the catalogue, search and category live in the header; reset has to clear the URL too.
  const reset = () => {
    setF(DEFAULT);
    if (!savedOnly) router.push(href(locale, "/explore"));
  };

  const results = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const score = (x: { rating: number; reviews: number }) => (x.reviews ? x.rating * Math.log(x.reviews) : Number.MAX_SAFE_INTEGER); // new offers go first
    const sorters: Record<Sort, (a: ReturnType<typeof getListings>[number], b: ReturnType<typeof getListings>[number]) => number> = {
      rec: (a, b) => score(b) - score(a), rate: (a, b) => b.rating - a.rating, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price,
    };
    return [...published, ...getListings()]
      .filter((x) => (f.cat === "all" || (f.cat.startsWith("c:") ? x.customCat === f.cat.slice(2) : x.cat === f.cat)) && (f.cat !== "rent" || f.kind === "all" || x.kind === f.kind) && (f.region === "all" || x.region === f.region) && (f.max >= DEFAULT.max || x.price <= f.max) && x.rating >= f.rating && (!f.verified || x.v.length >= 2 || x.v.includes("verified")) && (!savedOnly || saved.has(x.id)) && (f.month < 0 || x.season.includes(f.month)) && (!f.date || availableOn(x, f.date, f.people || 1)) && (!f.people || !x.group || (f.people >= x.group[0] && f.people <= x.group[1])) && (!f.lang || speaks(x, f.lang)) && (f.format === "all" || (f.format === "pack") === isPackage(x)))
      .filter((x) => !q || [x.title.en, x.title.ru, x.title.ky, x.place.en, x.place.ru, x.place.ky, x.regionName, x.desc[locale], x.host].join(" ").toLowerCase().includes(q))
      .sort(sorters[f.sort]);
  }, [f, savedOnly, saved, locale, published]);

  return (
    <div className="wrap band" style={{ paddingTop: 28 }}>
      <div className="sh">
        <div>
          <h1 className="page-h">{savedOnly ? t.explore.savedTitle : t.explore.title}</h1>
          <p className="mute">{savedOnly ? t.explore.savedSub : t.explore.sub}</p>
        </div>
        <button className="btn ghost ftoggle" aria-expanded={open} aria-controls="flt" onClick={() => setOpen(!open)}>{t.explore.filters}</button>
      </div>
      <div className="ex">
        <aside className={`filters ${open ? "" : "closed"}`} id="flt">
          {savedOnly && <>
            <label className="in"><span>{t.explore.search}</span>
              <input className="qbox" type="search" placeholder={t.explore.searchPh} value={f.q} onChange={(e) => set("q", e.target.value)} /></label>
            <fieldset className="fs"><legend><h3>{t.explore.category}</h3></legend>
              {CATS.map((c) => <label key={c} className="chk"><input type="radio" name="cat" checked={f.cat === c} onChange={() => set("cat", c)} />{c === "all" ? t.explore.all : t.catsPlural[c]}</label>)}
            </fieldset>
          </>}
          <fieldset className="fs"><legend><h3>{t.explore.region}</h3></legend>
            {REGS.map((r) => <label key={r} className="chk"><input type="radio" name="reg" checked={f.region === r} onChange={() => set("region", r)} />{t.regions[r]}</label>)}
          </fieldset>
          <div><h3><label htmlFor="fdate">{x2.date}</label></h3>
            <input id="fdate" className="msel" type="date" value={f.date} onChange={(e) => set("date", e.target.value)} />
            {f.date && <p className="note" style={{ margin: "4px 0 0" }}>{x2.free}</p>}</div>
          <div><h3><label htmlFor="fpeople">{x2.people}</label></h3>
            <select id="fpeople" className="msel" value={f.people} onChange={(e) => set("people", +e.target.value)}>
              <option value={0}>{x2.anyN}</option>
              {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n} {plural(locale, n, x2.n)}</option>)}
            </select></div>
          <div><h3><label htmlFor="flang">{x2.language}</label></h3>
            <select id="flang" className="msel" value={f.lang} onChange={(e) => set("lang", e.target.value)}>
              <option value="">{t.explore.any}</option>
              {[["EN", "English"], ["RU", "Русский"], ["KG", "Кыргызча"], ["DE", "Deutsch"]].map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select></div>
          <fieldset className="fs"><legend><h3>{x2.format}</h3></legend>
            {([["all", x2.all], ["single", x2.single], ["pack", x2.pack]] as const).map(([v, n]) => <label key={v} className="chk"><input type="radio" name="fmt" checked={f.format === v} onChange={() => set("format", v)} />{n}</label>)}
          </fieldset>
          <div><h3><label htmlFor="month">{t.extra.month}</label></h3>
            <select id="month" className="msel" value={f.month} onChange={(e) => set("month", +e.target.value)}>
              <option value={-1}>{t.explore.any}</option>
              {t.months.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select></div>
          <div><h3><label htmlFor="max">{t.explore.maxPrice}: {money(f.max, locale)}</label></h3>
            <input id="max" type="range" min={20} max={400} step={10} value={f.max} onChange={(e) => set("max", +e.target.value)} /></div>
          <fieldset className="fs"><legend><h3>{t.explore.rating}</h3></legend>
            {[0, 4.7, 4.8].map((v) => <label key={v} className="chk"><input type="radio" name="rt" checked={f.rating === v} onChange={() => set("rating", v)} />{v ? fill(t.explore.up, { n: v.toFixed(1) }) : t.explore.any}</label>)}
          </fieldset>
          <label className="chk"><input type="checkbox" checked={f.verified} onChange={(e) => set("verified", e.target.checked)} />{t.explore.verifiedOnly}</label>
          <button className="btn ghost" type="button" onClick={reset}>{t.explore.reset}</button>
        </aside>
        <div>
          <div className="bar">
            <b aria-live="polite">{results.length} {plural(locale, results.length, t.pl.offer)}</b>
            <label>{t.explore.sort}{" "}
              <select value={f.sort} onChange={(e) => set("sort", e.target.value as Sort)}>
                <option value="rec">{t.explore.sortRec}</option><option value="rate">{t.explore.sortRate}</option>
                <option value="low">{t.explore.sortLow}</option><option value="high">{t.explore.sortHigh}</option>
              </select></label>
          </div>
          {customs.length > 0 && (
            <div className="chips kinds">
              {customs.map((c) => <button key={c.id} className="pill" aria-pressed={f.cat === `c:${c.id}`} onClick={() => set("cat", f.cat === `c:${c.id}` ? "all" : `c:${c.id}`)}>{c.name[locale]}</button>)}
            </div>
          )}
          {f.cat === "rent" && (
            <div className="chips kinds">
              {(["all", "car", "gear"] as const).map((k) => <button key={k} className="pill" aria-pressed={f.kind === k} onClick={() => set("kind", k)}>{t.extra.rentKinds[k]}</button>)}
            </div>
          )}
          <div className="grid">
            {(!savedOnly || ready) && results.map((x) => <ListingCard key={x.id} l={x} />)}
            {ready && results.length === 0 && (
              <div className="empty" style={{ gridColumn: "1/-1" }}>
                <h3>{savedOnly ? t.explore.savedEmptyH : t.explore.emptyH}</h3>
                <p className="mute">{savedOnly ? t.explore.savedEmptyP : t.explore.emptyP}</p>
                {savedOnly ? <Link className="btn ghost" href={href(locale, "/explore")}>{t.explore.toExplore}</Link>
                  : <button className="btn ghost" onClick={reset}>{t.explore.clear}</button>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
