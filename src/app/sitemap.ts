import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n";
import { getListings } from "@/lib/api";
import { STATIC } from "@/lib/base";
import { fetchLive } from "@/lib/server-listings";
import { PLACES } from "@/lib/places";
import { ROUTES } from "@/lib/routes";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://discover-kyrgyzstan-kg.netlify.app").replace(/\/$/, "");

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/explore", "/planner", "/map", "/help"];
  const paths = [
    ...pages,
    ...getListings().map((l) => `/listing/${l.id}`),
    ...(STATIC ? [] : (await fetchLive()).map((l) => `/offer/${l.id}`)),
    ...PLACES.map((p) => `/place/${p.slug}`),
    ...ROUTES.map((r) => `/route/${r.slug}`),
  ];
  return LOCALES.flatMap((lc) => paths.map((p) => ({ url: `${SITE}/${lc}${p}`, changeFrequency: "weekly" as const })));
}
