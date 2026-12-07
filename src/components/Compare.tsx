"use client";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "./Providers";
import { href, listingPath, money } from "@/i18n";
import { getListing, getListings } from "@/lib/api";
import { seasonText } from "@/lib/data";
import type { Listing } from "@/lib/types";

export function Compare() {
  const { locale, t } = useApp();
  const x = t.more;
  const [ids, setIds] = useState(["song-kul-nomads", "ala-kul-trek", ""]);
  const chosen = ids.map((id) => getListing(id)).filter(Boolean) as Listing[];
  const rows: [string, (l: Listing) => React.ReactNode][] = [
    [x.price, (l) => <><b>{money(l.price, locale)}</b> {t.units[l.unit]}</>],
    [x.rating, (l) => <>★ {l.rating.toFixed(1)} ({l.reviews})</>],
    [x.length, (l) => l.days ?? "—"],
    [t.trips.place, (l) => l.place[locale]],
    [t.listing.season, (l) => seasonText(l, t.months, t.common.allYear)],
    [t.listing.languages, (l) => l.lang],
    [t.listing.included, (l) => <ul>{l.inc[locale].map((i) => <li key={i}>{i}</li>)}</ul>],
  ];
  return (
    <div className="wrap band">
      <h1 className="page-h">{x.compareH}</h1>
      <p className="mute">{x.compareSub}</p>
      <div className="cmp-pick">
        {ids.map((id, i) => (
          <label className="in" key={i}><span>{x.pick} {i + 1}</span>
            <select value={id} onChange={(e) => setIds(ids.map((o, j) => (j === i ? e.target.value : o)))}>
              <option value="">{x.notChosen}</option>
              {getListings().map((l) => <option key={l.id} value={l.id}>{l.title[locale]}</option>)}
            </select></label>
        ))}
      </div>
      {chosen.length > 0 && (
        <div className="scroll"><table className="cmp">
          <thead><tr><td />{chosen.map((l, i) => <th key={i}><Link href={href(locale, listingPath(l.id))}>{l.title[locale]}</Link></th>)}</tr></thead>
          <tbody>{rows.map(([label, cell]) => <tr key={label}><th scope="row">{label}</th>{chosen.map((l, i) => <td key={i}>{cell(l)}</td>)}</tr>)}</tbody>
        </table></div>
      )}
    </div>
  );
}
