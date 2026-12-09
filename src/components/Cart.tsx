"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Modal } from "./Modal";
import { formatDate, href, listingPath, money, plural } from "@/i18n";
import { CART } from "@/i18n/cart";
import { createBooking, getBlocked, getListing } from "@/lib/api";
import { hasSupabase } from "@/lib/supabase";
import { useSignInRedirect } from "./useSignInRedirect";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Several services in one order. Each host still answers for their own part. */
export function Cart() {
  const { locale, t, user, ready, cart, removeFromCart, clearCart } = useApp();
  const c = CART[locale];
  const [closed, setClosed] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [fail, setFail] = useState(false);
  const redirect = useSignInRedirect();

  useEffect(() => {
    Promise.all([...new Set(cart.map((i) => i.listingId))].map(async (id) => [id, await getBlocked(id)] as const)).then((p) => setClosed(Object.fromEntries(p)));
  }, [cart]);

  const days = (date: string, n: number) => Array.from({ length: n }, (_, i) => { const d = new Date(date + "T12:00"); d.setDate(d.getDate() + i); return iso(d); });
  const bad = (id: string) => {
    const i = cart.find((x) => x.id === id)!;
    return i.date < iso(new Date()) || days(i.date, i.days).some((d) => closed[i.listingId]?.includes(d));
  };
  const total = cart.reduce((sum, i) => sum + i.total, 0);

  const send = async () => {
    setBusy(true);
    setFail(false);
    const order = "ORD-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    try {
      for (const i of cart) await createBooking({ listingId: i.listingId, date: i.date, travellers: i.travellers, kids: i.kids, opts: i.opts, days: i.days, quantity: i.quantity, total: i.total, order }, user?.email, user?.name);
      clearCart();
      setDone(order);
    } catch (e) {
      if (!redirect(e)) setFail(true);
    }
    setBusy(false);
  };

  if (!ready) return <div className="wrap band" style={{ minHeight: "60vh" }} />;
  return (
    <div className="wrap band" style={{ paddingTop: 28 }}>
      <h1 className="page-h">{c.title}</h1>
      <p className="mute">{c.sub}</p>
      {!cart.length && !done && (
        <div className="empty"><h3>{c.empty}</h3><p className="mute">{c.emptyP}</p>
          <Link className="btn ghost" href={href(locale, "/explore")}>{c.toCatalogue}</Link></div>
      )}
      {cart.length > 0 && (
        <div className="det">
          <ul className="cart-l">
            {cart.map((i) => {
              const l = getListing(i.listingId);
              if (!l) return null;
              return (
                <li key={i.id}>
                  <Link href={href(locale, listingPath(l.id))}>{l.title[locale]}</Link>
                  <b className="nowrap">{money(i.total, locale)}</b>
                  <span className="mute">{formatDate(i.date, locale)} · {l.cat === "rent" ? `${t.extra.qty}: ${i.travellers}` : `${i.travellers} ${plural(locale, i.travellers, t.pl.traveller)}`}</span>
                  {bad(i.id) && <span className="warn" role="alert" style={{ gridColumn: "1/-1" }}>{c.closed}</span>}
                  <button type="button" className="btn ghost sm" style={{ justifySelf: "start" }} onClick={() => removeFromCart(i.id)}>{c.remove}</button>
                </li>
              );
            })}
          </ul>
          <aside className="book">
            <ul className="sum">
              <li><span>{cart.length} {plural(locale, cart.length, c.items)}</span><span className="nowrap">{money(total, locale)}</span></li>
              <li className="tot"><span>{t.common.total}</span><span className="nowrap">{money(total, locale)}</span></li>
            </ul>
            <button className="btn" disabled={busy || cart.some((i) => bad(i.id))} onClick={send}>{busy ? "…" : c.send}</button>
            {fail && <p className="warn" role="alert">{t.extra.saveFail}</p>}
            <p className="fine">{c.payNote}. {t.listing.fine}</p>
          </aside>
        </div>
      )}
      <Modal open={!!done} onClose={() => setDone(null)} labelledBy="ct">
        <h2 id="ct" style={{ fontSize: 24 }}>{c.doneH}</h2>
        <p>{c.orderCode} <span className="code">{done}</span></p>
        <p className="mute">{c.doneP}</p>
        {!hasSupabase && <p className="proto">{t.modal.proto}</p>}
        <Link className="btn" style={{ width: "100%", marginTop: 16 }} href={href(locale, "/bookings")}>{t.trips.title}</Link>
      </Modal>
    </div>
  );
}
