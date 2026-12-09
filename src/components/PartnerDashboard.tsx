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
import { fill, href, money, formatDate } from "@/i18n";
import { deletePartnerListing, getListing, getPartnerListings, isPic, getRequests, setPartnerStatus } from "@/lib/api";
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

export function PartnerDashboard() {
  const { locale, t, user, ready, signIn } = useApp();
  const p = t.partner;
  const [mine, setMine] = useState<PartnerListing[]>([]);
  const [tab, setTab] = useState<"overview" | "requests" | "offers" | "calendar" | "money">("overview");
  const [waiting, setWaiting] = useState(0);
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
    getPartnerListings().then(setMine);
    getRequests().then((r) => setWaiting(r.bookings.filter((b) => b.status === "sent").length));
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

  const max = Math.max(...MONTHLY.map((m) => m[1]));
  const fmtDate = (s: string) => formatDate(s, locale, "short");
  const own = [getListing("song-kul-nomads")!, getListing("shyrdak-workshop")!];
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
                <div className="kpi"><span>{p.kBookings}</span><b>38</b><span className="up">{p.kUp}</span></div>
                <div className="kpi"><span>{p.kGross}</span><b>{money(9120, locale)}</b><span>38 × {money(240, locale)}</span></div>
                <div className="kpi"><span>{p.kPayout}</span><b>{money(8026, locale)}</b><span>{p.kPayoutSub}</span></div>
                <div className="kpi"><span>{p.kRating}</span><b>4.9 ★</b><span>{p.kRatingSub}</span><span>{p.kReply}: 1:40</span></div>
              </div>
              <div className="panel chart pt-chart"><h3>{p.chart}</h3>
                <div className="bars">{MONTHLY.map(([m, v]) => <div key={m}><span className="trk"><i style={{ height: `${(v / max) * 100}%` }}><b>{v}</b></i></span><span className="mute">{t.months[m]}</span></div>)}</div>
              </div>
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
              <p className="note">{t.common.sample}</p>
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
              </div>
              <div className="panel">
                <h3>{p.verification}</h3>
                <ul className="ver">
                  <li><span>{p.vOwner}</span><span className="st ok">{p.sVerified}</span></li>
                  <li><span>{p.vBiz}</span><span className="st ok">{p.sVerified}</span></li>
                  <li><span>{p.vLicence}</span><span className="st ok">{p.sChecked}</span></li>
                  <li><span>{p.vInsurance}</span><span className="st pd">{p.sReview}</span></li>
                </ul>
              </div>
            </section>
          )}

          {tab === "calendar" && (
            <section className="adm-sec">
              <Availability offers={[...mine.filter((m) => m.status !== "draft").map((m) => ({ id: m.id, title: (locale !== "en" && m.titleRu) || m.titleEn })), ...own.map((l) => ({ id: l.id, title: l.title[locale] }))].reverse()} />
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
