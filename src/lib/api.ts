/**
 * Data access layer. Everything the UI needs from a server goes through here.
 *
 * Today it reads sample data and keeps user data in localStorage.
 * To connect the backend set NEXT_PUBLIC_API_URL; each function below has the
 * request it is expected to make (see docs/API.md).
 */
import { parseExtras, parseSeasonal } from "./pricing";
import { placesLeft } from "./availability";
import { getCustomCats, rateFor } from "./admin";
import { track } from "./analytics";
import { deep } from "./fallback";
import { LISTINGS } from "./data";
import { storage } from "./storage";
import { supabase } from "./supabase";
import type { Note, Booking, Listing, ListingDraft, Message, PartnerListing, Review, User } from "./types";

const API = process.env.NEXT_PUBLIC_API_URL;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    credentials: "include",
  });
  if (!res.ok) throw new Error((await res.text()) || res.statusText);
  return res.json() as Promise<T>;
}

/* ---------- catalog (read at build/render time) ---------- */

// GET /listings
export function getListings(): Listing[] {
  return LISTINGS;
}

// GET /listings/:id
export function getListing(id: string): Listing | undefined {
  return LISTINGS.find((l) => l.id === id) ?? getPublished().find((l) => l.id === id);
}

/** Partner offers that are live. Browser only: empty while the page is rendered on the server. */
export function getPublished(): Listing[] {
  return storage.get<PartnerListing[]>("dk-partner-listings", []).filter((p) => p.status === "live").map(toListing);
}

function toListing(p: PartnerListing): Listing {
  const both = (en: string, ru: string) => ({ en: en || ru, ru: ru || en, ky: ru || en });
  const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const same = (x: string[]) => ({ en: x, ru: x, ky: x });
  return deep<Listing>({
    id: p.id, cat: p.cat, region: p.region, price: p.price, unit: p.unit, rating: 0, reviews: 0, v: [],
    title: both(p.titleEn, p.titleRu), place: both(p.place, p.place), desc: both(p.descEn, p.descRu),
    host: p.host || "—", lang: p.languages.join(", "), tags: [], season: p.season, sc: { k: "lake", s: 1 },
    inc: same(lines(p.includes)), itin: (p.cat === "tour" || p.format === "package") && lines(p.itinerary).length ? same(lines(p.itinerary)) : undefined,
    photos: p.photos.filter((x) => x.startsWith("data:")),
    ...(p.customCat && getCustomCats().some((c) => c.id === p.customCat) && { customCat: p.customCat, catLabel: getCustomCats().find((c) => c.id === p.customCat)!.name }),
    ...(p.format && { format: p.format }),
    group: [p.groupMin || 1, p.capacity],
    ...(lines(p.excludes ?? "").length && { exc: same(lines(p.excludes ?? "")) }),
    ...(parseExtras(p.extras).length && { extras: parseExtras(p.extras) }),
    ...(p.kid && { kid: p.kid }),
    ...(parseSeasonal(p.seasonal).length && { seasonPrice: parseSeasonal(p.seasonal) }),
    ...(p.spots && { spots: p.spots }),
    ...(p.cat === "rent" && { kind: p.kind ?? "car", deposit: p.deposit }),
  });
}

/* ---------- auth ---------- */

type Profile = { name: string | null; email: string | null; role: string; business: string | null; phone: string | null };
const fromProfile = (p: Profile, email: string): User => ({
  name: p.name || email.split("@")[0], email: p.email || email, role: p.role === "partner" ? "partner" : "traveller",
  ...(p.business && { business: p.business }), ...(p.phone && { phone: p.phone }),
});

/** Signed-in user from the Supabase session, or null. Only with Supabase connected. */
export async function currentUser(): Promise<User | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data } = await sb.from("profiles").select("name,email,role,business,phone").eq("id", session.user.id).maybeSingle();
  const m = session.user.user_metadata ?? {};
  return fromProfile(data ?? { name: m.name ?? null, email: session.user.email ?? null, role: "traveller", business: null, phone: null }, session.user.email ?? "");
}

export async function logout(): Promise<void> {
  await supabase()?.auth.signOut();
}

// Supabase auth: signInWithPassword. Wrong password throws Error("invalid").
export async function login(email: string, _password: string): Promise<User> {
  const sb = supabase();
  if (sb) {
    const { error } = await sb.auth.signInWithPassword({ email, password: _password });
    if (error) throw new Error(/confirm/i.test(error.message) ? "confirm" : "invalid");
    const u = await currentUser();
    if (!u) throw new Error("invalid");
    return u;
  }
  if (API) return http<User>("/auth/login", { method: "POST", body: JSON.stringify({ email, password: _password }) });
  await wait(350);
  const known = storage.get<User[]>("dk-users", []).find((u) => u.email.toLowerCase() === email.toLowerCase());
  return known ?? { name: email.split("@")[0], email, role: "traveller" };
}

/** `pending: true` means Supabase sent a confirmation email and the person is not signed in yet. */
export async function register(data: User & { password: string; phone?: string }): Promise<User & { pending?: boolean }> {
  const sb = supabase();
  if (sb) {
    const { data: res, error } = await sb.auth.signUp({
      email: data.email, password: data.password,
      options: { data: { name: data.name, role: data.role, business: data.business ?? "", phone: data.phone ?? "" }, emailRedirectTo: window.location.origin },
    });
    if (error) throw new Error(/registered|exists/i.test(error.message) ? "exists" : "invalid");
    const user: User = { name: data.name, email: data.email, role: data.role, business: data.business, phone: data.phone };
    // No session yet: the project requires the email to be confirmed first.
    return res.session ? user : { ...user, pending: true };
  }
  if (API) return http<User>("/auth/register", { method: "POST", body: JSON.stringify(data) });
  await wait(450);
  const user: User = { name: data.name, email: data.email, role: data.role, business: data.business, phone: data.phone };
  const users = storage.get<User[]>("dk-users", []).filter((u) => u.email !== user.email);
  storage.set("dk-users", [...users, user]);
  return user;
}

// Sends the "set a new password" email. `redirectTo` is the full address of the reset page.
export async function resetPassword(email: string, redirectTo: string): Promise<void> {
  const sb = supabase();
  if (sb) await sb.auth.resetPasswordForEmail(email, { redirectTo });
  else await wait(300);
}

/** True when the page was opened from a reset link and Supabase has a recovery session. */
export async function hasRecoverySession(): Promise<boolean> {
  const sb = supabase();
  if (!sb) return false;
  const first = await sb.auth.getSession();
  if (first.data.session) return true;
  // The link's tokens are read from the address a moment after the page loads.
  return new Promise((resolve) => {
    const { data } = sb.auth.onAuthStateChange((_e, session) => { if (session) { data.subscription.unsubscribe(); resolve(true); } });
    setTimeout(() => { data.subscription.unsubscribe(); resolve(false); }, 2500);
  });
}

export async function setNewPassword(password: string): Promise<void> {
  const sb = supabase();
  if (!sb) throw new Error("link");
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw new Error(/same|different/i.test(error.message) ? "same" : "invalid");
}

// PATCH /auth/me {name, phone} -> User
export async function updateProfile(user: User): Promise<User> {
  const sb = supabase();
  if (sb) {
    const { data: { session } } = await sb.auth.getSession();
    if (session) await sb.from("profiles").update({ name: user.name, phone: user.phone ?? null, business: user.business ?? null }).eq("id", session.user.id);
    return user;
  }
  if (API) return http<User>("/auth/me", { method: "PATCH", body: JSON.stringify({ name: user.name, phone: user.phone }) });
  const users = storage.get<User[]>("dk-users", []).filter((u) => u.email !== user.email);
  storage.set("dk-users", [...users, user]);
  return user;
}

/* ---------- bookings ---------- */

export interface BookingRequest {
  listingId: string;
  date: string;
  travellers: number;
  quantity: number;
  total: number;
  trip?: { id: string; slug: string };
  group?: string;
  order?: string;
  days?: number;
  kids?: number;
  opts?: string[];
}

// POST /bookings -> {code}
export async function createBooking(req: BookingRequest, email = "", name = ""): Promise<{ code: string }> {
  if (API) return http<{ code: string }>("/bookings", { method: "POST", body: JSON.stringify(req) });
  await wait(400);
  const code = "DK-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  track("booking_request", { listing: req.listingId, value: req.total });
  storage.set("dk-bookings", [{ ...req, code, email, name, status: "sent", rate: rateFor(getListing(req.listingId)) }, ...storage.get<Booking[]>("dk-bookings", [])]);
  return { code };
}

// GET /bookings
export async function getBookings(email = ""): Promise<Booking[]> {
  if (API) return http<Booking[]>("/bookings");
  let all = storage.get<Booking[]>("dk-bookings", []);
  // SAMPLE: the demo traveller has one finished trip, so reviews can be tried.
  if (email === "laura@example.com" && !all.some((b) => b.code === "DK-SAMPLE")) {
    all = [...all, { code: "DK-SAMPLE", listingId: "jeti-oguz-horse", date: "2026-08-14", travellers: 2, quantity: 2, total: 70, email, status: "confirmed", pay: "paid" }];
    storage.set("dk-bookings", all);
  }
  all = all.map((b) => (b.code === "DK-SAMPLE" && b.status === "sent" ? { ...b, status: "confirmed" } : b));
  return all.filter((b) => !b.email || b.email === email);
}

// POST /bookings/:code/cancel
export async function cancelBooking(code: string): Promise<void> {
  if (API) { await http(`/bookings/${code}/cancel`, { method: "POST" }); return; }
  storage.set("dk-bookings", storage.get<Booking[]>("dk-bookings", []).map((b) => (b.code === code ? { ...b, status: "cancelled" } : b)));
}

/* ---------- reviews and messages ---------- */

// GET /listings/:id/reviews (without an id: the signed-in user's own)
export async function getReviews(listingId?: string): Promise<Review[]> {
  if (API) return http<Review[]>(listingId ? `/listings/${listingId}/reviews` : "/me/reviews");
  return storage.get<Review[]>("dk-reviews", []).filter((r) => !listingId || r.listingId === listingId);
}

// POST /bookings/:code/review
export async function createReview(review: Review): Promise<void> {
  if (API) { await http(`/bookings/${review.code}/review`, { method: "POST", body: JSON.stringify(review) }); return; }
  storage.set("dk-reviews", [review, ...storage.get<Review[]>("dk-reviews", []).filter((r) => r.code !== review.code)]);
}

// GET /listings/:id/messages
export async function getMessages(listingId: string, email = ""): Promise<Message[]> {
  if (API) return http<Message[]>(`/listings/${listingId}/messages`);
  return storage.get<Message[]>("dk-messages", []).filter((m) => m.listingId === listingId && m.email === email);
}

// POST /listings/:id/messages
export async function sendMessage(listingId: string, text: string, email = ""): Promise<Message> {
  if (API) return http<Message>(`/listings/${listingId}/messages`, { method: "POST", body: JSON.stringify({ text }) });
  const m: Message = { listingId, email, text, createdAt: new Date().toISOString() };
  storage.set("dk-messages", [...storage.get<Message[]>("dk-messages", []), m]);
  return m;
}

/* ---------- partner offers ---------- */

// GET /partner/listings
export async function getPartnerListings(): Promise<PartnerListing[]> {
  if (API) return http<PartnerListing[]>("/partner/listings");
  return storage.get<PartnerListing[]>("dk-partner-listings", []);
}

// POST /partner/listings (multipart in production: fields + photos + documents)
export async function createPartnerListing(draft: ListingDraft, status: PartnerListing["status"]): Promise<PartnerListing> {
  if (API) return http<PartnerListing>("/partner/listings", { method: "POST", body: JSON.stringify({ ...draft, status }) });
  await wait(600);
  const item: PartnerListing = { ...draft, id: "p-" + Date.now().toString(36), status, createdAt: new Date().toISOString() };
  if (!storage.set("dk-partner-listings", [item, ...storage.get<PartnerListing[]>("dk-partner-listings", [])])) throw new Error("storage-full");
  return item;
}

// PUT /partner/listings/:id
export async function updatePartnerListing(id: string, draft: ListingDraft, status: PartnerListing["status"]): Promise<void> {
  if (API) { await http(`/partner/listings/${id}`, { method: "PUT", body: JSON.stringify({ ...draft, status }) }); return; }
  await wait(600);
  if (!storage.set("dk-partner-listings", storage.get<PartnerListing[]>("dk-partner-listings", []).map((l) => (l.id === id ? { ...l, ...draft, status } : l)))) throw new Error("storage-full");
}

// DELETE /partner/listings/:id
export async function deletePartnerListing(id: string): Promise<void> {
  if (API) { await http(`/partner/listings/${id}`, { method: "DELETE" }); return; }
  storage.set("dk-partner-listings", storage.get<PartnerListing[]>("dk-partner-listings", []).filter((l) => l.id !== id));
}

/* ---------- partner requests ---------- */

// GET /partner/requests. The prototype shows every request made in this browser.
export async function getRequests(): Promise<{ bookings: Booking[]; messages: Message[] }> {
  if (API) return http<{ bookings: Booking[]; messages: Message[] }>("/partner/requests");
  return {
    bookings: storage.get<Booking[]>("dk-bookings", []).filter((b) => b.code !== "DK-SAMPLE"),
    messages: storage.get<Message[]>("dk-messages", []),
  };
}

// POST /partner/bookings/:code {status}
export async function answerBooking(code: string, status: "confirmed" | "declined"): Promise<void> {
  if (API) { await http(`/partner/bookings/${code}`, { method: "POST", body: JSON.stringify({ status }) }); return; }
  if (status === "confirmed") {
    // Places are held only at confirmation, so check them again here: no overbooking.
    const b = storage.get<Booking[]>("dk-bookings", []).find((x) => x.code === code);
    const l = b && getListing(b.listingId);
    const left = b && l ? placesLeft(l, b.date, b.days ?? l.days ?? 1) : null;
    if (b && left !== null && b.travellers > left) throw new Error("full");
  }
  const hit = storage.get<Booking[]>("dk-bookings", []).find((b) => b.code === code && b.status === "sent");
  storage.set("dk-bookings", storage.get<Booking[]>("dk-bookings", []).map((b) => (b.code === code && b.status === "sent" ? { ...b, status, ...(status === "confirmed" ? { pay: "awaiting" as const } : {}) } : b)));
  if (hit) { notify(hit, status); if (status === "confirmed") track("booking_confirmed", { listing: hit.listingId, value: hit.total }); }
}

/** Leave a message for the traveller. */
function notify(b: Booking, kind: Note["kind"]) {
  if (!b.email) return;
  storage.set("dk-notes", [{ email: b.email, kind, listingId: b.listingId, code: b.code, at: new Date().toISOString() }, ...storage.get<Note[]>("dk-notes", [])].slice(0, 50));
}

// GET /notifications
export function getNotes(email: string): Note[] {
  return storage.get<Note[]>("dk-notes", []).filter((n) => n.email === email);
}
export function readNotes(email: string) {
  storage.set("dk-notes", storage.get<Note[]>("dk-notes", []).map((n) => (n.email === email ? { ...n, read: true } : n)));
}

// POST /admin/bookings/:code/paid. Until online payment exists the admin confirms it by hand.
export async function markPaid(code: string): Promise<void> {
  if (API) { await http(`/admin/bookings/${code}/paid`, { method: "POST" }); return; }
  const hit = storage.get<Booking[]>("dk-bookings", []).find((b) => b.code === code && b.status === "confirmed" && b.pay !== "paid");
  storage.set("dk-bookings", storage.get<Booking[]>("dk-bookings", []).map((b) => (b.code === code && b.status === "confirmed" ? { ...b, pay: "paid" as const } : b)));
  if (hit) { notify(hit, "paid"); track("payment_paid", { listing: hit.listingId, value: hit.total }); }
}

// POST /partner/messages {listingId, email, text}
export async function replyMessage(listingId: string, email: string, text: string): Promise<void> {
  if (API) { await http("/partner/messages", { method: "POST", body: JSON.stringify({ listingId, email, text }) }); return; }
  storage.set("dk-messages", [...storage.get<Message[]>("dk-messages", []), { listingId, email, text, createdAt: new Date().toISOString(), fromHost: true }]);
}

// POST /partner/listings/:id/status. In production only a moderator may publish.
export async function setPartnerStatus(id: string, status: PartnerListing["status"], host: string, reason?: string): Promise<void> {
  if (API) { await http(`/partner/listings/${id}/status`, { method: "POST", body: JSON.stringify({ status, reason }) }); return; }
  storage.set("dk-partner-listings", storage.get<PartnerListing[]>("dk-partner-listings", []).map((l) => (l.id === id ? { ...l, status, host, reason: status === "rejected" ? reason : undefined } : l)));
}

/* ---------- availability ---------- */

// GET /listings/:id/blocked -> ["2027-06-14", ...]
export async function getBlocked(listingId: string): Promise<string[]> {
  if (API) return http<string[]>(`/listings/${listingId}/blocked`);
  return storage.get<Record<string, string[]>>("dk-blocked", {})[listingId] ?? [];
}

// PUT /partner/listings/:id/blocked
export async function setBlocked(listingId: string, dates: string[]): Promise<void> {
  if (API) { await http(`/partner/listings/${listingId}/blocked`, { method: "PUT", body: JSON.stringify(dates) }); return; }
  storage.set("dk-blocked", { ...storage.get<Record<string, string[]>>("dk-blocked", {}), [listingId]: dates });
}
