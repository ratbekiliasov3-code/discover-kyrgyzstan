"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { fill, formatDate, href, listingPath, money } from "@/i18n";
import { createBooking, getBookings, getListing } from "@/lib/api";
import { useSignInRedirect } from "./useSignInRedirect";

// SAMPLE departures. In production they come from hosts.
const GROUPS = [
  { id: "g1", listing: "song-kul-nomads", date: "2027-06-12", left: 3, price: 204 },
  { id: "g2", listing: "jeti-oguz-horse", date: "2027-06-19", left: 5, price: 28 },
  { id: "g3", listing: "ala-kul-trek", date: "2027-07-10", left: 2, price: 265 },
  { id: "g4", listing: "arslanbob-walnut", date: "2027-09-18", left: 4, price: 153 },
];

export function Groups() {
  const { locale, t, user, ready } = useApp();
  const x = t.more;
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState("");
  const redirect = useSignInRedirect();
  const key = (listing: string, date: string) => `${listing}|${date}`;

  useEffect(() => {
    if (ready) getBookings(user?.email).then((all) => setMine(new Set(all.filter((b) => b.status !== "cancelled" && b.status !== "declined").map((b) => key(b.listingId, b.date)))));
  }, [ready, user]);

  const join = async (g: (typeof GROUPS)[number]) => {
    setBusy(g.id);
    try {
      await createBooking({ listingId: g.listing, date: g.date, travellers: 1, quantity: 1, total: g.price, group: g.id }, user?.email, user?.name);
      setMine((m) => new Set(m).add(key(g.listing, g.date)));
    } catch (e) {
      redirect(e);
    }
    setBusy("");
  };

  return (
    <div className="wrap band">
      <h1 className="page-h">{x.groupsH}</h1>
      <p className="mute">{x.groupsSub}</p>
      {GROUPS.map((g) => {
        const l = getListing(g.listing)!;
        const joined = mine.has(key(g.listing, g.date));
        return (
          <div className="req" key={g.id}>
            <div>
              <b><Link href={href(locale, listingPath(l.id))}>{l.title[locale]}</Link></b>
              <span className="mute">{formatDate(g.date, locale)} · {fill(x.left, { n: g.left - (joined ? 1 : 0) })}</span>
            </div>
            <div className="grp-end">
              <span><b>{money(g.price, locale)}</b> <span className="mute">{fill(x.instead, { p: money(l.price, locale) })}</span></span>
              {joined ? <Link className="btn ghost sm" href={href(locale, "/bookings")}>{x.joined}</Link>
                : <button className="btn sm" disabled={busy === g.id} onClick={() => join(g)}>{x.join}</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
