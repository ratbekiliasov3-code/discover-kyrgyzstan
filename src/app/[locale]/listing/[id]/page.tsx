import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Scene } from "@/components/Scene";
import { BookingBox } from "@/components/BookingBox";
import { HeartButton } from "@/components/ListingCard";
import { CheckBadge } from "@/components/Icons";
import { SAMPLE_REVIEWS, seasonText } from "@/lib/data";
import { getListing, getListings } from "@/lib/api";
import { LOCALES, fill, getDict, href, isLocale, plural } from "@/i18n";
import type { Locale } from "@/lib/types";

type Params = Promise<{ locale: string; id: string }>;

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.flatMap((locale) => getListings().map((l) => ({ locale, id: l.id })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, id } = await params;
  const l = getListing(id);
  if (!l || !isLocale(locale)) return {};
  return { title: l.title[locale], description: l.desc[locale] };
}

export default async function ListingPage({ params }: { params: Params }) {
  const { locale: lc, id } = await params;
  const l = getListing(id);
  if (!l || !isLocale(lc)) notFound();
  const locale: Locale = lc;
  const t = getDict(locale);
  const scores: [string, number][] = [[t.listing.quality, l.rating], [t.listing.value, Math.max(4.4, l.rating - 0.2)], [t.listing.service, Math.min(5, l.rating + 0.05)]];

  return (
    <div className="wrap">
      <p className="crumb"><Link href={href(locale, "/explore")}>{t.nav.explore}</Link> › <Link href={href(locale, `/explore?region=${l.region}`)}>{t.regions[l.region]}</Link> › {t.cats[l.cat]}</p>
      <div className="lh">
        <h1 className="page-h" style={{ marginTop: 8 }}>{l.title[locale]}</h1>
        <div className="lh-heart"><HeartButton id={l.id} label={l.title[locale]} /></div>
      </div>
      <p className="rt" style={{ marginTop: 10, fontSize: 15 }}>
        <span className="star">★</span> <b>{l.rating.toFixed(1)}</b> <span className="mute">({l.reviews} {plural(locale, l.reviews, t.pl.review)})</span>
        {" "}· {l.place[locale]}, {t.regionShort[l.region]} · {t.listing.season}: {seasonText(l, t.months, t.common.allYear)}
      </p>
      <div className="gal">
        <div><Scene o={l.sc} w={800} h={480} /></div>
        <div><Scene o={{ ...l.sc, s: l.sc.s + 1, t: l.sc.t === "winter" ? "winter" : "dawn" }} w={400} h={240} /></div>
        <div><Scene o={{ ...l.sc, s: l.sc.s + 2, it: l.sc.it || "horse" }} w={400} h={240} /></div>
      </div>
      <div className="det">
        <div>
          <div className="vlist">
            {l.v.map((k) => <span key={k} className="vchip"><CheckBadge style={{ color: "#c98f00" }} />{t.ver[k]}</span>)}
            <span className="vchip" style={{ background: "var(--lakebg)" }}>{t.listing.languages}: {l.lang}</span>
          </div>
          <p style={{ fontSize: 18, margin: "0 0 26px" }}>{l.desc[locale]}</p>
          <section><h2>{t.listing.included}</h2><ul className="inc">{l.inc[locale].map((i) => <li key={i}>{i}</li>)}</ul></section>
          {l.itin && (
            <section><h2>{t.listing.dayByDay}</h2>
              <ol className="itin">{l.itin[locale].map((d, i) => <li key={i}><b>{fill(t.listing.day, { n: i + 1 })}</b><span>{d}</span></li>)}</ol></section>
          )}
          <section><h2>{t.listing.host}</h2>
            <div className="host"><div className="ava">{l.host[0]}</div><div><b>{l.host}</b><div className="mute" style={{ fontSize: 15 }}>{fill(t.listing.hostMeta, { n: l.reviews })}</div></div></div></section>
          <section>
            <h2><span className="star">★</span> {l.rating.toFixed(1)} · {l.reviews} {plural(locale, l.reviews, t.pl.review)}</h2>
            <div className="kpis" style={{ marginBottom: 16 }}>
              {scores.map(([k, v]) => <div className="kpi" key={k}><span>{k}</span><b>{v.toFixed(1)}</b><div className="meter"><i style={{ width: `${(v / 5) * 100}%` }} /></div></div>)}
            </div>
            <div className="rev">
              {SAMPLE_REVIEWS.map((r, i) => (
                <div className="panel" key={i}><b>{r.name[locale]}</b> <span className="star">★★★★★</span>
                  <div className="vr">{t.listing.verifiedBooking} · {t.months[l.season[i % l.season.length]]} 2026</div><p>{r.text[locale]}</p></div>
              ))}
            </div>
            <p className="note">{t.listing.sampleReviews}</p>
          </section>
        </div>
        <BookingBox l={l} />
      </div>
    </div>
  );
}
