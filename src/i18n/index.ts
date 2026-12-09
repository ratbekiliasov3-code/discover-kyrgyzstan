import { STATIC } from "@/lib/base";
import en, { type Dict } from "./en";
import ru from "./ru";
import ky from "./ky";
import ar from "./ar";
import zh from "./zh";
import type { Locale } from "@/lib/types";

export const LOCALES: Locale[] = ["en", "ru", "ky", "ar", "zh"];
/** Languages written from right to left. */
export const RTL: Locale[] = ["ar"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ru: "Русский", ky: "Кыргызча", ar: "العربية", zh: "中文" };

const DICTS: Record<Locale, Dict> = { en, ru, ky, ar, zh };

export const isLocale = (s: string): s is Locale => (LOCALES as string[]).includes(s);
export const getDict = (l: Locale): Dict => DICTS[l];
export type { Dict };

/** Replace {name} placeholders. */
export function fill(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

/** Pick a plural form. English: [one, other]. Russian: [one, few, many]. */
export function plural(locale: Locale, n: number, forms: string[]) {
  if (locale === "ru") {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }
  if (locale === "ky" || locale === "zh") return forms[0]; // no plural after a number
  return n === 1 ? forms[0] : forms[1];
}

export type Currency = "USD" | "KGS";
/** Approximate rate for the prototype. Take it from the server in production. */
export const KGS_PER_USD = 87.5;
let currency: Currency = "USD";
export const setMoneyCurrency = (c: Currency) => { currency = c; };

/** Prices are stored in USD and converted only for display. */
export const money = (n: number, locale: Locale) => {
  const num = Math.round(currency === "KGS" ? n * KGS_PER_USD : n).toLocaleString(locale === "ru" || locale === "ky" ? "ru-RU" : "en-US");
  return currency === "KGS" ? `${num}\u00a0${locale === "ru" || locale === "ky" ? "сом" : "KGS"}` : "$" + num;
};

/** Partner offers are drawn on request at /offer/<id>. */
export const listingPath = (id: string) => (id.startsWith("p-") ? (STATIC ? `/offer?id=${id}` : `/offer/${id}`) : `/listing/${id}`);

/** Build a locale-prefixed path. */
export const href = (locale: Locale, path = "") => `/${locale}${path.startsWith("/") || path === "" ? path : "/" + path}`;

/** "2027-06-01" → readable date. Browsers have no reliable Kyrgyz month names, so ky is built by hand. */
export function formatDate(iso: string, locale: Locale, month: "long" | "short" = "long") {
  const d = new Date(iso + "T12:00");
  if (locale === "ky") {
    const m = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"][d.getMonth()];
    return `${d.getDate()}-${m}, ${d.getFullYear()}`;
  }
  return d.toLocaleDateString(locale === "ru" ? "ru-RU" : locale === "ar" ? "ar-u-nu-latn" : locale === "zh" ? "zh-CN" : "en-GB", { day: "numeric", month, year: "numeric" });
}
