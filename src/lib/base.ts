/** Address prefix when the site lives in a sub-folder (GitHub Pages: /discover-kyrgyzstan). Empty everywhere else. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Path of a file in /public as the browser must ask for it. Links made with next/link get the prefix by themselves. */
export const asset = (path: string) => BASE + path;

/** True in the static build (GitHub Pages): no server, so offers of partners open at /offer?id=... */
export const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
