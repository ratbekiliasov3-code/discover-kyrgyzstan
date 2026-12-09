import type { Base, Locale } from "./types";

const MISSING = new Set(["ar", "zh"]);

/** Wraps an object written in en, ru and ky so that ar and zh read the English text until they are translated. */
export function fb<T>(o: Record<Base, T> & Partial<Record<Locale, T>>): Record<Locale, T> {
  return new Proxy(o as Record<string, T>, { get: (t, k) => (typeof k === "string" && MISSING.has(k) && t[k] === undefined ? t.en : t[k as string]) }) as unknown as Record<Locale, T>;
}

/** Same for a whole tree of texts: every { en, ru, ky } inside it gets the fallback. */
export function deep<T>(x: unknown): T {
  if (Array.isArray(x)) return x.map((v) => deep(v)) as unknown as T;
  if (x && typeof x === "object") {
    const o = x as Record<string, unknown>;
    if ("en" in o && "ru" in o && (o.ar === undefined || o.zh === undefined)) return fb(o as unknown as Record<Base, unknown>) as unknown as T;
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, deep(v)])) as T;
  }
  return x as T;
}

type Deep<T> = { [K in keyof T]?: T[K] extends readonly unknown[] ? T[K] : T[K] extends object ? Deep<T[K]> : T[K] };

/** A translation that covers only part of a dictionary: what is missing comes from the base. */
export function merge<T>(base: T, part: Deep<T>): T {
  if (Array.isArray(part) || typeof part !== "object" || part === null) return (part ?? base) as T;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(part)) {
    const b = (base as Record<string, unknown>)[k];
    out[k] = v && typeof v === "object" && !Array.isArray(v) && b && typeof b === "object" ? merge(b, v as never) : v;
  }
  return out as T;
}
