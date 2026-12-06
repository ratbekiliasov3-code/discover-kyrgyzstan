import type { SceneOpts } from "./types";

/**
 * Illustrated landscape used as a placeholder for listing photos.
 * Pure and deterministic, so it renders the same on server and client.
 * Replace with real photos once suppliers upload them.
 */

const rnd = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const PAL = {
  day: { sky: ["#7cc6ee", "#e4f5fc"], far: "#b5d0e4", mid: "#6f93b3", near: "#3f6b8c", g1: "#86b56d", g2: "#5f9150", w: ["#2f96c6", "#0b5f8a"], sun: "#fff3b8" },
  dusk: { sky: ["#ee8f63", "#fbdcaa"], far: "#d3a3a8", mid: "#906f8a", near: "#54476a", g1: "#93a160", g2: "#65733f", w: ["#e09a7d", "#5b4a75"], sun: "#ffe6a8" },
  dawn: { sky: ["#9fbcef", "#f8ddd5"], far: "#cacbe6", mid: "#8f98c6", near: "#58648f", g1: "#97b47d", g2: "#6b8c58", w: ["#86abd9", "#3d5b90"], sun: "#ffffff" },
  winter: { sky: ["#8fb8dc", "#eef5fa"], far: "#c9d8e6", mid: "#90a8c0", near: "#5f7891", g1: "#f3f7fa", g2: "#d6e2ec", w: ["#9cc0dc", "#5d84a6"], sun: "#ffffff" },
};

const f = (n: number) => n.toFixed(1);

function range(r: () => number, W: number, H: number, base: number, amp: number, n: number, fill: string, snow: boolean, op: number) {
  const step = W / n;
  let lx = 0, ly = base - amp * 0.25 * r();
  let d = `M0,${H} L0,${f(ly)}`, ex = "";
  for (let i = 0; i < n; i++) {
    const px = (i + 0.3 + 0.4 * r()) * step, py = base - amp * (0.45 + 0.55 * r());
    const vx = (i + 1) * step, vy = base - amp * (0.08 + 0.25 * r());
    d += ` L${f(px)},${f(py)} L${f(vx)},${f(vy)}`;
    ex += `<path d="M${f(px)},${f(py)} L${f(vx)},${f(vy)} L${f(vx)},${H} L${f(px + (vx - px) * 0.25)},${H}Z" fill="#06121c" opacity=".13"/>`;
    if (snow && py < base - amp * 0.62) {
      const t = 0.3;
      const L = [px + (lx - px) * t, py + (ly - py) * t], R = [px + (vx - px) * t, py + (vy - py) * t * 0.9];
      const m1 = [px + (R[0] - px) * 0.4, py + (vy - py) * t * 0.55], m2 = [px - (px - L[0]) * 0.3, py + (ly - py) * t * 0.7];
      ex += `<path d="M${f(px)},${f(py)} L${f(R[0])},${f(R[1])} L${f(m1[0])},${f(m1[1])} L${f(px)},${f(py + (ly - py) * t * 0.85)} L${f(m2[0])},${f(m2[1])} L${f(L[0])},${f(L[1])}Z" fill="#fbfdff"/>`;
    }
    lx = vx; ly = vy;
  }
  return `<g opacity="${op}"><path d="${d} L${W},${H}Z" fill="${fill}"/>${ex}</g>`;
}

const yurt = (x: number, y: number, s: number) => `<g transform="translate(${f(x)},${f(y)}) scale(${s.toFixed(3)})"><ellipse cx="4" cy="1" rx="38" ry="5" fill="#06121c" opacity=".18"/><path d="M-30,0 L-30,-22 Q0,-50 30,-22 L30,0Z" fill="#f8f2e6"/><path d="M0,-37 Q18,-34 30,-22 L30,0 L6,0Z" fill="#06121c" opacity=".1"/><rect x="-30" y="-20" width="60" height="5" fill="#c8102e"/><path d="M-30,-8 h60" stroke="#c8102e" stroke-width="2" stroke-dasharray="4 3"/><rect x="-7" y="-15" width="14" height="15" rx="1.5" fill="#b0281d"/><path d="M-4,-36 Q0,-40 4,-36" stroke="#8a5a3a" stroke-width="2" fill="none"/></g>`;
const horse = (x: number, y: number, s: number, c = "#4a2f22") => `<g transform="translate(${f(x)},${f(y)}) scale(${s.toFixed(3)})" fill="${c}"><ellipse cx="2" cy="1" rx="22" ry="3" fill="#06121c" opacity=".18"/><ellipse cx="0" cy="-24" rx="17" ry="8"/><path d="M-11,-29 L-19,-43 L-13,-46 L-4,-30Z"/><ellipse cx="-21" cy="-43" rx="7" ry="3.6" transform="rotate(-25 -21 -43)"/><rect x="-14" y="-21" width="3.4" height="21" rx="1.5"/><rect x="-8" y="-20" width="3.4" height="20" rx="1.5"/><rect x="7" y="-21" width="3.4" height="21" rx="1.5"/><rect x="12" y="-21" width="3.4" height="21" rx="1.5"/><path d="M16,-28 Q26,-22 21,-8" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-15,-44 L-9,-31" stroke="#2a1a12" stroke-width="2.5"/></g>`;
const car = (x: number, y: number, s: number) => `<g transform="translate(${f(x)},${f(y)}) scale(${s.toFixed(3)})"><ellipse cx="0" cy="1" rx="32" ry="3.5" fill="#06121c" opacity=".2"/><path d="M-28,-6 L-28,-15 Q-28,-19 -23,-19 L-15,-19 L-9,-28 L11,-28 L19,-19 L25,-19 Q29,-19 29,-15 L29,-6Z" fill="#f5f7f9"/><path d="M-12,-19 L-7,-26 L-1,-26 L-1,-19Z M2,-19 L2,-26 L9,-26 L15,-19Z" fill="#3d6b8c"/><rect x="-28" y="-13" width="57" height="3" fill="#d52b1e"/><circle cx="-16" cy="-5" r="5.5" fill="#1d2833"/><circle cx="17" cy="-5" r="5.5" fill="#1d2833"/></g>`;
const tree = (x: number, y: number, s: number, c = "#3f7a3a") => `<g transform="translate(${f(x)},${f(y)}) scale(${s.toFixed(3)})"><ellipse cx="3" cy="0" rx="16" ry="3" fill="#06121c" opacity=".18"/><rect x="-2.5" y="-22" width="5" height="22" fill="#6b4a33"/><circle cx="0" cy="-34" r="15" fill="${c}"/><circle cx="-10" cy="-26" r="10" fill="${c}"/><circle cx="10" cy="-27" r="11" fill="${c}"/><circle cx="5" cy="-38" r="8" fill="#fff" opacity=".12"/></g>`;
const fir = (x: number, y: number, s: number) => `<g transform="translate(${f(x)},${f(y)}) scale(${s.toFixed(3)})"><path d="M0,-48 L12,-20 L6,-20 L15,0 L-15,0 L-6,-20 L-12,-20Z" fill="#2d5a46"/><path d="M0,-48 L12,-20 L6,-20 L15,0 L0,0Z" fill="#06121c" opacity=".15"/></g>`;
const felt = (x: number, y: number, s: number) => `<g transform="translate(${f(x)},${f(y)}) scale(${s.toFixed(3)})"><ellipse cx="0" cy="2" rx="44" ry="4" fill="#06121c" opacity=".2"/><rect x="-40" y="-30" width="80" height="30" rx="3" fill="#c8102e"/><rect x="-35" y="-26" width="70" height="22" rx="2" fill="none" stroke="#f6b51e" stroke-width="2"/><path d="M-22,-15 q-6,-8 0,-8 q6,0 0,8 q6,8 0,8 q-6,0 0,-8 M0,-15 q-6,-8 0,-8 q6,0 0,8 q6,8 0,8 q-6,0 0,-8 M22,-15 q-6,-8 0,-8 q6,0 0,8 q6,8 0,8 q-6,0 0,-8" stroke="#f6b51e" stroke-width="2" fill="none"/></g>`;

function town(r: () => number, W: number, y: number) {
  let s = "", x = -10;
  while (x < W) {
    const w = 24 + r() * 30, h = 30 + r() * 70;
    s += `<rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${r() > 0.5 ? "#e8edf1" : "#d5dee5"}"/><rect x="${f(x + w * 0.6)}" y="${f(y - h)}" width="${f(w * 0.4)}" height="${f(h)}" fill="#06121c" opacity=".08"/>`;
    for (let j = y - h + 8; j < y - 8; j += 12) s += `<path d="M${f(x + 5)},${f(j)} h${f(w - 10)}" stroke="#8fb0c8" stroke-width="3" stroke-dasharray="4 4"/>`;
    x += w + 4;
  }
  return s;
}

export function sceneSvg(o: SceneOpts, W = 400, H = 260): string {
  const r = rnd((o.s || 1) * 7919 + 13);
  const p = { ...PAL[o.t || "day"] };
  const id = `sc-${o.k}-${o.t || "day"}-${o.s}-${W}x${H}`;
  if (o.k === "canyon") Object.assign(p, { mid: "#c9714f", near: "#a3482f", g1: "#d98a5a", g2: "#b5603c" });
  if (o.k === "forest") Object.assign(p, { g1: "#5f9a4c", g2: "#3f7a3a" });
  const hz = H * (o.hz || 0.62), n = o.n || 6;
  let g = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.w[0]}"/><stop offset="1" stop-color="${p.w[1]}"/></linearGradient></defs>`;
  g += `<rect width="${W}" height="${H}" fill="url(#${id}s)"/>`;
  g += `<circle cx="${f(W * (0.62 + 0.28 * r()))}" cy="${f(H * 0.2)}" r="${f(H * 0.07)}" fill="${p.sun}" opacity=".95"/>`;
  g += range(r, W, H, hz - H * 0.03, H * 0.34, n, p.far, o.k !== "canyon", 0.7);
  g += range(r, W, H, hz + H * 0.02, H * 0.26, n - 1, p.mid, o.k !== "canyon" && o.k !== "forest", 0.95);
  if (o.k === "city") g += town(r, W, hz + H * 0.12);
  else g += range(r, W, H, hz + H * 0.07, H * 0.15, 4, p.near, o.t === "winter", 1);
  if (o.k === "lake") {
    const wy = hz + H * 0.05;
    g += `<rect x="0" y="${f(wy)}" width="${W}" height="${f(H * 0.22)}" fill="url(#${id}w)"/>`;
    for (let i = 0; i < 7; i++) g += `<path d="M${f(r() * W)},${f(wy + 6 + r() * H * 0.16)} h${f(10 + r() * W * 0.08)}" stroke="#fff" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>`;
    g += `<path d="M0,${f(H * 0.84)} Q${W * 0.35},${f(H * 0.76)} ${W * 0.7},${f(H * 0.82)} T${W},${f(H * 0.8)} L${W},${H} L0,${H}Z" fill="${p.g1}"/>`;
  } else {
    g += `<path d="M0,${f(hz + H * 0.1)} Q${W * 0.3},${f(hz + H * 0.02)} ${W * 0.6},${f(hz + H * 0.08)} T${W},${f(hz + H * 0.05)} L${W},${H} L0,${H}Z" fill="${p.g1}"/>`;
  }
  g += `<path d="M0,${f(H * 0.9)} Q${W * 0.4},${f(H * 0.84)} ${W},${f(H * 0.92)} L${W},${H} L0,${H}Z" fill="${p.g2}"/>`;
  const sc = H / 260, x = W * (0.5 + 0.22 * r()), y = H * 0.93;
  if (o.k === "forest") for (let i = 0; i < 6; i++) g += tree(W * (0.05 + i * 0.18 + r() * 0.05), H * (0.86 + r() * 0.08), sc * (1 + r() * 0.5), i % 2 ? "#3f7a3a" : "#4f8a3e");
  if (o.k === "peaks" || o.t === "winter") for (let i = 0; i < 4; i++) g += fir(W * (0.04 + r() * 0.25) + (i > 1 ? W * 0.62 : 0), H * (0.88 + r() * 0.06), sc * (0.8 + r() * 0.5));
  const it = o.it || "";
  if (it === "yurt" || it === "yurts") g += yurt(x, y, sc * 1.25) + (it === "yurts" ? yurt(x - 62 * sc, y - 8 * sc, sc * 0.95) : "");
  if (it === "horse") g += horse(x, y + 2 * sc, sc * 1.15);
  if (it === "car") g += car(x, y, sc * 1.5);
  if (it === "felt") g += felt(x, y, sc * 1.4) + yurt(x - 90 * sc, y - 10 * sc, sc);
  if (it === "hero") g += yurt(W * 0.66, H * 0.93, sc * 1.6) + yurt(W * 0.6, H * 0.9, sc * 1.15) + horse(W * 0.76, H * 0.95, sc * 1.4) + horse(W * 0.8, H * 0.93, sc * 1.1, "#7a4b30") + tree(W * 0.92, H * 0.95, sc * 1.6) + tree(W * 0.07, H * 0.97, sc * 1.4, "#4f8a3e");
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${g}</svg>`;
}
