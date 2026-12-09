import { storage } from "./storage";
import type { Booking, Listing } from "./types";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Every calendar day a booking or search covers. */
export function spanOf(date: string, days = 1): string[] {
  return Array.from({ length: Math.max(1, days) }, (_, i) => { const d = new Date(date + "T12:00"); d.setDate(d.getDate() + i); return iso(d); });
}

/** Is the offer a package: made as one, or a multi-day tour with the nights included. */
export const isPackage = (l: Listing) => l.format === "package" || (l.cat === "tour" && !!l.stayIncl && (l.days ?? 1) > 1);

/** Does the host speak the language ("EN", "RU", "KG", "DE")? Partner offers may write the names out. */
export function speaks(l: Listing, code: string) {
  const words: Record<string, string[]> = { EN: ["EN", "ENGLISH", "АНГЛ"], RU: ["RU", "РУС"], KG: ["KG", "KY", "КЫРГ", "KYRGYZ"], DE: ["DE", "GERMAN", "НЕМ", "DEUTSCH"] };
  const text = l.lang.toUpperCase();
  return (words[code] ?? [code]).some((w) => text.includes(w));
}

/** With Supabase the calendars come from the database (filled by loadAvailability in api.ts). */
export const remote = {
  on: false,
  busy: [] as { listingId: string; date: string; days: number; travellers: number }[],
  blocked: {} as Record<string, string[]>,
};

const blocked = (id: string) => (remote.on ? remote.blocked[id] ?? [] : storage.get<Record<string, string[]>>("dk-blocked", {})[id] ?? []);

/** Places already taken on each day: only confirmed bookings hold a place. */
function taken(l: Listing, days: string[]) {
  const active = remote.on
    ? remote.busy.filter((b) => b.listingId === l.id)
    : storage.get<Booking[]>("dk-bookings", []).filter((b) => b.listingId === l.id && b.status === "confirmed");
  return days.map((d) => active.filter((b) => spanOf(b.date, b.days).includes(d)).reduce((n, b) => n + b.travellers, 0));
}

/** Places left over the whole stay, or null when the offer has no limit. */
export function placesLeft(l: Listing, date: string, days = 1): number | null {
  if (!l.spots) return null;
  return Math.max(0, l.spots - Math.max(...taken(l, spanOf(date, days))));
}

/** Can this many travellers start on this date: in season, no closed day, enough places. */
export function availableOn(l: Listing, date: string, people = 1, days = l.days ?? 1) {
  const span = spanOf(date, days);
  if (!span.every((d) => l.season.includes(new Date(d + "T12:00").getMonth()))) return false;
  if (span.some((d) => blocked(l.id).includes(d))) return false;
  const left = placesLeft(l, date, days);
  return left === null || left >= people;
}
