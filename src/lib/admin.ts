import { COMMISSION_RATE } from "./finance";
import { storage } from "./storage";
import { hasSupabase, supabase } from "./supabase";
import type { Category, Listing, LStr, User } from "./types";

/* ---------- settings: in the database with Supabase, in the browser without it ---------- */

type Key = "rates" | "cats" | "home";
const LOCAL: Record<Key, string> = { rates: "dk-rates", cats: "dk-cats", home: "dk-home" };
const cache: Partial<Record<Key, unknown>> = {};
let loading: Promise<void> | null = null;

/** Read the settings once per page. Everything below answers from this copy. */
export function loadSettings(force = false): Promise<void> {
  const sb = supabase();
  if (!sb) return Promise.resolve();
  if (force) loading = null;
  loading ??= Promise.resolve(sb.from("site_settings").select("key,value")).then(({ data }) => { (data ?? []).forEach((r) => { cache[r.key as Key] = r.value; }); });
  return loading;
}
function read<T>(k: Key, empty: T): T {
  return hasSupabase ? ((cache[k] as T | undefined) ?? empty) : storage.get<T>(LOCAL[k], empty);
}
async function write(k: Key, v: unknown): Promise<void> {
  const sb = supabase();
  if (!sb) { storage.set(LOCAL[k], v); return; }
  const { error } = await sb.rpc("set_setting", { p_key: k, p_value: v });
  if (error) throw new Error("not-allowed");
  cache[k] = v;
}

/* ---------- commission rates ---------- */

export interface Rates { cat: Partial<Record<Category, number>>; host: Record<string, number> }
export const getRates = (): Rates => read<Rates>("rates", { cat: {}, host: {} });
export const setRates = (r: Rates) => write("rates", r);

/** Rate for a new booking: the partner's own, else the category's, else the base 12%. Saved with the booking. */
export function rateFor(l?: Pick<Listing, "cat" | "host">) {
  if (!l) return COMMISSION_RATE;
  const r = getRates();
  return r.host[l.host] ?? r.cat[l.cat] ?? COMMISSION_RATE;
}

/* ---------- categories the admin adds without code ---------- */

export interface CustomCat { id: string; name: LStr; base: Category }
export const getCustomCats = () => read<CustomCat[]>("cats", []);
export const setCustomCats = (c: CustomCat[]) => write("cats", c);

/* ---------- home page texts ---------- */

export type HomeTexts = Partial<Record<string, string>>;
export const getHomeTexts = () => read<HomeTexts>("home", {});
export const setHomeTexts = (t: HomeTexts) => write("home", t);

/* ---------- users (demo mode only; with Supabase the admin reads profiles, see loadUsers in api.ts) ---------- */

export const getUsers = () => storage.get<User[]>("dk-users", []);
