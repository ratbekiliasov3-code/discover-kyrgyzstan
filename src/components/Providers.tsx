"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setMoneyCurrency, type Currency, type Dict } from "@/i18n";
import { storage } from "@/lib/storage";
import { currentUser, loadAvailability, loadPublished, logout } from "@/lib/api";
import { hasSupabase, supabase } from "@/lib/supabase";
import type { CartItem, Locale, User } from "@/lib/types";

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
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "id">) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
}

const Ctx = createContext<AppState | null>(null);

export function Providers({ locale, dict, children }: { locale: Locale; dict: Dict; children: React.ReactNode }) {
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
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
    if (!hasSupabase) setUser(storage.get<User | null>("dk-user", null));
    setCart(storage.get<CartItem[]>("dk-cart", []));
    if (!hasSupabase) setReady(true);
    setCur(storage.get<Currency>("dk-currency", "USD"));
    storage.set("dk-locale", locale);
  }, [locale]);

  // With Supabase the session is the truth: restore it on load and follow sign-in/out in other tabs.
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    let live = true;
    const sync = () => currentUser().then((u) => { if (live) { setUser(u); setReady(true); } });
    sync();
    loadPublished(); // partner offers, so cart and bookings can name them
    loadAvailability();
    const { data } = sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "USER_UPDATED") sync(); });
    return () => { live = false; data.subscription.unsubscribe(); };
  }, []);

  const toggleSaved = useCallback((id: string) => {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      storage.set("dk-saved", [...next]);
      return next;
    });
  }, []);

  const saveCart = (next: CartItem[]) => { setCart(next); storage.set("dk-cart", next); };
  const addToCart = useCallback((item: Omit<CartItem, "id">) => {
    // the same service on the same day is one line, not two
    setCart((prev) => {
      const next = [...prev.filter((c) => !(c.listingId === item.listingId && c.date === item.date)), { ...item, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5) }];
      storage.set("dk-cart", next);
      return next;
    });
  }, []);
  const removeFromCart = useCallback((id: string) => setCart((prev) => { const next = prev.filter((c) => c.id !== id); storage.set("dk-cart", next); return next; }), []);
  const clearCart = useCallback(() => saveCart([]), []);

  const signIn = useCallback((u: User) => { setUser(u); storage.set("dk-user", u); }, []);
  const signOut = useCallback(() => { setUser(null); storage.remove("dk-user"); logout(); }, []);

  const value = useMemo(() => ({ locale, t: dict, saved, toggleSaved, user, ready, signIn, signOut, currency, setCurrency, cart, addToCart, removeFromCart, clearCart }), [locale, dict, saved, toggleSaved, user, ready, signIn, signOut, currency, setCurrency, cart, addToCart, removeFromCart, clearCart]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp must be used inside <Providers>");
  return c;
}
