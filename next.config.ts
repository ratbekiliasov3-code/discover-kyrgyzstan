import type { NextConfig } from "next";

const isStatic = process.env.STATIC_EXPORT === "1";

const config: NextConfig = {
  // `npm run build:static` produces a plain static site in /out (no server needed).
  // `npm run build` keeps full Next.js (SSR, API routes) for when the backend arrives.
  ...(isStatic
    ? { output: "export", trailingSlash: true, images: { unoptimized: true } }
    : {
        async redirects() {
          return [{ source: "/", destination: "/en", permanent: false }];
        },
      }),
};

export default config;
