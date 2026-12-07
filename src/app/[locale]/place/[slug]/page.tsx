import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Weather } from "@/components/Weather";
import { MapView } from "@/components/MapView";
import { ListingCard } from "@/components/ListingCard";
import { LOCALES, getDict, href, isLocale } from "@/i18n";
import { getListing } from "@/lib/api";
import { PHOTOS } from "@/lib/photos";
import { PLACES, getPlace } from "@/lib/places";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.flatMap((locale) => PLACES.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = getPlace(slug);
  if (!p || !isLocale(locale)) return {};
  return { title: p.name[locale], description: p.about[locale] };
}

export default async function PlacePage({ params }: Props) {
  const { locale, slug } = await params;
  const p = getPlace(slug);
  if (!p || !isLocale(locale)) notFound();
  const t = getDict(locale);
  const offers = p.offers.flatMap((id) => getListing(id) ?? []);

  return (
    <div className="wrap place">
      <p className="crumb"><Link href={href(locale)}>{t.place.home}</Link> › {p.name[locale]}</p>
      <h1 className="page-h">{p.name[locale]}</h1>
      <p className="place-about">{p.about[locale]}</p>
      {PHOTOS[p.slug] && <img className="place-photo" src={PHOTOS[p.slug]} alt={p.name[locale]} />}

      <dl className="facts">
        <div><dt>{t.listing.season}</dt><dd>{p.facts.season[locale]}</dd></div>
        {p.facts.height && <div><dt>{t.place.height}</dt><dd>{p.facts.height[locale]}</dd></div>}
        <div><dt>{t.place.road}</dt><dd>{p.facts.road[locale]}</dd></div>
      </dl>

      <Weather place={p.name.en} />

      <section>
        <h2>{t.place.todo}</h2>
        <ul className="inc">{p.todo[locale].map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section>
        <h2>{t.extra.map}</h2>
        <MapView place={p.name.en} title={p.name[locale]} />
      </section>

      <section>
        <h2>{t.place.offers}</h2>
        <div className="grid">{offers.map((x) => <ListingCard key={x.id} l={x} />)}</div>
      </section>
    </div>
  );
}
