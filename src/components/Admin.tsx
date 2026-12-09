"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Gallery } from "./Gallery";
import { money } from "@/i18n";
import { SUPPORT } from "@/i18n/support";
import { storage } from "@/lib/storage";
import { CART } from "@/i18n/cart";
import { FIN } from "@/i18n/fin";
import { ADM } from "@/i18n/adm";
import { PUB } from "@/i18n/pub";
import { COMMISSION_RATE } from "@/lib/finance";
import { EVENTS, eventCounts } from "@/lib/analytics";
import { getCustomCats, getHomeTexts, getRates, getUsers, setCustomCats, setHomeTexts, setRates, type CustomCat, type Rates } from "@/lib/admin";
import { getListings } from "@/lib/api";
import { split, sums } from "@/lib/finance";
import { createPartnerListing, getListing, getPartnerListings, getRequests, markPaid, setPartnerStatus } from "@/lib/api";
import { deep } from "@/lib/fallback";
import type { Booking, Category, ListingDraft, Locale, LStr, PartnerListing, User } from "@/lib/types";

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

  const a = ADM[locale], pb = PUB[locale];
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [users, setUsers] = useState<User[]>([]);
  const [rates, setRatesState] = useState<Rates>({ cat: {}, host: {} });
  const [cats, setCats] = useState<CustomCat[]>([]);
  const [home, setHome] = useState<Record<string, string | undefined>>({});
  const [draftCat, setDraftCat] = useState({ en: "", ru: "", ky: "", base: "tour" as Category });
  const [savedMsg, setSavedMsg] = useState("");
  const [events, setEvents] = useState<Record<string, number>>({});
  useEffect(() => { setEvents(eventCounts()); setUsers(getUsers()); setRatesState(getRates()); setCats(getCustomCats()); setHome(getHomeTexts()); }, []);
  const flash = (m: string) => { setSavedMsg(m); setTimeout(() => setSavedMsg(""), 2000); };
  const set = async (m: PartnerListing, status: PartnerListing["status"], reason?: string) => { await setPartnerStatus(m.id, status, m.host || "—", reason); load(); };
  const hosts = [...new Set([...getListings().map((l) => l.host), ...(list ?? []).filter((m) => m.status === "live").map((m) => m.host || "—")])];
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
            </div>
            <label className="in"><span>{a.reasonFor}</span>
              <input value={reasons[m.id] ?? ""} placeholder={pb.reasonPh} onChange={(e) => setReasons({ ...reasons, [m.id]: e.target.value })} /></label>
            <div className="contact">
              <button className="btn ghost" disabled={!reasons[m.id]?.trim()} title={!reasons[m.id]?.trim() ? a.noReason : undefined} onClick={() => set(m, "rejected", reasons[m.id].trim())}>{pb.reject}</button>
            </div>
          </article>
        );
      })}
      <button className="btn ghost sm" onClick={sample}>{x.sample}</button>
      {live.length > 0 && <>
        <h2>{x.published}: {live.length}</h2>
        {live.map((m) => (
          <div className="req" key={m.id}><div><b>{title(m)}</b><span className="mute">{m.place}</span></div>
            <span className="req-act"><button className="btn ghost sm" onClick={() => set(m, "review")}>{t.extra.unpublish}</button><button className="btn ghost sm" onClick={() => set(m, "archive")}>{pb.archive}</button></span></div>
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
      <div className="catbars"><h3>{a.events}</h3>
        {EVENTS.map((e) => <div key={e}><span>{e}</span><i style={{ width: `${Math.max(2, ((events[e] ?? 0) / Math.max(1, ...Object.values(events))) * 100)}%` }} /><b>{events[e] ?? 0}</b></div>)}
      </div>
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
      {(list ?? []).some((m) => ["paused", "rejected", "archive"].includes(m.status)) && <>
        <h2>{a.others}</h2>
        {(list ?? []).filter((m) => ["paused", "rejected", "archive"].includes(m.status)).map((m) => (
          <div className="req" key={m.id}>
            <div><b>{title(m)}</b><span className="mute">{pb.status[m.status]}{m.reason ? ` · ${pb.reasonIs}: ${m.reason}` : ""}</span></div>
            <button className="btn ghost sm" onClick={() => set(m, "review")}>{pb.restore}</button>
          </div>
        ))}
      </>}

      <h2>{a.rates}</h2>
      <p className="mute">{a.ratesSub}</p>
      <div className="rates">
        <h3>{a.cat}</h3>
        {(["tour", "stay", "guide", "transfer", "exp", "rent"] as Category[]).map((c) => (
          <label key={c}><span>{t.catsPlural[c]}</span>
            <input type="number" min={0} max={50} step={0.5} placeholder={String(COMMISSION_RATE * 100)} value={rates.cat[c] !== undefined ? +(rates.cat[c]! * 100).toFixed(1) : ""}
              onChange={(e) => { const cat = { ...rates.cat }; if (e.target.value === "") delete cat[c]; else cat[c] = Math.min(0.5, Math.max(0, +e.target.value / 100)); setRatesState({ ...rates, cat }); }} />%</label>
        ))}
        <h3>{a.host}</h3>
        {hosts.map((h) => (
          <label key={h}><span>{h}</span>
            <input type="number" min={0} max={50} step={0.5} placeholder={String(COMMISSION_RATE * 100)} value={rates.host[h] !== undefined ? +(rates.host[h] * 100).toFixed(1) : ""}
              onChange={(e) => { const host = { ...rates.host }; if (e.target.value === "") delete host[h]; else host[h] = Math.min(0.5, Math.max(0, +e.target.value / 100)); setRatesState({ ...rates, host }); }} />%</label>
        ))}
        <button className="btn ghost sm" onClick={() => { setRates(rates); flash(a.saved); }}>{a.save}</button>
      </div>

      <h2>{a.cats}</h2>
      <p className="mute">{a.catsSub}</p>
      {cats.map((c) => (
        <div className="req" key={c.id}><div><b>{c.name[locale]}</b><span className="mute">{a.base2}: {t.cats[c.base]}</span></div>
          <button className="btn ghost sm" onClick={() => { const next = cats.filter((x) => x.id !== c.id); setCats(next); setCustomCats(next); }}>{a.remove}</button></div>
      ))}
      <form className="cat-f" onSubmit={(e) => {
        e.preventDefault();
        if (!draftCat.en.trim() && !draftCat.ru.trim()) return;
        const name = { en: draftCat.en.trim() || draftCat.ru.trim(), ru: draftCat.ru.trim() || draftCat.en.trim(), ky: draftCat.ky.trim() || draftCat.ru.trim() || draftCat.en.trim() };
        const next = [...cats, { id: "c" + Date.now().toString(36), name: deep<LStr>(name), base: draftCat.base }];
        setCats(next); setCustomCats(next); setDraftCat({ en: "", ru: "", ky: "", base: "tour" });
      }}>
        {(["en", "ru", "ky"] as const).map((k) => <label key={k} className="in"><span>{a.catName} · {k.toUpperCase()}</span><input value={draftCat[k]} onChange={(e) => setDraftCat({ ...draftCat, [k]: e.target.value })} /></label>)}
        <label className="in"><span>{a.base2}</span><select value={draftCat.base} onChange={(e) => setDraftCat({ ...draftCat, base: e.target.value as Category })}>
          {(["tour", "stay", "guide", "transfer", "exp", "rent"] as Category[]).map((c) => <option key={c} value={c}>{t.cats[c]}</option>)}</select></label>
        <button className="btn ghost sm" type="submit">{a.add}</button>
      </form>

      <h2>{a.home}</h2>
      <p className="mute">{a.homeSub}</p>
      <div className="cat-f">
        {(["en", "ru", "ky"] as Locale[]).map((k) => (
          <div key={k} className="panel">
            <label className="in"><span>{a.h1} · {k.toUpperCase()}</span><input value={home[`h1.${k}`] ?? ""} onChange={(e) => setHome({ ...home, [`h1.${k}`]: e.target.value })} /></label>
            <label className="in"><span>{a.sub} · {k.toUpperCase()}</span><input value={home[`sub.${k}`] ?? ""} onChange={(e) => setHome({ ...home, [`sub.${k}`]: e.target.value })} /></label>
          </div>
        ))}
        <button className="btn ghost sm" onClick={() => { setHomeTexts(Object.fromEntries(Object.entries(home).filter(([, v]) => v?.trim()))); flash(a.saved); }}>{a.save}</button>
      </div>
      {savedMsg && <p role="status" className="mute">{savedMsg}</p>}

      <h2>{a.users}: {users.length}</h2>
      {!users.length && <p className="mute">{a.noUsers}</p>}
      {users.map((u) => <div className="req" key={u.email}><div><b>{u.business || u.name}</b><span className="mute">{u.email} · {a.role[u.role]}</span></div></div>)}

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
