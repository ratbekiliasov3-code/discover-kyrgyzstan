"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { Scene } from "./Scene";
import { DEMO_PARTNER } from "./AuthForm";
import { fill, href, money, plural } from "@/i18n";
import { getListing, getPartnerListings } from "@/lib/api";
import { storage } from "@/lib/storage";
import type { PartnerListing } from "@/lib/types";

// SAMPLE dashboard figures for the prototype.
const BOOKINGS: [string, string, string, string, number, number, "paid" | "pending"][] = [
  ["Laura M.", "DE", "song-kul-nomads", "2027-06-14", 2, 480, "paid"],
  ["Kenji S.", "JP", "song-kul-nomads", "2027-06-21", 1, 240, "paid"],
  ["Amira H.", "AE", "song-kul-nomads", "2027-06-28", 4, 960, "pending"],
  ["Tom R.", "GB", "shyrdak-workshop", "2027-07-05", 3, 75, "paid"],
  ["Chen W.", "CN", "song-kul-nomads", "2027-07-12", 2, 480, "pending"],
];
const MONTHLY: [number, number][] = [[6, 22], [7, 41], [8, 36], [9, 19], [10, 34], [11, 38]];
const rnd = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function PartnerDashboard() {
  const { locale, t, user, ready, signIn } = useApp();
  const p = t.partner;
  const [closed, setClosed] = useState<Set<number>>(new Set([6, 13]));
  const [mine, setMine] = useState<PartnerListing[]>([]);

  useEffect(() => {
    setClosed(new Set(storage.get<number[]>("dk-closed", [6, 13])));
    getPartnerListings().then(setMine);
  }, []);

  if (!ready) return <div className="wrap band" style={{ minHeight: "60vh" }} />;
  if (!user || user.role !== "partner") {
    return (
      <div className="wrap band">
        <div className="guard">
          <h1 className="page-h">{p.guardH}</h1>
          <p className="lead mute">{p.guardP}</p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
            <Link className="btn" href={href(locale, "/login?next=" + encodeURIComponent(href(locale, "/partner")))}>{t.nav.login}</Link>
            <Link className="btn ghost" href={href(locale, "/register?role=partner")}>{t.home.bizBtn}</Link>
            <button className="btn ghost" onClick={() => signIn(DEMO_PARTNER)}>{p.demo}</button>
          </div>
        </div>
      </div>
    );
  }

  const toggleDay = (d: number) => {
    const next = new Set(closed);
    if (next.has(d)) next.delete(d); else next.add(d);
    setClosed(next);
    storage.set("dk-closed", [...next]);
  };
  const max = Math.max(...MONTHLY.map((m) => m[1]));
  const offset = (new Date(2027, 5, 1).getDay() + 6) % 7;
  const r = rnd(5);
  const seats = Array.from({ length: 30 }, () => Math.max(0, Math.round(10 - r() * 9)));
  const fmtDate = (s: string) => new Date(s + "T12:00").toLocaleDateString(locale === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  const own = [getListing("song-kul-nomads")!, getListing("shyrdak-workshop")!];
  const statusLabel = { live: p.live, review: p.review, draft: p.draft };

  return (
    <div className="wrap band" style={{ paddingTop: 28 }}>
      <div className="sh">
        <div><p className="mute" style={{ margin: "0 0 6px" }}>{p.sub} · {user.business || user.name}</p><h1 className="page-h">{p.title}</h1></div>
        <Link className="btn" href={href(locale, "/partner/new")}>+ {p.add}</Link>
      </div>
      <div className="kpis">
        <div className="kpi"><span>{p.kBookings}</span><b>38</b><span className="up">{p.kUp}</span></div>
        <div className="kpi"><span>{p.kGross}</span><b>{money(9120, locale)}</b><span>38 × $240</span></div>
        <div className="kpi"><span>{p.kPayout}</span><b>{money(8026, locale)}</b><span>{p.kPayoutSub}</span></div>
        <div className="kpi"><span>{p.kRating}</span><b>4.9 ★</b><span>{p.kRatingSub}</span></div>
        <div className="kpi"><span>{p.kReply}</span><b>1:40</b><span>{p.kReplySub}</span></div>
      </div>

      <div className="dash">
        <div className="panel"><h3>{p.chart}</h3>
          <div className="bars">{MONTHLY.map(([m, v]) => <div key={m}><b>{v}</b><i style={{ height: `${(v / max) * 150}px` }} /><span className="mute">{t.months[m]}</span></div>)}</div>
        </div>
        <div className="panel"><h3>{p.avail}</h3><p className="mute" style={{ margin: "4px 0 0", fontSize: 14 }}>{p.availSub}</p>
          <div className="cal">
            {p.weekdays.map((d) => <span key={d} className="wd">{d}</span>)}
            {Array.from({ length: offset }, (_, i) => <span key={"e" + i} />)}
            {seats.map((s, i) => {
              const d = i + 1, off = closed.has(d);
              return (
                <button key={d} className={off ? "off" : s <= 3 ? "low" : ""} onClick={() => toggleDay(d)} aria-pressed={off}
                  aria-label={`${d} ${t.months[5]}: ${off ? p.closed : fill(p.seatsLeft, { n: s, w: plural(locale, s, t.pl.seat) })}`}>
                  {d}<small>{off ? p.closed : fill(p.seatsLeft, { n: s, w: plural(locale, s, t.pl.seat) })}</small>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="dash">
        <div className="panel"><h3>{p.upcoming}</h3>
          <div className="scroll"><table className="stack">
            <thead><tr><th>{p.cols.guest}</th><th>{p.cols.offer}</th><th>{p.cols.date}</th><th className="num">{p.cols.guests}</th><th className="num">{p.cols.amount}</th><th>{p.cols.status}</th></tr></thead>
            <tbody>{BOOKINGS.map((b, i) => (
              <tr key={i}>
                <td data-l={p.cols.guest}><b>{b[0]}</b> <span className="mute">{b[1]}</span></td>
                <td data-l={p.cols.offer}>{getListing(b[2])?.title[locale]}</td>
                <td data-l={p.cols.date} className="nowrap">{fmtDate(b[3])}</td>
                <td data-l={p.cols.guests} className="num">{b[4]}</td>
                <td data-l={p.cols.amount} className="num">{money(b[5], locale)}</td>
                <td data-l={p.cols.status}><span className={`st ${b[6] === "paid" ? "ok" : "pd"}`}>{b[6] === "paid" ? p.paid : p.pending}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
        <div className="panel">
          <h3>{p.myListings}</h3>
          <div className="mylist">
            {mine.map((m) => (
              <div className="myl" key={m.id}>
                <div className="ph"><Scene o={{ k: m.cat === "stay" ? "lake" : "peaks", it: m.cat === "stay" ? "yurt" : "", t: "day", s: m.titleEn.length + 3 }} w={160} h={120} /></div>
                <div><b>{locale === "ru" && m.titleRu ? m.titleRu : m.titleEn}</b><span className="mute" style={{ fontSize: 14 }}>{t.cats[m.cat]} · {money(m.price, locale)} {t.units[m.unit]}</span></div>
                <span className={`st ${m.status === "review" ? "rv-s" : m.status === "live" ? "ok" : "dr"}`}>{statusLabel[m.status]}</span>
              </div>
            ))}
            {own.map((l) => (
              <div className="myl" key={l.id}>
                <Link className="ph" href={href(locale, `/listing/${l.id}`)} aria-label={l.title[locale]}><Scene o={l.sc} w={160} h={120} /></Link>
                <div><b>{l.title[locale]}</b><span className="mute" style={{ fontSize: 14 }}>{t.cats[l.cat]} · {money(l.price, locale)} {t.units[l.unit]}</span></div>
                <span className="st ok">{p.live}</span>
              </div>
            ))}
          </div>
          <h3 style={{ marginTop: 22 }}>{p.verification}</h3>
          <ul className="ver">
            <li><span>{p.vOwner}</span><span className="st ok">{p.sVerified}</span></li>
            <li><span>{p.vBiz}</span><span className="st ok">{p.sVerified}</span></li>
            <li><span>{p.vLicence}</span><span className="st ok">{p.sChecked}</span></li>
            <li><span>{p.vInsurance}</span><span className="st pd">{p.sReview}</span></li>
          </ul>
          <h3 style={{ marginTop: 22 }}>{p.payoutsH}</h3>
          <p className="mute" style={{ margin: "6px 0 0", fontSize: 15 }}>{p.payoutsP}</p>
        </div>
      </div>
      <p className="note">{t.common.sample}</p>
    </div>
  );
}
