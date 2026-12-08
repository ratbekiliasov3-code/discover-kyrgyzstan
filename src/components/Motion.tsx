"use client";
import { useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const MOVE = "(prefers-reduced-motion: no-preference)";

/** Home page: the first headline rises once, blocks further down appear as they are reached. */
export function HomeMotion() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOVE, () => {
      gsap.from(".bn-valley .bn-t > *", { opacity: 0, y: 24, duration: 0.6, stagger: 0.08, ease: "power2.out", clearProps: "all" });
      // Only what is still below the screen, so nothing already seen blinks.
      const below = gsap.utils
        .toArray<HTMLElement>(".row-s .sh, .band.tight .sh, .dest, .route-c, .row-r, .trust h2, .trust .lead, .trust .t, .split > *")
        .filter((el) => el.getBoundingClientRect().top > window.innerHeight);
      if (!below.length) return;
      gsap.set(below, { opacity: 0, y: 32 });
      ScrollTrigger.batch(below, {
        start: "top 90%",
        once: true,
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08, ease: "power2.out", clearProps: "all" }),
      });
    });
  });
  return null;
}

/** Ready-made trip: the line through the days is drawn as the visitor scrolls down it. */
export function useRouteLine(list: React.RefObject<HTMLOListElement | null>) {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOVE, () => {
      const el = list.current;
      if (!el) return;
      const items = gsap.utils.toArray<HTMLElement>("li", el);
      ScrollTrigger.create({
        trigger: el,
        start: "clamp(top 75%)",
        end: "bottom 55%",
        onUpdate: (self) => draw(self.progress),
        onRefresh: (self) => draw(self.progress),
      });
      function draw(p: number) {
        items.forEach((li, i) => li.style.setProperty("--done", String(gsap.utils.clamp(0, 1, p * items.length - i))));
      }
      draw(0);
      return () => items.forEach((li) => li.style.removeProperty("--done"));
    });
  }, { scope: list });
}

/** A figure that counts up from zero when the page opens. */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const [n, setN] = useState(value);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(MOVE, () => {
      const p = { v: 0 };
      gsap.to(p, { v: value, duration: 1.4, ease: "power2.out", onStart: () => setN(0), onUpdate: () => setN(Math.round(p.v)), onComplete: () => setN(value) });
    });
  }, [value]);
  return <>{format(n)}</>;
}
