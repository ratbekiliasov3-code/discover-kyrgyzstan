import type { NextConfig } from "next";

const isStatic = process.env.STATIC_EXPORT === "1";
// GitHub Pages serves the site from /<repository>; set NEXT_PUBLIC_BASE_PATH to that when building for it.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const config: NextConfig = {
  // Files named *.server.ts or *.server.tsx (the AI route, pages of partner offers) need a server, so the static export leaves them out.
  pageExtensions: isStatic ? ["tsx", "ts"] : ["tsx", "ts", "server.ts", "server.tsx"],
  // `npm run build:static` produces a plain static site in /out (no server needed).
  // `npm run build` keeps full Next.js (SSR, API routes) for when the backend arrives.
  ...(isStatic
    ? { output: "export", trailingSlash: true, images: { unoptimized: true }, basePath }
    : {
        async redirects() {
          return [{ source: "/", destination: "/en", permanent: false }];
        },
      }),
};

export default config;
