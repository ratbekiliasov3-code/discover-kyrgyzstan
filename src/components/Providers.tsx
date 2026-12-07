"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setMoneyCurrency, type Currency, type Dict } from "@/i18n";
import { storage } from "@/lib/storage";
import type { Locale, User } from "@/lib/types";

interface AppState {
  locale: Locale;
  t: Dict;
  saved: Set<string>;
  toggleSaved: (id: string) => void;
  user: User | null;
  ready: boolean;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  signIn: (u: User) => void;
  signOut: () => void;
}

const Ctx = createContext<AppState | null>(null);

export function Providers({ locale, dict, children }: { locale: Locale; dict: Dict; children: React.ReactNode }) {
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [currency, setCur] = useState<Currency>("USD");
  // Set during render so every price drawn below already uses it.
  setMoneyCurrency(currency);
  const setCurrency = useCallback((c: Currency) => { setCur(c); storage.set("dk-currency", c); }, []);

  // Read browser-only state after mount so server and client HTML match.
  // Offline copy of visited pages. Not in development, where it would serve stale files.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    setSaved(new Set(storage.get<string[]>("dk-saved", ["song-kul-nomads", "jeti-oguz-horse"])));
    setUser(storage.get<User | null>("dk-user", null));
    setReady(true);
    setCur(storage.get<Currency>("dk-currency", "USD"));
    storage.set("dk-locale", locale);
  }, [locale]);

  const toggleSaved = useCallback((id: string) => {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      storage.set("dk-saved", [...next]);
      return next;
    });
  }, []);

  const signIn = useCallback((u: User) => { setUser(u); storage.set("dk-user", u); }, []);
  const signOut = useCallback(() => { setUser(null); storage.remove("dk-user"); }, []);

  const value = useMemo(() => ({ locale, t: dict, saved, toggleSaved, user, ready, signIn, signOut, currency, setCurrency }), [locale, dict, saved, toggleSaved, user, ready, signIn, signOut, currency, setCurrency]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp must be used inside <Providers>");
  return c;
}
