"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Modal } from "./Modal";
import { fill, href, money, plural, formatDate } from "@/i18n";
import { CART } from "@/i18n/cart";
import { createBooking, getBlocked } from "@/lib/api";
import { seasonText } from "@/lib/data";
import type { Listing } from "@/lib/types";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** First in-season date at least two weeks from today. */
function firstDate(l: Listing, closed: string[]) {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  for (let i = 0; i < 400 && (!l.season.includes(d.getMonth()) || closed.includes(iso(d))); i++) d.setDate(d.getDate() + 1);
  return iso(d);
}


export function BookingBox({ l }: { l: Listing }) {
  const { locale, t, user, addToCart } = useApp();
  const [added, setAdded] = useState(false);
  const multi = l.unit === "per_night" || l.unit === "per_day";
  const [date, setDate] = useState("");
  const [n, setN] = useState(l.unit === "per_night" ? 2 : 1);
  const [g, setG] = useState(l.unit === "per_person" ? 2 : 1);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const [closed, setClosed] = useState<string[]>([]);

  useEffect(() => {
    getBlocked(l.id).then((days) => { setClosed(days); setDate(firstDate(l, days)); });
  }, [l]);
  const length = multi ? n : (l.days ?? 1);
  const taken = !!date && Array.from({ length }, (_, i) => { const d = new Date(date + "T12:00"); d.setDate(d.getDate() + i); return iso(d); }).some((d) => closed.includes(d));

  let qty = 1, label = "";
  if (l.unit === "per_person") { qty = g; label = `${money(l.price, locale)} × ${g} ${plural(locale, g, t.pl.traveller)}`; }
  else if (l.unit === "per_night") { const rooms = Math.ceil(g / 2); qty = n * rooms; label = `${money(l.price, locale)} × ${n} ${plural(locale, n, t.pl.night)}${rooms > 1 ? ` × ${rooms} ${plural(locale, rooms, t.pl.room)}` : ""}`; }
  else if (l.cat === "rent") { qty = n * g; label = `${money(l.price, locale)} × ${n} ${plural(locale, n, t.pl.day)}${g > 1 ? ` × ${g}` : ""}`; }
  else if (l.unit === "per_day") { qty = n; label = `${money(l.price, locale)} × ${n} ${plural(locale, n, t.pl.day)}`; }
  else { const cars = Math.ceil(g / 3); qty = cars; label = `${money(l.price, locale)} × ${cars} ${plural(locale, cars, t.pl.car)}`; }
  const total = l.price * qty;
  const month = date ? new Date(date + "T12:00").getMonth() : -1;
  const offSeason = month >= 0 && !l.season.includes(month);
  const dateTxt = date ? formatDate(date, locale) : t.modal.notSet;

  const reserve = async () => {
    setBusy(true);
    const r = await createBooking({ listingId: l.id, date, travellers: g, quantity: qty, total }, user?.email, user?.name);
    setBusy(false);
    setDone(r.code);
  };

  const toCart = () => { addToCart({ listingId: l.id, date, days: length, travellers: g, quantity: qty, total }); setAdded(true); };

  const stepper = (id: string, v: number, set: (x: number) => void, max: number) => (
    <div className="stepper">
      <button type="button" aria-label={t.listing.fewer} onClick={() => set(Math.max(1, v - 1))} disabled={v <= 1}>−</button>
      <output id={id} aria-live="polite">{v}</output>
      <button type="button" aria-label={t.listing.more} onClick={() => set(Math.min(max, v + 1))} disabled={v >= max}>+</button>
    </div>
  );

  return (
    <aside className="book" id="book">
      <div className="price"><b>{money(l.price, locale)}</b> <span className="mute">{t.units[l.unit]}</span></div>
      <div className="fld"><label htmlFor="bd">{l.cat === "stay" ? t.listing.checkin : t.listing.date}</label>
        <input id="bd" type="date" min={iso(new Date())} value={date} onChange={(e) => { setDate(e.target.value); setAdded(false); }} /></div>
      {multi && <div className="fld"><label htmlFor="bn">{l.unit === "per_night" ? t.listing.nights : t.listing.days}</label>{stepper("bn", n, setN, 30)}</div>}
      <div className="fld"><label htmlFor="bg">{l.cat === "rent" ? t.extra.qty : t.listing.travellers}</label>{stepper("bg", g, setG, 12)}</div>
      {offSeason && <p className="warn">{fill(t.listing.outside, { m: t.months[month], s: seasonText(l, t.months, t.common.allYear) })}</p>}
      {taken && <p className="warn" role="alert">{t.more.closedDay}</p>}
      <ul className="sum">
        <li><span>{label}</span><span className="nowrap">{money(total, locale)}</span></li>
        <li><span>{t.listing.bookingFee}</span><span>{money(0, locale)}</span></li>
        <li className="tot"><span>{t.common.total}</span><span className="nowrap">{money(total, locale)}</span></li>
      </ul>
      {!!l.deposit && <p className="fine dep">{t.extra.deposit}: <b>{money(l.deposit * g, locale)}</b>, {t.extra.depositNote}</p>}
      <button className="btn" onClick={reserve} disabled={busy || taken || !date || date < iso(new Date())}>{busy ? "…" : t.listing.reserve}</button>
      <button className="btn ghost" type="button" onClick={toCart} disabled={taken || !date || date < iso(new Date())}>{CART[locale].add}</button>
      {added && <p className="fine" role="status">{CART[locale].added} · <Link href={href(locale, "/cart")}>{CART[locale].open}</Link></p>}
      <p className="fine">{t.listing.fine}</p>

      <Modal open={!!done} onClose={() => setDone(null)} labelledBy="mt">
        <div className="ok"><svg width="28" height="28" viewBox="0 0 20 20" fill="var(--ok)"><path d="M8 14.2 3.8 10l1.4-1.4L8 11.4l6.8-6.8 1.4 1.4z" /></svg></div>
        <h2 id="mt" style={{ fontSize: 24 }}>{t.modal.sent}</h2>
        <p className="mute">{l.title[locale]}</p>
        <ul className="sum">
          <li><span>{t.modal.date}</span><span>{dateTxt}</span></li>
          <li><span>{l.cat === "rent" ? t.extra.qty : t.modal.travellers}</span><span>{g}</span></li>
          <li className="tot"><span>{t.common.total}</span><span>{money(total, locale)}</span></li>
        </ul>
        <p>{t.modal.code} <span className="code">{done}</span></p>
        <p className="mute" style={{ fontSize: 15 }}>{t.modal.confirm}</p>
        <p className="proto">{t.modal.proto}</p>
        <button className="btn" style={{ width: "100%", marginTop: 16 }} onClick={() => setDone(null)}>{t.modal.done}</button>
        <Link className="btn ghost" style={{ width: "100%", marginTop: 8 }} href={href(locale, "/bookings")}>{t.trips.title}</Link>
      </Modal>
    </aside>
  );
}
