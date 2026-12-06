import Link from "next/link";
import { Scene } from "@/components/Scene";
import { ListingCard } from "@/components/ListingCard";
import { HomeSearch } from "@/components/HomeSearch";
import { CatIcon } from "@/components/Icons";
import { DESTINATIONS } from "@/lib/data";
import { getListings } from "@/lib/api";
import { buildPlan } from "@/lib/planner";
import { fill, getDict, href, isLocale, money, plural } from "@/i18n";
import type { Category, Locale } from "@/lib/types";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  const locale = (isLocale(l) ? l : "en") as Locale;
  const t = getDict(locale);
  const all = getListings();
  const top = [...all].filter((x) => x.v.length >= 2).sort((a, b) => b.rating * Math.log(b.reviews) - a.rating * Math.log(a.reviews)).slice(0, 8);
  const plan = buildPlan(6, ["lakes", "horses", "nomad"], 2, locale, t);
  const trustIcons: Category[] = ["guide", "stay", "tour", "exp"];

  return (
    <>
      <section className="hero">
        <Scene o={{ k: "lake", it: "hero", t: "day", s: 3, hz: 0.6, n: 8 }} w={1440} h={640} />
        <div className="wrap"><div className="txt"><h1>{t.home.h1}</h1><p>{t.home.sub}</p></div></div>
      </section>
      <HomeSearch />

      <section className="band">
        <div className="wrap">
          <div className="sh"><div><h2>{t.home.whereToGo}</h2><p className="mute">{t.home.whereSub}</p></div></div>
          <div className="dest">
            {DESTINATIONS.map((d) => (
              <Link key={d.name.en} className="dest-i" href={href(locale, `/explore?region=${d.region}`)}>
                <Scene o={d.sc} w={300} h={400} />
                <span>{d.name[locale]}<small>{d.desc[locale]}</small></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sh">
            <div><h2>{t.home.top}</h2><p className="mute">{t.home.topSub}</p></div>
            <Link className="btn ghost" href={href(locale, "/explore")}>{fill(t.home.seeAll, { n: all.length })}</Link>
          </div>
          <div className="grid">{top.map((x) => <ListingCard key={x.id} l={x} />)}</div>
        </div>
      </section>

      <section className="band trust" id="trust">
        <div className="wrap">
          <h2>{t.home.trustH}</h2>
          <p className="lead">{t.home.trustLead}</p>
          <div className="grid3">
            {t.home.trust.map((x, i) => (
              <div className="t" key={x.h}><CatIcon cat={trustIcons[i]} style={{ color: "#f6b51e" }} /><h3>{x.h}</h3><p>{x.p}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <div>
            <h2>{t.home.planH}</h2>
            <p className="lead mute">{t.home.planLead}</p>
            <ol className="steps">{t.home.steps.map((s, i) => <li key={i}><b className="n">{i + 1}</b><span>{s}</span></li>)}</ol>
            <p style={{ marginTop: 22 }}><Link className="btn" href={href(locale, "/planner")}>{t.home.planBtn}</Link></p>
          </div>
          <div className="panel">
            <p className="mute" style={{ margin: "0 0 6px", fontSize: 14 }}>{t.home.example}</p>
            {plan.days.slice(0, 4).map((d, i) => (
              <div className="it" key={i}><span><span className="k">{fill(t.listing.day, { n: i + 1 })} · {d.place}</span>{(d.items.find((x) => !x.stay) ?? d.items[0]).name}</span></div>
            ))}
            <div className="it"><b>{fill(t.home.totalFor, { n: `2 ${plural(locale, 2, t.pl.traveller)}` })}</b><b className="nowrap">{money(plan.total, locale)}</b></div>
          </div>
        </div>
      </section>

      <section className="band" style={{ background: "var(--sunbg)" }}>
        <div className="wrap split">
          <div><h2>{t.home.bizH}</h2><p className="lead">{t.home.bizLead}</p></div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link className="btn" href={href(locale, "/register?role=partner")}>{t.home.bizBtn}</Link>
            <Link className="btn ghost" href={href(locale, "/partner")}>{t.home.bizDash}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
