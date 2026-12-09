"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "./Providers";
import { formatDate, money, plural } from "@/i18n";
import { CART } from "@/i18n/cart";
import { OFFER } from "@/i18n/offer";
import { answerBooking, getListing, getRequests, replyMessage } from "@/lib/api";
import type { Booking, Message } from "@/lib/types";

/** Booking requests and questions from travellers. */
export function Requests({ onCount }: { onCount?: (n: number) => void }) {
  const { locale, t } = useApp();
  const x = t.extra;
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = useCallback(() => getRequests().then((r) => { setBookings(r.bookings); setMessages(r.messages); onCount?.(r.bookings.filter((b) => b.status === "sent").length); }), [onCount]);
  useEffect(() => { load(); }, [load]);

  const threads = new Map<string, Message[]>();
  messages.forEach((m) => { const k = `${m.listingId}|${m.email}`; threads.set(k, [...(threads.get(k) ?? []), m]); });

  const [full, setFull] = useState(false);
  const answer = async (code: string, status: "confirmed" | "declined") => {
    setFull(false);
    try { await answerBooking(code, status); } catch { setFull(true); }
    load();
  };
  const reply = async (e: React.FormEvent, key: string) => {
    e.preventDefault();
    const text = drafts[key]?.trim();
    if (!text) return;
    const [listingId, email] = key.split("|");
    try { await replyMessage(listingId, email, text); } catch { return; }
    setDrafts((d) => ({ ...d, [key]: "" }));
    load();
  };

  return (
    <div className="panel reqs">
      <h3>{x.requests}</h3>
      {!bookings.length && !threads.size && <p className="mute">{x.noRequests}</p>}
      {full && <p className="warn" role="alert">{OFFER[locale].full}</p>}
      {bookings.map((b) => (
        <div className="req" key={b.code}>
          <div>
            <b>{getListing(b.listingId)?.title[locale]}</b>
            <span className="mute">{b.name || x.guest} · {formatDate(b.date, locale)} · {getListing(b.listingId)?.cat === "rent" ? `${t.extra.qty}: ${b.travellers}` : `${b.travellers} ${plural(locale, b.travellers, t.pl.traveller)}`} · {money(b.total, locale)}</span>
          </div>
          {b.status === "sent" ? (
            <div className="req-act">
              <button className="btn sm" onClick={() => answer(b.code, "confirmed")}>{x.confirm}</button>
              <button className="btn ghost sm" onClick={() => answer(b.code, "declined")}>{x.decline}</button>
            </div>
          ) : <span className={`st ${b.status === "confirmed" ? "ok" : "dr"}`}>{b.status === "cancelled" ? t.trips.cancelled : x[b.status]}</span>}
          {b.status === "confirmed" && <span className={`st ${b.pay === "paid" ? "ok" : "pd"}`}>{b.pay === "paid" ? CART[locale].paid : CART[locale].awaiting}</span>}
        </div>
      ))}
      {[...threads].map(([key, list]) => (
        <div className="thread" key={key}>
          <b>{getListing(list[0].listingId)?.title[locale]}</b> <span className="mute">{list[0].email || x.guest}</span>
          <ul className="msgs">{list.map((m) => <li key={m.createdAt} className={m.fromHost ? "host-m" : ""}>{m.text}</li>)}</ul>
          <form onSubmit={(e) => reply(e, key)}>
            <label className="in"><span className="sr">{x.reply}</span>
              <input value={drafts[key] ?? ""} placeholder={x.reply} onChange={(e) => setDrafts((d) => ({ ...d, [key]: e.target.value }))} /></label>
            <button className="btn sm">{t.trips.send}</button>
          </form>
        </div>
      ))}
    </div>
  );
}
