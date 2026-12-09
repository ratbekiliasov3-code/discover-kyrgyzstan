import type { CancelRule } from "./types";

/** Share of the money that comes back, by the offer's cancellation rule and the days left before the start. Same rule as refund_percent() in the database. */
export function refundPercent(rule: CancelRule = "moderate", daysLeft: number): number {
  if (rule === "flexible") return daysLeft >= 2 ? 100 : daysLeft >= 1 ? 50 : 0;
  if (rule === "strict") return daysLeft >= 14 ? 50 : 0;
  return daysLeft >= 7 ? 100 : daysLeft >= 3 ? 50 : 0;
}

export function daysLeft(date: string, now = new Date()): number {
  const a = new Date(date + "T12:00").getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12).getTime();
  return Math.round((a - b) / 86400000);
}
