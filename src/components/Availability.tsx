"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { getBlocked, setBlocked } from "@/lib/api";

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** The partner closes the days on which an offer cannot be booked. */
export function Availability({ offers }: { offers: { id: string; title: string }[] }) {
  const { t } = useApp();
  const x = t.more;
  const now = new Date();
  const [id, setId] = useState(offers[0].id);
  const [shift, setShift] = useState(0);
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => { getBlocked(id).then(setClosed); }, [id]);

  const first = new Date(now.getFullYear(), now.getMonth() + shift, 1);
  const y = first.getFullYear(), m = first.getMonth();
  const today = iso(now.getFullYear(), now.getMonth(), now.getDate());
  const toggle = (day: string) => {
    const next = closed.includes(day) ? closed.filter((d) => d !== day) : [...closed, day];
    setClosed(next);
    setBlocked(id, next);
  };

  return (
    <div className="panel">
      <h3>{t.partner.avail.split(",")[0]}</h3>
      <p className="mute" style={{ margin: "4px 0 12px", fontSize: 14 }}>{x.calSub}</p>
      <label className="in"><span className="sr">{x.calOffer}</span>
        <select value={id} onChange={(e) => setId(e.target.value)}>{offers.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}</select></label>
      <div className="calnav">
        <button type="button" className="btn ghost sm" aria-label={x.prev} disabled={shift <= 0} onClick={() => setShift(shift - 1)}>‹</button>
        <b aria-live="polite">{t.months[m]} {y}</b>
        <button type="button" className="btn ghost sm" aria-label={x.next} disabled={shift >= 18} onClick={() => setShift(shift + 1)}>›</button>
      </div>
      <div className="cal">
        {t.partner.weekdays.map((d) => <span key={d} className="wd">{d}</span>)}
        {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => <span key={"e" + i} />)}
        {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
          const day = iso(y, m, i + 1), off = closed.includes(day);
          return (
            <button key={day} className={off ? "off" : ""} disabled={day < today} aria-pressed={off} onClick={() => toggle(day)}>
              {i + 1}{off && <small>{t.partner.closed}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
