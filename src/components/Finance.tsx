"use client";
import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import { formatDate, money } from "@/i18n";
import { FIN } from "@/i18n/fin";
import { getListing, getRequests } from "@/lib/api";
import { split, sums } from "@/lib/finance";
import type { Booking } from "@/lib/types";

/** What the partner earns: confirmed bookings, the platform's commission and the rest. */
export function Finance() {
  const { locale } = useApp();
  const f = FIN[locale];
  const [list, setList] = useState<Booking[]>([]);
  useEffect(() => { getRequests().then((r) => setList(r.bookings)); }, []);
  const s = sums(list);
  const rows = [...s.sold].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="panel fin">
      <h3>{f.title}</h3>
      <p className="mute" style={{ margin: "4px 0 16px" }}>{f.sub}</p>
      {!rows.length ? <p className="mute">{f.empty}</p> : (
        <>
          <div className="kpis">
            <div className="kpi"><span>{f.gross}</span><b>{money(s.gross, locale)}</b></div>
            <div className="kpi"><span>{f.fee}</span><b>−{money(s.fee, locale)}</b></div>
            <div className="kpi"><span>{f.mine}</span><b>{money(s.partner, locale)}</b></div>
            <div className="kpi"><span>{f.open}</span><b>{money(s.partnerOpen, locale)}</b><span>{f.paidOut}: {money(s.partnerPaid, locale)}</span></div>
          </div>
          <div className="scroll"><table className="stack">
            <thead><tr>{f.cols.map((c, i) => <th key={c} className={i > 1 && i < 5 ? "num" : ""}>{c}</th>)}</tr></thead>
            <tbody>{rows.map((b) => {
              const x = split(b);
              return (
                <tr key={b.code}>
                  <td data-l={f.cols[0]} className="nowrap">{formatDate(b.date, locale, "short")}</td>
                  <td data-l={f.cols[1]}>{getListing(b.listingId)?.title[locale]}</td>
                  <td data-l={f.cols[2]} className="num">{money(b.total, locale)}</td>
                  <td data-l={f.cols[3]} className="num">−{money(x.fee, locale)}</td>
                  <td data-l={f.cols[4]} className="num">{money(x.partner, locale)}</td>
                  <td data-l={f.cols[5]}><span className={`st ${b.pay === "paid" ? "ok" : "pd"}`}>{b.pay === "paid" ? f.pay.paid : f.pay.awaiting}</span></td>
                </tr>
              );
            })}</tbody>
          </table></div>
          <p className="note">{f.feeNote}</p>
        </>
      )}
    </div>
  );
}
