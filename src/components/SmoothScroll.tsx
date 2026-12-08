"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** Windows that lie over the page and scroll (or hold it still) on their own. */
const OWN = ".modal, .gv, .acc-scrim, .hp, .hp-scrim, textarea";

/** Smooth wheel scrolling for the whole page. Touch screens keep their own, and reduced motion turns it off. */
export function SmoothScroll() {
  const path = usePathname();
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = new Lenis({ anchors: true, stopInertiaOnNavigate: true, prevent: (node) => node.matches?.(OWN) });
    lenis.current = l;
    l.on("scroll", ScrollTrigger.update);
    const frame = (time: number) => l.raf(time * 1000);
    gsap.ticker.add(frame);
    return () => { gsap.ticker.remove(frame); l.destroy(); lenis.current = null; };
  }, []);

  // A new page: drop the rest of any glide and measure the new height.
  useEffect(() => {
    const l = lenis.current;
    if (!l) return;
    l.resize();
    l.scrollTo(window.scrollY, { immediate: true, force: true });
  }, [path]);

  return null;
}
