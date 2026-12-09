import type { MetadataRoute } from "next";
import { BASE } from "@/lib/base";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://discover-kyrgyzstan-kg.netlify.app").replace(/\/$/, "");

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["admin", "partner", "bookings", "cart", "login", "register", "forgot", "reset"].map((p) => `${BASE}/*/${p}`) }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
