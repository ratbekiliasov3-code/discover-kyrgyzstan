"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Gallery } from "./Gallery";
import { money } from "@/i18n";
import { SUPPORT } from "@/i18n/support";
import { storage } from "@/lib/storage";
import { createPartnerListing, getPartnerListings, setPartnerStatus } from "@/lib/api";
import type { ListingDraft, PartnerListing } from "@/lib/types";

// SAMPLE application, so the page can be shown without filling in the partner form.
const SAMPLE: ListingDraft = {
  cat: "stay", titleEn: "Yurt camp by Issyk-Kul (sample)", titleRu: "Юрточный лагерь у Иссык-Куля (пример)", region: "issyk-kul", place: "Тамга",
  descEn: "Six yurts 200 m from the beach, breakfast included.", descRu: "Шесть юрт в 200 м от пляжа, завтрак включён.",
  includes: "Breakfast\nHot shower", itinerary: "", price: 25, unit: "per_night", capacity: 4, season: [5, 6, 7, 8], languages: ["Русский", "Кыргызча"],
  photos: [], docs: { id: "passport.pdf", registration: "registration.pdf" },
};

export function Admin() {
  const { locale, t } = useApp();
  const x = t.more;
  const [list, setList] = useState<PartnerListing[] | null>(null);
  const [ticks, setTicks] = useState<Record<string, boolean[]>>({});
  const load = () => getPartnerListings().then(setList);
  useEffect(() => { load(); }, []);
  const [asks, setAsks] = useState<{ topic?: string; name: string; contact: string; msg: string; at: string }[]>([]);
  useEffect(() => { setAsks(storage.get<typeof asks>("dk-requests", []).slice().reverse()); }, []);
  const s = SUPPORT[locale];

  const set = async (m: PartnerListing, status: PartnerListing["status"]) => { await setPartnerStatus(m.id, status, m.host || "—"); load(); };
  const sample = async () => { await createPartnerListing(SAMPLE, "review"); load(); };
  const title = (m: PartnerListing) => (locale !== "en" && m.titleRu) || m.titleEn;
  const waiting = list?.filter((m) => m.status === "review") ?? [];
  const live = list?.filter((m) => m.status === "live") ?? [];

  return (
    <div className="wrap band admin">
      <h1 className="page-h">{x.admin}</h1>
      <p className="mute">{x.adminSub}</p>
      <h2>{x.queue}: {waiting.length}</h2>
      {list && !waiting.length && <p className="mute">{x.none}</p>}
      {waiting.map((m) => {
        const done = ticks[m.id] ?? [];
        const docs = Object.values(m.docs).filter(Boolean);
        const photos = m.photos.filter((p) => p.startsWith("data:"));
        return (
          <article className="panel" key={m.id}>
            <h3>{title(m)}</h3>
            <p className="mute">{t.cats[m.cat]} · {m.place} · {money(m.price, locale)} {t.units[m.unit]}</p>
            {photos.length > 0 && <Gallery photos={photos} alt={title(m)} />}
            <p>{(locale !== "en" && m.descRu) || m.descEn}</p>
            <p><b>{x.docs}:</b> {docs.length ? docs.join(", ") : x.noDocs}</p>
            {x.checks.map((c, i) => (
              <label className="tick" key={c}>
                <input type="checkbox" checked={!!done[i]} onChange={(e) => { const next = [...done]; next[i] = e.target.checked; setTicks({ ...ticks, [m.id]: next }); }} />{c}
              </label>
            ))}
            <div className="contact">
              <button className="btn" disabled={x.checks.some((_, i) => !done[i])} onClick={() => set(m, "live")}>{x.approve}</button>
              <button className="btn ghost" onClick={() => set(m, "draft")}>{x.reject}</button>
            </div>
          </article>
        );
      })}
      <button className="btn ghost sm" onClick={sample}>{x.sample}</button>
      {live.length > 0 && <>
        <h2>{x.published}: {live.length}</h2>
        {live.map((m) => (
          <div className="req" key={m.id}><div><b>{title(m)}</b><span className="mute">{m.place}</span></div>
            <button className="btn ghost sm" onClick={() => set(m, "review")}>{t.extra.unpublish}</button></div>
        ))}
      </>}
      <h2>{s.inbox}: {asks.length}</h2>
      {!asks.length && <p className="mute">{s.empty}</p>}
      {asks.map((r) => (
        <article className="panel" key={r.at}>
          <h3>{r.topic ? `${r.topic} · ` : ""}{r.name}</h3>
          <p className="mute">{r.contact} · {r.at.slice(0, 10)}</p>
          <p>{r.msg}</p>
        </article>
      ))}
    </div>
  );
}
