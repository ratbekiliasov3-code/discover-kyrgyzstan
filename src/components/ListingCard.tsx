"use client";
import Link from "next/link";
import { useApp } from "./Providers";
import { CheckBadge, Heart } from "./Icons";
import { href, listingPath, money, plural } from "@/i18n";
import { PHOTOS } from "@/lib/photos";
import type { Listing } from "@/lib/types";

export function Stars({ l }: { l: Listing }) {
  const { locale, t } = useApp();
  return (
    <>
      <span className="star">★</span> <b>{l.rating.toFixed(1)}</b>{" "}
      <span className="mute">({l.reviews} {plural(locale, l.reviews, t.pl.review)})</span>
    </>
  );
}

export function HeartButton({ id, label }: { id: string; label: string }) {
  const { saved, toggleSaved, t } = useApp();
  const on = saved.has(id);
  return (
    <button className="heart" aria-pressed={on} aria-label={`${t.common.save}: ${label}`} onClick={() => toggleSaved(id)}>
      <Heart />
    </button>
  );
}

export function ListingCard({ l }: { l: Listing }) {
  const { locale, t } = useApp();
  const cover = PHOTOS[l.id] || l.photos?.[0];
  const url = href(locale, listingPath(l.id));
  return (
    <article className="card">
      {cover && <Link className="card-photo" href={url} tabIndex={-1} aria-hidden="true"><img src={cover} alt="" loading="lazy" /></Link>}
      {l.v.length >= 2 && <span className="badge"><CheckBadge />{t.ver.verified}</span>}
      <HeartButton id={l.id} label={l.title[locale]} />
      <div className="cb">
        <p className="meta">{t.cats[l.cat]} · {l.place[locale]}</p>
        <h3><Link href={url}>{l.title[locale]}</Link></h3>
        <p className="rt">
          {l.reviews ? <Stars l={l} /> : <span className="mute">{t.extra.fresh}</span>}
          {l.days && l.days > 1 ? ` · ${l.days} ${plural(locale, l.days, t.pl.day)}` : ""}
        </p>
        <p className="pr"><b>{money(l.price, locale)}</b> <span className="mute">{t.units[l.unit]}</span></p>
      </div>
    </article>
  );
}
