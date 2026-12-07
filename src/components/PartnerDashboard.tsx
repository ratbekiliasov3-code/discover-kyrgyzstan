"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "./Providers";
import { DEMO_PARTNER } from "./AuthForm";
import { Modal } from "./Modal";
import { Requests } from "./Requests";
import { Gallery } from "./Gallery";
import { fill, href, money, plural, formatDate } from "@/i18n";
import { deletePartnerListing, getListing, getPartnerListings, setPartnerStatus } from "@/lib/api";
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

  const [removing, setRemoving] = useState<PartnerListing | null>(null);
  const [viewing, setViewing] = useState<PartnerListing | null>(null);
  const closeView = useCallback(() => setViewing(null), []);
  const pics = (m: PartnerListing) => m.photos.filter((x) => x.startsWith("data:"));
  const publish = async (m: PartnerListing) => {
    await setPartnerStatus(m.id, m.status === "live" ? "review" : "live", user!.business || user!.name);
    setMine(await getPartnerListings());
  };
  const closeRemove = useCallback(() => setRemoving(null), []);
  const remove = async () => {
    await deletePartnerListing(removing!.id);
    setRemoving(null);
    setMine(await getPartnerListings());
  };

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
  const fmtDate = (s: string) => formatDate(s, locale, "short");
  const own = [getListing("song-kul-nomads")!, getListing("shyrdak-workshop")!];
  const statusLabel = { live: p.live, review: p.review, draft: p.draft };

  return (
    <div className="wrap band" style={{ paddingTop: 28 }}>
      <div className="sh">
        <div><p className="mute" style={{ margin: "0 0 6px" }}>{p.sub} · {user.business || user.name}</p><h1 className="page-h">{p.title}</h1></div>
        <Link className="btn" href={href(locale, "/partner/new")}>+ {p.add}</Link>
      </div>
      <Requests />
      <div className="kpis">
        <div className="kpi"><span>{p.kBookings}</span><b>38</b><span className="up">{p.kUp}</span></div>
        <div className="kpi"><span>{p.kGross}</span><b>{money(9120, locale)}</b><span>38 × {money(240, locale)}</span></div>
        <div className="kpi"><span>{p.kPayout}</span><b>{money(8026, locale)}</b><span>{p.kPayoutSub}</span></div>
        <div className="kpi"><span>{p.kRating}</span><b>4.9 ★</b><span>{p.kRatingSub}</span></div>
        <div className="kpi"><span>{p.kReply}</span><b>1:40</b><span>{p.kReplySub}</span></div>
      </div>

      <div className="dash">
        <div className="panel chart"><h3>{p.chart}</h3>
          <div className="bars">{MONTHLY.map(([m, v]) => <div key={m}><span className="trk"><i style={{ height: `${(v / max) * 100}%` }}><b>{v}</b></i></span><span className="mute">{t.months[m]}</span></div>)}</div>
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
                <div><b>{locale !== "en" && m.titleRu ? m.titleRu : m.titleEn}</b><span className="mute" style={{ fontSize: 14 }}>{t.cats[m.cat]} · {money(m.price, locale)} {t.units[m.unit]}</span></div>
                <span className={`st ${m.status === "review" ? "rv-s" : m.status === "live" ? "ok" : "dr"}`}>{statusLabel[m.status]}</span>
                <div className="myl-act">
                  {pics(m).length > 0 && (
                    <button className="myl-ph" onClick={() => setViewing(m)} aria-label={t.extra.photos}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pics(m)[0]} alt="" /><span>{pics(m).length}</span>
                    </button>
                  )}
                  {m.status !== "draft" && (
                    <button className={m.status === "live" ? "btn ghost sm" : "btn sm"} onClick={() => publish(m)}>{m.status === "live" ? t.extra.unpublish : t.extra.publish}</button>
                  )}
                  {m.status === "live" && <Link className="btn ghost sm" href={href(locale, `/offer?id=${m.id}`)}>{t.extra.open}</Link>}
                  <Link className="btn ghost sm" href={href(locale, `/partner/new?edit=${m.id}`)}>{t.trips.edit}</Link>
                  <button className="btn ghost sm" onClick={() => setRemoving(m)}>{t.trips.remove}</button>
                </div>
              </div>
            ))}
            {own.map((l) => (
              <div className="myl" key={l.id}>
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
      <Modal open={!!viewing} onClose={closeView} labelledBy="vq">
        {viewing && <>
          <h2 id="vq" style={{ fontSize: 22, marginBottom: 12 }}>{locale !== "en" && viewing.titleRu ? viewing.titleRu : viewing.titleEn}</h2>
          <Gallery key={viewing.id} photos={pics(viewing)} alt={t.extra.photos} />
          <p className="mute">{viewing.place} · {money(viewing.price, locale)} {t.units[viewing.unit]}</p>
          <button className="btn ghost" style={{ width: "100%" }} onClick={closeView}>{t.modal.close}</button>
        </>}
      </Modal>
      <Modal open={!!removing} onClose={closeRemove} labelledBy="dq">
        <h2 id="dq" style={{ fontSize: 22 }}>{t.trips.removeQ}</h2>
        <p className="mute">{removing && (locale !== "en" && removing.titleRu ? removing.titleRu : removing.titleEn)}</p>
        <div className="mrow">
          <button className="btn ghost" onClick={closeRemove}>{t.modal.close}</button>
          <button className="btn dark" onClick={remove}>{t.trips.remove}</button>
        </div>
      </Modal>
    </div>
  );
}
