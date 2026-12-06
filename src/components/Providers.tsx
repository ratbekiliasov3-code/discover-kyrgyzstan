"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { type Dict } from "@/i18n";
import { storage } from "@/lib/storage";
import type { Locale, User } from "@/lib/types";

interface AppState {
  locale: Locale;
  t: Dict;
  saved: Set<string>;
  toggleSaved: (id: string) => void;
  user: User | null;
  ready: boolean;
  signIn: (u: User) => void;
  signOut: () => void;
}

const Ctx = createContext<AppState | null>(null);

export function Providers({ locale, dict, children }: { locale: Locale; dict: Dict; children: React.ReactNode }) {
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  // Read browser-only state after mount so server and client HTML match.
  useEffect(() => {
    setSaved(new Set(storage.get<string[]>("dk-saved", ["song-kul-nomads", "jeti-oguz-horse"])));
    setUser(storage.get<User | null>("dk-user", null));
    setReady(true);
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

  const value = useMemo(() => ({ locale, t: dict, saved, toggleSaved, user, ready, signIn, signOut }), [locale, dict, saved, toggleSaved, user, ready, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp must be used inside <Providers>");
  return c;
}
