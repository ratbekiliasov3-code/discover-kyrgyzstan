import type { Listing } from "./types";
import { fb } from "./fallback";

/** The price of one unit on a date: a seasonal price when the month has one. */
export function unitPrice(l: Listing, date: string) {
  const m = date ? new Date(date + "T12:00").getMonth() : -1;
  return l.seasonPrice?.find((s) => s.months.includes(m))?.price ?? l.price;
}

/** Price for a child under 12. */
export const kidPrice = (l: Listing, date: string) => Math.round((unitPrice(l, date) * (l.kid ?? 100)) / 100);

/** Cheapest price over the year, for "from" labels. */
export const lowestPrice = (l: Listing) => Math.min(l.price, ...(l.seasonPrice?.map((s) => s.price) ?? []));

/** "Name = 15" lines → paid options. */
export function parseExtras(text = ""): NonNullable<Listing["extras"]> {
  return text.split("\n").map((s) => s.trim()).filter(Boolean).flatMap((line, i) => {
    const [name, price] = line.split("=").map((x) => x.trim());
    const n = Number(price);
    return name && n > 0 ? [{ id: `x${i}`, name: fb({ en: name, ru: name, ky: name }), price: n }] : [];
  });
}

/** "6,7,8 = 30" lines (months 1–12) → seasonal prices. */
export function parseSeasonal(text = ""): NonNullable<Listing["seasonPrice"]> {
  return text.split("\n").map((s) => s.trim()).filter(Boolean).flatMap((line) => {
    const [ms, price] = line.split("=").map((x) => x.trim());
    const months = (ms ?? "").split(/[,\s]+/).map((x) => Number(x) - 1).filter((m) => m >= 0 && m < 12);
    const n = Number(price);
    return months.length && n > 0 ? [{ months, price: n }] : [];
  });
}
