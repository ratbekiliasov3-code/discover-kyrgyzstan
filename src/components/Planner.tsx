"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "./Providers";
import { Modal } from "./Modal";
import { Share } from "./Share";
import { askAi, useAiEnabled } from "@/lib/ai";
import type { AiPlan } from "@/lib/ai.server";
import { fill, href, listingPath, money, plural } from "@/i18n";
import { buildPlan } from "@/lib/planner";
import { loadPublished } from "@/lib/api";
import { track } from "@/lib/analytics";
import { storage } from "@/lib/storage";
import type { Interest } from "@/lib/types";

const TAGS: Interest[] = ["lakes", "trekking", "horses", "nomad", "food", "ski"];
const START = { days: 8, budget: 900, guests: 2, tags: ["lakes", "horses", "nomad"] as Interest[] };

export function Planner() {
  const { locale, t } = useApp();
  const [p, setP] = useState(START);
  const [booked, setBooked] = useState(false);

  const aiOn = useAiEnabled();
  const [ask, setAsk] = useState("");
  const [ai, setAi] = useState<AiPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  // An AI plan is written in one language, so switching language drops it.
  useEffect(() => setAi(null), [locale]);

  const runAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setAiError("");
    try {
      setAi(await askAi<AiPlan>({ task: "plan", locale, text: ask, previous: ai ? JSON.stringify(ai.days) : undefined }));
      setAsk("");
    } catch (x) {
      setAiError((x as Error).message === "limit" ? t.ai.limit : t.ai.failed);
    }
    setBusy(false);
  };

  useEffect(() => setP(storage.get("dk-plan", START)), []);
  const first = useRef(true);
  useEffect(() => {
    storage.set("dk-plan", p);
    if (first.current) { first.current = false; return; }
    track("create_plan", { days: p.days, guests: p.guests });
  }, [p]);

  // partner offers arrive after the page opens; the plan is built again when they are here
  const [liveN, setLiveN] = useState(0);
  useEffect(() => { loadPublished().then((l) => setLiveN(l.length)); }, []);
  const rules = useMemo(() => buildPlan(p.days, p.tags, p.guests, locale, t), [p, locale, t, liveN]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = ai ?? rules;
  const pp = plan.total / p.guests, ratio = pp / Math.max(1, p.budget);
  const travellers = `${p.guests} ${plural(locale, p.guests, t.pl.traveller)}`;

  return (
    <div className="wrap band" style={{ paddingTop: 28 }}>
      <div className="sh"><div><h1 className="page-h">{t.planner.title}</h1><p className="mute">{t.planner.sub}</p></div></div>
      {aiOn && (
        <form className="panel aibox" onSubmit={runAi}>
          <label className="in"><span>{ai ? t.ai.change : t.ai.describe}</span>
            <textarea value={ask} maxLength={600} placeholder={ai ? t.ai.changePh : t.ai.describePh} onChange={(e) => setAsk(e.target.value)} /></label>
          {aiError && <p className="warn" role="alert">{aiError}</p>}
          <div className="aibox-act">
            <button className="btn" disabled={busy || !ask.trim()}>{busy ? t.ai.thinking : ai ? t.ai.apply : t.ai.build}</button>
            {ai && <button type="button" className="btn ghost" onClick={() => setAi(null)}>{t.ai.back}</button>}
          </div>
          {ai && <p style={{ margin: 0 }}>{ai.summary}</p>}
          {ai && <p className="note" style={{ margin: 0 }}>{t.ai.check}</p>}
        </form>
      )}
      <div className={ai ? "plan solo" : "plan"}>
        {!ai && <div className="panel">
          <div><label htmlFor="pd" style={{ fontWeight: 600 }}>{t.planner.days}: {p.days}</label>
            <input id="pd" type="range" min={3} max={14} value={p.days} onChange={(e) => setP({ ...p, days: +e.target.value })} /></div>
          <div><span style={{ fontWeight: 600, display: "block", marginBottom: 6 }}>{t.planner.travellers}</span>
            <div className="stepper">
              <button type="button" aria-label={t.listing.fewer} onClick={() => setP({ ...p, guests: Math.max(1, p.guests - 1) })}>−</button>
              <output aria-live="polite">{p.guests}</output>
              <button type="button" aria-label={t.listing.more} onClick={() => setP({ ...p, guests: Math.min(8, p.guests + 1) })}>+</button>
            </div></div>
          <label className="in"><span>{t.planner.budget}</span>
            <input type="number" min={100} step={50} value={p.budget} onChange={(e) => setP({ ...p, budget: Math.max(0, +e.target.value || 0) })} /></label>
          <div><span style={{ fontWeight: 600, display: "block", marginBottom: 8 }}>{t.planner.into}</span>
            <div className="chips">
              {TAGS.map((k) => (
                <button key={k} className="pill" aria-pressed={p.tags.includes(k)}
                  onClick={() => setP({ ...p, tags: p.tags.includes(k) ? p.tags.filter((x) => x !== k) : [...p.tags, k] })}>{t.interests[k]}</button>
              ))}
            </div></div>
          <p className="note" style={{ margin: 0 }}>{t.planner.note}</p>
        </div>}
        <div>
          {ai ? (
            <div className="total"><div className="kpi"><span>{t.common.total}</span><b>{money(plan.total, locale)}</b></div></div>
          ) : (
          <div className="total">
            <div className="kpi"><span>{fill(t.planner.tripTotal, { n: travellers })}</span><b>{money(plan.total, locale)}</b></div>
            <div className="kpi"><span>{t.planner.perPerson}</span><b>{money(pp, locale)}</b><div className="meter"><i className={ratio > 1 ? "over" : ""} style={{ width: `${Math.min(100, ratio * 100)}%` }} /></div></div>
            <div className="kpi"><span>{t.planner.against}</span>
              <b style={{ color: ratio > 1 ? "var(--red)" : "var(--ok)" }}>{ratio > 1 ? fill(t.planner.over, { sum: money(pp - p.budget, locale) }) : fill(t.planner.left, { sum: money(p.budget - pp, locale) })}</b></div>
          </div>
          )}
          <ol className="days">
            {plan.days.map((d, i) => (
              <li className="day" key={i}>
                <div className="dn">{i + 1}<small>{d.place}</small></div>
                <div>{d.items.map((it, j) => (
                  <div className="it" key={j}>
                    <span><span className="k">{it.kind}</span>{it.id ? <Link href={href(locale, listingPath(it.id))}>{it.name}</Link> : it.name}</span>
                    <span className="nowrap">{it.cost ? money(it.cost, locale) : "—"}</span>
                  </div>
                ))}</div>
              </li>
            ))}
          </ol>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
            <button className="btn" onClick={() => setBooked(true)}>{fill(t.planner.book, { sum: money(plan.total, locale) })}</button>
            <Link className="btn ghost" href={href(locale, "/explore")}>{t.planner.swap}</Link>
          </div>
          <Share title={`${fill(t.planner.wholeTrip, { n: plan.days.length })}: ${[...new Set(plan.days.map((d) => d.place))].join(", ")} · ${money(plan.total, locale)}`} />
        </div>
      </div>
      <Modal open={booked} onClose={() => setBooked(false)} labelledBy="pmt">
        <h2 id="pmt" style={{ fontSize: 24 }}>{t.modal.sent}</h2>
        <p className="mute">{fill(t.planner.wholeTrip, { n: plan.days.length })}{ai ? "" : ` · ${travellers}`}</p>
        <ul className="sum"><li className="tot"><span>{t.common.total}</span><span>{money(plan.total, locale)}</span></li></ul>
        <p className="mute" style={{ fontSize: 15 }}>{t.modal.confirm}</p>
        <p className="proto">{t.modal.proto}</p>
        <button className="btn" style={{ width: "100%", marginTop: 16 }} onClick={() => setBooked(false)}>{t.modal.done}</button>
      </Modal>
    </div>
  );
}
