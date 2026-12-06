"use client";
import Link from "next/link";
import { useApp } from "./Providers";
import { Scene } from "./Scene";
import { CheckBadge, Heart } from "./Icons";
import { href, money, plural } from "@/i18n";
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
  const url = href(locale, `/listing/${l.id}`);
  return (
    <article className="card">
      <Link className="ph" href={url} aria-label={l.title[locale]}>
        <Scene o={l.sc} />
        {l.v.length >= 2 && <span className="badge"><CheckBadge />{t.ver.verified}</span>}
      </Link>
      <HeartButton id={l.id} label={l.title[locale]} />
      <div className="cb">
        <p className="meta">{t.cats[l.cat]} · {l.place[locale]}</p>
        <h3><Link href={url}>{l.title[locale]}</Link></h3>
        <p className="rt">
          <Stars l={l} />
          {l.days && l.days > 1 ? ` · ${l.days} ${plural(locale, l.days, t.pl.day)}` : ""}
        </p>
        <p className="pr"><b>{money(l.price, locale)}</b> <span className="mute">{t.units[l.unit]}</span></p>
      </div>
    </article>
  );
}
