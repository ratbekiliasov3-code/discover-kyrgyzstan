import type { MetadataRoute } from "next";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://discover-kyrgyzstan-kg.netlify.app").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/*/admin", "/*/partner", "/*/bookings", "/*/cart", "/*/login", "/*/register", "/*/forgot", "/*/reset"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
