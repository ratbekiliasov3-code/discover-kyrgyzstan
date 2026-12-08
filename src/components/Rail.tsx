"use client";
import { Children, cloneElement, isValidElement, useEffect, useRef, useState } from "react";
import gsap from "gsap";

/**
 * Horizontal scroll row with round prev/next buttons on the edges.
 * With `auto` (milliseconds) it turns one slide at a time by itself and goes round without an end:
 * a copy of the first slide follows the last one, and once it is on screen the row jumps back unseen.
 */
export function Rail({ className, label, children, auto }: { className: string; label: string; children: React.ReactNode; auto?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [can, setCan] = useState({ l: false, r: true });
  const first = Children.toArray(children)[0];
  const loop = auto && isValidElement(first) ? cloneElement(first, { key: "again", "aria-hidden": true } as object) : null;

  /** Distance from one slide to the next. */
  const step = (el: HTMLElement) => (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
  const jump = (el: HTMLElement, left: number) => el.scrollTo({ left, behavior: "instant" });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const upd = () => {
      // The copy is fully in view: show the real first slide in its place.
      if (auto && el.scrollLeft >= step(el) * (el.children.length - 1) - 2) jump(el, 0);
      setCan(auto ? { l: true, r: true } : { l: el.scrollLeft > 8, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 });
    };
    upd();
    el.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    return () => { el.removeEventListener("scroll", upd); window.removeEventListener("resize", upd); };
  }, [auto]);

  // One unhurried turn to the next slide, while its photos slowly settle from a slight zoom.
  const glide = useRef<gsap.core.Tween | null>(null);
  const stop = (el: HTMLElement) => { glide.current?.kill(); el.style.scrollSnapType = ""; };
  const turn = (el: HTMLElement, every: number) => {
    stop(el);
    const next = Math.round(el.scrollLeft / step(el)) + 1;
    const slides = [el.children[next], next === el.children.length - 1 ? el.children[0] : null];
    const photos = slides.flatMap((s) => (s ? Array.from(s.querySelectorAll("img")) : []));
    if (photos.length) gsap.fromTo(photos, { scale: 1.08 }, { scale: 1, duration: every / 1000 + 1, ease: "sine.out", overwrite: true });
    // Snapping would pull against every frame of the glide.
    el.style.scrollSnapType = "none";
    const at = { x: el.scrollLeft };
    glide.current = gsap.to(at, { x: step(el) * next, duration: 1, ease: "power2.inOut", onUpdate: () => jump(el, at.x), onComplete: () => { el.style.scrollSnapType = ""; } });
  };

  // It waits while the visitor is on it (mouse, finger or keyboard) and never moves for reduced motion.
  const held = useRef(false);
  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      const el = ref.current;
      if (el && !held.current && !document.hidden) turn(el, auto);
    }, auto);
    return () => { clearInterval(timer); glide.current?.kill(); };
  }, [auto]);

  const go = (d: number) => {
    const el = ref.current;
    if (!el) return;
    stop(el);
    if (!auto) { el.scrollBy({ left: d * Math.max(280, el.clientWidth * 0.7), behavior: "smooth" }); return; }
    // Back from the first slide goes to the last real one (the copy sits after it).
    if (d < 0 && el.scrollLeft < 8) { el.scrollTo({ left: step(el) * (el.children.length - 2), behavior: "smooth" }); return; }
    el.scrollBy({ left: d * step(el), behavior: "smooth" });
  };
  return (
    <div className="rail"
      onPointerEnter={() => { held.current = true; }} onPointerLeave={() => { held.current = false; }}
      onFocus={(e) => { held.current = e.target.matches(":focus-visible"); }} onBlur={() => { held.current = false; }}>
      <div ref={ref} className={className} role="list" aria-label={label}>{children}{loop}</div>
      <button type="button" className="rail-b prev" hidden={!can.l} aria-label="←" onClick={() => go(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <button type="button" className="rail-b next" hidden={!can.r} aria-label="→" onClick={() => go(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
    </div>
  );
}
