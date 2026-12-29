/**
 * Data access layer. Everything the UI needs from a server goes through here.
 *
 * Today it reads sample data and keeps user data in localStorage.
 * To connect the backend set NEXT_PUBLIC_API_URL; each function below has the
 * request it is expected to make (see docs/API.md).
 */
import { parseExtras, parseSeasonal } from "./pricing";
import { placesLeft, remote } from "./availability";
import { getCustomCats, loadSettings, rateFor } from "./admin";
import { track } from "./analytics";
import { deep } from "./fallback";
import { BASE } from "./base";
import { LISTINGS } from "./data";
import { storage } from "./storage";
import { hasSupabase, supabase } from "./supabase";
import { daysLeft, refundPercent } from "./refund";
import type { CartItem, CancelRule, Note, Booking, Listing, ListingDraft, Message, PartnerListing, Review, User } from "./types";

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

/** Photo kept in an offer: a data URL (demo) or an address in Supabase Storage. */
export const isPic = (x: string) => /^(data:|https?:\/\/)/.test(x);

let liveCache: Listing[] = [];

/** Partner offers that are live. Browser only: empty while the page is rendered on the server.
 *  With Supabase it returns what loadPublished() fetched last. */
export function getPublished(): Listing[] {
  if (hasSupabase) return liveCache;
  return storage.get<PartnerListing[]>("dk-partner-listings", []).filter((p) => p.status === "live").map(toListing);
}

/** Fetch the live partner offers. Call it once on a page, then read with getPublished(). */
let inflight: Promise<Listing[]> | null = null;
export function loadPublished(): Promise<Listing[]> {
  const sb = supabase();
  if (!sb) return Promise.resolve(getPublished());
  // several parts of one page ask at once: one request answers all of them
  // custom categories are needed to name the offers, so settings come first
  inflight ??= loadSettings().then(() => sb.from("listings").select("id,status,reason,host,data,created_at,verified").eq("status", "live").order("created_at", { ascending: false }))
    .then(({ data }) => { liveCache = (data ?? []).map((r) => toListing(toPartner(r as Row))); return liveCache; })
    .finally(() => { inflight = null; });
  return inflight;
}

export function toListing(p: PartnerListing): Listing {
  // translations the admin wrote for ky, ar, zh; a missing one falls back (ky to the Russian text, ar and zh to English)
  const tr = (k: "title" | "desc", base: { en: string; ru: string; ky: string }) => ({
    ...base, ...(p.tr?.ky?.[k] && { ky: p.tr.ky[k] }), ...(p.tr?.ar?.[k] && { ar: p.tr.ar[k] }), ...(p.tr?.zh?.[k] && { zh: p.tr.zh[k] }),
  });
  const both = (en: string, ru: string) => ({ en: en || ru, ru: ru || en, ky: ru || en });
  const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const same = (x: string[]) => ({ en: x, ru: x, ky: x });
  return deep<Listing>({
    id: p.id, cat: p.cat, region: p.region, ...(p.region === "other" && p.regionName?.trim() && { regionName: p.regionName.trim() }), price: p.price, unit: p.unit, rating: 0, reviews: 0,
    // an offer goes live only after the admin approves it (the database enforces this), so it carries the check mark
    v: p.status === "live" ? ["verified"] : [],
    title: tr("title", both(p.titleEn, p.titleRu)), place: both(p.place, p.place), desc: tr("desc", both(p.descEn, p.descRu)),
    ...(p.cancel && { cancel: p.cancel }), ...(p.difficulty && { difficulty: p.difficulty }), ...(p.roomType && { roomType: p.roomType }), ...(p.rooms && { rooms: p.rooms }),
    host: p.host || "—", lang: p.languages.join(", "), tags: [], season: p.season, sc: { k: "lake", s: 1 },
    inc: same(lines(p.includes)), itin: (p.cat === "tour" || p.format === "package") && lines(p.itinerary).length ? same(lines(p.itinerary)) : undefined,
    photos: p.photos.filter(isPic),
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

type Profile = { name: string | null; email: string | null; role: string; business: string | null; phone: string | null; verified?: boolean | null };
const fromProfile = (p: Profile, email: string): User => ({
  name: p.name || email.split("@")[0], email: p.email || email, role: p.role === "partner" ? "partner" : "traveller",
  ...(p.role === "admin" || p.role === "moderator" ? { staff: true } : {}),
  ...(p.verified ? { verified: true } : {}),
  ...(p.business && { business: p.business }), ...(p.phone && { phone: p.phone }),
});

/** Signed-in user from the Supabase session, or null. Only with Supabase connected. */
export async function currentUser(): Promise<User | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data } = await sb.from("profiles").select("name,email,role,business,phone,verified").eq("id", session.user.id).maybeSingle();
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
      options: { data: { name: data.name, role: data.role, business: data.business ?? "", phone: data.phone ?? "" }, emailRedirectTo: window.location.origin + BASE },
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

type BRow = {
  code: string; listing_id: string; date: string; days: number; travellers: number; quantity: number; kids: number | null; opts: string[] | null;
  total: number | string; rate: number | string | null; status: Booking["status"]; pay: Booking["pay"] | null; order_id: string | null;
  trip: Booking["trip"] | null; name: string | null; email: string | null;
  refund?: number | string | null; refund_status?: "due" | "done" | null; snapshot?: { cancel?: CancelRule } | null;
};
const BCOLS = "code,listing_id,date,days,travellers,quantity,kids,opts,total,rate,status,pay,order_id,trip,name,email,refund,refund_status,snapshot";
const toBooking = (r: BRow): Booking => ({
  code: r.code, listingId: r.listing_id, date: r.date, travellers: r.travellers, quantity: r.quantity, total: Number(r.total),
  email: r.email ?? "", status: r.status, days: r.days,
  ...(r.pay && { pay: r.pay }), ...(r.kids != null && { kids: r.kids }), ...(r.opts?.length && { opts: r.opts }),
  ...(r.rate != null && { rate: Number(r.rate) }), ...(r.order_id && { order: r.order_id }), ...(r.trip && { trip: r.trip }), ...(r.name && { name: r.name }),
  ...(r.refund != null && { refund: Number(r.refund) }), ...(r.refund_status && { refundStatus: r.refund_status }), ...(r.snapshot?.cancel && { cancelRule: r.snapshot.cancel }),
});

/** True when the call failed because nobody is signed in: send the person to the sign-in page. */
export const needsSignIn = (e: unknown) => e instanceof Error && e.message === "signin";

// POST /bookings -> {code}. With Supabase the traveller must be signed in; the database fills in who booked and who hosts.
export async function createBooking(req: BookingRequest, email = "", name = ""): Promise<{ code: string }> {
  const sb = supabase();
  if (sb) {
    await sessionUid(sb);
    await loadSettings(); // commission rates are read from the settings
    const l = getListing(req.listingId);
    const { data, error } = await sb.from("bookings").insert({
      listing_id: req.listingId, date: req.date, days: req.days ?? 1, travellers: req.travellers, quantity: req.quantity, kids: req.kids ?? null,
      opts: req.opts ?? null, total: req.total, rate: rateFor(l), spots: l?.spots ?? null, order_id: req.order ?? null, trip: req.trip ?? null, grp: req.group ?? null,
    }).select("code").single();
    if (error) throw new Error("book");
    track("booking_request", { listing: req.listingId, value: req.total });
    return { code: data.code };
  }
  if (API) return http<{ code: string }>("/bookings", { method: "POST", body: JSON.stringify(req) });
  await wait(400);
  const code = "DK-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  track("booking_request", { listing: req.listingId, value: req.total });
  storage.set("dk-bookings", [{ ...req, code, email, name, status: "sent", rate: rateFor(getListing(req.listingId)) }, ...storage.get<Booking[]>("dk-bookings", [])]);
  return { code };
}

// GET /bookings
export async function getBookings(email = ""): Promise<Booking[]> {
  const sb = supabase();
  if (sb) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return [];
    const { data } = await sb.from("bookings").select(BCOLS).eq("traveller", session.user.id).order("created_at", { ascending: false });
    return ((data ?? []) as BRow[]).map(toBooking);
  }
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
  const sb = supabase();
  if (sb) { const { error } = await sb.rpc("cancel_booking", { p_code: code }); if (error) throw new Error("cancel"); return; }
  if (API) { await http(`/bookings/${code}/cancel`, { method: "POST" }); return; }
  storage.set("dk-bookings", storage.get<Booking[]>("dk-bookings", []).map((b) => {
    if (b.code !== code) return b;
    const amount = b.pay === "paid" ? Math.round((b.total * refundPercent(b.cancelRule, daysLeft(b.date))) / 100) : 0;
    return { ...b, status: "cancelled" as const, ...(amount > 0 && { refund: amount, refundStatus: "due" as const }) };
  }));
}

/** Staff: the money for a cancelled paid booking has been sent back. */
export async function markRefunded(code: string): Promise<void> {
  const sb = supabase();
  if (sb) { const { error } = await sb.rpc("mark_refunded", { p_code: code }); if (error) throw new Error("not-allowed"); return; }
  storage.set("dk-bookings", storage.get<Booking[]>("dk-bookings", []).map((b) => (b.code === code ? { ...b, refundStatus: "done" as const } : b)));
}

/* ---------- reviews and messages ---------- */

// GET /listings/:id/reviews (without an id: the signed-in user's own)
export async function getReviews(listingId?: string): Promise<Review[]> {
  const sb = supabase();
  if (sb) {
    let q = sb.from("reviews").select("code,listing_id,name,rating,text,created_at").order("created_at", { ascending: false });
    if (listingId) q = q.eq("listing_id", listingId).eq("hidden", false);
    else { const { data: { session } } = await sb.auth.getSession(); if (!session) return []; q = q.eq("traveller", session.user.id); }
    const { data } = await q;
    return (data ?? []).map((r) => ({ code: r.code, listingId: r.listing_id, name: r.name ?? "—", rating: r.rating, text: r.text, createdAt: r.created_at }));
  }
  if (API) return http<Review[]>(listingId ? `/listings/${listingId}/reviews` : "/me/reviews");
  return storage.get<Review[]>("dk-reviews", []).filter((r) => !listingId || r.listingId === listingId);
}

// POST /bookings/:code/review
export async function createReview(review: Review): Promise<void> {
  const sb = supabase();
  if (sb) { await sessionUid(sb); const { error } = await sb.from("reviews").insert({ code: review.code, rating: review.rating, text: review.text }); if (error) throw new Error("review"); return; }
  if (API) { await http(`/bookings/${review.code}/review`, { method: "POST", body: JSON.stringify(review) }); return; }
  storage.set("dk-reviews", [review, ...storage.get<Review[]>("dk-reviews", []).filter((r) => r.code !== review.code)]);
}

const MCOLS = "listing_id,email,text,from_host,created_at";
const toMessage = (m: { listing_id: string; email: string; text: string; from_host: boolean; created_at: string }): Message =>
  ({ listingId: m.listing_id, email: m.email, text: m.text, createdAt: m.created_at, ...(m.from_host && { fromHost: true }) });

// GET /listings/:id/messages
export async function getMessages(listingId: string, email = ""): Promise<Message[]> {
  const sb = supabase();
  if (sb) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return [];
    const { data } = await sb.from("messages").select(MCOLS).eq("listing_id", listingId).eq("traveller", session.user.id).order("created_at");
    return (data ?? []).map(toMessage);
  }
  if (API) return http<Message[]>(`/listings/${listingId}/messages`);
  return storage.get<Message[]>("dk-messages", []).filter((m) => m.listingId === listingId && m.email === email);
}

// POST /listings/:id/messages
export async function sendMessage(listingId: string, text: string, email = ""): Promise<Message> {
  const sb = supabase();
  if (sb) {
    await sessionUid(sb);
    const { error } = await sb.rpc("send_message", { p_listing: listingId, p_text: text });
    if (error) throw new Error("message");
    return { listingId, email, text, createdAt: new Date().toISOString() };
  }
  if (API) return http<Message>(`/listings/${listingId}/messages`, { method: "POST", body: JSON.stringify({ text }) });
  const m: Message = { listingId, email, text, createdAt: new Date().toISOString() };
  storage.set("dk-messages", [...storage.get<Message[]>("dk-messages", []), m]);
  return m;
}

/* ---------- partner offers ---------- */

export type Row = { id: string; status: PartnerListing["status"]; reason: string | null; host: string | null; data: Omit<ListingDraft, "docs">; created_at: string };
const COLS = "id,status,reason,host,data,created_at";
export const toPartner = (r: Row, docs: ListingDraft["docs"] = {}): PartnerListing => ({
  ...r.data, docs, id: r.id, status: r.status, reason: r.reason ?? undefined, host: r.host ?? undefined, createdAt: r.created_at,
});

/** Rows plus their private documents (the database only returns documents the person may see). */
async function withDocs(sb: NonNullable<ReturnType<typeof supabase>>, rows: Row[]): Promise<PartnerListing[]> {
  const { data } = rows.length ? await sb.from("listing_docs").select("listing_id,docs") : { data: [] };
  const docs = new Map((data ?? []).map((d: { listing_id: string; docs: ListingDraft["docs"] }) => [d.listing_id, d.docs]));
  return rows.map((r) => toPartner(r, docs.get(r.id) ?? {}));
}

/** Move new photos (data URLs) into Storage and return the final addresses. */
async function uploadPhotos(sb: NonNullable<ReturnType<typeof supabase>>, uid: string, photos: string[]): Promise<string[]> {
  const out = await Promise.all(photos.map(async (p) => {
    if (!p.startsWith("data:")) return /^https?:\/\//.test(p) ? p : "";
    const blob = await (await fetch(p)).blob();
    const path = `${uid}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await sb.storage.from("listing-photos").upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw new Error("upload");
    return sb.storage.from("listing-photos").getPublicUrl(path).data.publicUrl;
  }));
  return out.filter(Boolean);
}

const storagePath = (url: string, bucket: string) => { const i = url.indexOf(`/${bucket}/`); return i < 0 ? "" : decodeURIComponent(url.slice(i + bucket.length + 2).split("?")[0]); };

/** Delete photo files that no offer uses any more. */
async function dropPhotos(sb: NonNullable<ReturnType<typeof supabase>>, urls: string[]) {
  const paths = urls.map((u) => storagePath(u, "listing-photos")).filter(Boolean);
  if (paths.length) await sb.storage.from("listing-photos").remove(paths);
}

type DocFiles = Partial<Record<keyof ListingDraft["docs"], File>>;
/** Put new document files in the private bucket; the offer keeps the path. Old values (file names) stay as they are. */
async function uploadDocs(sb: NonNullable<ReturnType<typeof supabase>>, uid: string, docs: ListingDraft["docs"], files: DocFiles): Promise<ListingDraft["docs"]> {
  const out = { ...docs };
  for (const [k, file] of Object.entries(files) as [keyof ListingDraft["docs"], File][]) {
    if (!file || !out[k]) continue;
    const path = `${uid}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}-${file.name.replace(/[^\w.-]+/g, "_")}`;
    const { error } = await sb.storage.from("partner-docs").upload(path, file, { contentType: file.type });
    if (error) throw new Error("upload");
    out[k] = path;
  }
  return out;
}
/** A link to open a private document, for its owner and for staff. */
export async function docUrl(path: string): Promise<string | null> {
  const sb = supabase();
  if (!sb || !path.includes("/")) return null;
  const { data } = await sb.storage.from("partner-docs").createSignedUrl(path, 300);
  return data?.signedUrl ?? null;
}

async function sessionUid(sb: NonNullable<ReturnType<typeof supabase>>): Promise<string> {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw new Error("signin");
  return session.user.id;
}

// The partner's own offers (RLS: only rows where owner is the signed-in user).
export async function getPartnerListings(): Promise<PartnerListing[]> {
  const sb = supabase();
  if (sb) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return [];
    const { data } = await sb.from("listings").select(COLS).eq("owner", session.user.id).order("created_at", { ascending: false });
    return withDocs(sb, (data ?? []) as Row[]);
  }
  if (API) return http<PartnerListing[]>("/partner/listings");
  return storage.get<PartnerListing[]>("dk-partner-listings", []);
}

/** For moderators: every offer the database lets this person see (all of them for staff). */
export async function getAllListings(): Promise<PartnerListing[]> {
  const sb = supabase();
  if (!sb) return getPartnerListings();
  const { data } = await sb.from("listings").select(COLS).order("created_at", { ascending: false });
  return withDocs(sb, (data ?? []) as Row[]);
}

// POST /partner/listings (multipart in production: fields + photos + documents)
export async function createPartnerListing(draft: ListingDraft, status: PartnerListing["status"], files: DocFiles = {}): Promise<PartnerListing> {
  const sb = supabase();
  if (sb) {
    const uid = await sessionUid(sb);
    const { docs: draftDocs, ...rest } = draft;
    const photos = await uploadPhotos(sb, uid, draft.photos);
    const docs = await uploadDocs(sb, uid, draftDocs, files);
    const { data, error } = await sb.from("listings").insert({ data: { ...rest, photos }, status }).select(COLS).single();
    if (error) throw new Error("save");
    if (Object.keys(docs).length) await sb.from("listing_docs").upsert({ listing_id: data.id, docs });
    return toPartner(data as Row, docs);
  }
  if (API) return http<PartnerListing>("/partner/listings", { method: "POST", body: JSON.stringify({ ...draft, status }) });
  await wait(600);
  const item: PartnerListing = { ...draft, id: "p-" + Date.now().toString(36), status, createdAt: new Date().toISOString() };
  if (!storage.set("dk-partner-listings", [item, ...storage.get<PartnerListing[]>("dk-partner-listings", [])])) throw new Error("storage-full");
  return item;
}

// PUT /partner/listings/:id
export async function updatePartnerListing(id: string, draft: ListingDraft, status: PartnerListing["status"], files: DocFiles = {}): Promise<void> {
  const sb = supabase();
  if (sb) {
    const uid = await sessionUid(sb);
    const { docs: draftDocs, ...rest } = draft;
    const before = (await sb.from("listings").select("data").eq("id", id).maybeSingle()).data?.data as { photos?: string[] } | undefined;
    const photos = await uploadPhotos(sb, uid, draft.photos);
    const docs = await uploadDocs(sb, uid, draftDocs, files);
    // keep what the moderator added (translations) when the partner saves again
    const old = (await sb.from("listings").select("data").eq("id", id).maybeSingle()).data?.data as { tr?: ListingDraft["tr"] } | undefined;
    const { error } = await sb.from("listings").update({ data: { ...rest, photos, ...(old?.tr && { tr: old.tr }) }, status }).eq("id", id);
    if (error) throw new Error("save");
    await sb.from("listing_docs").upsert({ listing_id: id, docs });
    await dropPhotos(sb, (before?.photos ?? []).filter((u) => !photos.includes(u)));
    return;
  }
  if (API) { await http(`/partner/listings/${id}`, { method: "PUT", body: JSON.stringify({ ...draft, status }) }); return; }
  await wait(600);
  if (!storage.set("dk-partner-listings", storage.get<PartnerListing[]>("dk-partner-listings", []).map((l) => (l.id === id ? { ...l, ...draft, status } : l)))) throw new Error("storage-full");
}

// DELETE /partner/listings/:id
export async function deletePartnerListing(id: string): Promise<void> {
  const sb = supabase();
  if (sb) {
    const before = (await sb.from("listings").select("data").eq("id", id).maybeSingle()).data?.data as { photos?: string[] } | undefined;
    await sb.from("listings").delete().eq("id", id);
    await dropPhotos(sb, before?.photos ?? []);
    return;
  }
  if (API) { await http(`/partner/listings/${id}`, { method: "DELETE" }); return; }
  storage.set("dk-partner-listings", storage.get<PartnerListing[]>("dk-partner-listings", []).filter((l) => l.id !== id));
}

/* ---------- partner requests ---------- */

// GET /partner/requests. With Supabase: the requests for this partner's offers (for staff: all of them).
export async function getRequests(): Promise<{ bookings: Booking[]; messages: Message[] }> {
  const sb = supabase();
  if (sb) {
    const { data: { session } } = await sb.auth.getSession();
    const { data } = session ? await sb.from("bookings").select(BCOLS).order("created_at", { ascending: false }) : { data: [] };
    const { data: ms } = session ? await sb.from("messages").select(MCOLS).order("created_at") : { data: [] };
    return { bookings: ((data ?? []) as BRow[]).map(toBooking), messages: (ms ?? []).map(toMessage) };
  }
  if (API) return http<{ bookings: Booking[]; messages: Message[] }>("/partner/requests");
  return {
    bookings: storage.get<Booking[]>("dk-bookings", []).filter((b) => b.code !== "DK-SAMPLE"),
    messages: storage.get<Message[]>("dk-messages", []),
  };
}

// POST /partner/bookings/:code {status}. The database checks closed days and places again when confirming.
export async function answerBooking(code: string, status: "confirmed" | "declined"): Promise<void> {
  const sb = supabase();
  if (sb) {
    const { error } = await sb.rpc("answer_booking", { p_code: code, p_status: status });
    if (error) throw new Error(/full|closed/.test(error.message) ? "full" : "answer");
    track(status === "confirmed" ? "booking_confirmed" : "booking_declined", {});
    return;
  }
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

// With Supabase the messages are read from the traveller's bookings; only "already read" is kept in the browser.
let notesCache: Note[] = [];
const seen = () => new Set(storage.get<string[]>("dk-notes-read", []));

/** Fetch the traveller's messages (answers and payments on their bookings). Then read them with getNotes(). */
export async function loadNotes(email: string): Promise<Note[]> {
  const sb = supabase();
  if (!sb) return getNotes(email);
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { notesCache = []; return []; }
  const { data } = await sb.from("bookings").select("code,listing_id,status,pay,answered_at,paid_at").eq("traveller", session.user.id).in("status", ["confirmed", "declined"]);
  const read = seen();
  const out: Note[] = [];
  for (const r of (data ?? []) as { code: string; listing_id: string; status: string; pay: string | null; answered_at: string | null; paid_at: string | null }[]) {
    const mk = (kind: Note["kind"], at: string | null): Note => ({ email, kind, listingId: r.listing_id, code: r.code, at: at ?? new Date(0).toISOString(), read: read.has(`${r.code}:${kind}`) });
    out.push(mk(r.status === "declined" ? "declined" : "confirmed", r.answered_at));
    if (r.pay === "paid") out.push(mk("paid", r.paid_at));
  }
  notesCache = out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 50);
  return notesCache;
}

// GET /notifications
export function getNotes(email: string): Note[] {
  if (supabase()) return notesCache;
  return storage.get<Note[]>("dk-notes", []).filter((n) => n.email === email);
}
export function readNotes(email: string) {
  if (supabase()) {
    storage.set("dk-notes-read", [...new Set([...seen(), ...notesCache.map((n) => `${n.code}:${n.kind}`)])]);
    notesCache = notesCache.map((n) => ({ ...n, read: true }));
    return;
  }
  storage.set("dk-notes", storage.get<Note[]>("dk-notes", []).map((n) => (n.email === email ? { ...n, read: true } : n)));
}

// POST /admin/bookings/:code/paid. Until online payment exists the admin confirms it by hand.
export async function markPaid(code: string): Promise<void> {
  const sb = supabase();
  if (sb) { const { error } = await sb.rpc("mark_paid", { p_code: code }); if (error) throw new Error("not-allowed"); track("payment_paid", {}); return; }
  if (API) { await http(`/admin/bookings/${code}/paid`, { method: "POST" }); return; }
  const hit = storage.get<Booking[]>("dk-bookings", []).find((b) => b.code === code && b.status === "confirmed" && b.pay !== "paid");
  storage.set("dk-bookings", storage.get<Booking[]>("dk-bookings", []).map((b) => (b.code === code && b.status === "confirmed" ? { ...b, pay: "paid" as const } : b)));
  if (hit) { notify(hit, "paid"); track("payment_paid", { listing: hit.listingId, value: hit.total }); }
}

// POST /partner/messages {listingId, email, text}
export async function replyMessage(listingId: string, email: string, text: string): Promise<void> {
  const sb = supabase();
  if (sb) { const { error } = await sb.rpc("reply_message", { p_listing: listingId, p_email: email, p_text: text }); if (error) throw new Error("message"); return; }
  if (API) { await http("/partner/messages", { method: "POST", body: JSON.stringify({ listingId, email, text }) }); return; }
  storage.set("dk-messages", [...storage.get<Message[]>("dk-messages", []), { listingId, email, text, createdAt: new Date().toISOString(), fromHost: true }]);
}

// POST /partner/listings/:id/status. Only a moderator may publish or reject.
export async function setPartnerStatus(id: string, status: PartnerListing["status"], host: string, reason?: string): Promise<void> {
  const sb = supabase();
  if (sb) {
    // The owner may pause, archive, or resume an offer a moderator already approved. Anything else is a moderator's call.
    if (status !== "rejected") {
      const { data } = await sb.from("listings").update({ status }).eq("id", id).select("id");
      if (data?.length) return;
    }
    const { error } = await sb.rpc("moderate_listing", { p_id: id, p_status: status, p_reason: reason ?? null });
    if (error) throw new Error("not-allowed");
    return;
  }
  if (API) { await http(`/partner/listings/${id}/status`, { method: "POST", body: JSON.stringify({ status, reason }) }); return; }
  storage.set("dk-partner-listings", storage.get<PartnerListing[]>("dk-partner-listings", []).map((l) => (l.id === id ? { ...l, status, host, reason: status === "rejected" ? reason : undefined } : l)));
}

/* ---------- availability ---------- */

/** Fetch what the calendars need: places taken on each day and closed days of every offer. Call once per page. */
export async function loadAvailability(): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const [busy, closed] = await Promise.all([sb.rpc("listing_busy"), sb.from("blocked_dates").select("listing_id,day")]);
  remote.on = true;
  remote.busy = ((busy.data ?? []) as { listing_id: string; date: string; days: number; travellers: number }[]).map((b) => ({ listingId: b.listing_id, date: b.date, days: b.days, travellers: b.travellers }));
  remote.blocked = {};
  for (const r of (closed.data ?? []) as { listing_id: string; day: string }[]) (remote.blocked[r.listing_id] ??= []).push(r.day);
}

// GET /listings/:id/blocked -> ["2027-06-14", ...]
export async function getBlocked(listingId: string): Promise<string[]> {
  const sb = supabase();
  if (sb) {
    const { data } = await sb.from("blocked_dates").select("day").eq("listing_id", listingId);
    const days = ((data ?? []) as { day: string }[]).map((r) => r.day).sort();
    remote.blocked[listingId] = days;
    return days;
  }
  if (API) return http<string[]>(`/listings/${listingId}/blocked`);
  return storage.get<Record<string, string[]>>("dk-blocked", {})[listingId] ?? [];
}

// PUT /partner/listings/:id/blocked
export async function setBlocked(listingId: string, dates: string[]): Promise<void> {
  const sb = supabase();
  if (sb) {
    const { error } = await sb.rpc("set_blocked", { p_listing: listingId, p_days: dates });
    if (error) throw new Error("not-allowed");
    remote.blocked[listingId] = dates;
    return;
  }
  if (API) { await http(`/partner/listings/${listingId}/blocked`, { method: "PUT", body: JSON.stringify(dates) }); return; }
  storage.set("dk-blocked", { ...storage.get<Record<string, string[]>>("dk-blocked", {}), [listingId]: dates });
}

/* ---------- saved offers and cart ---------- */

/** Saved offer ids of the signed-in user. */
export async function loadSaved(): Promise<string[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from("saved").select("listing_id");
  return (data ?? []).map((r) => r.listing_id);
}
export async function setSavedRemote(id: string, on: boolean): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  if (on) await sb.from("saved").upsert({ listing_id: id }, { onConflict: "user_id,listing_id", ignoreDuplicates: true });
  else await sb.from("saved").delete().eq("listing_id", id);
}

export async function loadCart(): Promise<CartItem[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from("cart_items").select("id,item").order("created_at");
  return (data ?? []).map((r) => ({ ...(r.item as CartItem), id: r.id }));
}
/** One line per service and day: a second add replaces the first. */
export async function addCartRemote(item: CartItem): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  await sb.from("cart_items").delete().eq("listing_id", item.listingId).eq("date", item.date);
  await sb.from("cart_items").insert({ id: item.id, listing_id: item.listingId, date: item.date, item });
}
export async function removeCartRemote(id?: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  if (id) await sb.from("cart_items").delete().eq("id", id);
  else { const { data: { session } } = await sb.auth.getSession(); if (session) await sb.from("cart_items").delete().eq("user_id", session.user.id); }
}

/* ---------- admin: people, verification, reviews, support, offers for partners ---------- */

export type AdminUser = User & { id: string; verified: boolean; role2: string };

export async function loadUsers(): Promise<AdminUser[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from("profiles").select("id,name,email,role,business,phone,verified").order("created_at", { ascending: false });
  return (data ?? []).map((p) => ({ ...fromProfile(p as Profile, p.email ?? ""), id: p.id, verified: !!p.verified, role2: p.role }));
}
export async function setVerified(userId: string, on: boolean): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.rpc("set_verified", { p_user: userId, p_on: on });
  if (error) throw new Error("not-allowed");
}

export interface Ask { topic?: string; name: string; contact: string; msg: string; at: string; page?: string }
/** A question from the help page or the corner chat. */
export async function sendSupport(a: Omit<Ask, "at">): Promise<void> {
  const sb = supabase();
  if (sb) { await sb.from("support_requests").insert({ topic: a.topic || null, name: a.name, contact: a.contact, msg: a.msg, page: a.page || null }); return; }
  storage.set("dk-requests", [...storage.get<unknown[]>("dk-requests", []), { ...a, at: new Date().toISOString() }]);
}
export async function loadSupport(): Promise<Ask[]> {
  const sb = supabase();
  if (!sb) return storage.get<Ask[]>("dk-requests", []).slice().reverse();
  const { data } = await sb.from("support_requests").select("topic,name,contact,msg,page,created_at").order("created_at", { ascending: false });
  return (data ?? []).map((r) => ({ topic: r.topic ?? undefined, name: r.name ?? "", contact: r.contact ?? "", msg: r.msg, at: r.created_at, page: r.page ?? undefined }));
}

/** Every review, hidden ones too: for the moderator. */
export async function loadAllReviews(): Promise<Review[]> {
  const sb = supabase();
  if (!sb) return storage.get<Review[]>("dk-reviews", []);
  const { data } = await sb.from("reviews").select("code,listing_id,name,rating,text,created_at,hidden").order("created_at", { ascending: false });
  return (data ?? []).map((r) => ({ code: r.code, listingId: r.listing_id, name: r.name ?? "—", rating: r.rating, text: r.text, createdAt: r.created_at, hidden: !!r.hidden }));
}
export async function setReviewHidden(code: string, hidden: boolean): Promise<void> {
  const sb = supabase();
  if (!sb) { storage.set("dk-reviews", storage.get<Review[]>("dk-reviews", []).map((r) => (r.code === code ? { ...r, hidden } : r))); return; }
  const { error } = await sb.rpc("set_review_hidden", { p_code: code, p_hidden: hidden });
  if (error) throw new Error("not-allowed");
}

/** The admin adds an offer in the name of a business and may hand it to a partner account at once. */
export async function adminCreateListing(draft: ListingDraft, host: string, partnerEmail = ""): Promise<void> {
  const sb = supabase();
  if (!sb) { await createPartnerListing(draft, "review"); return; }
  // Check the partner account first: a wrong email must not leave a published offer behind an error.
  if (partnerEmail.trim()) {
    const exact = partnerEmail.trim().replace(/[\\%_]/g, "\\$&");
    const found = await sb.from("profiles").select("id").ilike("email", exact).eq("role", "partner").limit(1);
    if (!found.data?.length) throw new Error("no-partner");
  }
  const uid = await sessionUid(sb);
  const { docs: _docs, ...rest } = draft;
  const photos = await uploadPhotos(sb, uid, draft.photos);
  const { data: id, error } = await sb.rpc("admin_create_listing", { p_data: { ...rest, photos }, p_host: host });
  if (error) throw new Error("save");
  if (partnerEmail.trim()) {
    const r = await sb.rpc("transfer_listing", { p_id: id, p_email: partnerEmail.trim() });
    if (r.error) throw new Error("transfer");
  }
}

/** Actions in the system: who did what. Staff only. */
export interface LogRow { at: string; who: string; action: string; target: string; detail: string }
export async function loadAudit(): Promise<LogRow[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from("audit_log").select("at,who,action,target,detail").order("at", { ascending: false }).limit(100);
  return (data ?? []).map((r) => ({ at: r.at, who: r.who ?? "—", action: r.action, target: r.target ?? "", detail: r.detail ?? "" }));
}

/** Staff: write the ky, ar or zh text of an offer. */
export async function setTranslation(id: string, lang: "ky" | "ar" | "zh", title: string, desc: string): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.rpc("set_translation", { p_id: id, p_lang: lang, p_title: title, p_desc: desc });
  if (error) throw new Error("not-allowed");
}

/** Real reviews of some offers: for the partner's rating. */
export async function getReviewsFor(ids: string[]): Promise<Review[]> {
  const sb = supabase();
  if (!sb || !ids.length) return storage.get<Review[]>("dk-reviews", []).filter((r) => ids.includes(r.listingId) && !r.hidden);
  const { data } = await sb.from("reviews").select("code,listing_id,name,rating,text,created_at").in("listing_id", ids).eq("hidden", false);
  return (data ?? []).map((r) => ({ code: r.code, listingId: r.listing_id, name: r.name ?? "—", rating: r.rating, text: r.text, createdAt: r.created_at }));
}

/** The traveller pays a confirmed booking by card. Demo: nothing is charged, only the last 4 digits are kept. */
export async function payBooking(code: string, last4: string): Promise<void> {
  const sb = supabase();
  if (sb) { const { error } = await sb.rpc("pay_booking_demo", { p_code: code, p_last4: last4 }); if (error) throw new Error("pay"); track("payment_paid", {}); return; }
  const hit = storage.get<Booking[]>("dk-bookings", []).find((b) => b.code === code && b.status === "confirmed" && b.pay !== "paid");
  if (!hit) throw new Error("pay");
  storage.set("dk-bookings", storage.get<Booking[]>("dk-bookings", []).map((b) => (b.code === code ? { ...b, pay: "paid" as const } : b)));
  notify(hit, "paid"); track("payment_paid", { listing: hit.listingId, value: hit.total });
}
