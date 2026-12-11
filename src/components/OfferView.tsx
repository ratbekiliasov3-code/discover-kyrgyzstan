"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { BookingBox } from "./BookingBox";
import { Gallery } from "./Gallery";
import { ContactHost, UserReviews } from "./ListingExtras";
import { Share } from "./Share";
import { fill, href, money } from "@/i18n";
import { FIN2 } from "@/i18n/final";
import { loadPublished } from "@/lib/api";
import { seasonText } from "@/lib/data";
import type { Listing } from "@/lib/types";

/** Page of an offer published by a partner. */
export function OfferView() {
  const { locale, t } = useApp();
  const id = useSearchParams().get("id");
  const [l, setL] = useState<Listing | null | undefined>(undefined);
  useEffect(() => { loadPublished().then((all) => setL(all.find((x) => x.id === id) ?? null)); }, [id]);

  if (l === undefined) return <div className="wrap band" style={{ minHeight: "60vh" }} />;
  if (!l) {
    return (
      <div className="wrap band"><div className="empty"><h3>{t.explore.emptyH}</h3>
        <Link className="btn ghost" href={href(locale, "/explore")}>{t.explore.toExplore}</Link></div></div>
    );
  }
  return <OfferBody l={l} />;
}

/** The page of one partner offer. Drawn on the server at /offer/<id> so search engines can read it. */
export function OfferBody({ l }: { l: Listing }) {
  const { locale, t } = useApp();
  return (
    <div className="wrap">
      <p className="crumb"><Link href={href(locale, "/explore")}>{t.nav.explore}</Link> › {t.cats[l.cat]}</p>
      <h1 className="page-h" style={{ marginTop: 8, whiteSpace: "pre-line" }}>{l.title[locale]}</h1>
      <p className="mute">{t.extra.fresh} · {l.place[locale]}, {l.regionName ?? t.regionShort[l.region]}</p>
      <Share title={l.title[locale]} />
      <div className="det">
        <div>
          {l.photos && l.photos.length > 0 && <Gallery photos={l.photos} alt={l.title[locale]} />}
          <dl className="quick">
            <div><dt>{t.listing.season}</dt><dd>{seasonText(l, t.months, t.common.allYear)}</dd></div>
            <div><dt>{t.listing.languages}</dt><dd>{l.lang}</dd></div>
            <div><dt>{t.trips.place}</dt><dd style={{ whiteSpace: "pre-line" }}>{l.place[locale]}</dd></div>
            {l.cancel && <div><dt>{FIN2[locale].rule}</dt><dd title={FIN2[locale].ruleText[l.cancel]}>{FIN2[locale].ruleName[l.cancel]}</dd></div>}
            {l.difficulty && <div><dt>{FIN2[locale].difficulty}</dt><dd>{FIN2[locale].diff[l.difficulty]}</dd></div>}
            {l.roomType && <div><dt>{FIN2[locale].roomType}</dt><dd>{l.roomType}{l.rooms ? ` · ${l.rooms}` : ""}</dd></div>}
          </dl>
          <p style={{ fontSize: 18, margin: "20px 0 26px", whiteSpace: "pre-line" }}>{l.desc[locale]}</p>
          <section><h2>{t.listing.included}</h2><ul className="inc">{l.inc[locale].map((x, i) => <li key={i}>{x}</li>)}</ul></section>
          {l.itin && (
            <section><h2>{t.listing.dayByDay}</h2>
              <ol className="itin days">{l.itin[locale].map((x, i) => <li key={i}><b>{fill(t.listing.day, { n: i + 1 })}</b><span>{x}</span></li>)}</ol></section>
          )}
          <section><h2>{t.listing.host}</h2>
            <div className="host"><div className="ava">{l.host[0]}</div><div><b>{l.host}</b></div></div>
            <ContactHost id={l.id} host={l.host} /></section>
          <div className="rev"><UserReviews id={l.id} /></div>
        </div>
        <BookingBox l={l} />
      </div>
      <div className="buybar">
        <span><b>{money(l.price, locale)}</b> <span className="mute">{t.units[l.unit]}</span></span>
        <a className="btn" href="#book">{t.trips.book}</a>
      </div>
    </div>
  );
}
