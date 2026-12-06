/**
 * Data access layer. Everything the UI needs from a server goes through here.
 *
 * Today it reads sample data and keeps user data in localStorage.
 * To connect the backend set NEXT_PUBLIC_API_URL; each function below has the
 * request it is expected to make (see docs/API.md).
 */
import { LISTINGS } from "./data";
import { storage } from "./storage";
import type { Listing, ListingDraft, PartnerListing, User } from "./types";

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
  return LISTINGS.find((l) => l.id === id);
}

/* ---------- auth ---------- */

// POST /auth/login {email, password} -> User
export async function login(email: string, _password: string): Promise<User> {
  if (API) return http<User>("/auth/login", { method: "POST", body: JSON.stringify({ email, password: _password }) });
  await wait(350);
  const known = storage.get<User[]>("dk-users", []).find((u) => u.email.toLowerCase() === email.toLowerCase());
  return known ?? { name: email.split("@")[0], email, role: "traveller" };
}

// POST /auth/register {name, email, password, role, business?, phone?} -> User
export async function register(data: User & { password: string; phone?: string }): Promise<User> {
  if (API) return http<User>("/auth/register", { method: "POST", body: JSON.stringify(data) });
  await wait(450);
  const user: User = { name: data.name, email: data.email, role: data.role, business: data.business };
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
}

// POST /bookings -> {code}
export async function createBooking(req: BookingRequest): Promise<{ code: string }> {
  if (API) return http<{ code: string }>("/bookings", { method: "POST", body: JSON.stringify(req) });
  await wait(400);
  return { code: "DK-" + Math.random().toString(36).slice(2, 8).toUpperCase() };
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
  storage.set("dk-partner-listings", [item, ...storage.get<PartnerListing[]>("dk-partner-listings", [])]);
  return item;
}
