"use client";
import { useState } from "react";
import { useApp } from "./Providers";
import { Modal } from "./Modal";
import { Orn } from "./Icons";
import { CountUp } from "./Motion";
import { fill, money } from "@/i18n";
import { INV } from "@/i18n/inv";
import type { Locale } from "@/lib/types";

/* Model in USD. Booking volumes are the same in every scenario; average order and commission move.
   Y2–Y4 fixed costs are interpolated between the Y1 and Y5 estimates (see fixedNote). */
const VAR = { acq: 0.025, reserve: 5, infra: 1.5, incentive: 3 }; // acquiring is a share of the order
const SCEN = {
  cons: { aov: 400, take: 0.1 },
  base: { aov: 500, take: 0.12 },
  growth: { aov: 650, take: 0.14 },
} as const;
type Scen = keyof typeof SCEN;

const PLANS = {
  180: [32, 10, 15, 55, 16, 23, 7, 22],
  230: [40, 12, 20, 75, 22, 34, 8, 19],
} as const;
type Plan = keyof typeof PLANS;
const TRANCHES = [0.35, 0.35, 0.3];
const VOLUME = [
  { b: 1800, f: 90_000 },
  { b: 5000, f: 130_000 },
  { b: 8500, f: 165_000 },
  { b: 12000, f: 195_000 },
  { b: 16000, f: 220_000 },
];

/** Per-booking economics for a scenario: gross commission, each variable cost, contribution. */
function unit(s: Scen) {
  const { aov, take } = SCEN[s];
  const gross = aov * take;
  const acq = aov * VAR.acq;
  const variable = acq + VAR.reserve + VAR.infra + VAR.incentive;
  return { aov, take, gross, acq, variable, contrib: gross - variable };
}

function model(s: Scen, invest: number) {
  const u = unit(s);
  let cum = -invest;
  let pb: number | null = null;
  const years = VOLUME.map((v, i) => {
    const c = v.b * u.contrib, op = c - v.f, before = cum;
    cum += op;
    if (pb === null && op > 0 && cum >= 0) pb = i * 12 + (-before / op) * 12;
    return { b: v.b, gmv: v.b * u.aov, c, f: v.f, op, cum };
  });
  return { u, years, pb: pb as number | null };
}

const nf = (locale: Locale, d = 0) => new Intl.NumberFormat(locale === "en" ? "en-US" : "ru-RU", { maximumFractionDigits: d, minimumFractionDigits: d });
const sign = (n: number) => (n < 0 ? "−" : n > 0 ? "+" : "");
const usd = (n: number, locale: Locale) => (n < 0 ? "−" : "") + "$" + nf(locale, n % 1 ? 1 : 0).format(Math.abs(n));
const usdK = (k: number, locale: Locale) => (k < 0 ? "−" : "") + "$" + nf(locale, Math.abs(k) < 100 && k % 1 ? 1 : 0).format(Math.abs(k)) + "K";
const usdM = (n: number, locale: Locale) => "$" + nf(locale, 2).format(n / 1e6) + "M";
const pct = (n: number) => `${Math.round(n * 100)}%`;

function Seg<T extends string | number>({ label, value, set, opts }: { label: string; value: T; set: (v: T) => void; opts: [T, string][] }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {opts.map(([v, txt]) => <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => set(v)}>{txt}</button>)}
    </div>
  );
}

export function Investors() {
  const { locale } = useApp();
  const x = INV[locale];
  const [plan, setPlan] = useState<Plan>(180);
  const [scen, setScen] = useState<Scen>("base");
  const [open, setOpen] = useState(false);
  const invest = plan * 1000;
  const { u, years, pb } = model(scen, invest);
  const base = unit("base");
  const pbTxt = pb === null ? x.pbNone : fill(x.pbMonths, { m: nf(locale, 1).format(pb) });
  const planSeg = <Seg label={x.investH} value={plan} set={setPlan} opts={[[180, "$180K"], [230, "$230K"]]} />;
  const scenSeg = <Seg label={x.scenH} value={scen} set={setScen} opts={(Object.keys(SCEN) as Scen[]).map((k) => [k, x.scen[k]])} />;

  // waterfall rows, scaled to the gross commission of the chosen scenario
  const g = u.gross;
  const wf = [
    { k: x.u.aov, v: money(u.aov, locale) },
    { k: fill(x.u.gross.replace(/\d+%/, "{p}"), { p: pct(u.take) }), v: usd(g, locale), from: 0, to: g, c: "gross" },
    { k: x.u.acq, v: usd(-u.acq, locale), from: g - u.acq, to: g, c: "ind" },
    { k: x.u.reserve, v: usd(-VAR.reserve, locale), from: g - u.acq - VAR.reserve, to: g - u.acq, c: "ind" },
    { k: x.u.infra, v: usd(-VAR.infra, locale), from: u.contrib + VAR.incentive, to: u.contrib + VAR.incentive + VAR.infra, c: "ind" },
    { k: x.u.incentive, v: usd(-VAR.incentive, locale), from: u.contrib, to: u.contrib + VAR.incentive, c: "ind" },
    { k: x.u.variable, v: usd(-u.variable, locale), from: u.contrib, to: g, c: "sub" },
    { k: x.u.contrib, v: usd(u.contrib, locale), from: 0, to: u.contrib, c: "res tot" },
  ];

  return (
    <>
      <section className="wrap inv-hero">
        <p className="eyebrow">{x.eyebrow}</p>
        <h1>{x.h1}</h1>
        <p className="lead mute" style={{ maxWidth: "40em" }}>{x.lead}</p>
        <div className="acts"><button className="btn" type="button" onClick={() => setOpen(true)}>{x.contact}</button></div>
        <div className="ikpis">
          <div><span>{x.kpi.aov}</span><b><CountUp value={base.aov} format={(n) => money(n, locale)} /></b></div>
          <div><span>{x.kpi.take}</span><b><CountUp value={Math.round(base.take * 100)} format={(n) => `${n}%`} /></b></div>
          <div><span>{x.kpi.contrib}</span><b><CountUp value={base.contrib} format={(n) => usd(n, locale)} /></b></div>
          <div><span>{x.kpi.raise}</span><b>$180–230K</b></div>
        </div>
      </section>

      <section className="band alt">
        <div className="wrap">
          <div className="ps">
            <div><h3>{x.problemH}</h3><ol>{x.problem.map((p) => <li key={p}>{p}</li>)}</ol></div>
            <div className="sol"><h3>{x.solutionH}</h3><ol>{x.solution.map((p) => <li key={p}>{p}</li>)}</ol></div>
          </div>
          <div className="ctry">
            {(["KG", "KZ", "UZ", "TJ"] as const).map((c, i) => (
              <div key={c} className={i === 0 ? "on" : ""}><b>{x.countries[c]}</b><span>{i === 0 ? x.launch : x.next}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="inv-head">
            <div><Orn /><h2>{x.scenH}</h2><p className="mute" style={{ margin: "8px 0 0", maxWidth: "36em" }}>{x.scenLead}</p></div>
            <div className="inv-ctl">{scenSeg}{planSeg}</div>
          </div>
          <div className="scen-kp" aria-live="polite">
            <div><span>{x.s.aov}</span><b>{money(u.aov, locale)}</b></div>
            <div><span>{x.s.commission}</span><b>{pct(u.take)}</b></div>
            <div><span>{x.s.contrib}</span><b>{usd(u.contrib, locale)}</b></div>
            <div><span>{x.s.payback} · ${plan}K</span><b>{pbTxt}</b></div>
          </div>
          <div className="ue">
            <div className="wf" role="table" aria-label={x.unitH}>
              {wf.map((r) => (
                <div key={r.k} className={`wf-r ${r.c ?? ""}`} role="row">
                  <span role="rowheader">{r.k}</span>
                  <span className="bar-t" aria-hidden="true">
                    {r.to !== undefined && <i style={{ left: `${(r.from / g) * 100}%`, width: `${((r.to - r.from) / g) * 100}%` }} />}
                  </span>
                  <span role="cell" className={`v ${r.v.startsWith("−") ? "neg" : ""}`}>{r.v}</span>
                </div>
              ))}
            </div>
            <div className="ranges">
              <h3>{x.rangeH}</h3>
              <dl>{x.ranges.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
          </div>

          <h3 style={{ margin: "40px 0 12px", fontWeight: 600, fontSize: 20 }}>{x.tableH} · {x.scen[scen]}</h3>
          <div className="inv-tw">
            <table className="inv-t">
              <thead>
                <tr><th scope="col"><span className="sr">{x.colLine}</span></th>{years.map((_, i) => <th key={i} scope="col" className="r">{fill(x.year, { n: i + 1 })}</th>)}</tr>
              </thead>
              <tbody>
                <tr><td>{x.r.bookings}</td>{years.map((y, i) => <td key={i} className="r">{nf(locale).format(y.b)}</td>)}</tr>
                <tr><td>{x.r.gmv}</td>{years.map((y, i) => <td key={i} className="r">{usdM(y.gmv, locale)}</td>)}</tr>
                <tr><td>{x.r.contrib}</td>{years.map((y, i) => <td key={i} className="r">{usdK(y.c / 1000, locale)}</td>)}</tr>
                <tr><td>{x.r.fixed}*</td>{years.map((y, i) => <td key={i} className="r">{usdK(y.f / 1000, locale)}</td>)}</tr>
                <tr><td>{x.r.op}</td>{years.map((y, i) => <td key={i} className={`r ${y.op < 0 ? "neg" : ""}`}>{y.op > 0 ? "+" : ""}{usdK(y.op / 1000, locale)}</td>)}</tr>
                <tr><td>{x.r.cum}</td>{years.map((y, i) => <td key={i} className={`r ${y.cum < 0 ? "neg" : ""}`}>{y.cum > 0 ? "+" : ""}{usdK(y.cum / 1000, locale)}</td>)}</tr>
              </tbody>
            </table>
          </div>
          <p className="note">{fill(x.tableNote, { sum: usdK(plan, locale), m: pb === null ? "—" : nf(locale, 1).format(pb) })} * {x.fixedNote}</p>
          <CashChart locale={locale} years={years} title={x.chartH} unit={x.yAxis} year={x.year} />
        </div>
      </section>

      <section className="band alt">
        <div className="wrap">
          <div className="inv-head">
            <div><Orn /><h2>{x.investH}</h2><p className="mute" style={{ margin: "8px 0 0" }}>{x.investSub}</p></div>
            {planSeg}
          </div>
          <div className="inv-tw">
            <table className="inv-t">
              <thead><tr><th>{x.colLine}</th><th className="r">{x.colAmount}</th><th>{x.colShare}</th></tr></thead>
              <tbody>
                {x.lines.map((name, i) => {
                  const share = PLANS[plan][i] / plan;
                  return (
                    <tr key={name}>
                      <td>{name}</td>
                      <td className="r">{usdK(PLANS[plan][i], locale)}</td>
                      <td><span className="sh-bar" style={{ width: Math.round(share * 200) }} />{nf(locale).format(share * 100)}%</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot><tr><td>{x.total}</td><td className="r">{usdK(plan, locale)}</td><td>100%</td></tr></tfoot>
            </table>
          </div>
          <h3 style={{ marginTop: 32, fontWeight: 600 }}>{x.tranchesH}</h3>
          <div className="tr3">
            {x.tranches.map((tr, i) => (
              <div key={tr.h}>
                <b>{Math.round(TRANCHES[i] * 100)}% · {usdK(Math.round(plan * TRANCHES[i] * 10) / 10, locale)}</b>
                <h3>{tr.h}</h3>
                <p>{tr.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="sh"><div><h2>{x.roadH}</h2></div></div>
          <ol className="road">
            {x.stages.map((s, i) => (
              <li key={s.h} className={i === 0 ? "on" : ""}>
                <span>{fill(x.stage, { n: i })}{i === 0 && <span className="now">{x.now}</span>}</span>
                <h3>{s.h}</h3>
                <p>{s.p}</p>
              </li>
            ))}
          </ol>
          <div className="inv-cta" style={{ marginTop: 48 }}>
            <div><h2>{x.contactH}</h2><p>{x.contactP}</p></div>
            <button className="btn" type="button" onClick={() => setOpen(true)}>{x.contact}</button>
          </div>
        </div>
      </section>

      <Modal open={open} onClose={() => setOpen(false)} labelledBy="ivh">
        <ContactForm onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}

type Year = ReturnType<typeof model>["years"][number];

/** Operating cash flow, one series from a zero baseline, with a hover tooltip per year. */
function CashChart({ locale, years, title, unit, year }: { locale: Locale; years: Year[]; title: string; unit: string; year: string }) {
  const [hov, setHov] = useState<number | null>(null);
  const W = 640, H = 260, L = 48, R = 8, T = 24, B = 32;
  const vals = years.map((y) => y.op / 1000);
  const stepT = Math.max(...vals) > 500 ? 200 : 100;
  const max = Math.ceil(Math.max(...vals, 0) / stepT) * stepT || stepT;
  const min = Math.min(0, Math.floor(Math.min(...vals) / stepT) * stepT);
  const ticks: number[] = [];
  for (let v = min; v <= max; v += stepT) ticks.push(v);
  const y = (v: number) => T + ((max - v) / (max - min)) * (H - T - B);
  const step = (W - L - R) / vals.length, bw = Math.min(56, step * 0.5);
  return (
    <figure className="chart">
      <h3>{title}</h3>
      <p className="mute" style={{ margin: "4px 0 0", fontSize: 13 }}>{unit}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${vals.map((v, i) => `${fill(year, { n: i + 1 })} ${usdK(v, locale)}`).join(", ")}`} onMouseLeave={() => setHov(null)}>
        {ticks.map((tk) => (
          <g key={tk}>
            <line x1={L} x2={W - R} y1={y(tk)} y2={y(tk)} stroke={tk === 0 ? "rgba(17,24,39,.32)" : "rgba(17,24,39,.08)"} strokeWidth={1} />
            <text x={L - 8} y={y(tk) + 4} textAnchor="end" fontSize={12} fill="#6B7280" style={{ fontVariantNumeric: "tabular-nums" }}>{nf(locale).format(tk)}</text>
          </g>
        ))}
        {vals.map((v, i) => {
          const cx = L + step * i + step / 2, top = y(Math.max(0, v)), bot = y(Math.min(0, v)), h = Math.max(2, bot - top);
          const r = Math.min(4, h / 2);
          const d = v >= 0
            ? `M${cx - bw / 2},${bot} V${top + r} Q${cx - bw / 2},${top} ${cx - bw / 2 + r},${top} H${cx + bw / 2 - r} Q${cx + bw / 2},${top} ${cx + bw / 2},${top + r} V${bot} Z`
            : `M${cx - bw / 2},${top} V${bot - r} Q${cx - bw / 2},${bot} ${cx - bw / 2 + r},${bot} H${cx + bw / 2 - r} Q${cx + bw / 2},${bot} ${cx + bw / 2},${bot - r} V${top} Z`;
          return (
            <g key={i} onMouseEnter={() => setHov(i)} onFocus={() => setHov(i)} onBlur={() => setHov(null)} tabIndex={0} style={{ outline: "none" }}>
              <rect x={cx - step / 2} y={T} width={step} height={H - T - B} fill={hov === i ? "rgba(17,24,39,.04)" : "transparent"} />
              <path d={d} fill={v < 0 ? "#A9C2B6" : "#1F5A46"} />
              <text x={cx} y={v >= 0 ? top - 8 : bot + 16} textAnchor="middle" fontSize={13} fontWeight={500} fill="#111827" style={{ fontVariantNumeric: "tabular-nums" }}>{sign(v)}{usdK(Math.abs(v), locale)}</text>
              <text x={cx} y={H - 8} textAnchor="middle" fontSize={12} fill="#6B7280">{fill(year, { n: i + 1 })}</text>
            </g>
          );
        })}
        {hov !== null && (() => {
          const yy = years[hov], cx = L + step * hov + step / 2, tx = Math.min(W - R - 160, Math.max(L, cx - 80));
          return (
            <g pointerEvents="none">
              <rect x={tx} y={T} width={160} height={52} rx={8} fill="#111827" />
              <text x={tx + 12} y={T + 20} fontSize={12} fill="rgba(255,255,255,.72)">{fill(year, { n: hov + 1 })} · {nf(locale).format(yy.b)}</text>
              <text x={tx + 12} y={T + 40} fontSize={13} fontWeight={500} fill="#fff">{usdK(yy.c / 1000, locale)} − {usdK(yy.f / 1000, locale)}</text>
            </g>
          );
        })()}
      </svg>
    </figure>
  );
}

function ContactForm({ onClose }: { onClose: () => void }) {
  const { locale, t } = useApp();
  const x = INV[locale];
  const [f, setF] = useState({ name: "", email: "", fund: "", msg: "" });
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const errName = !f.name.trim() ? x.required : "";
  const errEmail = !f.email.trim() ? x.required : !/^\S+@\S+\.\S+$/.test(f.email) ? x.errEmail : "";
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  if (sent) {
    return (
      <div role="status" style={{ display: "grid", gap: 12 }}>
        <h2 id="ivh" style={{ fontSize: 24 }}>{x.sentH}</h2>
        <p className="mute" style={{ margin: 0 }}>{x.sentP}</p>
        <p className="proto">{x.proto}</p>
        <button className="btn" type="button" onClick={onClose}>{t.modal.done}</button>
      </div>
    );
  }
  const err = (m: string) => (tried && m ? <span className="err">{m}</span> : null);
  return (
    <form noValidate style={{ display: "grid", gap: 16 }} onSubmit={(e) => { e.preventDefault(); setTried(true); if (!errName && !errEmail) setSent(true); }}>
      <h2 id="ivh" style={{ fontSize: 24 }}>{x.contactH}</h2>
      <p className="mute" style={{ margin: 0 }}>{x.contactP}</p>
      <label className="in"><span>{x.f.name}</span><input value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={tried && !!errName} />{err(errName)}</label>
      <label className="in"><span>{x.f.email}</span><input type="email" value={f.email} onChange={set("email")} autoComplete="email" aria-invalid={tried && !!errEmail} />{err(errEmail)}</label>
      <label className="in"><span>{x.f.fund}</span><input value={f.fund} onChange={set("fund")} autoComplete="organization" /></label>
      <label className="in"><span>{x.f.msg}</span><textarea rows={3} value={f.msg} onChange={set("msg")} /></label>
      <div className="acts" style={{ marginTop: 0 }}>
        <button className="btn" type="submit">{x.f.send}</button>
        <button className="btn ghost" type="button" onClick={onClose}>{x.close}</button>
      </div>
      <p className="proto" style={{ margin: 0 }}>{x.proto}</p>
    </form>
  );
}
