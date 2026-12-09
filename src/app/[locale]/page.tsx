import Link from "next/link";
import { Money } from "@/components/Money";
import { ListingCard } from "@/components/ListingCard";
import { CatIcon } from "@/components/Icons";
import { Rail } from "@/components/Rail";
import { ArrowI } from "@/components/Icons";
import { ROUTES, routeTotal } from "@/lib/routes";
import { Tools } from "@/components/Tools";
import { HomeMotion } from "@/components/Motion";
import { HomeText } from "@/components/HomeText";
import { NewOffers } from "@/components/NewOffers";
import { LiveCards } from "@/components/LiveCards";
import { PLACES } from "@/lib/places";
import { PHOTOS } from "@/lib/photos";
import { getListings } from "@/lib/api";
import { asset } from "@/lib/base";
import { buildPlan } from "@/lib/planner";
import { fill, getDict, href, isLocale, plural } from "@/i18n";
import type { Category, Locale } from "@/lib/types";

/** Order of the category rows on the home page. */
const ROWS: Category[] = ["tour", "transfer", "rent", "stay", "exp", "guide"];

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  const locale = (isLocale(l) ? l : "en") as Locale;
  const t = getDict(locale);
  const all = getListings();
  const byRating = [...all].sort((a, b) => b.rating * Math.log(b.reviews) - a.rating * Math.log(a.reviews));
  const plan = buildPlan(6, ["lakes", "horses", "nomad"], 2, locale, t);
  const trustIcons: Category[] = ["guide", "stay", "tour", "exp"];

  return (
    <>
      <HomeMotion />
      <section className="wrap bn-w">
        <Rail className="bn" label={t.home.h1} auto={3000}>
          <article className="bn-i bn-valley" role="listitem">
            {PHOTOS["ala-kul"] && <img className="bn-photo" src={PHOTOS["ala-kul"]} alt="" />}
            <div className="bn-t"><h1><HomeText id="h1">{t.home.h1}</HomeText></h1><p><HomeText id="sub">{t.home.sub}</HomeText></p>
              <Link className="btn" href={href(locale, "/explore")}>{fill(t.home.seeAll, { n: all.length })}</Link></div>
          </article>
          <article className="bn-i bn-plan" role="listitem">
            <div className="bn-trio">{[1, 2, 3].map((n) => <img key={n} src={asset(`/photos/banner-plan-${n}.jpg`)} alt="" />)}</div>
            <div className="bn-t"><h2>{t.home.planH}</h2><p>{t.more.bnPlan}</p>
              <Link className="btn" href={href(locale, "/planner")}>{t.home.planBtn}</Link></div>
          </article>
          <article className="bn-i bn-biz" role="listitem">
            <div className="bn-trio">{[3, 2, 1].map((n) => <img key={n} src={asset(`/photos/banner-biz-${n}.jpg`)} alt="" />)}</div>
            <div className="bn-t"><h2>{t.home.bizH}</h2><p>{t.more.bnBiz}</p>
              <Link className="btn" href={href(locale, "/register?role=partner")}>{t.home.bizBtn}</Link></div>
          </article>
        </Rail>
      </section>

      <div className="wrap"><Tools /></div>

      <section className="band tight">
        <div className="wrap">
          <div className="sh"><h2>{t.home.whereToGo}</h2></div>
          <Rail className="dest" label={t.home.whereToGo}>
            {PLACES.map((d, i) => (
              <Link key={d.slug} role="listitem" className={`dest-i p${i % 5}`} href={href(locale, `/place/${d.slug}`)}>
                {PHOTOS[d.slug] && <img className="dest-photo" src={PHOTOS[d.slug]} alt="" />}
                <h3>{d.name[locale]}</h3>
                <span className="dd">{d.short[locale]}</span>
                <span className="dfoot"><span className="dn"><CatIcon cat="tour" />{d.offers.length} {plural(locale, d.offers.length, t.pl.offer)}</span><span className="go" aria-hidden="true"><ArrowI /></span></span>
              </Link>
            ))}
          </Rail>
        </div>
      </section>

      <section className="row-s">
        <div className="wrap">
          <div className="sh"><div><h2>{t.more.routesH}</h2><p className="mute">{t.more.routeSub}</p></div></div>
          <div className="routes">
            {ROUTES.map((r) => (
              <Link key={r.slug} className="route-c" href={href(locale, `/route/${r.slug}`)}>
                {PHOTOS[r.photo] && <img src={PHOTOS[r.photo]} alt="" />}
                <h3>{r.name[locale]}</h3>
                <p className="mute">{r.about[locale]}</p>
                <p className="route-p"><span>{r.days} {plural(locale, r.days, t.pl.day)}</span><span><b><Money usd={routeTotal(r, 2)} /></b> {t.more.perTwo}</span></p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <NewOffers />

      {ROWS.map((c) => (
        <section className="row-s" key={c}>
          <div className="wrap">
            <div className="sh">
              <h2>{t.catsPlural[c]}</h2>
              <Link className="btn ghost sm" href={href(locale, `/explore?cat=${c}`)}>{t.extra.showAll}</Link>
            </div>
            <Rail className="row-r" label={t.catsPlural[c]}>
              <LiveCards cat={c} />
              {byRating.filter((x) => x.cat === c).map((x) => <div role="listitem" key={x.id}><ListingCard l={x} /></div>)}
            </Rail>
          </div>
        </section>
      ))}
      <p className="row-all"><Link className="btn" href={href(locale, "/explore")}>{fill(t.home.seeAll, { n: all.length })}</Link></p>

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
            <div className="it"><b>{fill(t.home.totalFor, { n: `2 ${plural(locale, 2, t.pl.traveller)}` })}</b><b className="nowrap"><Money usd={plan.total} /></b></div>
          </div>
        </div>
      </section>

    </>
  );
}
