import { OFFER } from "@/i18n/offer";
import { FIN2 } from "@/i18n/final";
import { isPackage } from "@/lib/availability";
import { lowestPrice } from "@/lib/pricing";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactHost, UserReviews } from "@/components/ListingExtras";
import { Money } from "@/components/Money";
import { MapView } from "@/components/MapView";
import { Share } from "@/components/Share";
import { BookingBox } from "@/components/BookingBox";
import { HeartButton } from "@/components/ListingCard";
import { CheckBadge } from "@/components/Icons";
import { SAMPLE_REVIEWS, seasonText } from "@/lib/data";
import { getListing, getListings } from "@/lib/api";
import { gallery } from "@/lib/photos";
import { ListingPhotos } from "@/components/ListingPhotos";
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
  const o = OFFER[locale];
  const scores: [string, number][] = [[t.listing.quality, l.rating], [t.listing.value, Math.max(4.4, l.rating - 0.2)], [t.listing.service, Math.min(5, l.rating + 0.05)]];

  return (
    <div className="wrap">
      <p className="crumb"><Link href={href(locale, "/explore")}>{t.nav.explore}</Link> › <Link href={href(locale, `/explore?region=${l.region}`)}>{l.regionName ?? t.regions[l.region]}</Link> › {t.cats[l.cat]}</p>
      <div className="lh">
        <h1 className="page-h" style={{ marginTop: 8, whiteSpace: "pre-line" }}>{l.title[locale]}</h1>
        <div className="lh-heart"><HeartButton id={l.id} label={l.title[locale]} /></div>
      </div>
      <p className="rt" style={{ marginTop: 10, fontSize: 15 }}>
        <span className="star">★</span> <b>{l.rating.toFixed(1)}</b> <span className="mute">({l.reviews} {plural(locale, l.reviews, t.pl.review)})</span>
        {" "}· {l.place[locale]}, {l.regionName ?? t.regionShort[l.region]}
      </p>
      <Share title={l.title[locale]} />
      <ListingPhotos photos={gallery(l.id)} title={l.title[locale]} />
      <div className="det">
        <div>
          <dl className="quick">
            {l.days && <div><dt>{t.trips.duration}</dt><dd>{l.days} {plural(locale, l.days, t.pl.day)}</dd></div>}
            <div><dt>{t.listing.season}</dt><dd>{seasonText(l, t.months, t.common.allYear)}</dd></div>
            {l.group && <div><dt>{o.group}</dt><dd>{fill(o.groupOf, { a: l.group[0], b: l.group[1] })}</dd></div>}
            <div><dt>{t.listing.languages}</dt><dd>{l.lang}</dd></div>
            <div><dt>{t.trips.place}</dt><dd style={{ whiteSpace: "pre-line" }}>{l.place[locale]}</dd></div>
            {l.cancel && <div><dt>{FIN2[locale].rule}</dt><dd title={FIN2[locale].ruleText[l.cancel]}>{FIN2[locale].ruleName[l.cancel]}</dd></div>}
            {l.difficulty && <div><dt>{FIN2[locale].difficulty}</dt><dd>{FIN2[locale].diff[l.difficulty]}</dd></div>}
            {l.roomType && <div><dt>{FIN2[locale].roomType}</dt><dd>{l.roomType}{l.rooms ? ` · ${l.rooms}` : ""}</dd></div>}
          </dl>
          <div className="vlist">
            {l.v.map((k) => <span key={k} className="vchip"><CheckBadge style={{ color: "#c98f00" }} />{t.ver[k]}</span>)}
          </div>
          <p style={{ fontSize: 18, margin: "0 0 26px", whiteSpace: "pre-line" }}>{l.desc[locale]}</p>
          {isPackage(l) && <p className="pk-b">{o.pack}</p>}
          <section><h2>{t.listing.included}</h2><ul className="inc">{l.inc[locale].map((i) => <li key={i}>{i}</li>)}</ul></section>
          {!!l.exc?.[locale]?.length && <section><h2>{o.notIncluded}</h2><ul className="inc exc">{l.exc[locale].map((i) => <li key={i}>{i}</li>)}</ul></section>}
          {!!l.extras?.length && <section><h2>{o.extras}</h2><ul className="inc">{l.extras.map((x) => <li key={x.id}>{x.name[locale]} · <Money usd={x.price} /> {o.extraPer}</li>)}</ul></section>}
          {l.itin && (
            <section><h2>{t.listing.dayByDay}</h2>
              <ol className="itin days">{l.itin[locale].map((d, i) => <li key={i}><b>{fill(t.listing.day, { n: i + 1 })}</b><span>{d}</span></li>)}</ol></section>
          )}
          <section><h2>{t.extra.map}</h2><MapView place={l.place.en} title={l.place[locale]} /></section>
          <section><h2>{t.listing.host}</h2>
            <div className="host"><div className="ava">{l.host[0]}</div><div><b>{l.host}</b><div className="mute" style={{ fontSize: 15 }}>{fill(t.listing.hostMeta, { n: l.reviews })}</div></div></div>
            <ContactHost id={l.id} host={l.host} /></section>
          <section>
            <h2><span className="star">★</span> {l.rating.toFixed(1)} · {l.reviews} {plural(locale, l.reviews, t.pl.review)}</h2>
            <div className="kpis" style={{ marginBottom: 16 }}>
              {scores.map(([k, v]) => <div className="kpi" key={k}><span>{k}</span><b>{v.toFixed(1)}</b><div className="meter"><i style={{ width: `${(v / 5) * 100}%` }} /></div></div>)}
            </div>
            <div className="rev">
              <UserReviews id={l.id} />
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
      <div className="buybar">
        <span><b><Money usd={lowestPrice(l)} /></b> <span className="mute">{t.units[l.unit]}</span></span>
        <a className="btn" href="#book">{t.trips.book}</a>
      </div>
    </div>
  );
}
