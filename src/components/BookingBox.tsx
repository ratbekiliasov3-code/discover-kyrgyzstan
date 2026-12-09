"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Modal } from "./Modal";
import { fill, href, money, plural, formatDate } from "@/i18n";
import { CART } from "@/i18n/cart";
import { OFFER } from "@/i18n/offer";
import { track } from "@/lib/analytics";
import { placesLeft } from "@/lib/availability";
import { kidPrice, unitPrice } from "@/lib/pricing";
import { createBooking, getBlocked, loadAvailability } from "@/lib/api";
import { hasSupabase } from "@/lib/supabase";
import { useSignInRedirect } from "./useSignInRedirect";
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
  const o = OFFER[locale];
  const multi = l.unit === "per_night" || l.unit === "per_day" || l.unit === "per_hour";
  const [date, setDate] = useState("");
  const [n, setN] = useState(l.unit === "per_night" ? 2 : l.unit === "per_hour" ? 2 : 1);
  const [kids, setKids] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [g, setG] = useState(l.unit === "per_person" ? 2 : 1);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const [closed, setClosed] = useState<string[]>([]);
  const [fail, setFail] = useState(false);
  const [, setTick] = useState(0);
  const redirect = useSignInRedirect();

  useEffect(() => { track("view_item", { listing: l.id }); }, [l.id]);
  useEffect(() => {
    getBlocked(l.id).then((days) => { setClosed(days); setDate(firstDate(l, days)); });
  }, [l]);
  // With Supabase the taken places come from the database; draw again once they are here.
  useEffect(() => { loadAvailability().then(() => setTick((x) => x + 1)); }, [l.id]);
  const length = l.unit === "per_hour" ? 1 : multi ? n : (l.days ?? 1);
  const taken = !!date && Array.from({ length }, (_, i) => { const d = new Date(date + "T12:00"); d.setDate(d.getDate() + i); return iso(d); }).some((d) => closed.includes(d));

  const price = unitPrice(l, date);
  const people = g + kids;
  let qty = 1, label = "", base = 0;
  if (l.unit === "per_person") { qty = g; base = price * g + kidPrice(l, date) * kids; label = `${money(price, locale)} × ${g} ${plural(locale, g, t.pl.traveller)}`; }
  else if (l.unit === "per_night") { const rooms = Math.ceil(g / 2); qty = n * rooms; base = price * qty; label = `${money(price, locale)} × ${n} ${plural(locale, n, t.pl.night)}${rooms > 1 ? ` × ${rooms} ${plural(locale, rooms, t.pl.room)}` : ""}`; }
  else if (l.cat === "rent") { qty = n * g; base = price * qty; label = `${money(price, locale)} × ${n} ${plural(locale, n, t.pl.day)}${g > 1 ? ` × ${g}` : ""}`; }
  else if (l.unit === "per_day") { qty = n; base = price * qty; label = `${money(price, locale)} × ${n} ${plural(locale, n, t.pl.day)}`; }
  else if (l.unit === "per_hour") { qty = n; base = price * qty; label = `${money(price, locale)} × ${n} ${o.hours.toLowerCase()}`; }
  else if (l.unit === "per_group") { qty = 1; base = price; label = `${money(price, locale)} · ${t.units.per_group}`; }
  else { const cars = Math.ceil(g / 3); qty = cars; base = price * qty; label = `${money(price, locale)} × ${cars} ${plural(locale, cars, t.pl.car)}`; }
  const chosen = (l.extras ?? []).filter((x) => picked.includes(x.id));
  const extrasSum = chosen.reduce((s, x) => s + x.price * people, 0);
  const total = base + extrasSum;
  const left = date ? placesLeft(l, date, length) : null;
  const noRoom = left !== null && people > left;
  const groupBad = !!l.group && (people < l.group[0] || people > l.group[1]);
  const month = date ? new Date(date + "T12:00").getMonth() : -1;
  const offSeason = month >= 0 && !l.season.includes(month);
  const dateTxt = date ? formatDate(date, locale) : t.modal.notSet;

  const reserve = async () => {
    setBusy(true);
    setFail(false);
    try {
      const r = await createBooking({ listingId: l.id, date, travellers: people, kids, opts: chosen.map((x) => x.name[locale]), days: length, quantity: qty, total }, user?.email, user?.name);
      setDone(r.code);
    } catch (e) {
      if (!redirect(e)) setFail(true);
    }
    setBusy(false);
  };

  const toCart = () => { track("add_to_cart", { listing: l.id, value: total }); addToCart({ listingId: l.id, date, days: length, travellers: people, kids, opts: chosen.map((x) => x.name[locale]), quantity: qty, total }); setAdded(true); };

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
      <div className="fld"><label htmlFor="bg">{l.cat === "rent" ? t.extra.qty : l.kid && l.unit === "per_person" ? o.adults : t.listing.travellers}</label>{stepper("bg", g, setG, 12)}</div>
      {l.kid && l.unit === "per_person" && (
        <div className="fld"><label htmlFor="bk">{o.kids}</label>
          <div className="stepper">
            <button type="button" aria-label={t.listing.fewer} onClick={() => setKids(Math.max(0, kids - 1))} disabled={kids <= 0}>−</button>
            <output id="bk" aria-live="polite">{kids}</output>
            <button type="button" aria-label={t.listing.more} onClick={() => setKids(Math.min(8, kids + 1))} disabled={kids >= 8}>+</button>
          </div>
          <span className="note">{fill(o.kidNote, { p: l.kid })}</span></div>
      )}
      {!!l.extras?.length && (
        <fieldset className="fs"><legend><span className="fld-l">{o.extras}</span></legend>
          {l.extras.map((x) => (
            <label className="check" key={x.id}><input type="checkbox" checked={picked.includes(x.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, x.id] : picked.filter((k) => k !== x.id))} />
              {x.name[locale]} · {money(x.price, locale)} {o.extraPer}</label>
          ))}
        </fieldset>
      )}
      {left !== null && <p className={noRoom ? "warn" : "note"} role="status">{noRoom ? o.noPlaces : fill(o.left, { n: left })}</p>}
      {groupBad && l.group && <p className="warn">{fill(o.groupWarn, { a: l.group[0], b: l.group[1] })}</p>}
      {offSeason && <p className="warn">{fill(t.listing.outside, { m: t.months[month], s: seasonText(l, t.months, t.common.allYear) })}</p>}
      {taken && <p className="warn" role="alert">{t.more.closedDay}</p>}
      <ul className="sum">
        <li><span>{label}{kids > 0 && l.unit === "per_person" && ` + ${kids} ${o.kids.toLowerCase()} × ${money(kidPrice(l, date), locale)}`}</span><span className="nowrap">{money(base, locale)}</span></li>
        {chosen.map((x) => <li key={x.id}><span>{x.name[locale]} × {people}</span><span className="nowrap">{money(x.price * people, locale)}</span></li>)}
        <li><span>{t.listing.bookingFee}</span><span>{money(0, locale)}</span></li>
        <li className="tot"><span>{t.common.total}</span><span className="nowrap">{money(total, locale)}</span></li>
      </ul>
      {!!l.deposit && <p className="fine dep">{t.extra.deposit}: <b>{money(l.deposit * g, locale)}</b>, {t.extra.depositNote}</p>}
      <button className="btn" onClick={reserve} disabled={busy || taken || noRoom || groupBad || !date || date < iso(new Date())}>{busy ? "…" : t.listing.reserve}</button>
      {fail && <p className="warn" role="alert">{t.extra.saveFail}</p>}
      <button className="btn ghost" type="button" onClick={toCart} disabled={taken || noRoom || groupBad || !date || date < iso(new Date())}>{CART[locale].add}</button>
      {added && <p className="fine" role="status">{CART[locale].added} · <Link href={href(locale, "/cart")}>{CART[locale].open}</Link></p>}
      <p className="fine">{t.listing.fine}</p>

      <Modal open={!!done} onClose={() => setDone(null)} labelledBy="mt">
        <div className="ok"><svg width="28" height="28" viewBox="0 0 20 20" fill="var(--ok)"><path d="M8 14.2 3.8 10l1.4-1.4L8 11.4l6.8-6.8 1.4 1.4z" /></svg></div>
        <h2 id="mt" style={{ fontSize: 24 }}>{t.modal.sent}</h2>
        <p className="mute">{l.title[locale]}</p>
        <ul className="sum">
          <li><span>{t.modal.date}</span><span>{dateTxt}</span></li>
          <li><span>{l.cat === "rent" ? t.extra.qty : t.modal.travellers}</span><span>{people}</span></li>
          <li className="tot"><span>{t.common.total}</span><span>{money(total, locale)}</span></li>
        </ul>
        <p>{t.modal.code} <span className="code">{done}</span></p>
        <p className="mute" style={{ fontSize: 15 }}>{t.modal.confirm}</p>
        {!hasSupabase && <p className="proto">{t.modal.proto}</p>}
        <button className="btn" style={{ width: "100%", marginTop: 16 }} onClick={() => setDone(null)}>{t.modal.done}</button>
        <Link className="btn ghost" style={{ width: "100%", marginTop: 8 }} href={href(locale, "/bookings")}>{t.trips.title}</Link>
      </Modal>
    </aside>
  );
}
