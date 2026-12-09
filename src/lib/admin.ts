import { COMMISSION_RATE } from "./finance";
import { storage } from "./storage";
import type { Category, Listing, LStr, User } from "./types";

/* ---------- commission rates ---------- */

export interface Rates { cat: Partial<Record<Category, number>>; host: Record<string, number> }
export const getRates = (): Rates => storage.get<Rates>("dk-rates", { cat: {}, host: {} });
export const setRates = (r: Rates) => storage.set("dk-rates", r);

/** Rate for a new booking: the partner's own, else the category's, else the base 12%. Saved with the booking. */
export function rateFor(l?: Pick<Listing, "cat" | "host">) {
  if (!l) return COMMISSION_RATE;
  const r = getRates();
  return r.host[l.host] ?? r.cat[l.cat] ?? COMMISSION_RATE;
}

/* ---------- categories the admin adds without code ---------- */

export interface CustomCat { id: string; name: LStr; base: Category }
export const getCustomCats = () => storage.get<CustomCat[]>("dk-cats", []);
export const setCustomCats = (c: CustomCat[]) => storage.set("dk-cats", c);

/* ---------- home page texts ---------- */

export type HomeTexts = Partial<Record<string, string>>;
export const getHomeTexts = () => storage.get<HomeTexts>("dk-home", {});
export const setHomeTexts = (t: HomeTexts) => storage.set("dk-home", t);

/* ---------- users ---------- */

export const getUsers = () => storage.get<User[]>("dk-users", []);
