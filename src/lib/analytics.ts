import { storage } from "./storage";

type Params = Record<string, string | number | boolean | undefined>;

/**
 * Sends an event to Google Analytics when NEXT_PUBLIC_GA_ID is set.
 * The prototype also keeps the last events in the browser, so the admin can show counts.
 */
export function track(event: string, params: Params = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { gtag?: (...a: unknown[]) => void };
  w.gtag?.("event", event, params);
  const log = storage.get<{ e: string; at: string }[]>("dk-events", []);
  storage.set("dk-events", [...log, { e: event, at: new Date().toISOString() }].slice(-500));
}

/** Events the spec asks for: search, card view, plan, cart, booking request, confirmation, payment. */
export const EVENTS = ["search", "view_item", "create_plan", "add_to_cart", "booking_request", "booking_confirmed", "payment_paid"] as const;

export const eventCounts = () => {
  const log = storage.get<{ e: string }[]>("dk-events", []);
  return Object.fromEntries(EVENTS.map((e) => [e, log.filter((x) => x.e === e).length])) as Record<(typeof EVENTS)[number], number>;
};
