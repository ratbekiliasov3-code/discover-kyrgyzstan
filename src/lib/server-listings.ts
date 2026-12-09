import { toListing, toPartner, type Row } from "./api";
import type { Listing } from "./types";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Live partner offers read on the server (for page addresses, titles and the sitemap). Cached for a minute. */
export async function fetchLive(): Promise<Listing[]> {
  if (!URL || !KEY) return [];
  try {
    const res = await fetch(`${URL}/rest/v1/listings?select=id,status,reason,host,data,created_at,verified&status=eq.live&order=created_at.desc`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as (Row & { verified?: boolean })[];
    return rows.map((r) => ({ ...toListing(toPartner(r)), v: r.verified ? (["id", "biz", "docs"] as Listing["v"]) : [] }));
  } catch (e) {
    console.error("fetchLive failed", e);
    return [];
  }
}
