import type { Booking } from "./types";

/** Base commission of the platform. Each booking keeps the rate it was made with. */
export const COMMISSION_RATE = 0.12;

/** Commission and the partner's share of one booking, in whole dollars so the two always add up to the total. */
export function split(b: Pick<Booking, "total" | "rate">) {
  const fee = Math.round(b.total * (b.rate ?? COMMISSION_RATE));
  return { fee, partner: b.total - fee };
}

/** Only confirmed bookings count as sales. */
export function sums(list: Booking[]) {
  const sold = list.filter((b) => b.status === "confirmed");
  const add = (rows: Booking[], k: "total" | "fee" | "partner") => rows.reduce((n, b) => n + (k === "total" ? b.total : split(b)[k]), 0);
  const paid = sold.filter((b) => b.pay === "paid");
  const open = sold.filter((b) => b.pay !== "paid");
  return {
    sold, paid, open,
    gross: add(sold, "total"), fee: add(sold, "fee"), partner: add(sold, "partner"),
    feePaid: add(paid, "fee"), partnerPaid: add(paid, "partner"), partnerOpen: add(open, "partner"), grossOpen: add(open, "total"),
  };
}
