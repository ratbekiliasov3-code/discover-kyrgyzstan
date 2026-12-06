import en, { type Dict } from "./en";
import ru from "./ru";
import ky from "./ky";
import type { Locale } from "@/lib/types";

export const LOCALES: Locale[] = ["en", "ru", "ky"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ru: "Русский", ky: "Кыргызча" };

const DICTS: Record<Locale, Dict> = { en, ru, ky };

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
  if (locale === "ky") return forms[0]; // no plural after a number
  return n === 1 ? forms[0] : forms[1];
}

export const money = (n: number, locale: Locale) =>
  "$" + Math.round(n).toLocaleString(locale === "en" ? "en-US" : "ru-RU").replace(/ /g, " ");

/** Build a locale-prefixed path. */
export const href = (locale: Locale, path = "") => `/${locale}${path.startsWith("/") || path === "" ? path : "/" + path}`;

/** "2027-06-01" → readable date. Browsers have no reliable Kyrgyz month names, so ky is built by hand. */
export function formatDate(iso: string, locale: Locale, month: "long" | "short" = "long") {
  const d = new Date(iso + "T12:00");
  if (locale === "ky") {
    const m = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"][d.getMonth()];
    return `${d.getDate()}-${m}, ${d.getFullYear()}`;
  }
  return d.toLocaleDateString(locale === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month, year: "numeric" });
}
