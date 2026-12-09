"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "./Providers";
import { Gallery } from "./Gallery";
import { href, money } from "@/i18n";
import { SUPPORT } from "@/i18n/support";
import { CART } from "@/i18n/cart";
import { FIN } from "@/i18n/fin";
import { ADM } from "@/i18n/adm";
import { PUB } from "@/i18n/pub";
import { COMMISSION_RATE } from "@/lib/finance";
import { EVENTS, eventCounts } from "@/lib/analytics";
import { getCustomCats, getHomeTexts, getRates, getUsers, loadSettings, setCustomCats, setHomeTexts, setRates, type CustomCat, type Rates } from "@/lib/admin";
import { getListings, type Ask } from "@/lib/api";
import { Requests } from "./Requests";
import { hasSupabase } from "@/lib/supabase";
import { split, sums } from "@/lib/finance";
import { getAllListings, getListing, isPic, getRequests, loadAllReviews, loadSupport, loadUsers, markPaid, setPartnerStatus, setReviewHidden, setVerified, type AdminUser } from "@/lib/api";
import { deep } from "@/lib/fallback";
import type { Booking, Category, Locale, LStr, PartnerListing, Review } from "@/lib/types";

/** With Supabase only admin and moderator accounts get in. Without it (demo) the page stays open. */
export function Admin() {
  const { locale, user, ready } = useApp();
  if (!hasSupabase) return <AdminPanel />;
  const g = ADM[locale].gate;
  if (!ready) return <div className="wrap band" style={{ minHeight: "60vh" }}><p className="mute" role="status">{g.wait}</p></div>;
  if (!user?.staff) return (
    <div className="wrap band" style={{ minHeight: "60vh" }}>
      <h1 className="page-h">{g.h}</h1>
      <p className="mute">{g.p}</p>
      <p><Link className="btn" href={href(locale, "/login?next=" + encodeURIComponent(href(locale, "/admin")))}>{g.login}</Link></p>
    </div>
  );
  return <AdminPanel />;
}

function AdminPanel() {
  const { locale, t } = useApp();
  const x = t.more;
  const [list, setList] = useState<PartnerListing[] | null>(null);
  const [ticks, setTicks] = useState<Record<string, boolean[]>>({});
  const load = () => getAllListings().then(setList);
  useEffect(() => { load(); }, []);
  const [asks, setAsks] = useState<Ask[]>([]);
  useEffect(() => { loadSupport().then(setAsks); }, []);
  const [reviews, setReviews] = useState<Review[]>([]);
  useEffect(() => { loadAllReviews().then(setReviews); }, []);
  const s = SUPPORT[locale];
  const c = CART[locale];
  const f = FIN[locale];
  const [all, setAll] = useState<Booking[]>([]);
  const loadPay = () => getRequests().then((r) => setAll(r.bookings));
  const bookings = all.filter((b) => b.status === "confirmed");
  const st = sums(all);
  const byCat = Object.entries(st.sold.reduce<Record<string, number>>((m, b) => { const c = getListing(b.listingId)?.cat ?? "tour"; m[c] = (m[c] ?? 0) + b.total; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const topCat = byCat[0]?.[1] || 1;
  const download = () => {
    const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = all.map((b) => {
      const l = getListing(b.listingId), x = split(b);
      return [b.code, b.order ?? b.trip?.id ?? "", b.date, l?.title[locale] ?? b.listingId, l ? t.cats[l.cat] : "", b.name ?? "", b.email, b.travellers, b.total, `${Math.round((b.rate ?? 0.12) * 100)}%`, x.fee, x.partner, f.status[b.status], b.status === "confirmed" ? f.pay[b.pay === "paid" ? "paid" : "awaiting"] : ""];
    });
    // the BOM lets Excel read Cyrillic; the semicolon is its list separator in ru and ky settings
    const text = "\ufeff" + [f.csv, ...rows].map((r) => r.map(q).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    a.download = `discover-kyrgyzstan-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const unpaid = bookings.filter((b) => b.pay !== "paid");

  const a = ADM[locale], pb = PUB[locale];
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [users, setUsers] = useState<AdminUser[]>([]);
  const loadPeople = () => (hasSupabase ? loadUsers() : Promise.resolve(getUsers().map((u) => ({ ...u, id: u.email, verified: false, role2: u.role })))).then(setUsers);
  const [rates, setRatesState] = useState<Rates>({ cat: {}, host: {} });
  const [cats, setCats] = useState<CustomCat[]>([]);
  const [home, setHome] = useState<Record<string, string | undefined>>({});
  const [draftCat, setDraftCat] = useState({ en: "", ru: "", ky: "", base: "tour" as Category });
  const [savedMsg, setSavedMsg] = useState("");
  const [events, setEvents] = useState<Record<string, number>>({});
  useEffect(() => { setEvents(eventCounts()); loadPeople(); loadSettings().then(() => { setRatesState(getRates()); setCats(getCustomCats()); setHome(getHomeTexts()); }); }, []);
  const flash = (m: string) => { setSavedMsg(m); setTimeout(() => setSavedMsg(""), 2000); };
  const save = (p: Promise<void>) => p.then(() => flash(a.saved)).catch(() => flash(a.noRights));
  const [denied, setDenied] = useState(false);
  const set = async (m: PartnerListing, status: PartnerListing["status"], reason?: string) => {
    setDenied(false);
    try { await setPartnerStatus(m.id, status, m.host || "—", reason); } catch { setDenied(true); }
    load();
  };
  const hosts = [...new Set([...getListings().map((l) => l.host), ...(list ?? []).filter((m) => m.status === "live").map((m) => m.host || "—")])];
  const title = (m: PartnerListing) => (locale !== "en" && m.titleRu) || m.titleEn;
  const waiting = list?.filter((m) => m.status === "review") ?? [];
  const live = list?.filter((m) => m.status === "live") ?? [];
  const [tab, setTab] = useState<"overview" | "review" | "pay" | "rates" | "catalog" | "people">("overview");
  useEffect(() => { loadPay(); }, [tab]);
  const [find, setFind] = useState("");
  const TABS: [typeof tab, string, number][] = [
    ["overview", a.tabs.overview, 0], ["review", a.tabs.review, waiting.length], ["pay", a.tabs.pay, unpaid.length],
    ["rates", a.tabs.rates, 0], ["catalog", a.tabs.catalog, 0], ["people", a.tabs.people, users.length + asks.length],
  ];
  const shownHosts = hosts.filter((h) => h.toLowerCase().includes(find.trim().toLowerCase()));

  return (
    <div className="wrap band adm-page">
      <header className="adm-head">
        <h1 className="page-h">{a.tabs.title}</h1>
        <p className="mute">{x.adminSub}</p>
      </header>
      <div className="adm">
        <nav className="adm-nav" aria-label={x.admin}>
          {TABS.map(([id, label, n]) => (
            <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
              <span>{label}</span>
              {n > 0 && <span className={"adm-n" + (id === "review" || id === "pay" ? " hot" : "")}>{n}</span>}
            </button>
          ))}
        </nav>

        <div className="adm-main">
          {tab === "overview" && (
            <section className="adm-sec">
              <h2>{f.stats}</h2>
              <div className="kpis">
                <div className="kpi"><span>{f.bookings}</span><b>{all.length}</b><span>{f.confirmed}: {st.sold.length} · {f.waiting}: {all.filter((b) => b.status === "sent").length}</span></div>
                <div className="kpi"><span>{f.gmv}</span><b>{money(st.gross, locale)}</b><span>{f.avg}: {money(st.sold.length ? Math.round(st.gross / st.sold.length) : 0, locale)}</span></div>
                <div className="kpi"><span>{f.income}</span><b>{money(st.fee, locale)}</b><span>{f.incomeSub}: {money(st.feePaid, locale)}</span></div>
                <div className="kpi"><span>{f.lost}</span><b>{all.filter((b) => b.status === "declined" || b.status === "cancelled").length}</b></div>
              </div>
              <div className="adm-two">
                <div className="panel catbars"><h3>{f.byCat}</h3>
                  {!byCat.length && <p className="mute">—</p>}
                  {byCat.map(([cat, v]) => (
                    <div key={cat}><span>{t.catsPlural[cat as keyof typeof t.catsPlural]}</span><span className="trk"><i style={{ width: `${Math.max(4, (v / topCat) * 100)}%` }} /></span><b>{money(v, locale)}</b></div>
                  ))}
                </div>
                <div className="panel catbars"><h3>{a.events}</h3>
                  {EVENTS.map((e) => <div key={e}><span>{e}</span><span className="trk"><i style={{ width: `${((events[e] ?? 0) / Math.max(1, ...Object.values(events))) * 100}%` }} /></span><b>{events[e] ?? 0}</b></div>)}
                </div>
              </div>
              <p><button className="btn ghost sm" onClick={download} disabled={!all.length}>{f.export}</button> <span className="mute">{f.exportNote}</span></p>
            </section>
          )}

          {tab === "review" && (
            <section className="adm-sec">
              <h2>{x.queue}: {waiting.length}</h2>
              {denied && <p className="warn" role="alert">{a.noRights}</p>}
              {list && !waiting.length && <p className="mute">{x.none}</p>}
              {waiting.map((m) => {
                const done = ticks[m.id] ?? [];
                const docs = Object.values(m.docs).filter(Boolean);
                const photos = m.photos.filter(isPic);
                return (
                  <article className="panel adm-review" key={m.id}>
                    <div className="adm-review-top">
                      <div>
                        <h3>{title(m)}</h3>
                        <p className="mute">{t.cats[m.cat]} · {m.place} · {money(m.price, locale)} {t.units[m.unit]}</p>
                      </div>
                    </div>
                    {photos.length > 0 && <Gallery photos={photos} alt={title(m)} />}
                    <p>{(locale !== "en" && m.descRu) || m.descEn}</p>
                    <p><b>{x.docs}:</b> {docs.length ? docs.join(", ") : x.noDocs}</p>
                    <div className="adm-checks">
                      {x.checks.map((c, i) => (
                        <label className="tick" key={c}>
                          <input type="checkbox" checked={!!done[i]} onChange={(e) => { const next = [...done]; next[i] = e.target.checked; setTicks({ ...ticks, [m.id]: next }); }} />{c}
                        </label>
                      ))}
                    </div>
                    <div className="adm-decide">
                      <button className="btn" disabled={x.checks.some((_, i) => !done[i])} onClick={() => set(m, "live")}>{x.approve}</button>
                      <label className="in"><span>{a.reasonFor}</span>
                        <input value={reasons[m.id] ?? ""} placeholder={pb.reasonPh} onChange={(e) => setReasons({ ...reasons, [m.id]: e.target.value })} /></label>
                      <button className="btn ghost" disabled={!reasons[m.id]?.trim()} title={!reasons[m.id]?.trim() ? a.noReason : undefined} onClick={() => set(m, "rejected", reasons[m.id].trim())}>{pb.reject}</button>
                    </div>
                  </article>
                );
              })}
              <p><Link className="btn ghost sm" href={href(locale, "/partner/new?for=partner")}>{a.addFor}</Link></p>
              {live.length > 0 && <>
                <h2>{x.published}: {live.length}</h2>
                <div className="panel adm-list">
                  {live.map((m) => (
                    <div className="req" key={m.id}><div><b>{title(m)}</b><span className="mute">{m.place}</span></div>
                      <span className="req-act"><button className="btn ghost sm" onClick={() => set(m, "review")}>{t.extra.unpublish}</button><button className="btn ghost sm" onClick={() => set(m, "archive")}>{pb.archive}</button></span></div>
                  ))}
                </div>
              </>}
              {(list ?? []).some((m) => ["paused", "rejected", "archive"].includes(m.status)) && <>
                <h2>{a.others}</h2>
                <div className="panel adm-list">
                  {(list ?? []).filter((m) => ["paused", "rejected", "archive"].includes(m.status)).map((m) => (
                    <div className="req" key={m.id}>
                      <div><b>{title(m)}</b><span className="mute">{pb.status[m.status]}{m.reason ? ` · ${pb.reasonIs}: ${m.reason}` : ""}</span></div>
                      <button className="btn ghost sm" onClick={() => set(m, "review")}>{pb.restore}</button>
                    </div>
                  ))}
                </div>
              </>}
            </section>
          )}

          {tab === "pay" && (
            <section className="adm-sec">
              {hasSupabase && <Requests />}
              <h2>{c.payments}: {unpaid.length}</h2>
              <div className="panel adm-list">
                {!unpaid.length && <p className="mute">{c.noPayments}</p>}
                {unpaid.map((b) => (
                  <div className="req" key={b.code}>
                    <div><b>{getListing(b.listingId)?.title[locale]}</b><span className="mute">{b.name || b.email || "—"} · {b.code} · {money(b.total, locale)}</span></div>
                    <button className="btn ghost sm" onClick={async () => { await markPaid(b.code); loadPay(); }}>{c.markPaid}</button>
                  </div>
                ))}
              </div>
              {bookings.length > unpaid.length && <p className="mute">{c.paidCount}: {bookings.length - unpaid.length}</p>}
            </section>
          )}

          {tab === "rates" && (
            <section className="adm-sec">
              <h2>{a.rates}</h2>
              <p className="mute">{a.ratesSub}</p>
              <div className="adm-two">
                <div className="panel rates">
                  <h3>{a.cat}</h3>
                  {(["tour", "stay", "guide", "transfer", "exp", "rent"] as Category[]).map((c) => (
                    <label key={c}><span>{t.catsPlural[c]}</span>
                      <input type="number" min={0} max={50} step={0.5} placeholder={String(COMMISSION_RATE * 100)} value={rates.cat[c] !== undefined ? +(rates.cat[c]! * 100).toFixed(1) : ""}
                        onChange={(e) => { const cat = { ...rates.cat }; if (e.target.value === "") delete cat[c]; else cat[c] = Math.min(0.5, Math.max(0, +e.target.value / 100)); setRatesState({ ...rates, cat }); }} />%</label>
                  ))}
                </div>
                <div className="panel rates">
                  <h3>{a.host}</h3>
                  <input className="adm-find" type="search" value={find} placeholder={a.tabs.find} onChange={(e) => setFind(e.target.value)} />
                  <div className="rates-scroll">
                    {shownHosts.map((h) => (
                      <label key={h}><span>{h}</span>
                        <input type="number" min={0} max={50} step={0.5} placeholder={String(COMMISSION_RATE * 100)} value={rates.host[h] !== undefined ? +(rates.host[h] * 100).toFixed(1) : ""}
                          onChange={(e) => { const host = { ...rates.host }; if (e.target.value === "") delete host[h]; else host[h] = Math.min(0.5, Math.max(0, +e.target.value / 100)); setRatesState({ ...rates, host }); }} />%</label>
                    ))}
                  </div>
                </div>
              </div>
              <p className="adm-save"><button className="btn" onClick={() => save(setRates(rates))}>{a.save}</button>{savedMsg && <span role="status" className="mute">{savedMsg}</span>}</p>
            </section>
          )}

          {tab === "catalog" && (
            <section className="adm-sec">
              <h2>{a.cats}</h2>
              <p className="mute">{a.catsSub}</p>
              {cats.length > 0 && (
                <div className="panel adm-list">
                  {cats.map((c) => (
                    <div className="req" key={c.id}><div><b>{c.name[locale]}</b><span className="mute">{a.base2}: {t.cats[c.base]}</span></div>
                      <button className="btn ghost sm" onClick={() => { const next = cats.filter((x) => x.id !== c.id); setCats(next); save(setCustomCats(next)); }}>{a.remove}</button></div>
                  ))}
                </div>
              )}
              <form className="panel adm-form" onSubmit={(e) => {
                e.preventDefault();
                if (!draftCat.en.trim() && !draftCat.ru.trim()) return;
                const name = { en: draftCat.en.trim() || draftCat.ru.trim(), ru: draftCat.ru.trim() || draftCat.en.trim(), ky: draftCat.ky.trim() || draftCat.ru.trim() || draftCat.en.trim() };
                const next = [...cats, { id: "c" + Date.now().toString(36), name: deep<LStr>(name), base: draftCat.base }];
                setCats(next); save(setCustomCats(next)); setDraftCat({ en: "", ru: "", ky: "", base: "tour" });
              }}>
                <div className="adm-grid3">
                  {(["en", "ru", "ky"] as const).map((k) => <label key={k} className="in"><span>{a.catName} · {k.toUpperCase()}</span><input value={draftCat[k]} onChange={(e) => setDraftCat({ ...draftCat, [k]: e.target.value })} /></label>)}
                </div>
                <div className="adm-row">
                  <label className="in"><span>{a.base2}</span><select value={draftCat.base} onChange={(e) => setDraftCat({ ...draftCat, base: e.target.value as Category })}>
                    {(["tour", "stay", "guide", "transfer", "exp", "rent"] as Category[]).map((c) => <option key={c} value={c}>{t.cats[c]}</option>)}</select></label>
                  <button className="btn ghost" type="submit">{a.add}</button>
                </div>
              </form>

              <h2>{a.home}</h2>
              <p className="mute">{a.homeSub}</p>
              <div className="adm-grid3">
                {(["en", "ru", "ky"] as Locale[]).map((k) => (
                  <div key={k} className="panel adm-form">
                    <label className="in"><span>{a.h1} · {k.toUpperCase()}</span><input value={home[`h1.${k}`] ?? ""} onChange={(e) => setHome({ ...home, [`h1.${k}`]: e.target.value })} /></label>
                    <label className="in"><span>{a.sub} · {k.toUpperCase()}</span><input value={home[`sub.${k}`] ?? ""} onChange={(e) => setHome({ ...home, [`sub.${k}`]: e.target.value })} /></label>
                  </div>
                ))}
              </div>
              <p className="adm-save"><button className="btn" onClick={() => save(setHomeTexts(Object.fromEntries(Object.entries(home).filter(([, v]) => v?.trim()))))}>{a.save}</button>{savedMsg && <span role="status" className="mute">{savedMsg}</span>}</p>
            </section>
          )}

          {tab === "people" && (
            <section className="adm-sec">
              <h2>{a.users}: {users.length}</h2>
              <div className="panel adm-list">
                {!users.length && <p className="mute">{a.noUsers}</p>}
                {users.map((u) => (
                  <div className="req" key={u.email}><div><b>{u.business || u.name}</b><span className="mute">{u.email} · {a.role[u.role]}{u.verified ? ` · ${a.verified}` : ""}{u.role2 === "admin" || u.role2 === "moderator" ? ` · ${u.role2}` : ""}</span></div>
                    {hasSupabase && u.role === "partner" && <span className="req-act"><button className="btn ghost sm" onClick={async () => { try { await setVerified(u.id, !u.verified); } catch { flash(a.noRights); } loadPeople(); }}>{u.verified ? a.unverify : a.verify}</button></span>}</div>
                ))}
              </div>
              <h2>{a.reviews}: {reviews.length}</h2>
              {!reviews.length && <p className="mute">{a.noReviews}</p>}
              {reviews.map((r) => (
                <article className="panel" key={r.code}>
                  <h3>{r.name} <span className="star">{"★".repeat(r.rating)}</span>{r.hidden ? <span className="mute"> · {a.hiddenTag}</span> : null}</h3>
                  <p className="mute">{getListing(r.listingId)?.title[locale] ?? r.listingId} · {r.createdAt.slice(0, 10)}</p>
                  <p>{r.text}</p>
                  <p><button className="btn ghost sm" onClick={async () => { try { await setReviewHidden(r.code, !r.hidden); } catch { flash(a.noRights); } loadAllReviews().then(setReviews); }}>{r.hidden ? a.show : a.hide}</button></p>
                </article>
              ))}
              <h2>{s.inbox}: {asks.length}</h2>
              {!asks.length && <p className="mute">{s.empty}</p>}
              {asks.map((r) => (
                <article className="panel" key={r.at}>
                  <h3>{r.topic ? `${r.topic} · ` : ""}{r.name}</h3>
                  <p className="mute">{r.contact} · {r.at.slice(0, 10)}</p>
                  <p>{r.msg}</p>
                </article>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
