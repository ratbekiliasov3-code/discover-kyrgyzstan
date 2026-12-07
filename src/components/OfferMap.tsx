"use client";
import { useState } from "react";
import { useApp } from "./Providers";
import { MapView } from "./MapView";
import { ListingCard } from "./ListingCard";
import { getListing } from "@/lib/api";
import { PLACES } from "@/lib/places";

export function OfferMap() {
  const { locale, t } = useApp();
  const [slug, setSlug] = useState(PLACES[0].slug);
  const place = PLACES.find((p) => p.slug === slug)!;
  return (
    <div className="wrap band">
      <h1 className="page-h">{t.more.mapH}</h1>
      <p className="mute">{t.more.mapSub}</p>
      <div className="tools">
        {PLACES.map((p) => <button type="button" className="pill" key={p.slug} aria-pressed={p.slug === slug} onClick={() => setSlug(p.slug)}>{p.name[locale]} · {p.offers.length}</button>)}
      </div>
      <MapView key={slug} place={place.name.en} title={place.name[locale]} />
      <div className="cards">{place.offers.map((id) => <ListingCard key={id} l={getListing(id)!} />)}</div>
    </div>
  );
}
