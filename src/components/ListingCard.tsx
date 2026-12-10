"use client";
import Link from "next/link";
import { useApp } from "./Providers";
import { CheckBadge, Heart } from "./Icons";
import { href, listingPath, money, plural } from "@/i18n";
import { gallery } from "@/lib/photos";
import { isPackage } from "@/lib/availability";
import { lowestPrice } from "@/lib/pricing";
import { OFFER } from "@/i18n/offer";
import { CardPhotos } from "./ListingPhotos";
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
  const photos = l.photos?.length ? l.photos : gallery(l.id);
  const url = href(locale, listingPath(l.id));
  return (
    <article className="card">
      {photos.length > 0 && <CardPhotos photos={photos} href={url} />}
      {(l.v.length >= 2 || l.v.includes("verified")) && <span className="badge"><CheckBadge />{t.ver.verified}</span>}
      <HeartButton id={l.id} label={l.title[locale]} />
      <div className="cb">
        <p className="meta">{l.catLabel?.[locale] ?? t.cats[l.cat]} · {l.place[locale]}{isPackage(l) && <> · <span className="pk">{OFFER[locale].pack}</span></>}</p>
        <h3><Link href={url}>{l.title[locale]}</Link></h3>
        <p className="rt">
          {l.reviews ? <Stars l={l} /> : <span className="mute">{t.extra.fresh}</span>}
          {l.days && l.days > 1 ? ` · ${l.days} ${plural(locale, l.days, t.pl.day)}` : ""}
        </p>
        <p className="pr"><b>{money(lowestPrice(l), locale)}</b> <span className="mute">{t.units[l.unit]}</span></p>
      </div>
    </article>
  );
}
