"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useApp } from "./Providers";
import { useRouteLine } from "./Motion";
import { fill, formatDate, href, listingPath, money } from "@/i18n";
import { createBooking, getBlocked } from "@/lib/api";
import { useSignInRedirect } from "./useSignInRedirect";
import { getRoute, priceSteps } from "@/lib/routes";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (date: string, n: number) => { const d = new Date(date + "T12:00"); d.setDate(d.getDate() + n); return iso(d); };

export function RouteBooking({ slug }: { slug: string }) {
  const { locale, t, user } = useApp();
  const redirect = useSignInRedirect();
  const x = t.more;
  const route = getRoute(slug)!;
  const [g, setG] = useState(2);
  const [date, setDate] = useState("");
  const [closed, setClosed] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  useRouteLine(list);
  const steps = priceSteps(route, g);
  const total = steps.reduce((sum, s) => sum + s.total, 0);

  // Every calendar day a step occupies, so a closed day in the middle is caught too.
  const daysOf = (start: string, s: (typeof steps)[number]) =>
    Array.from({ length: s.nights ?? s.l.days ?? 1 }, (_, i) => addDays(start, s.day - 1 + i));
  const inSeason = (start: string) => steps.every((s) => daysOf(start, s).every((d) => s.l.season.includes(new Date(d + "T12:00").getMonth())));

  useEffect(() => {
    Promise.all(route.steps.map(async (s) => [s.id, await getBlocked(s.id)] as const)).then((pairs) => setClosed(Object.fromEntries(pairs)));
    let d = addDays(iso(new Date()), 14);
    for (let i = 0; i < 400 && !inSeason(d); i++) d = addDays(d, 1);
    setDate(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const taken = !!date && steps.some((s) => daysOf(date, s).some((d) => closed[s.id]?.includes(d)));

  const reserve = async () => {
    setBusy(true);
    const trip = { id: Date.now().toString(36), slug };
    try {
      for (const s of steps) await createBooking({ listingId: s.id, date: addDays(date, s.day - 1), travellers: g, days: s.nights ?? s.l.days ?? 1, quantity: s.quantity, total: s.total, trip }, user?.email, user?.name);
      setDone(true);
    } catch (e) {
      redirect(e);
    }
    setBusy(false);
  };

  return (
    <div className="det">
      <ol className="route-steps" ref={list}>
        {steps.map((s) => (
          <li key={s.id}>
            <span className="mute">{fill(t.listing.day, { n: s.day })}{date && ` · ${formatDate(addDays(date, s.day - 1), locale)}`}</span>
            <Link href={href(locale, listingPath(s.id))}>{s.l.title[locale]}</Link>
            <b className="nowrap">{money(s.total, locale)}</b>
          </li>
        ))}
      </ol>
      <aside className="book" id="book">
        <div className="fld"><label htmlFor="rd">{x.startDate}</label>
          <input id="rd" type="date" min={iso(new Date())} value={date} onChange={(e) => { setDate(e.target.value); setDone(false); }} /></div>
        <div className="fld"><label htmlFor="rg">{t.listing.travellers}</label>
          <div className="stepper">
            <button type="button" aria-label={t.listing.fewer} disabled={g <= 1} onClick={() => { setG(g - 1); setDone(false); }}>−</button>
            <output id="rg">{g}</output>
            <button type="button" aria-label={t.listing.more} disabled={g >= 8} onClick={() => { setG(g + 1); setDone(false); }}>+</button>
          </div></div>
        {taken && <p className="warn" role="alert">{x.routeBusy}</p>}
        {!!date && !inSeason(date) && <p className="warn">{x.routeSeason}</p>}
        <ul className="sum"><li className="tot"><span>{t.common.total}</span><span className="nowrap">{money(total, locale)}</span></li></ul>
        {done ? (
          <>
            <p role="status">{x.routeDone}</p>
            <Link className="btn" href={href(locale, "/bookings")}>{t.trips.title}</Link>
          </>
        ) : (
          <button className="btn" disabled={busy || taken || !date || date < iso(new Date())} onClick={reserve}>{busy ? "…" : x.bookAll}</button>
        )}
        <p className="fine">{t.listing.fine}</p>
      </aside>
    </div>
  );
}
