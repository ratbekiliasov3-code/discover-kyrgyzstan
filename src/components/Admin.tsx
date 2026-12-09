"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Gallery } from "./Gallery";
import { money } from "@/i18n";
import { SUPPORT } from "@/i18n/support";
import { storage } from "@/lib/storage";
import { CART } from "@/i18n/cart";
import { FIN } from "@/i18n/fin";
import { split, sums } from "@/lib/finance";
import { createPartnerListing, getListing, getPartnerListings, getRequests, markPaid, setPartnerStatus } from "@/lib/api";
import type { Booking, ListingDraft, PartnerListing } from "@/lib/types";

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
  const c = CART[locale];
  const f = FIN[locale];
  const [all, setAll] = useState<Booking[]>([]);
  const loadPay = () => getRequests().then((r) => setAll(r.bookings));
  const bookings = all.filter((b) => b.status === "confirmed");
  const st = sums(all);
  const byCat = Object.entries(st.sold.reduce<Record<string, number>>((m, b) => { const c = getListing(b.listingId)?.cat ?? "tour"; m[c] = (m[c] ?? 0) + b.total; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const topCat = byCat[0]?.[1] || 1;
  const download = () => {
    const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = all.map((b) => {
      const l = getListing(b.listingId), x = split(b);
      return [b.code, b.order ?? b.trip?.id ?? "", b.date, l?.title[locale] ?? b.listingId, l ? t.cats[l.cat] : "", b.name ?? "", b.email, b.travellers, b.total, `${Math.round((b.rate ?? 0.12) * 100)}%`, x.fee, x.partner, f.status[b.status], b.status === "confirmed" ? f.pay[b.pay === "paid" ? "paid" : "awaiting"] : ""];
    });
    // the BOM lets Excel read Cyrillic; the semicolon is its list separator in ru and ky settings
    const text = "\ufeff" + [f.csv, ...rows].map((r) => r.map(q).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    a.download = `discover-kyrgyzstan-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  useEffect(() => { loadPay(); }, []);
  const unpaid = bookings.filter((b) => b.pay !== "paid");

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
      <h2>{f.stats}</h2>
      <div className="kpis">
        <div className="kpi"><span>{f.bookings}</span><b>{all.length}</b><span>{f.confirmed}: {st.sold.length} · {f.waiting}: {all.filter((b) => b.status === "sent").length}</span></div>
        <div className="kpi"><span>{f.gmv}</span><b>{money(st.gross, locale)}</b><span>{f.avg}: {money(st.sold.length ? Math.round(st.gross / st.sold.length) : 0, locale)}</span></div>
        <div className="kpi"><span>{f.income}</span><b>{money(st.fee, locale)}</b><span>{f.incomeSub}: {money(st.feePaid, locale)}</span></div>
        <div className="kpi"><span>{f.lost}</span><b>{all.filter((b) => b.status === "declined" || b.status === "cancelled").length}</b></div>
      </div>
      {byCat.length > 0 && (
        <div className="catbars"><h3>{f.byCat}</h3>
          {byCat.map(([cat, v]) => (
            <div key={cat}><span>{t.catsPlural[cat as keyof typeof t.catsPlural]}</span><i style={{ width: `${Math.max(4, (v / topCat) * 100)}%` }} /><b>{money(v, locale)}</b></div>
          ))}
        </div>
      )}
      <p style={{ marginTop: 16 }}><button className="btn ghost sm" onClick={download} disabled={!all.length}>{f.export}</button> <span className="mute">{f.exportNote}</span></p>
      <h2>{c.payments}: {unpaid.length}</h2>
      {!unpaid.length && <p className="mute">{c.noPayments}</p>}
      {unpaid.map((b) => (
        <div className="req" key={b.code}>
          <div><b>{getListing(b.listingId)?.title[locale]}</b><span className="mute">{b.name || b.email || "—"} · {b.code} · {money(b.total, locale)}</span></div>
          <button className="btn ghost sm" onClick={async () => { await markPaid(b.code); loadPay(); }}>{c.markPaid}</button>
        </div>
      ))}
      {bookings.length > unpaid.length && <p className="mute">{c.paidCount}: {bookings.length - unpaid.length}</p>}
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
