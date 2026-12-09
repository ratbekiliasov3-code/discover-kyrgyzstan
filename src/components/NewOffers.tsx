"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { ListingCard } from "./ListingCard";
import { Rail } from "./Rail";
import { href } from "@/i18n";
import { loadPublished } from "@/lib/api";
import { hasSupabase } from "@/lib/supabase";
import type { Listing, Locale } from "@/lib/types";

const TITLE: Record<Locale, string> = {
  en: "New from our hosts", ru: "Новое от хозяев", ky: "Ээлерден жаңы", ar: "جديد من مضيفينا", zh: "房东新上架",
};

/** Offers that partners published, newest first. The home page itself is built from the sample offers, so this row loads them in the browser. */
export function NewOffers() {
  const { locale, t } = useApp();
  const [list, setList] = useState<Listing[]>([]);
  useEffect(() => { if (hasSupabase) loadPublished().then(setList); }, []);
  if (!list.length) return null;
  return (
    <section className="row-s">
      <div className="wrap">
        <div className="sh">
          <h2>{TITLE[locale]}</h2>
          <Link className="btn ghost sm" href={href(locale, "/explore")}>{t.extra.showAll}</Link>
        </div>
        <Rail className="row-r" label={TITLE[locale]}>
          {list.map((x) => <div role="listitem" key={x.id}><ListingCard l={x} /></div>)}
        </Rail>
      </div>
    </section>
  );
}
