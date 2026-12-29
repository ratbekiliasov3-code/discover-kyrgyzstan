"use client";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Modal } from "./Modal";
import { formatDate, href, listingPath, money, plural } from "@/i18n";
import { FIN2 } from "@/i18n/final";
import { daysLeft, refundPercent } from "@/lib/refund";
import { payBooking, cancelBooking, createReview, getBookings, getListing, getReviews } from "@/lib/api";
import { getRoute } from "@/lib/routes";
import { CART } from "@/i18n/cart";
import { PAY, checkCard } from "@/i18n/pay";
import type { Booking } from "@/lib/types";

export function Bookings() {
  const { locale, t, user, ready } = useApp();
  const s = t.trips;
  const [list, setList] = useState<Booking[] | null>(null);
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [reviewing, setReviewing] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const [paying, setPaying] = useState<Booking | null>(null);
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "", holder: "" });
  const [cardErr, setCardErr] = useState<"bad" | "declined" | null>(null);
  const [paid, setPaid] = useState(false);

  const load = useCallback(async () => {
    setList(await getBookings(user?.email));
    setReviewed(new Set((await getReviews()).map((r) => r.code)));
  }, [user]);
  useEffect(() => { if (ready) load(); }, [ready, load]);

  const closeCancel = useCallback(() => setCancelling(null), []);
  const closeReview = useCallback(() => setReviewing(null), []);
  const openReview = (b: Booking) => { setRating(5); setText(""); setTried(false); setReviewing(b); };

  const openPay = (b: Booking) => { setCard({ number: "", expiry: "", cvc: "", holder: user?.name ?? "" }); setCardErr(null); setPaid(false); setPaying(b); };
  const closePay = useCallback(() => { setPaying(null); setPaid(false); }, []);
  const submitPay = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = checkCard(card.number, card.expiry, card.cvc, card.holder);
    if (r !== "ok") { setCardErr(r); return; }
    try { await payBooking(paying!.code, card.number.replace(/\s/g, "").slice(-4)); setPaid(true); load(); } catch { setCardErr("declined"); }
  };
  const fmtNumber = (v: string) => v.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
  const fmtExpiry = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d; };

  const confirmCancel = async () => {
    await cancelBooking(cancelling!.code);
    setCancelling(null);
    load();
  };
  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 10) { setTried(true); return; }
    const b = reviewing!;
    try { await createReview({ code: b.code, listingId: b.listingId, name: user?.name || "—", rating, text: text.trim(), createdAt: new Date().toISOString() }); } catch { /* the database refused: not your trip or not over yet */ }
    setReviewing(null);
    load();
  };

  if (!list) return <div className="wrap band" style={{ minHeight: "60vh" }} />;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return (
    <div className="wrap band" style={{ paddingTop: 28 }}>
      <div className="sh"><div><h1 className="page-h">{s.title}</h1><p className="mute">{s.sub}</p></div></div>
      {list.length === 0 && (
        <div className="empty"><h3>{s.emptyH}</h3><p className="mute">{s.emptyP}</p>
          <Link className="btn ghost" href={href(locale, "/explore")}>{t.explore.toExplore}</Link></div>
      )}
      <div className="trips">
        {list.map((b, i) => ({ b, i }))
          // keep the parts of one trip next to each other, in date order
          .sort((x, y) => list.findIndex((o) => (o.trip?.id ?? o.order ?? o.code) === (x.b.trip?.id ?? x.b.order ?? x.b.code)) - list.findIndex((o) => (o.trip?.id ?? o.order ?? o.code) === (y.b.trip?.id ?? y.b.order ?? y.b.code)) || x.b.date.localeCompare(y.b.date))
          .map(({ b }, i, all) => {
          const head = b.trip && all[i - 1]?.b.trip?.id !== b.trip.id ? b.trip : null;
          const c = CART[locale];
          const orderHead = !b.trip && b.order && all[i - 1]?.b.order !== b.order ? b.order : null;
          const parts = b.order ? list.filter((o) => o.order === b.order) : [];
          const mixed = parts.some((o) => o.status === "declined") && parts.some((o) => o.status === "confirmed" || o.status === "sent");
          const alive = (o: Booking) => o.status !== "cancelled" && o.status !== "declined";
          const l = getListing(b.listingId);
          if (!l) return null;
          const state = b.status === "confirmed" && b.date < today ? "done" : b.status;
          return (
            <Fragment key={b.code}>
            {head && (
              <h2 className="trip-h">
                <span>{t.more.trip}: <Link href={href(locale, `/route/${head.slug}`)}>{getRoute(head.slug)?.name[locale]}</Link></span>
                <span className="nowrap">{money(list.filter((o) => o.trip?.id === head.id && o.status !== "cancelled" && o.status !== "declined").reduce((sum, o) => sum + o.total, 0), locale)}</span>
              </h2>
            )}
            {orderHead && (
              <h2 className="trip-h">
                <span>{c.order} {orderHead} · {parts.length} {plural(locale, parts.length, c.items)}</span>
                <span className="nowrap">{money(parts.filter(alive).reduce((sum, o) => sum + o.total, 0), locale)}</span>
              </h2>
            )}
            {orderHead && mixed && <p className="warn" role="status">{c.partial}</p>}
            <article className={b.trip || b.order ? "trip part" : "trip"}>
              <div>
                <span className={`st ${state === "done" || state === "confirmed" ? "ok" : state === "sent" ? "pd" : "dr"}`}>{state === "confirmed" || state === "declined" ? t.extra[state] : s[state]}</span>
                {b.status === "confirmed" && <span className={`st ${b.pay === "paid" ? "ok" : "pd"}`} style={{ marginLeft: 8 }}>{b.pay === "paid" ? c.paid : c.awaiting}</span>}
                <h2><Link href={href(locale, listingPath(l.id))}>{l.title[locale]}</Link></h2>
                {b.status === "cancelled" && !!b.refund && <p className="mute" style={{ margin: "0 0 4px" }}>{FIN2[locale].refund}: <b>{money(b.refund, locale)}</b> · {b.refundStatus === "done" ? FIN2[locale].refundDone : FIN2[locale].refundDue}</p>}
                <p className="mute">{formatDate(b.date, locale)} · {getListing(b.listingId)?.cat === "rent" ? `${t.extra.qty}: ${b.travellers}` : `${b.travellers} ${plural(locale, b.travellers, t.pl.traveller)}`} · {b.code}</p>
              </div>
              <div className="trip-end">
                <b>{money(b.total, locale)}</b>
                {state === "confirmed" && b.pay !== "paid" && <button className="btn sm" onClick={() => openPay(b)}>{PAY[locale].pay}</button>}
                {(state === "sent" || state === "confirmed") && <button className="btn ghost sm" onClick={() => setCancelling(b)}>{s.cancel}</button>}
                {state === "done" && (reviewed.has(b.code) ? <span className="mute">{s.reviewed}</span>
                  : <button className="btn sm" onClick={() => openReview(b)}>{s.review}</button>)}
              </div>
            </article>
            </Fragment>
          );
        })}
      </div>

      <Modal open={!!paying} onClose={closePay} labelledBy="pq">
        {paid ? (
          <div className="ok-box">
            <div className="ok"><svg width="28" height="28" viewBox="0 0 20 20" fill="var(--ok)"><path d="M8 14.2 3.8 10l1.4-1.4L8 11.4l6.8-6.8 1.4 1.4z" /></svg></div>
            <h2 id="pq" style={{ fontSize: 22 }}>{PAY[locale].done}</h2>
            <p className="mute">{PAY[locale].doneP}</p>
            <button className="btn" style={{ width: "100%", marginTop: 12 }} onClick={closePay}>{PAY[locale].close}</button>
          </div>
        ) : (
          <form onSubmit={submitPay} className="mform" noValidate>
            <h2 id="pq" style={{ fontSize: 22 }}>{PAY[locale].title}</h2>
            <p className="mute" style={{ margin: 0 }}>{paying && getListing(paying.listingId)?.title[locale]} · <b>{paying && money(paying.total, locale)}</b></p>
            <p className="proto">{PAY[locale].demo}</p>
            <label className="in"><span>{PAY[locale].number}</span>
              <input inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" value={card.number} onChange={(e) => { setCard({ ...card, number: fmtNumber(e.target.value) }); setCardErr(null); }} /></label>
            <div className="mrow" style={{ gap: 12 }}>
              <label className="in" style={{ flex: 1 }}><span>{PAY[locale].expiry}</span>
                <input inputMode="numeric" autoComplete="cc-exp" placeholder="MM / YY" value={card.expiry} onChange={(e) => { setCard({ ...card, expiry: fmtExpiry(e.target.value) }); setCardErr(null); }} /></label>
              <label className="in" style={{ flex: 1 }}><span>{PAY[locale].cvc}</span>
                <input inputMode="numeric" autoComplete="cc-csc" placeholder="123" maxLength={4} value={card.cvc} onChange={(e) => { setCard({ ...card, cvc: e.target.value.replace(/\D/g, "") }); setCardErr(null); }} /></label>
            </div>
            <label className="in"><span>{PAY[locale].holder}</span>
              <input autoComplete="cc-name" value={card.holder} onChange={(e) => { setCard({ ...card, holder: e.target.value }); setCardErr(null); }} /></label>
            {cardErr && <p className="warn" role="alert">{cardErr === "bad" ? PAY[locale].bad : PAY[locale].declined}</p>}
            <div className="mrow">
              <button type="button" className="btn ghost" onClick={() => { setCard({ ...card, number: "4242 4242 4242 4242", expiry: "12 / 34", cvc: "123", holder: card.holder || "Test Traveller" }); setCardErr(null); }}>{PAY[locale].test}</button>
              <button className="btn">{PAY[locale].submit} {paying && money(paying.total, locale)}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!cancelling} onClose={closeCancel} labelledBy="cq">
        <h2 id="cq" style={{ fontSize: 22 }}>{s.cancelQ}</h2>
        <p className="mute">{cancelling && getListing(cancelling.listingId)?.title[locale]}</p>
        {cancelling?.pay === "paid" && (() => {
          const pct = refundPercent(cancelling.cancelRule, daysLeft(cancelling.date));
          const amount = Math.round((cancelling.total * pct) / 100);
          return <p className={amount ? "" : "warn"} role="status">{amount ? `${FIN2[locale].refundNow}: ${money(amount, locale)} (${pct}%)` : FIN2[locale].refundNone}</p>;
        })()}
        <div className="mrow">
          <button className="btn ghost" onClick={closeCancel}>{s.keep}</button>
          <button className="btn dark" onClick={confirmCancel}>{s.cancel}</button>
        </div>
      </Modal>

      <Modal open={!!reviewing} onClose={closeReview} labelledBy="rq">
        <form onSubmit={publish} className="mform">
          <h2 id="rq" style={{ fontSize: 22 }}>{s.review}</h2>
          <p className="mute" style={{ margin: 0 }}>{reviewing && getListing(reviewing.listingId)?.title[locale]}</p>
          <fieldset className="fs stars"><legend>{s.rating}</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} aria-label={`${s.rating}: ${n}`} aria-pressed={n === rating} className={n <= rating ? "on" : ""} onClick={() => setRating(n)}>★</button>
            ))}
          </fieldset>
          <label className="in" data-err={tried && text.trim().length < 10}><span>{s.reviewText}</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} />
            {tried && text.trim().length < 10 && <span className="err">{s.reviewShort}</span>}</label>
          <div className="mrow">
            <button type="button" className="btn ghost" onClick={closeReview}>{t.modal.close}</button>
            <button className="btn">{s.publish}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
