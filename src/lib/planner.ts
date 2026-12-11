import { LISTINGS } from "./data";
import { fill, plural, type Dict } from "@/i18n";
import { getPublished } from "./api";
import type { Interest, Listing, Locale, Region } from "./types";

export interface PlanItem { name: string; cost: number; id?: string; kind: string; stay?: boolean }
export interface PlanDay { place: string; items: PlanItem[] }

const STAY: Partial<Record<Region, string>> = { "issyk-kul": "tamga-yurt-camp", chuy: "bishkek-hotel" };
const CAR: Record<Region, number> = { "issyk-kul": 95, naryn: 90, "jalal-abad": 140, chuy: 95, other: 0 };
const ORDER: Region[] = ["naryn", "issyk-kul", "jalal-abad", "chuy"];
const get = (id: string) => LISTINGS.find((l) => l.id === id)!;

/** What one offer costs for this trip: by its unit, for N travellers, R rooms, C cars and some days. */
function costOf(x: Listing, N: number, rooms: number, cars: number, days = 1) {
  switch (x.unit) {
    case "per_group": return x.price;
    case "per_night": return x.price * rooms * days;
    case "per_day": return x.price * days;
    case "per_hour": return x.price * 2;
    case "per_car": return x.price * cars;
    default: return x.price * N;
  }
}

/**
 * Rule-based trip builder used by the prototype.
 * In production this becomes a call to the AI planner endpoint.
 */
export function buildPlan(D: number, tags: Interest[], N: number, locale: Locale, t: Dict) {
  const rooms = Math.ceil(N / 2), cars = Math.ceil(N / 3);
  const days: PlanDay[] = [];
  let total = 0;
  const add = (day: PlanDay, item: PlanItem) => { day.items.push(item); total += item.cost; };
  const roomsTxt = (n: number) => `${t.planner.k.stay} · ${n} ${plural(locale, n, t.pl.room)}`;
  // offers published by partners join the catalogue: they can be the place to sleep or a tour on the way
  const live = getPublished();
  const stay = (day: PlanDay, reg: Region) => {
    const own = live.filter((x) => x.cat === "stay" && x.region === reg).sort((a, b) => a.price - b.price)[0];
    if (own) { add(day, { name: own.title[locale], cost: costOf(own, N, rooms, cars), id: own.id, stay: true, kind: roomsTxt(rooms) }); return; }
    const id = STAY[reg];
    if (id) { const s = get(id); add(day, { name: s.title[locale], cost: s.price * rooms, id, stay: true, kind: roomsTxt(rooms) }); }
    else add(day, { name: reg === "naryn" ? t.planner.homestayNaryn : t.planner.homestayJA, cost: (reg === "naryn" ? 25 : 22) * rooms, stay: true, kind: t.planner.k.stay });
  };
  const placeOf: Record<Region, string> = { "issyk-kul": t.regionShort["issyk-kul"], naryn: t.regionShort.naryn, "jalal-abad": get("arslanbob-walnut").place[locale], chuy: get("bishkek-hotel").place[locale], other: "" };

  const air = get("airport-transfer"), bishkek = placeOf.chuy;
  const d0: PlanDay = { place: bishkek, items: [] };
  add(d0, { name: air.title[locale], cost: air.price * cars, id: air.id, kind: t.planner.k.transfer });
  if (tags.includes("food")) { const x = get("family-dinner"); add(d0, { name: x.title[locale], cost: x.price * N, id: x.id, kind: t.cats.exp }); }
  stay(d0, "chuy");
  days.push(d0);

  let cur: Region = "chuy";
  const last = D - 1;
  const pool = [...LISTINGS, ...live]
    .filter((x) => x.region !== "other" && (x.cat === "tour" || x.cat === "exp") && x.id !== "family-dinner" && (!tags.length || x.tags.some((g) => tags.includes(g))))
    .sort((a, b) => ORDER.indexOf(a.region) - ORDER.indexOf(b.region) || Number(b.cat === "tour") - Number(a.cat === "tour") || b.rating - a.rating);

  for (const x of pool) {
    const len = x.days || 1;
    if (days.length + len > last) continue;
    for (let k = 0; k < len; k++) {
      const day: PlanDay = { place: x.place[locale], items: [] };
      if (k === 0 && x.region !== cur) {
        add(day, { name: fill(t.planner.transferTo, { p: x.place[locale] }), cost: CAR[x.region] * cars, id: x.region === "issyk-kul" ? "karakol-transfer" : undefined, kind: t.planner.k.transfer });
        cur = x.region;
      }
      if (k === 0) add(day, { name: x.title[locale], cost: costOf(x, N, rooms, cars, len), id: x.id, kind: t.cats[x.cat] });
      else day.items.push({ name: `${fill(t.listing.day, { n: k + 1 })}: ${x.itin?.[locale][k] ?? x.title[locale]}`, cost: 0, kind: t.planner.k.included });
      if (x.stayIncl && k < len - 1) day.items.push({ name: t.planner.nightIncl, cost: 0, kind: t.planner.k.stay, stay: true });
      else stay(day, cur);
      days.push(day);
    }
  }
  while (days.length < last) {
    const day: PlanDay = { place: placeOf[cur], items: [{ name: t.planner.free, cost: 0, kind: t.planner.k.free }] };
    stay(day, cur);
    days.push(day);
  }
  if (D > 1) {
    const end: PlanDay = { place: bishkek, items: [] };
    if (cur !== "chuy") add(end, { name: t.planner.carBack, cost: CAR[cur] * cars, kind: t.planner.k.transfer });
    add(end, { name: t.planner.airportOut, cost: air.price * cars, id: air.id, kind: t.planner.k.transfer });
    days.push(end);
  }
  return { days, total };
}
