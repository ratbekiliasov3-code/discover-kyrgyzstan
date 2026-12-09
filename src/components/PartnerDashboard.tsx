"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "./Providers";
import { DEMO_PARTNER } from "./AuthForm";
import { hasSupabase } from "@/lib/supabase";
import { Modal } from "./Modal";
import { Requests } from "./Requests";
import { Finance } from "./Finance";
import { PUB } from "@/i18n/pub";
import { PTAB } from "@/i18n/ptab";
import { Availability } from "./Availability";
import { Gallery } from "./Gallery";
import { fill, href, listingPath, money, formatDate } from "@/i18n";
import { FIN } from "@/i18n/fin";
import { FIN2 } from "@/i18n/final";
import { sums } from "@/lib/finance";
import { deletePartnerListing, getListing, getPartnerListings, getReviewsFor, isPic, getRequests, setPartnerStatus } from "@/lib/api";
import type { Booking, PartnerListing, Review } from "@/lib/types";

export function PartnerDashboard() {
  const { locale, t, user, ready, signIn } = useApp();
  const p = t.partner;
  const [mine, setMine] = useState<PartnerListing[]>([]);
  const [tab, setTab] = useState<"overview" | "requests" | "offers" | "calendar" | "money">("overview");
  const [waiting, setWaiting] = useState(0);
  const [bk, setBk] = useState<Booking[]>([]);
  const [revs, setRevs] = useState<Review[]>([]);
  const pt = PTAB[locale];

  const [removing, setRemoving] = useState<PartnerListing | null>(null);
  const [viewing, setViewing] = useState<PartnerListing | null>(null);
  const closeView = useCallback(() => setViewing(null), []);
  const pics = (m: PartnerListing) => m.photos.filter(isPic);
  const setStatus = async (m: PartnerListing, status: PartnerListing["status"]) => {
    await setPartnerStatus(m.id, status, user!.business || user!.name);
    setMine(await getPartnerListings());
  };
  const closeRemove = useCallback(() => setRemoving(null), []);
  const remove = async () => {
    await deletePartnerListing(removing!.id);
    setRemoving(null);
    setMine(await getPartnerListings());
  };

  useEffect(() => {
    getPartnerListings().then((l) => { setMine(l); getReviewsFor(l.filter((m) => m.status === "live").map((m) => m.id)).then(setRevs); });
    getRequests().then((r) => { setBk(r.bookings); setWaiting(r.bookings.filter((b) => b.status === "sent").length); });
  }, [user]);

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
            {!hasSupabase && <button className="btn ghost" onClick={() => signIn(DEMO_PARTNER)}>{p.demo}</button>}
          </div>
        </div>
      </div>
    );
  }

  // real figures from this partner's bookings
  const f2 = FIN2[locale], fin = FIN[locale];
  const st = sums(bk);
  const now = new Date();
  const monthly: [number, number][] = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const n = bk.filter((b) => b.status !== "declined" && b.status !== "cancelled" && new Date(b.date + "T12:00").getFullYear() === d.getFullYear() && new Date(b.date + "T12:00").getMonth() === d.getMonth()).length;
    return [d.getMonth(), n];
  });
  const max = Math.max(1, ...monthly.map((m) => m[1]));
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const upcoming = bk.filter((b) => (b.status === "confirmed" || b.status === "sent") && b.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
  const rating = revs.length ? revs.reduce((n, r) => n + r.rating, 0) / revs.length : 0;
  const fmtDate = (s: string) => formatDate(s, locale, "short");
  const statusLabel = PUB[locale].status;

  const TABS: [typeof tab, string, number][] = [
    ["overview", pt.overview, 0], ["requests", pt.requests, waiting], ["offers", pt.offers, 0], ["calendar", pt.calendar, 0], ["money", pt.money, 0],
  ];

  return (
    <div className="wrap band adm-page">
      <header className="adm-head pt-top">
        <div><p className="mute" style={{ margin: "0 0 6px" }}>{p.sub} · {user.business || user.name}</p><h1 className="page-h">{p.title}</h1></div>
        <Link className="btn" href={href(locale, "/partner/new")}>+ {p.add}</Link>
      </header>
      <div className="adm">
        <nav className="adm-nav" aria-label={pt.nav}>
          {TABS.map(([id, label, n]) => (
            <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
              <span>{label}</span>{n > 0 && <span className="adm-n hot">{n}</span>}
            </button>
          ))}
        </nav>

        <div className="adm-main">
          {tab === "overview" && (
            <section className="adm-sec">
              <div className={"pt-wait" + (waiting ? " on" : "")}>
                <div><b>{pt.wait}</b><span>{waiting ? fill(pt.waitN, { n: waiting }) : pt.none}</span></div>
                {waiting > 0 && <button className="btn" onClick={() => setTab("requests")}>{pt.open}</button>}
              </div>
              <div className="kpis">
                <div className="kpi"><span>{p.kBookings}</span><b>{bk.filter((b) => b.status !== "declined" && b.status !== "cancelled").length}</b><span>{fin.confirmed}: {st.sold.length} · {fin.waiting}: {waiting}</span></div>
                <div className="kpi"><span>{p.kGross}</span><b>{money(st.gross, locale)}</b><span>{st.sold.length ? `${st.sold.length} × ${money(Math.round(st.gross / st.sold.length), locale)}` : "—"}</span></div>
                <div className="kpi"><span>{p.kPayout}</span><b>{money(st.partner, locale)}</b><span>{fin.open}: {money(st.partnerOpen, locale)}</span></div>
                <div className="kpi"><span>{f2.myRating}</span><b>{revs.length ? `${rating.toFixed(1)} ★` : "—"}</b><span>{revs.length ? `${revs.length} ${f2.reviewsN}` : f2.noRatingYet}</span></div>
              </div>
              <div className="panel chart pt-chart"><h3>{f2.month}</h3>
                <div className="bars">{monthly.map(([m, v], i) => <div key={i}><span className="trk"><i style={{ height: `${Math.max(4, (v / max) * 100)}%` }}><b>{v}</b></i></span><span className="mute">{t.months[m]}</span></div>)}</div>
              </div>
              <div className="panel"><h3>{p.upcoming}</h3>
                <div className="scroll"><table className="stack">
                  <thead><tr><th>{p.cols.guest}</th><th>{p.cols.offer}</th><th>{p.cols.date}</th><th className="num">{p.cols.guests}</th><th className="num">{p.cols.amount}</th><th>{p.cols.status}</th></tr></thead>
                  <tbody>{upcoming.map((b) => (
                    <tr key={b.code}>
                      <td data-l={p.cols.guest}><b>{b.name || b.email || "—"}</b></td>
                      <td data-l={p.cols.offer}>{getListing(b.listingId)?.title[locale] ?? b.listingId}</td>
                      <td data-l={p.cols.date} className="nowrap">{fmtDate(b.date)}</td>
                      <td data-l={p.cols.guests} className="num">{b.travellers}</td>
                      <td data-l={p.cols.amount} className="num">{money(b.total, locale)}</td>
                      <td data-l={p.cols.status}><span className={`st ${b.pay === "paid" ? "ok" : "pd"}`}>{b.pay === "paid" ? p.paid : p.pending}</span></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              </div>
              {!upcoming.length && <p className="mute">{f2.upcomingEmpty}</p>}
            </section>
          )}

          {tab === "requests" && <section className="adm-sec"><Requests onCount={setWaiting} /></section>}

          {tab === "offers" && (
            <section className="adm-sec">
              <div className="panel">
                <h3>{p.myListings}</h3>
                <div className="mylist">
                  {mine.map((m) => (
                    <div className="myl" key={m.id}>
                      <div><b>{locale !== "en" && m.titleRu ? m.titleRu : m.titleEn}</b><span className="mute" style={{ fontSize: 14 }}>{t.cats[m.cat]} · {money(m.price, locale)} {t.units[m.unit]}</span></div>
                      <span className={`st ${m.status === "review" ? "rv-s" : m.status === "live" ? "ok" : "dr"}`}>{statusLabel[m.status]}</span>
                      {m.status === "rejected" && m.reason && <p className="warn" role="status" style={{ gridColumn: "1/-1", margin: 0 }}>{PUB[locale].reasonIs}: {m.reason}</p>}
                      <div className="myl-act">
                        {pics(m).length > 0 && (
                          <button className="myl-ph" onClick={() => setViewing(m)} aria-label={t.extra.photos}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={pics(m)[0]} alt="" /><span>{pics(m).length}</span>
                          </button>
                        )}
                        {(m.status === "live" || m.status === "paused") && (
                          <button className="btn ghost sm" onClick={() => setStatus(m, m.status === "live" ? "paused" : "live")}>{m.status === "live" ? PUB[locale].pause : PUB[locale].resume}</button>
                        )}
                        {m.status !== "archive" && m.status !== "review" && <button className="btn ghost sm" onClick={() => setStatus(m, "archive")}>{PUB[locale].archive}</button>}
                        {m.status === "archive" && <button className="btn ghost sm" onClick={() => setStatus(m, "draft")}>{PUB[locale].restore}</button>}
                        {m.status === "live" && <Link className="btn ghost sm" href={href(locale, listingPath(m.id))}>{t.extra.open}</Link>}
                        <Link className="btn ghost sm" href={href(locale, `/partner/new?edit=${m.id}`)}>{t.trips.edit}</Link>
                        <button className="btn ghost sm" onClick={() => setRemoving(m)}>{t.trips.remove}</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="panel">
                <h3>{p.verification}</h3>
                <ul className="ver">
                  <li><span>{f2.verState}</span><span className={`st ${user.verified ? "ok" : "pd"}`}>{user.verified ? f2.verYes : f2.verNo}</span></li>
                </ul>
              </div>
            </section>
          )}

          {tab === "calendar" && (
            <section className="adm-sec">
              <Availability offers={[...mine.filter((m) => m.status !== "draft").map((m) => ({ id: m.id, title: (locale !== "en" && m.titleRu) || m.titleEn }))].reverse()} />
            </section>
          )}

          {tab === "money" && (
            <section className="adm-sec">
              <Finance />
              <div className="panel">
                <h3>{p.payoutsH}</h3>
                <p className="mute" style={{ margin: "6px 0 0", fontSize: 15 }}>{p.payoutsP}</p>
              </div>
            </section>
          )}
        </div>
      </div>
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
