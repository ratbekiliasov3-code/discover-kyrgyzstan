"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setMoneyCurrency, type Currency, type Dict } from "@/i18n";
import { storage } from "@/lib/storage";
import { addCartRemote, currentUser, loadAvailability, loadCart, loadPublished, loadSaved, logout, removeCartRemote, setSavedRemote } from "@/lib/api";
import { hasSupabase, supabase } from "@/lib/supabase";
import { asset } from "@/lib/base";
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
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register(asset("/sw.js")).catch(() => {});
  }, []);

  useEffect(() => {
    setSaved(new Set(storage.get<string[]>("dk-saved", hasSupabase ? [] : ["song-kul-nomads", "jeti-oguz-horse"])));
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

  // Signed in with Supabase: saved offers and the cart live in the database.
  // What a guest saved in this browser is moved there once, at sign-in.
  const account = hasSupabase && user ? user.email : null;
  useEffect(() => {
    if (!hasSupabase || !ready) return;
    if (!account) { setSaved(new Set(storage.get<string[]>("dk-saved", []))); setCart(storage.get<CartItem[]>("dk-cart", [])); return; }
    let live = true;
    (async () => {
      const guestSaved = storage.get<string[]>("dk-saved", []);
      const guestCart = storage.get<CartItem[]>("dk-cart", []);
      await Promise.all([...guestSaved.map((id) => setSavedRemote(id, true)), ...guestCart.map((c) => addCartRemote(c))]);
      storage.remove("dk-saved"); storage.remove("dk-cart");
      const [s, c] = await Promise.all([loadSaved(), loadCart()]);
      if (live) { setSaved(new Set(s)); setCart(c); }
    })();
    return () => { live = false; };
  }, [account, ready]);

  const toggleSaved = useCallback((id: string) => {
    setSaved((prev) => {
      const next = new Set(prev);
      const on = !next.has(id);
      if (on) next.add(id); else next.delete(id);
      if (account) setSavedRemote(id, on);
      else storage.set("dk-saved", [...next]);
      return next;
    });
  }, [account]);

  const addToCart = useCallback((item: Omit<CartItem, "id">) => {
    // the same service on the same day is one line, not two
    const line = { ...item, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5) };
    setCart((prev) => {
      const next = [...prev.filter((c) => !(c.listingId === item.listingId && c.date === item.date)), line];
      if (!account) storage.set("dk-cart", next);
      return next;
    });
    if (account) addCartRemote(line);
  }, [account]);
  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => { const next = prev.filter((c) => c.id !== id); if (!account) storage.set("dk-cart", next); return next; });
    if (account) removeCartRemote(id);
  }, [account]);
  const clearCart = useCallback(() => {
    setCart([]);
    if (account) removeCartRemote(); else storage.set("dk-cart", []);
  }, [account]);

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
