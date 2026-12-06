"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useApp } from "./Providers";
import { CatIcon } from "./Icons";
import { href } from "@/i18n";
import type { Category } from "@/lib/types";

const CATS: Category[] = ["tour", "stay", "guide", "transfer", "exp"];
const REGS = ["all", "issyk-kul", "naryn", "jalal-abad", "chuy"] as const;

export function HomeSearch() {
  const { locale, t } = useApp();
  const router = useRouter();
  const [region, setRegion] = useState("all");
  const [cat, setCat] = useState("all");
  const [date, setDate] = useState("2027-07-10");
  const [guests, setGuests] = useState("2");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (region !== "all") q.set("region", region);
    if (cat !== "all") q.set("cat", cat);
    router.push(href(locale, `/explore${q.size ? "?" + q : ""}`));
  };

  return (
    <div className="wrap">
      <form className="search" onSubmit={submit}>
        <div className="fld"><label htmlFor="s-reg">{t.home.where}</label>
          <select id="s-reg" value={region} onChange={(e) => setRegion(e.target.value)}>
            {REGS.map((r) => <option key={r} value={r}>{t.regions[r]}</option>)}
          </select></div>
        <div className="fld"><label htmlFor="s-cat">{t.home.what}</label>
          <select id="s-cat" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="all">{t.home.everything}</option>
            {CATS.map((c) => <option key={c} value={c}>{t.catsPlural[c]}</option>)}
          </select></div>
        <div className="fld"><label htmlFor="s-date">{t.home.when}</label>
          <input id="s-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="fld"><label htmlFor="s-g">{t.home.travellers}</label>
          <select id="s-g" value={guests} onChange={(e) => setGuests(e.target.value)}>
            {[1, 2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}
          </select></div>
        <button className="btn" type="submit">{t.home.search}</button>
      </form>
      <div className="pill-row">
        {CATS.map((c) => (
          <Link key={c} className="pill" href={href(locale, `/explore?cat=${c}`)}><CatIcon cat={c} />{t.catsPlural[c]}</Link>
        ))}
      </div>
    </div>
  );
}
