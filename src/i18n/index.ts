import en, { type Dict } from "./en";
import ru from "./ru";
import type { Locale } from "@/lib/types";

export const LOCALES: Locale[] = ["en", "ru"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ru: "Русский" };

const DICTS: Record<Locale, Dict> = { en, ru };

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
  return n === 1 ? forms[0] : forms[1];
}

export const money = (n: number, locale: Locale) =>
  "$" + Math.round(n).toLocaleString(locale === "ru" ? "ru-RU" : "en-US").replace(/ /g, " ");

/** Build a locale-prefixed path. */
export const href = (locale: Locale, path = "") => `/${locale}${path.startsWith("/") || path === "" ? path : "/" + path}`;
